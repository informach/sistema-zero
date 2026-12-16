import {
  AGE_BANDS,
  type AgeBand,
  ageBandForBirthDate,
  ageBandIndex,
  birthdayForAge,
  type LearnerAgeBandView,
  nextAgeBand,
} from '@sistemazero/core/age-bands'
import { type BandNames, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'

/**
 * A faixa na página da criança (Mesa da família, lote 3; pranchas CriancaSemana e CriancaPerfil),
 * pura: as três faixas vizinhas (a de antes, a de agora e a próxima) e quando a próxima chega.
 */

export interface FaixaVizinha {
  band: AgeBand
  atual: boolean
}

/**
 * Três faixas em volta da de agora, como a prancha mostra ("Construtor · Inventor · Arquiteto").
 * Na primeira faixa, a de agora e as duas seguintes; na última, as duas de antes e a de agora.
 * Só as faixas das crianças: o Realizador (adulto) não entra.
 */
export function faixasVizinhas(band: AgeBand, faixas: readonly AgeBand[] = FAIXAS_DA_CRIANCA) {
  const index = faixas.indexOf(band)
  if (index < 0) return [{ band, atual: true }]
  const inicio = Math.max(0, Math.min(index - 1, faixas.length - 3))
  return faixas.slice(inicio, inicio + 3).map((item) => ({ band: item, atual: item === band }))
}

/** As faixas das crianças, sem a última (o Realizador, adulto). */
export const FAIXAS_DA_CRIANCA: readonly AgeBand[] = AGE_BANDS.slice(0, -1)

export interface ProximaFaixa {
  band: AgeBand
  /** A idade em que ela chega. */
  idade: number
  /** O dia (`YYYY-MM-DD`), só com a data de nascimento; `null` sem ela. */
  em: string | null
}

/**
 * A próxima faixa pela idade. Só quando a faixa de agora é a da idade (a da turma muda com a
 * turma): sem faixa, com faixa da escola ou já na última faixa de criança, `null`. A data que já
 * passou (o retrato ainda não virou) sai: fica só a idade.
 */
export function proximaFaixa(
  view: Pick<LearnerAgeBandView, 'band' | 'source'>,
  birthDate: string | null,
  today: string,
  names: BandNames = DEFAULT_BAND_NAMES,
): ProximaFaixa | null {
  if (!view.band || view.source === 'class' || view.source === 'class-floor') return null
  const next = nextAgeBand(view.band)
  if (!next || ageBandIndex(next) >= AGE_BANDS.length - 1) return null
  const idade = names.minAge(next)
  const em = birthDate ? birthdayForAge(birthDate, idade) : null
  return { band: next, idade, em: em && em > today ? em : null }
}

const LONGA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "8 de março de 2028" para um dia `YYYY-MM-DD`. */
export function dataPorExtenso(dia: string): string {
  return LONGA.format(new Date(`${dia}T12:00:00Z`))
}

/**
 * A próxima faixa para o cabeçalho, em qualquer aba: pelo retrato da faixa quando a aba o leu
 * (`painel`); sem ele, só quando a faixa de agora é a da idade pela data de nascimento (a da turma
 * não diz quando muda). Sem data e sem retrato, `null`: a frase sai, nada é inventado.
 */
export function proximaFaixaDaCrianca(
  crianca: { band: AgeBand | null; birthDate: string | null },
  painel: Pick<LearnerAgeBandView, 'band' | 'source'> | null,
  today: string,
  names: BandNames = DEFAULT_BAND_NAMES,
): ProximaFaixa | null {
  if (painel) return proximaFaixa(painel, crianca.birthDate, today, names)
  if (!crianca.band || !crianca.birthDate) return null
  if (ageBandForBirthDate(crianca.birthDate, today) !== crianca.band) return null
  return proximaFaixa({ band: crianca.band, source: 'age' }, crianca.birthDate, today, names)
}

/** "Passa para a faixa Construtor aos 9 anos." */
export function fraseDaProximaFaixa(
  proxima: ProximaFaixa,
  names: BandNames = DEFAULT_BAND_NAMES,
): string {
  return `Passa para a faixa ${names.label(proxima.band)} aos ${proxima.idade} anos.`
}
