import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { recusarSeNaoMedico } from "@/lib/auth";

const MODEL_NAME = "gemini-2.5-flash";

export async function POST(req: NextRequest) {
  // Guarda antes de ler o audio: sem isto, qualquer pessoa manda
  // arquivo arbitrario para transcrever com a chave do projeto.
  const recusa = await recusarSeNaoMedico();
  if (recusa) return recusa;

  try {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

    const audioBuffer = Buffer.from(await req.arrayBuffer());
    const mimeType = req.headers.get("content-type") || "audio/webm";
    const promptStr = req.headers.get("x-prompt");
    const prompt = promptStr
      ? decodeURIComponent(promptStr)
      : "Transcreva este áudio de uma consulta médica em português do Brasil, prestando especial atenção à correta transcrição de termos médicos técnicos, científicos, nomes de medicamentos e dosagens. **Se uma palavra ou trecho for inaudível ou incerto, não invente. Em vez disso, marque-o claramente com `[inaudível]` ou `[termo não claro]`.**";

    const base64Audio = audioBuffer.toString("base64");

    const result = await genAI.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: base64Audio, mimeType } },
            { text: prompt },
          ],
        },
      ],
    });

    return NextResponse.json({ text: result.text });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    console.error("Transcription error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
