import {
  type FaiscaGameMechanic,
  type FaiscaPagina,
  faiscaPagina,
} from '@sistemazero/core/activity-games'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { Placa } from '@sistemazero/member-shell/components/kids'
import { LugarDoJogo, type LugarDoPalco } from '@sistemazero/ui/kids/jogo'
import { Trophy } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { faiscaParadaDoJogo } from '@/lib/faisca-biblioteca'
import { lugarDaPratica } from '../bibliotecas/catalogo-praticas'
import { MATERIAS, NOME_DO_NIVEL } from '../bibliotecas/dados'

/**
 * Os jogos das bibliotecas em que cada rodada é uma etapa da atividade: Matemática da Faísca e do
 * Explorador, os jogos do conteúdo do ano do Construtor e Educação financeira da Faísca. Aqui sai o que a tela mostra de cada um: a placa, o
 * lugar do palco, a cor das peças e o texto da parada.
 */

/** Estes têm tela própria (`explorador/vila.tsx`, `construtor/financeira.tsx`). */
const COM_TELA_PROPRIA = new Set<FaiscaGameMechanic>([
  'vila',
  'fin_construtor',
  'fin_inventor',
  'fin_arquiteto',
  'fin_visionario',
  'fin_realizador',
])

/** A mecânica, quando todas as etapas são rodadas de um jogo destas bibliotecas; senão, `null`. */
export function mecanicaDoJogo(content: LearnerActivityContent): FaiscaGameMechanic | null {
  let mecanica: FaiscaGameMechanic | null = null
  for (const { workspace } of content.steps) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game')
      return null
    mecanica ??= workspace.interaction.config.mechanic
  }
  return mecanica && COM_TELA_PROPRIA.has(mecanica) ? null : mecanica
}

/** As peças de dentro do jogo leem estas variáveis: a cor é a da matéria, como na placa. */
const CORES_DAS_PECAS = {
  computacao: {
    '--fg-ilha': 'var(--kz-roxo, #7046be)',
    '--fg-ilha-escura': '#4a288e',
    '--fg-ilha-clara': '#efeaff',
    '--fg-ilha-linha': '#cfc0ff',
  },
  matematica: {
    '--fg-ilha': '#1b5cf3',
    '--fg-ilha-escura': '#1343b8',
    '--fg-ilha-clara': '#dbe6ff',
    '--fg-ilha-linha': '#a9cdf0',
  },
  financas: {
    '--fg-ilha': '#0b7a54',
    '--fg-ilha-escura': '#005639',
    '--fg-ilha-clara': '#e9eef5',
    '--fg-ilha-linha': '#9fd8b8',
  },
} as const

export type JogoNaTrilha = Readonly<{
  /** A parada, quando o jogo está numa trilha; dela vêm o "O que se aprende" e o jogo para rever. */
  parada: ReturnType<typeof faiscaParadaDoJogo>
  /** A fala da abertura, o nome das rodadas e o texto do adulto. */
  pagina: FaiscaPagina | null
  nome: string
  /** O desafio final da trilha da Faísca: histórias numeradas, sem mapa e sem próxima parada. */
  desafio: boolean
  /** O desafio que fecha a trilha, com ou sem histórias: o fim é a festa do desafio. */
  final: boolean
  placa: ReactNode
  lugar?: LugarDoPalco
  /** De quem é a biblioteca do jogo; fora de trilha, a Faísca. */
  faixa: AgeBand
  cores: CSSProperties
}>

/** O nome curto: a matéria já está na placa e no mapa. */
export const nomeDoJogo = (titulo: string) =>
  activityLearnerTitle(titulo).replace(/ · Moedinhas e planos$/, '')

const LUGAR_DA_FAIXA: Partial<Record<AgeBand, LugarDoPalco>> = {
  explorador: 'atelie',
  construtor: 'praca',
}

const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
const MATERIA_DA_MISSAO = ['computacao', 'matematica', 'financas'] as const

const DESAFIO_FINAL = /^Desafio (final|das pequenas escolhas)\b/

export function jogoNaTrilha(
  titulo: string,
  mecanica: FaiscaGameMechanic,
  content?: LearnerActivityContent,
): JogoNaTrilha {
  const workspace = content?.steps[0]?.workspace
  const config =
    workspace?.kind === 'interactive' && workspace.interaction.kind === 'faisca_game'
      ? workspace.interaction.config
      : null
  // As missões do computador das atividades dizem a matéria, o nível e a faixa delas.
  const missao = config?.mechanic === 'simulador' ? config : null
  const lugarDaMissao = missao?.id.match(/^lab-([012])-([012])-/)
  // Digitação e Oficina de Ideias têm mapa próprio: o lugar vem do catálogo delas.
  const pratica = mecanica === 'simulador' ? lugarDaPratica(titulo) : null
  const parada = faiscaParadaDoJogo(titulo, mecanica)
  // O desafio da Digitação e o da Oficina têm as rodadas de sempre, na mesma tela.
  const desafio = !pratica && !parada && DESAFIO_FINAL.test(titulo)
  const final = desafio || pratica?.numero === null
  const nome = nomeDoJogo(titulo)
  const nivel =
    pratica?.nivel ?? parada?.trail.level ?? NIVEIS[Number(lugarDaMissao?.[2] ?? 0)] ?? 'basico'
  const materia =
    pratica?.materia ??
    MATERIA_DA_MISSAO[Number(lugarDaMissao?.[1])] ??
    (nivel.startsWith('financas-') ? 'financas' : 'matematica')
  const { nome: nomeDaMateria, cor } = MATERIAS[materia]
  // Nos dois últimos níveis de Finanças da Faísca, cada parada do mapa tem dois jogos.
  const emPares = nivel === 'financas-intermediario' || nivel === 'financas-avancado'
  const numero = pratica
    ? pratica.numero
    : parada && Math.ceil(parada.stop.number / (emPares ? 2 : 1))
  const faixa = pratica?.faixa ?? parada?.trail.perfil ?? missao?.band ?? 'faisca'
  return {
    faixa,
    parada,
    pagina: parada && faiscaPagina(parada.trail.level, parada.stop.number, parada.trail.perfil),
    nome,
    desafio,
    final,
    // Na Faísca a placa tem o número da parada; nas outras faixas, a matéria e o nível.
    placa: desafio ? (
      <Placa nome="Desafio final" cor="noite" icone={Trophy} />
    ) : faixa !== 'faisca' ? (
      <Placa
        nome={nome}
        cor={cor}
        lugar={
          <LugarDoJogo
            materia={nomeDaMateria}
            faixa={AGE_BAND_DEFINITIONS[faixa].defaultName}
            nivel={
              final
                ? 'Desafio final'
                : NOME_DO_NIVEL[nivel.replace('financas-', '') as keyof typeof NOME_DO_NIVEL]
            }
          />
        }
      />
    ) : (
      <Placa nome={nome} cor={cor} numero={numero} icone={final ? Trophy : undefined} />
    ),
    lugar: LUGAR_DA_FAIXA[faixa],
    // As práticas do computador têm as cores do próprio programa.
    cores: pratica
      ? {}
      : (CORES_DAS_PECAS[materia as keyof typeof CORES_DAS_PECAS] as CSSProperties),
  }
}

/** Dá a cor às peças sem entrar no desenho da tela. */
export function ComAsCores({ cores, children }: { cores: CSSProperties; children: ReactNode }) {
  return (
    <div className="contents" style={cores}>
      {children}
    </div>
  )
}
