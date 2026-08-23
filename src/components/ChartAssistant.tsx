"use client";

import { useState, useRef, useCallback, useEffect } from "react";

/* ═══════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════ */

interface PatientContext {
  name: string;
  age: number;
  sex: string;
  conditions: string[];
  allergies: string[];
  vitals: Record<string, string>;
  consultations: {
    date: string;
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  }[];
  // `ref` é a faixa de referência do laboratório, não uma
  // classificação nossa: o sistema não rotula exame (04-juridico §7).
  labResults: { name: string; value: string; unit: string; ref: string }[];
  prescriptions: { name: string; dose: string; frequency: string }[];
  /** Respostas da pré-consulta, nas palavras do paciente. */
  relato?: string;
}

interface NewConsultation {
  date: string;
  type: string;
  duration: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  tags: string[];
  rawTranscription: string;
}

type Phase = "idle" | "recording" | "paused" | "transcribing" | "polishing" | "done" | "error";

interface ChartAssistantProps {
  patient: PatientContext;
  isOpen: boolean;
  onClose: () => void;
  onConsultationComplete: (consultation: NewConsultation) => void;
  isStandalone?: boolean;
}

/* ═══════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════ */

function buildPatientContextString(p: PatientContext): string {
  const lines: string[] = [];

  lines.push(`PACIENTE: ${p.name}, ${p.age} anos, ${p.sex}`);
  if (p.conditions.length) lines.push(`CONDIÇÕES ATIVAS: ${p.conditions.join(", ")}`);
  if (p.allergies.length) lines.push(`ALERGIAS: ${p.allergies.join(", ")}`);

  const vitalsStr = Object.entries(p.vitals).map(([k, v]) => {
    const labels: Record<string, string> = { weight: "Peso", height: "Altura", bmi: "IMC", bp: "PA", hr: "FC", temp: "Temp" };
    return `${labels[k] || k}: ${v}`;
  }).join(", ");
  if (vitalsStr) lines.push(`SINAIS VITAIS: ${vitalsStr}`);

  if (p.relato) {
    lines.push(`\nRELATO DA PRÉ-CONSULTA (palavras do paciente):`);
    lines.push(p.relato);
  }

  if (p.prescriptions.length) {
    lines.push(`\nPRESCRIÇÕES ATIVAS:`);
    p.prescriptions.forEach((rx) => lines.push(`  - ${rx.name} ${rx.dose} (${rx.frequency})`));
  }

  if (p.labResults.length) {
    lines.push(`\nEXAMES RECENTES:`);
    p.labResults.forEach((l) =>
      lines.push(`  - ${l.name}: ${l.value} ${l.unit}${l.ref ? ` (referência ${l.ref})` : ""}`)
    );
  }

  if (p.consultations.length) {
    const last = p.consultations[0];
    lines.push(`\nÚLTIMA CONSULTA (${last.date}):`);
    lines.push(`  S: ${last.subjective}`);
    lines.push(`  O: ${last.objective}`);
    lines.push(`  A: ${last.assessment}`);
    lines.push(`  P: ${last.plan}`);
  }

  return lines.join("\n");
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function parseSoapFromMarkdown(md: string): { subjective: string; objective: string; assessment: string; plan: string; tags: string[] } {
  const sections = { subjective: "", objective: "", assessment: "", plan: "" };

  // Try to extract S/O/A/P sections from markdown
  const sRegex = /(?:subjetivo|anamnese|queixa)[:\s]*\n?([\s\S]*?)(?=\n#|\n\*\*(?:objetivo|exame|dados)|$)/i;
  const oRegex = /(?:objetivo|exame físico|dados objetivos)[:\s]*\n?([\s\S]*?)(?=\n#|\n\*\*(?:avaliação|assessment|conduta)|$)/i;
  const aRegex = /(?:avaliação|assessment|resumo)[:\s]*\n?([\s\S]*?)(?=\n#|\n\*\*(?:plano|conduta|prescrição)|$)/i;
  const pRegex = /(?:plano|conduta|prescrição|tratamento)[:\s]*\n?([\s\S]*?)$/i;

  const sMatch = md.match(sRegex);
  const oMatch = md.match(oRegex);
  const aMatch = md.match(aRegex);
  const pMatch = md.match(pRegex);

  if (sMatch) sections.subjective = sMatch[1].trim().slice(0, 500);
  if (oMatch) sections.objective = oMatch[1].trim().slice(0, 500);
  if (aMatch) sections.assessment = aMatch[1].trim().slice(0, 500);
  if (pMatch) sections.plan = pMatch[1].trim().slice(0, 500);

  // Extract tags from common medical keywords
  const tags: string[] = [];
  const tagMap: Record<string, string> = {
    "tireoide": "Tireoide", "hormonal": "Hormonal", "sono": "Sono",
    "metabolismo": "Metabolismo", "insulínica": "Metabolismo",
    "cardiovascular": "Cardiovascular", "digestivo": "Digestivo",
    "imunidade": "Imunidade", "estresse": "Estresse", "exercício": "Exercício",
    "suplementação": "Suplementação", "nutrição": "Nutrição",
  };
  const mdLower = md.toLowerCase();
  Object.entries(tagMap).forEach(([keyword, tag]) => {
    if (mdLower.includes(keyword) && !tags.includes(tag)) tags.push(tag);
  });
  if (tags.length === 0) tags.push("Consulta");

  return { ...sections, tags };
}

/* ═══════════════════════════════════════════
   API HELPERS
   ═══════════════════════════════════════════ */

async function transcribeAudio(blob: Blob): Promise<string> {
  const res = await fetch("/api/transcribe", {
    method: "POST",
    headers: {
      "Content-Type": blob.type || "audio/webm",
      "x-prompt": encodeURIComponent(
        "Transcreva este áudio de uma consulta médica em português do Brasil, prestando especial atenção à correta transcrição de termos médicos técnicos, científicos, nomes de medicamentos e dosagens. **Se uma palavra ou trecho for inaudível ou incerto, não invente. Em vez disso, marque-o claramente com `[inaudível]` ou `[termo não claro]`.**"
      ),
    },
    body: blob,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Erro na transcrição: ${res.status}`);
  }
  const data = await res.json();
  return data.text;
}

async function* streamPolishedNote(prompt: string): AsyncGenerator<string> {
  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "stream",
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!res.ok) throw new Error(`Erro ao polir nota: ${res.status}`);

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) throw new Error(parsed.error);
          if (parsed.text) yield parsed.text;
        } catch {
          // skip malformed chunks
        }
      }
    }
  }
}

/* ═══════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════ */

export default function ChartAssistant({ patient, isOpen, onClose, onConsultationComplete, isStandalone = false }: ChartAssistantProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [rawTranscription, setRawTranscription] = useState("");
  const [polishedNote, setPolishedNote] = useState("");
  const [recordingTime, setRecordingTime] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Pronto para gravar a consulta");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") audioCtxRef.current.close();
    };
  }, []);

  // Reset state when panel opens
  useEffect(() => {
    if (isOpen) {
      setPhase("idle");
      setRawTranscription("");
      setPolishedNote("");
      setRecordingTime(0);
      setStatusMessage("Pronto para gravar a consulta");
    }
  }, [isOpen]);

  /* ─── Waveform Drawing ─── */
  const drawWaveform = useCallback(() => {
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    if (!analyser || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = w * 2;
      canvas.height = h * 2;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const numBars = Math.floor(bufferLength * 0.5);
      if (numBars === 0) return;
      const barW = Math.max(1, Math.floor((w / numBars) * 0.7));
      const spacing = Math.max(0, Math.floor((w / numBars) * 0.3));

      ctx.fillStyle = "#FF8B45";
      let x = 0;
      for (let i = 0; i < numBars; i++) {
        if (x >= w) break;
        const idx = Math.floor(i * (bufferLength / numBars));
        const barH = Math.round((dataArray[idx] / 255.0) * h);
        const y = Math.round((h - barH) / 2);
        ctx.fillRect(Math.floor(x), y, barW, Math.max(1, barH));
        x += barW + spacing;
      }
    };
    draw();
  }, []);

  /* ─── Start Recording ─── */
  const startRecording = useCallback(async () => {
    try {
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      let recorder: MediaRecorder;
      try { recorder = new MediaRecorder(stream, { mimeType: "audio/webm" }); }
      catch { recorder = new MediaRecorder(stream); }
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
      };

      recorder.start();
      setPhase("recording");
      setStatusMessage("Gravando consulta...");
      startTimeRef.current = Date.now();
      timerRef.current = window.setInterval(() => {
        setRecordingTime(Date.now() - startTimeRef.current);
      }, 100);

      // Set up audio visualizer
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      analyserRef.current = analyser;
      drawWaveform();

    } catch (err) {
      console.error("Erro ao iniciar gravação:", err);
      setStatusMessage("Falha ao acessar microfone. Verifique as permissões.");
      setPhase("error");
    }
  }, [drawWaveform]);

  /* ─── Stop & Process ─── */
  const stopRecording = useCallback(async () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (animFrameRef.current) { cancelAnimationFrame(animFrameRef.current); animFrameRef.current = null; }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    const duration = formatTime(Date.now() - startTimeRef.current);

    // Wrap stop in promise to wait for data
    await new Promise<void>((resolve) => {
      const origOnStop = recorder.onstop;
      recorder.onstop = (e) => {
        if (origOnStop) (origOnStop as (e: Event) => void)(e);
        resolve();
      };
      recorder.stop();
    });

    if (audioChunksRef.current.length === 0) {
      setStatusMessage("Nenhum áudio gravado.");
      setPhase("idle");
      return;
    }

    const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });

    // ── Phase: Transcribing ──
    setPhase("transcribing");
    setStatusMessage("Transcrevendo áudio...");

    try {
      const transcription = await transcribeAudio(audioBlob);
      setRawTranscription(transcription);

      // ── Phase: Polishing ──
      setPhase("polishing");
      setStatusMessage("Gerando prontuário...");

      const contextStr = buildPatientContextString(patient);
      const prompt = buildGardenPrompt(transcription, contextStr);

      let accumulated = "";
      for await (const chunk of streamPolishedNote(prompt)) {
        accumulated += chunk;
        setPolishedNote(accumulated);
      }

      setPhase("done");
      setStatusMessage("Prontuário gerado com sucesso!");

      // Parse SOAP and call parent callback
      const { subjective, objective, assessment, plan, tags } = parseSoapFromMarkdown(accumulated);

      const today = new Date();
      const dateStr = `${String(today.getDate()).padStart(2, "0")} ${
        ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"][today.getMonth()]
      } ${today.getFullYear()}`;

      onConsultationComplete({
        date: dateStr,
        type: "Presencial",
        duration: duration.replace(/^0/, "") + " min",
        subjective: subjective || accumulated.slice(0, 300),
        objective: objective || "",
        assessment: assessment || "",
        plan: plan || "",
        tags,
        rawTranscription: transcription,
      });

    } catch (err) {
      console.error("Erro no processamento:", err);
      setStatusMessage(`Erro: ${err instanceof Error ? err.message : "Falha no processamento"}`);
      setPhase("error");
    }
  }, [patient, onConsultationComplete]);

  /* ─── Pause/Resume ─── */
  const togglePause = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recorder.state === "recording") {
      recorder.pause();
      setPhase("paused");
      setStatusMessage("Gravação em pausa");
      if (timerRef.current) clearInterval(timerRef.current);
    } else if (recorder.state === "paused") {
      recorder.resume();
      setPhase("recording");
      setStatusMessage("Gravando consulta...");
      timerRef.current = window.setInterval(() => {
        setRecordingTime(Date.now() - startTimeRef.current);
      }, 100);
    }
  }, []);

  if (!isOpen && !isStandalone) return null;

  const isRecordingOrPaused = phase === "recording" || phase === "paused";
  const isProcessing = phase === "transcribing" || phase === "polishing";

  const containerClasses = isStandalone
    ? "flex flex-col h-full min-h-[85vh]"
    : "fixed inset-0 z-50 flex items-center justify-center";

  const containerStyle = isStandalone
    ? undefined
    : { background: "rgba(5,10,15,0.85)", backdropFilter: "blur(12px)" };

  const cardClasses = isStandalone
    ? "glass-card w-full h-full flex flex-col flex-1"
    : "glass-card w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col";

  return (
    <div
      className={containerClasses}
      style={containerStyle}
      onClick={(e) => { if (!isStandalone && e.target === e.currentTarget && !isRecordingOrPaused && !isProcessing) onClose(); }}
    >
      <div
        className={cardClasses}
        style={{ border: "1px solid rgba(255,139,69,0.15)" }}
      >
        {/* ── Header ── */}
        <div className={`flex items-center justify-between ${isStandalone ? "px-10 py-6" : "px-6 py-4"} border-b border-white/5`}>
          <div className="flex items-center gap-4">
            <div className={`${isStandalone ? "w-12 h-12" : "w-9 h-9"} rounded-xl bg-[#FF8B45]/10 border border-[#FF8B45]/20 flex items-center justify-center`}>
              <svg className={`${isStandalone ? "w-6 h-6" : "w-4 h-4"} text-[#FF8B45]`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
              </svg>
            </div>
            <div>
              <h2 className={`${isStandalone ? "text-2xl" : "text-base"} font-semibold text-white font-jakarta`}>Chart Assistant</h2>
              <p className={`${isStandalone ? "text-sm" : "text-[0.65rem]"} text-white/35 font-jakarta`}>Consulta com {patient.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="badge badge-teal text-[0.6rem]">Contexto carregado</span>
            {!isStandalone && (
              <button
                onClick={onClose}
                disabled={isRecordingOrPaused || isProcessing}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/5 transition-all"
                style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: isRecordingOrPaused || isProcessing ? "not-allowed" : "pointer", opacity: isRecordingOrPaused || isProcessing ? 0.3 : 1 }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* ── Content ── */}
        <div className={`flex-1 overflow-y-auto ${isStandalone ? "p-6 md:p-10" : "p-6"} flex flex-col ${isStandalone ? "gap-12" : "gap-6"}`} style={{ scrollbarWidth: "thin" }}>

          {/* Recording Interface */}
          <div className="flex flex-col items-center gap-6">
            {/* Timer */}
            {(isRecordingOrPaused || isProcessing || phase === "done") && (
              <p className={`${isStandalone ? "text-8xl md:text-[8rem]" : "text-3xl"} font-playfair font-light text-white/80 tabular-nums`}>
                {formatTime(recordingTime)}
              </p>
            )}

            {/* Waveform */}
            {isRecordingOrPaused && (
              <canvas
                ref={canvasRef}
                className="w-full rounded-xl"
                style={{ height: "60px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "0.75rem" }}
              />
            )}

            {/* Status */}
            <div className="flex items-center gap-2">
              {phase === "recording" && <div className="w-2 h-2 rounded-full bg-[#e05555] animate-pulse" />}
              {phase === "paused" && <div className="w-2 h-2 rounded-full bg-[#FFC46A]" />}
              {isProcessing && (
                <svg className="w-4 h-4 text-[#5A9B93] animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="31.4 31.4" strokeLinecap="round" />
                </svg>
              )}
              {phase === "done" && <div className="w-2 h-2 rounded-full bg-[#5A9B93]" />}
              <p className="text-sm text-white/50 font-jakarta">{statusMessage}</p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              {phase === "idle" && (
                <button
                  onClick={startRecording}
                  className="btn btn-accent px-6 py-3 gap-2 text-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                  </svg>
                  Iniciar Gravação
                </button>
              )}

              {isRecordingOrPaused && (
                <>
                  <button
                    onClick={stopRecording}
                    className="w-14 h-14 rounded-full flex items-center justify-center transition-all"
                    style={{ background: "rgba(224,85,85,0.15)", border: "2px solid rgba(224,85,85,0.4)" }}
                  >
                    <svg className="w-5 h-5 text-[#e05555]" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="1" />
                    </svg>
                  </button>
                  <button
                    onClick={togglePause}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-all"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                  >
                    {phase === "paused" ? (
                      <svg className="w-4 h-4 text-[#5A9B93]" fill="currentColor" viewBox="0 0 24 24">
                        <polygon points="5 3 19 12 5 21" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-white/60" fill="currentColor" viewBox="0 0 24 24">
                        <rect x="6" y="4" width="4" height="16" rx="1" />
                        <rect x="14" y="4" width="4" height="16" rx="1" />
                      </svg>
                    )}
                  </button>
                </>
              )}

              {phase === "error" && (
                <button onClick={() => { setPhase("idle"); setStatusMessage("Pronto para gravar"); }} className="btn btn-ghost text-sm px-5 py-2">
                  Tentar Novamente
                </button>
              )}

              {phase === "done" && (
                <button onClick={onClose} className="btn btn-accent text-sm px-6 py-2.5 gap-2">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  Salvar e Fechar
                </button>
              )}
            </div>
          </div>

          {/* ── Transcription ── */}
          {rawTranscription && (
            <div className={`glass-card-static ${isStandalone ? "p-6 md:p-8" : "p-5"} rounded-xl`} style={isStandalone ? { background: "rgba(0, 0, 0, 0.5)" } : {}}>
              <p className={`${isStandalone ? "text-base" : "text-xs"} text-white/40 uppercase tracking-widest font-jakarta font-semibold mb-6`}>Transcrição Bruta</p>
              <div className={`${isStandalone ? "px-4" : ""}`}>
                <p className={`${isStandalone ? "text-xl md:text-2xl" : "text-sm"} text-white/60 font-jakarta leading-relaxed whitespace-pre-wrap ${isStandalone ? "max-h-[50vh]" : "max-h-60"} overflow-y-auto`} style={{ scrollbarWidth: "thin" }}>
                  {rawTranscription}
                </p>
              </div>
            </div>
          )}

          {/* ── Polished Note ── */}
          {polishedNote && (
            <div className={`glass-card ${isStandalone ? "p-6 md:p-10" : "p-5"} rounded-xl`} style={isStandalone ? { borderColor: "rgba(90,155,147,0.15)", background: "rgba(0, 0, 0, 0.5)" } : { borderColor: "rgba(90,155,147,0.15)" }}>
              <div className="flex items-center justify-between mb-8">
                <p className={`${isStandalone ? "text-base" : "text-xs"} text-white/40 uppercase tracking-widest font-jakarta font-semibold`}>Prontuário Gerado</p>
                {phase === "polishing" && (
                  <span className={`${isStandalone ? "text-sm" : "text-[0.6rem]"} text-[#5A9B93] font-jakarta animate-pulse`}>Processando...</span>
                )}
              </div>
              <div className={`${isStandalone ? "px-6" : ""}`}>
                <div
                  className={`${isStandalone ? "text-xl md:text-[1.35rem] leading-[2.2] max-h-[70vh]" : "text-sm max-h-60 leading-relaxed"} text-white/70 font-jakarta overflow-y-auto prose-garden`}
                  style={{ scrollbarWidth: "thin" }}
                  dangerouslySetInnerHTML={{ __html: polishedNote.replace(/\n/g, "<br/>") }}
                />
              </div>
            </div>
          )}
        </div>

        {/* ── Footer: Context Info ── */}
        <div className="px-6 py-3 border-t border-white/5 flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#5A9B93]" />
            <span className="text-[0.6rem] text-white/30 font-jakarta">{patient.conditions.length} condições</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#FFC46A]" />
            <span className="text-[0.6rem] text-white/30 font-jakarta">{patient.labResults.length} exames</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#FF8B45]" />
            <span className="text-[0.6rem] text-white/30 font-jakarta">{patient.prescriptions.length} prescrições</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-white/30" />
            <span className="text-[0.6rem] text-white/30 font-jakarta">{patient.consultations.length} consultas anteriores</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   PROMPT — Medicina Preventiva & Integrativa
   (adaptado do Chart Assistant oncológico)
   ═══════════════════════════════════════════ */

function buildGardenPrompt(transcription: string, patientContext: string): string {
  return `
Você é um escriba médico especialista em MEDICINA PREVENTIVA, INTEGRATIVA E DE PRECISÃO. Sua tarefa é transformar a transcrição bruta de áudio de uma consulta médica em um prontuário clínico estruturado.
A consulta será ditada em português do Brasil. O prontuário resultante deve ser escrito em português do Brasil, utilizando linguagem técnica formal.

### CONTEXTO PRÉVIO DO PACIENTE:
Este é o histórico já conhecido do paciente. Use esses dados para contextualizar a consulta atual, sem repetir informações já bem documentadas:
"""
${patientContext}
"""

Formate o prontuário de forma clara usando Markdown, seguindo esta estrutura. Omita seções sem informação na transcrição:

# Evolução Clínica — Consulta de Acompanhamento

## 1. Intervalo desde Última Consulta (Subjetivo)
* **Queixas atuais:** (Sintomas relatados, mudanças percebidas)
* **Adesão ao protocolo:** (Suplementação, exercício, sono, alimentação)
* **Qualidade de vida:** (Energia, humor, cognição, libido — o que for mencionado)

## 2. Dados Objetivos
* **Sinais vitais:** (Peso, PA, FC — se mencionados)
* **Exame físico direcionado:** (Achados relevantes)
* **Exames complementares:** (Laboratoriais, imagem — se disponíveis)
* **Dados de wearable:** (Sono, HRV, readiness — se mencionados)

## 3. Avaliação
* **Evolução do quadro:** (Comparar com última consulta — melhorou, estável, piorou)
* **Biomarcadores-chave:** (Destacar alterações relevantes com valores)
* **Health Score estimado:** (Se possível estimar tendência)

## 4. Plano Terapêutico
* **Ajustes de prescrição:** (Novas ou modificadas — nome, dose, posologia)
* **Protocolo de estilo de vida:** (Exercício, sono, nutrição, estresse)
* **Exames solicitados:** (Para próximo retorno)
* **Próximo retorno:** (Data ou intervalo sugerido)

**DIRETRIZES DE QUALIDADE:**
1. **Foco na Evolução:** Não repita toda a história pregressa. Foque no "delta" — o que mudou desde a última consulta.
2. **Precisão terminológica:** Use termos técnicos em português do Brasil (ex: "resistência insulínica" e não "problema com açúcar").
3. **Medicina de Precisão:** Quando possível, correlacione biomarcadores com sintomas e condutas (ex: "TSH normalizado → melhora da fadiga").
4. **Omissão inteligente:** Se uma seção não tem informações na transcrição, omita-a completamente.
5. **Integração com contexto:** Referencie dados anteriores quando relevante para a evolução (ex: "HOMA-IR de 4.2 na última consulta, hoje...").

Transcrição Bruta:
"""
${transcription}
"""

Prontuário Médico de Evolução (Markdown, em Português do Brasil):
`;
}
