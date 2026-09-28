import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { recusarSeNaoMedico } from "@/lib/auth";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  // Guarda antes de qualquer leitura do corpo: a chave do Gemini nao
  // sai do servidor, mas quem chama sem sessao gastaria a cota.
  const recusa = await recusarSeNaoMedico();
  if (recusa) return recusa;

  const { action, model, contents } = await req.json();

  if (!action || !model || !contents) {
    return NextResponse.json(
      { error: "Missing required fields: action, model, contents" },
      { status: 400 }
    );
  }

  try {
    if (action === "generate") {
      const result = await genAI.models.generateContent({ model, contents });
      return NextResponse.json({ text: result.text });
    }

    if (action === "stream") {
      const response = await genAI.models.generateContentStream({
        model,
        contents,
      });

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of response) {
              if (chunk.text) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ text: chunk.text })}\n\n`
                  )
                );
              }
            }
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          } catch (err) {
            const msg =
              err instanceof Error ? err.message : "Stream error";
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ error: msg })}\n\n`
              )
            );
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    return NextResponse.json(
      { error: `Unknown action: ${action}` },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    console.error("Gemini API error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
