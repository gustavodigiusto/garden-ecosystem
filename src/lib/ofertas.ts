import dados from "../../data/ofertas.json";

export type Oferta = {
  id: string;
  tier: string;
  nome: string;
  preco: number;
  duracaoMin: number;
  destaque: boolean;
  inclui: string[];
  naoInclui: string[];
};

export const OFERTAS = dados.ofertas as Oferta[];
export const MEDICO = dados.medico;
export const EXIBIR_PRECO = dados.exibirPreco;

export function acharOferta(id: string): Oferta | undefined {
  return OFERTAS.find((o) => o.id === id);
}

export function precoEmReais(centavosOuReais: number): string {
  return centavosOuReais.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  });
}

export type Modalidade = "online" | "presencial";

/** Fuso fixo da operação. O Brasil não tem horário de verão desde 2019. */
export const FUSO = "America/Sao_Paulo";

export function horaLocal(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: FUSO,
  });
}

export function dataLocal(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: FUSO,
  });
}
