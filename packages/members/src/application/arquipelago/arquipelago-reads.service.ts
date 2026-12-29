import { JOURNEY_LEVEL_SLUGS, type JourneyLevelSlug } from '@sistemazero/core/journey'
import { SERVER_BLOCK_CATALOG } from '@sistemazero/studio/server-catalog'
import type { CourseAudience } from '../../domain/course/course'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import { resolveStudioUnlockBlocks } from '../mappers/views'

/** Posições do jogo (8 ilhas; a última é a Lenda). */
const POSICOES = JOURNEY_LEVEL_SLUGS.length
/** Os blocos do catálogo do Estúdio, sem repetição (a régua aberta do jogo, T9). */
const TODOS_OS_BLOCOS = [...new Set(SERVER_BLOCK_CATALOG.map((b) => b.type))]
/** Versão do currículo de blocos desde que ele não vem mais da política da Jornada (T9). */
const CURRICULO_SEM_JORNADA = 1

export interface JogadorDoJogo {
  /** Posição no jogo, de 1 a `total` (desde o T9, sempre a máxima: tudo aberto). */
  posicao: number
  total: number
  /** Blocos do Estúdio que valem no jogo (desde o T9, o catálogo inteiro). */
  blocos: string[]
  /** Os postos com a linguagem aberta (A3 do Arquipélago); desde o T9, todos. */
  cursosBase: string[]
}

export interface CursoComBlocos {
  courseId: string
  titulo: string
  slug: string
  /** Sem a Jornada (T9), nulo: o contrato do jogo ainda aceita o posto. */
  posto: JourneyLevelSlug | null
  /** Sem a Jornada (T9), nulo. */
  papel: string | null
  blocos: string[]
}

export interface CurriculoDeBlocos {
  versao: number
  cursos: CursoComBlocos[]
  /** O curso-base de cada posto (A3 e A24); sem a Jornada (T9), vazio. */
  cursosBase: { posto: string; courseId: string; titulo: string; slug: string }[]
  /** Rótulo e categoria de cada bloco do catálogo do Estúdio (para mostrar e para conferir ids). */
  catalogo: { type: string; rotulo: string; categoria: string }[]
}

/**
 * Leituras S2S do serviço do jogo (Arquipélago): a régua e os blocos de quem joga e o currículo de
 * blocos (que curso publicado libera qual bloco). Nada aqui escreve.
 *
 * Trilhas por faixa (T9): o jogo não depende mais da Jornada do Criador. Ele é só da equipe e vê
 * tudo aberto: a régua é a posição máxima, com todos os cursos-base (todas as ilhas e linguagens) e
 * todos os blocos do catálogo do Estúdio (nenhum desafio fica preso em "faltam blocos").
 * O currículo de blocos sai dos cursos publicados, sem o lugar na Jornada (`posto` e `papel` nulos,
 * sem cursos-base): o serviço do jogo confere a autoria pelo repertório planejado dele.
 */
export class ArquipelagoReadsService {
  constructor(
    private readonly deps: {
      courses: Pick<CourseRepository, 'listPublishedCourses'>
    },
  ) {}

  async jogador(_input: {
    userId: string
    accountId: string
    audience: CourseAudience
  }): Promise<JogadorDoJogo> {
    return {
      posicao: POSICOES,
      total: POSICOES,
      blocos: TODOS_OS_BLOCOS,
      cursosBase: [...JOURNEY_LEVEL_SLUGS],
    }
  }

  async curriculoDeBlocos(audience: CourseAudience): Promise<CurriculoDeBlocos> {
    const cursos = await this.deps.courses.listPublishedCourses(audience)
    const comBlocos: CursoComBlocos[] = []
    for (const curso of cursos) {
      // Oficinas ao vivo não se divulgam fora delas: "Aprenda isso em" mostra só cursos gravados.
      if (curso.modality !== 'recorded') continue
      const blocos = resolveStudioUnlockBlocks(curso)
      if (blocos.length === 0) continue
      comBlocos.push({
        courseId: curso.id,
        titulo: curso.title,
        slug: curso.slug,
        posto: null,
        papel: null,
        blocos,
      })
    }
    return {
      versao: CURRICULO_SEM_JORNADA,
      cursos: comBlocos,
      cursosBase: [],
      catalogo: SERVER_BLOCK_CATALOG.map((b) => ({
        type: b.type,
        rotulo: b.label,
        categoria: b.category,
      })),
    }
  }
}
