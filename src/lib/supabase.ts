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

/**
 * Cliente de servidor que declara QUEM está agindo.
 *
 * O service_role não tem auth.uid(), então o gatilho de auditoria do
 * prontuário não teria como saber o ator. O id vai no cabeçalho
 * `x-ator-id`, que o PostgREST expõe ao Postgres em
 * current_setting('request.headers') — ver core.ator_do_pedido()
 * na migração 0010.
 *
 * Use este cliente em TODA leitura e escrita de clinical.*.
 */
export function serverDbComoAtor(userId: string) {
  if (!URL || !SECRET) {
    throw new Error(
      "Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente."
    );
  }
  return createClient(URL, SECRET, {
    auth: { persistSession: false },
    global: { headers: { "x-ator-id": userId } },
  });
}

/** Cliente público. Sujeito à RLS. */
export function publicDb() {
  return createClient(URL, ANON, { auth: { persistSession: false } });
}

/** O agendamento sobreposto é rejeitado pela restrição de exclusão do banco. */
export const CONFLITO_DE_HORARIO = "23P01";
