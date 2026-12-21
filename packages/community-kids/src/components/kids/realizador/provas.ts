import type { RealizadorTrack } from '@sistemazero/core/activity-learning/realizador-placement'

/**
 * As provas do Simulado do Realizador num mapa único: o percurso (a sondagem leva a ele), a questão
 * aberta da intermediária ("Depois: A questão aberta" no resultado) e as outras olímpicas. Cada
 * prova é uma biblioteca de uma atividade só (`gerar-simulados-realizador.ts`, `composicao.json`).
 *
 * A biblioteca é achada no catálogo da pessoa como o "Treinar" acha o jogo. O catálogo da pessoa
 * (`/api/bibliotecas`) não traz o slug, só o título: o `slug` fica aqui como a chave do cadastro e
 * a busca usa o `titulo` da biblioteca que o gerador escreve junto com ele. Sem a biblioteca no
 * catálogo, a sondagem leva à trilha (`DESTINO_SEM_A_PROVA`) e "A questão aberta" some.
 */
export type ProvaDoRealizador =
  | RealizadorTrack
  | 'aberta'
  | 'olimpica-obmep-3-fase-2'
  | 'olimpica-canguru-s'

export const PROVAS_DO_REALIZADOR: Readonly<
  Record<ProvaDoRealizador, Readonly<{ slug: string; titulo: string }>>
> = {
  base: {
    slug: 'avaliacao-realizador-base',
    titulo: 'Avaliação reservada · Prova de base · Realizador',
  },
  intermediaria: {
    slug: 'avaliacao-realizador-intermediaria',
    titulo: 'Avaliação reservada · Prova intermediária · Realizador',
  },
  aberta: {
    slug: 'avaliacao-realizador-aberta',
    titulo: 'Avaliação reservada · Prova intermediária · questão aberta · Realizador',
  },
  // A olímpica começa pela 1ª fase da OBMEP 3.
  olimpica: {
    slug: 'avaliacao-obmep-3-fase-1-realizador',
    titulo: 'Avaliação reservada · OBMEP 3 · 1ª fase · Realizador',
  },
  'olimpica-obmep-3-fase-2': {
    slug: 'avaliacao-obmep-3-fase-2-realizador',
    titulo: 'Avaliação reservada · OBMEP 3 · 2ª fase · Realizador',
  },
  'olimpica-canguru-s': {
    slug: 'avaliacao-canguru-s-realizador',
    titulo: 'Avaliação reservada · Canguru S · 3º ano · Realizador',
  },
}

/** Sem a biblioteca da prova: a lista da trilha. */
export const DESTINO_SEM_A_PROVA = '/trilhas'

/** A página da sondagem (o link "Não sabe por onde começar?" da ficha das provas). */
export const SONDAGEM_DO_REALIZADOR = '/simulados/realizador'

/** A prova é a intermediária (só ela tem a questão aberta depois)? Pelo título da prova. */
export function ehProvaIntermediaria(titulo: string): boolean {
  return /intermedi[aá]ria/i.test(titulo) && !/quest[aã]o aberta/i.test(titulo)
}
