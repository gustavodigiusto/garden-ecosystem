import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * Cliente de servidor. Ignora RLS — toda validação é responsabilidade
 * de quem chama. NUNCA importar isto de um componente com 'use client'.
 */
export function serverDb() {
  if (!URL || !SECRET) {
    throw new Error(
      "Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente."
    );
  }
  return createClient(URL, SECRET, { auth: { persistSession: false } });
}

/** Cliente público. Sujeito à RLS. */
export function publicDb() {
  return createClient(URL, ANON, { auth: { persistSession: false } });
}

/** O agendamento sobreposto é rejeitado pela restrição de exclusão do banco. */
export const CONFLITO_DE_HORARIO = "23P01";
