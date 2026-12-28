/**
 * As atividades das paradas 26 a 39 das três bibliotecas de Matemática do Construtor (o conteúdo do 4º
 * e do 5º ano que os 25 primeiros jogos, em roteiro, não cobriam). Privado: leva as soluções. Só o
 * gerador de docs, os testes e a prévia local importam este arquivo.
 */
import type { FaiscaCatalogActivity } from './catalog'
import { AREAS_DO_CONSTRUTOR, equipeDoConstrutor } from './catalog-construtor-ano'
import { CONSTRUTOR_ANO_AVANCADO_ACTIVITIES } from './catalog-construtor-ano-avancado'
import { CONSTRUTOR_ANO_BASICO_ACTIVITIES } from './catalog-construtor-ano-basico'
import { CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES } from './catalog-construtor-ano-intermediario'
import type { NivelDoConstrutor } from './construtor-biblioteca'
import { faiscaActivityEntry, type Level } from './manifests'

const PERFIL: NonNullable<Level['perfil']> = {
  id: 'construtor',
  levels: { from: 4, to: 5 },
  suggestedAges: { from: 9, to: 10 },
  gradeRange: { from: 4, to: 5 },
  areas: AREAS_DO_CONSTRUTOR,
}
const APOIO =
  'Voz do Zappy, frases curtas, o plano da rodada à vista, teclado de números na tela, recado para cada engano e toque no lugar do arraste.'
const mesmoAssunto = (jogos: readonly FaiscaCatalogActivity[], numero: number) =>
  jogos.find((jogo) => jogo.number === numero)?.title ?? ''

const NIVEIS: Readonly<
  Record<NivelDoConstrutor, Readonly<{ level: Level; jogos: readonly FaiscaCatalogActivity[] }>>
> = {
  basico: {
    jogos: CONSTRUTOR_ANO_BASICO_ACTIVITIES,
    level: {
      perfil: PERFIL,
      difficulty: 'basic',
      team: equipeDoConstrutor('basico', CONSTRUTOR_ANO_BASICO_ACTIVITIES),
      rationale:
        'Uma ideia por jogo: a criança mexe no quadro, registra o número e responde. As rodadas 1 e 2 exploram, e a 3 é o desafio, com uma pergunta a mais no jeito das olimpíadas.',
      prerequisites: () => ['Nenhum: a primeira rodada apresenta a ideia com o quadro.'],
      supports: APOIO,
    },
  },
  intermediario: {
    jogos: CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES,
    level: {
      perfil: PERFIL,
      difficulty: 'intermediate',
      team: equipeDoConstrutor('intermediario', CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES),
      rationale:
        'O mesmo assunto do Básico com um passo a mais: duas contas, dois registros ou uma comparação depois do quadro. A rodada 3 é o desafio, no jeito das olimpíadas.',
      prerequisites: (jogo) => [
        `O jogo do Básico do mesmo assunto: “${mesmoAssunto(CONSTRUTOR_ANO_BASICO_ACTIVITIES, jogo.number)}”.`,
      ],
      supports: APOIO,
    },
  },
  avancado: {
    jogos: CONSTRUTOR_ANO_AVANCADO_ACTIVITIES,
    level: {
      perfil: PERFIL,
      difficulty: 'advanced',
      team: equipeDoConstrutor('avancado', CONSTRUTOR_ANO_AVANCADO_ACTIVITIES),
      rationale:
        'O assunto no jeito das provas: voltar atrás, estimar antes de calcular, comparar casos parecidos e usar a descoberta num caso novo. A rodada 3 pede mais de um passo.',
      prerequisites: (jogo) => [
        `O jogo do Intermediário do mesmo assunto: “${mesmoAssunto(CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES, jogo.number)}”.`,
      ],
      supports: APOIO,
    },
  },
}

/** As 14 atividades novas de um nível, prontas para a biblioteca. */
export const atividadesDoAnoDoConstrutor = (nivel: NivelDoConstrutor) =>
  NIVEIS[nivel].jogos.map((jogo) => faiscaActivityEntry(jogo, NIVEIS[nivel].level))
