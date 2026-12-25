import type { AgeBand } from '@sistemazero/core/age-bands'
import { type ModuleAnimation, moduleAnimation } from '@sistemazero/core/course/module-animation'
import { desde } from '@sistemazero/member-shell/components/kids'
import type { StudyCourseDetailView } from './types'
import { XP_SOURCE_VALUES } from './xp-sources'

/** `depois` já abre, só não é a de agora; `trancada` espera a anterior. */
export type EstadoDaAula = 'feita' | 'agora' | 'depois' | 'trancada'

export interface AulaDoCurso {
  readonly id: string
  /** A posição no curso inteiro, a partir de 1. */
  readonly numero: number
  readonly titulo: string
  readonly minutos: number | null
  readonly estado: EstadoDaAula
  /** O nome da aula de antes, para dizer qual abre esta. */
  readonly anterior: string | null
}

export interface ModuloDoCurso {
  readonly id: string
  readonly numero: number
  readonly titulo: string
  readonly resumo: string | null
  readonly animacao: ModuleAnimation | null
  readonly feitas: number
  readonly aulas: readonly AulaDoCurso[]
  /** O que tem a aula de agora: é o que fica aberto. */
  readonly deAgora: boolean
}

/** Os módulos com aula publicada, na ordem, com o estado de cada aula. Só apresenta: a trava é do servidor. */
export function modulosDoCurso(
  course: Pick<StudyCourseDetailView, 'modules' | 'continueLessonId'>,
): ModuloDoCurso[] {
  const modulos = course.modules.filter((modulo) => modulo.lessons.length > 0)
  const todas = modulos.flatMap((modulo) => modulo.lessons)
  const abertas = todas.filter((aula) => !aula.completed && !aula.locked)
  const agora = abertas.find((aula) => aula.id === course.continueLessonId) ?? abertas[0]
  let numero = 0
  return modulos.map((modulo, i) => {
    const aulas = modulo.lessons.map((aula): AulaDoCurso => {
      const anterior = todas[numero - 1]?.title ?? null
      numero += 1
      return {
        id: aula.id,
        numero,
        titulo: aula.title,
        minutos: aula.estimatedMinutes,
        estado: aula.completed
          ? 'feita'
          : aula === agora
            ? 'agora'
            : aula.locked
              ? 'trancada'
              : 'depois',
        anterior,
      }
    })
    return {
      id: modulo.id,
      numero: i + 1,
      titulo: modulo.title,
      resumo: modulo.summary,
      animacao: moduleAnimation(modulo.animation),
      feitas: aulas.filter((aula) => aula.estado === 'feita').length,
      aulas,
      deAgora: aulas.some((aula) => aula.estado === 'agora'),
    }
  })
}

/** A aula fechada e a que a abre: a primeira antes dela que falta e já está aberta. */
export function aulaTrancada(modulos: readonly ModuloDoCurso[], lessonId: string) {
  const aulas = modulos.flatMap((modulo) => modulo.aulas)
  const i = aulas.findIndex((uma) => uma.id === lessonId)
  const antes = aulas
    .slice(0, Math.max(0, i))
    .find((uma) => uma.estado === 'agora' || uma.estado === 'depois')
  return { aula: aulas[i] ?? null, antes: antes ?? null }
}

/** O que o curso dá: o XP das aulas mais o dos baús, as moedas dos baús e o certificado. */
export function premiosDoCurso(course: Pick<StudyCourseDetailView, 'modules' | 'hasCertificate'>) {
  const aulas = course.modules.reduce((total, modulo) => total + modulo.lessons.length, 0)
  const baus = course.modules.flatMap((modulo) => (modulo.chest ? [modulo.chest] : []))
  return {
    xp: aulas * XP_SOURCE_VALUES.aula + baus.reduce((total, bau) => total + bau.xp, 0),
    moedas: baus.reduce((total, bau) => total + bau.coins, 0),
    certificado: course.hasCertificate === true,
  }
}

export const contaDeAulas = (feitas: number, total: number) =>
  `${feitas} de ${total} ${total === 1 ? 'aula' : 'aulas'}`

/**
 * Quantos itens de uma lista comprida aparecem antes do "Ver mais": até `limite`, e sempre até o de
 * agora.
 */
export function quantosAparecem(total: number, limite: number, deAgora: number): number {
  return Math.min(total, Math.max(limite, deAgora + 1))
}

/** O que o curso leva ao Mural, na palavra da pessoa. */
export type OQueVaiAoMural = 'jogo' | 'projeto'

/** Um jogo nos cursos de jogos e um projeto nos outros. Sem a matéria, a palavra da faixa. */
export function oQueVaiAoMural(faixa: AgeBand, areaSlug: string | null): OQueVaiAoMural {
  if (areaSlug) return areaSlug === 'criacao-de-jogos' ? 'jogo' : 'projeto'
  return desde(faixa, 'arquiteto') ? 'projeto' : 'jogo'
}
