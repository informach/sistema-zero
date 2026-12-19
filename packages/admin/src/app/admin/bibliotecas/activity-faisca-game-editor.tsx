'use client'

import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  EXPLORADOR_MECHANIC_LABELS,
  FAISCA_CARD_LETTERS,
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameConfig,
  type FaiscaGameMechanic,
  type FaiscaGameSolution,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import {
  arquitetoAdvancedCatalogue,
  arquitetoCatalogue,
  arquitetoIntermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-arquiteto'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import {
  advancedCatalogue,
  constructorCatalogue,
  intermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-construtor'
import { DECISOES_FINANCEIRAS } from '@sistemazero/core/activity-games/catalog-decisoes'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-intermediario'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-financas'
import {
  inventorAdvancedCatalogue,
  inventorCatalogue,
  inventorIntermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-inventor'
import { PLANOS_FINANCEIROS } from '@sistemazero/core/activity-games/catalog-planejamento'
import {
  realizadorCatalogue,
  realizadorIntermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-realizador'
import {
  VILA_JOGOS,
  VILA_JOGOS_AVANCADO,
  VILA_JOGOS_INTERMEDIARIO,
} from '@sistemazero/core/activity-games/catalog-vila'
import {
  visionarioAdvancedCatalogue,
  visionarioCatalogue,
  visionarioIntermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-visionario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import {
  ACTIVITY_INTERACTION_VERSION,
  type ActivityInteractionDefinition,
} from '@sistemazero/core/activity-interactions'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { Button } from '@sistemazero/ui/button'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  BalancaExtras,
  BarquinhoExtras,
  CaminhoExtras,
  CardEditor,
  CasasFields,
  ColarExtras,
  CombinacoesFields,
  type ConfigOf,
  CubosExtras,
  EspelhoFields,
  IntField,
  MedirExtras,
  MontagemExtras,
  NEW_MECHANIC_TEMPLATES,
  NinhosExtras,
  RodaFields,
  type SolutionOf,
  SorteioExtras,
  without,
} from './activity-faisca-game-intermediario'

type GameDefinition = Extract<ActivityInteractionDefinition, { kind: 'faisca_game' }>
type Props = {
  id: string
  value: GameDefinition
  disabled: boolean
  onChange: (value: GameDefinition) => void
}

const MECHANIC_LABELS: Readonly<Record<FaiscaGameMechanic, string>> = {
  ninhos: 'Ninhos (ligar um a um)',
  barquinho: 'Barquinho (entram e saem)',
  balanca: 'Balança (deixar igual)',
  colar: 'Colar (padrão que se repete)',
  encaixe: 'Encaixe (girar a peça)',
  caminho: 'Caminho (setas até a casa)',
  montagem: 'Montagem (cobrir a figura)',
  medir: 'Medir (alinhar e comparar)',
  sequencia: 'Sequência (ordem no tempo)',
  pistas: 'Pistas (eliminar)',
  sorteio: 'Sorteio (chance)',
  desenho: 'Desenho (mostrar o raciocínio)',
  cubos3d: 'Cubos em 3D (contar o escondido)',
  espelho: 'Espelho (simetria e papel dobrado)',
  roda: 'Roda dos dias (andar no calendário)',
  casas: 'Casas e fila (lógica com pistas)',
  combinacoes: 'Combinações (todas as fotos, sem repetir)',
  filas: 'Duas filas (ligar pares)',
  malha: 'Figura que cresce (pintar a malha)',
  molduras: 'Molduras (achar todos os quadrados)',
  dominos: 'Dominós (cobrir ou mostrar que não dá)',
  regua: 'Régua quebrada (contar os pulinhos)',
  contorno: 'Contorno (a volta da formiga)',
  noites: 'Faixa dos dias (noites e dias vizinhos)',
  tocaaqui: 'Toca-aqui (cada um com cada outro)',
  fotos: 'Fotos em fila (todas as ordens)',
  moldes: 'Moldes do cubo (dobrar e marcar)',
  ...EXPLORADOR_MECHANIC_LABELS,
  mercado: 'Mercadinho (pagar com moedinhas)',
  mochila: 'Mochila (preciso ou quero)',
  cofrinho: 'Cofrinho (guardar para depois)',
  fin_realizador: 'Finanças do Realizador',
  fin_visionario: 'Finanças do Visionário',
  fin_arquiteto: 'Finanças do Arquiteto',
  fin_inventor: 'Finanças do Inventor',
  fin_construtor: 'Finanças do Construtor',
  vila: 'Vila das Moedas',
  decisoes: 'Moedinhas e planos',
  planejamento: 'Moedinhas e escolhas',
  potes: 'Potes (cada moedinha num lugar)',
}
const QUESTION_LABELS = {
  nos_ninhos: 'Quantos passarinhos ficam nos ninhos?',
  sem_ninho: 'Quantos passarinhos ficam sem ninho?',
  ninhos_faltam: 'Quantos ninhos faltam?',
  alimentar: 'Dar a cada um o que cabe (sem cartas: a criança arrasta)',
  faltam: 'Quantos faltam para encher?',
  total: 'Quantos cabem ao todo?',
} as const
const NEW_MECHANICS = ['espelho', 'roda', 'casas', 'combinacoes'] as const

const ROUNDS = FAISCA_BASICO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)

/** As rodadas da Educação financeira (chave `ef-jogo-rodada`): moedinhas, preços e escolhas. */

const REALIZADOR_GAMES = [...realizadorCatalogue, ...realizadorIntermediateCatalogue]
const REALIZADOR_ROUNDS = REALIZADOR_GAMES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: 'realizador-fin-' + (round.config.tier ? 'mid-' : '') + activity.number + '-' + index,
    activity,
    index,
    round,
  })),
)
const VISIONARIO_GAMES = [
  ...visionarioCatalogue,
  ...visionarioIntermediateCatalogue,
  ...visionarioAdvancedCatalogue,
]
const VISIONARIO_ROUNDS = VISIONARIO_GAMES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key:
      'visionario-fin-' +
      (round.config.tier === 'avancado' ? 'adv-' : round.config.tier ? 'mid-' : '') +
      activity.number +
      '-' +
      index,
    activity,
    index,
    round,
  })),
)
const ARQUITETO_GAMES = [
  ...arquitetoCatalogue,
  ...arquitetoIntermediateCatalogue,
  ...arquitetoAdvancedCatalogue,
]
const ARQUITETO_ROUNDS = ARQUITETO_GAMES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key:
      'arquiteto-fin-' + (activity.tier ? activity.tier + '-' : '') + activity.number + '-' + index,
    activity,
    index,
    round,
  })),
)
const INVENTOR_GAMES = [
  ...inventorCatalogue,
  ...inventorIntermediateCatalogue,
  ...inventorAdvancedCatalogue,
]
const INVENTOR_ROUNDS = INVENTOR_GAMES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key:
      (activity.tier ? `inventor-fin-${activity.tier}-` : 'inventor-fin-') +
      activity.number +
      '-' +
      index,
    activity,
    index,
    round,
  })),
)
const FINANCE_CATALOGUE = [...constructorCatalogue, ...intermediateCatalogue, ...advancedCatalogue]
const CONSTRUCTOR_ROUNDS = FINANCE_CATALOGUE.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key:
      'construtor-fin-' +
      (round.config.tier ? round.config.tier + '-' : '') +
      activity.number +
      '-' +
      index,
    activity,
    index,
    round,
  })),
)
const VILA_CATALOGUE = [...VILA_JOGOS, ...VILA_JOGOS_INTERMEDIARIO, ...VILA_JOGOS_AVANCADO]
const VILA_ROUNDS = VILA_CATALOGUE.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: 'vila-' + (round.config.tier ?? 'basico') + '-' + activity.number + '-' + index,
    activity,
    index,
    round,
  })),
)
const MONEY_ROUNDS = [
  ...FAISCA_FINANCAS_BASICO_ACTIVITIES,
  ...PLANOS_FINANCEIROS,
  ...DECISOES_FINANCEIRAS,
].flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `ef-${round.config.mechanic === 'decisoes' ? 'avancado-' : 'key' in activity ? 'intermediario-' : ''}${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)
/** As rodadas do Avançado: a mesma autoria parte delas (chave `av-jogo-rodada`). */
const ADVANCED_ROUNDS = FAISCA_AVANCADO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `av-${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)

/** As rodadas do Explorador Básico (chave `ex-jogo-rodada`), lidas do catálogo. */
const EXPLORER_ROUNDS = EXPLORADOR_BASICO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `ex-${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)

/** As rodadas do Explorador Intermediário (chave `exi-jogo-rodada`), lidas do catálogo. */
const EXPLORER_INTERMEDIATE_ROUNDS = EXPLORADOR_INTERMEDIARIO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `exi-${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)
const EXPLORER_ADVANCED_ROUNDS = EXPLORADOR_AVANCADO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((round, index) => ({
    key: `exa-${activity.number}-${index + 1}`,
    activity,
    index,
    round,
  })),
)

/**
 * As brincadeiras do Avançado com desenho próprio (malhas, figuras, moldes) e os modos novos das
 * brincadeiras antigas (criar, achar todos, o mínimo, a placa do Zappy). Os campos delas vêm da
 * rodada pronta; aqui só o cartão muda, para não desmontar o que o avaliador confere.
 */
const ADVANCED_MECHANICS: readonly FaiscaGameMechanic[] = [
  'filas',
  'malha',
  'molduras',
  'dominos',
  'regua',
  'contorno',
  'noites',
  'tocaaqui',
  'fotos',
  'moldes',
  'mercado',
  'mochila',
  'cofrinho',
  'potes',
]
/** As brincadeiras da Educação financeira: rodadas prontas com solução própria. */
const MONEY_MECHANICS: readonly FaiscaGameMechanic[] = [
  'mercado',
  'mochila',
  'cofrinho',
  'potes',
  'fin_construtor',
  'fin_realizador',
  'fin_visionario',
  'fin_arquiteto',
  'fin_inventor',
  'vila',
  'decisoes',
  'planejamento',
]

function usesAdvancedMode(config: FaiscaGameConfig): boolean {
  if (ADVANCED_MECHANICS.includes(config.mechanic)) return true
  switch (config.mechanic) {
    case 'ninhos':
      return config.theme === 'carrinhos' || config.question === 'minimo'
    case 'barquinho':
      return config.theme === 'elevador' || config.goal !== undefined || !config.options
    case 'balanca':
      return config.fruits !== undefined
    case 'colar':
      return config.create !== undefined
    case 'caminho':
      return config.given !== undefined || config.goal !== undefined
    case 'pistas':
      return config.choose !== undefined
    case 'sorteio':
      return config.build !== undefined || config.worst !== undefined
    case 'casas':
      return config.mode === 'cadeiras' || config.goal !== undefined || config.claim !== undefined
    case 'combinacoes':
      return config.theme === 'bandeiras'
    case 'cubos3d':
      return config.view !== undefined || !config.options
    default:
      return false
  }
}

function fromRound(key: string): GameDefinition | null {
  const fresh = NEW_MECHANICS.find((mechanic) => key === `novo-${mechanic}`)
  if (fresh) {
    const model = NEW_MECHANIC_TEMPLATES[fresh]
    return structuredClone({
      version: ACTIVITY_INTERACTION_VERSION,
      kind: 'faisca_game',
      prompt: model.prompt,
      hints: [...model.hints],
      config: model.config,
      solution: model.solution,
    }) as GameDefinition
  }
  const found = [
    ...ROUNDS,
    ...ADVANCED_ROUNDS,
    ...EXPLORER_ROUNDS,
    ...MONEY_ROUNDS,
    ...CONSTRUCTOR_ROUNDS,
    ...REALIZADOR_ROUNDS,
    ...VISIONARIO_ROUNDS,
    ...ARQUITETO_ROUNDS,
    ...INVENTOR_ROUNDS,
    ...VILA_ROUNDS,
    ...EXPLORER_INTERMEDIATE_ROUNDS,
    ...EXPLORER_ADVANCED_ROUNDS,
  ].find((item) => item.key === key)
  if (!found) return null
  return structuredClone({
    version: ACTIVITY_INTERACTION_VERSION,
    kind: 'faisca_game',
    prompt: found.round.prompt,
    hints: [...found.round.hints],
    config: found.round.config,
    solution: found.round.solution,
  }) as GameDefinition
}

/** O ponto de partida do tipo "Jogo (Faísca e Explorador)": a primeira rodada do Básico da Faísca. */
export function createDefaultFaiscaGameInteraction(): GameDefinition {
  const first = fromRound('1-1')
  if (!first) throw new Error('Catálogo da Faísca sem rodadas.')
  return first
}

/**
 * Autoria dos jogos da Faísca (somente equipe). Toda rodada começa de uma rodada pronta do
 * catálogo; as mecânicas de contagem têm os números editáveis aqui. As outras mudam de desenho
 * no catálogo (`core/src/activity-games/catalog.ts`), porque o desenho da rodada depende da
 * geometria. Em todas, "Jogar aqui" confere com o mesmo avaliador do servidor.
 */
export function ActivityFaiscaGameEditor({ id, value, disabled, onChange }: Props) {
  const config = value.config
  const solution = value.solution
  const guide = FAISCA_GAME_MECHANIC_GUIDE[config.mechanic]
  const setConfig = (next: FaiscaGameConfig) => onChange({ ...value, config: next })
  const setSolution = (next: FaiscaGameSolution) => onChange({ ...value, solution: next })
  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-4">
      <Field
        label="Começar de uma rodada pronta"
        htmlFor={`${id}-faisca-round`}
        hint="Preenche o enunciado, as dicas, a brincadeira e a resposta. Depois ajuste o que quiser."
      >
        <Select
          id={`${id}-faisca-round`}
          value=""
          onChange={(event) => {
            const next = fromRound(event.target.value)
            if (next) onChange(next)
          }}
        >
          <option value="">Escolha uma rodada</option>
          {FAISCA_BASICO_ACTIVITIES.map((activity) => (
            <optgroup key={activity.number} label={`${activity.number}. ${activity.title}`}>
              {ROUNDS.filter((item) => item.activity === activity).map((item) => (
                <option key={item.key} value={item.key}>
                  Rodada {item.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {FAISCA_AVANCADO_ACTIVITIES.map((activity) => (
            <optgroup
              key={`av-${activity.number}`}
              label={`Avançado ${activity.number}. ${activity.title}`}
            >
              {ADVANCED_ROUNDS.filter((item) => item.activity === activity).map((item) => (
                <option key={item.key} value={item.key}>
                  Rodada {item.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {EXPLORADOR_BASICO_ACTIVITIES.map((activity) => (
            <optgroup
              key={`ex-${activity.number}`}
              label={`Explorador ${activity.number}. ${activity.title}`}
            >
              {EXPLORER_ROUNDS.filter((item) => item.activity === activity).map((item) => (
                <option key={item.key} value={item.key}>
                  Rodada {item.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {[
            ...FAISCA_FINANCAS_BASICO_ACTIVITIES,
            ...PLANOS_FINANCEIROS,
            ...DECISOES_FINANCEIRAS,
          ].map((activity) => (
            <optgroup
              key={`${activity.rounds[0].config.mechanic}-${activity.slug}`}
              label={`Educação financeira · ${activity.rounds[0].config.mechanic === 'decisoes' ? 'Avançado' : 'key' in activity ? 'Intermediário' : 'Básico'} ${activity.number}. ${activity.title}`}
            >
              {MONEY_ROUNDS.filter((item) => item.activity === activity).map((item) => (
                <option key={item.key} value={item.key}>
                  Rodada {item.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {REALIZADOR_GAMES.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Realizador · ' +
                (game.rounds[0]?.config.tier ? 'Intermediário' : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {REALIZADOR_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {VISIONARIO_GAMES.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Visionário · ' +
                (game.rounds[0]?.config.tier === 'avancado'
                  ? 'Avançado'
                  : game.rounds[0]?.config.tier
                    ? 'Intermediário'
                    : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {VISIONARIO_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {ARQUITETO_GAMES.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Arquiteto · ' +
                (game.tier === 'avancado' ? 'Avançado' : game.tier ? 'Intermediário' : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {ARQUITETO_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {INVENTOR_GAMES.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Inventor · ' +
                (game.tier === 'avancado' ? 'Avançado' : game.tier ? 'Intermediário' : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {INVENTOR_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {FINANCE_CATALOGUE.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Construtor · ' +
                (game.rounds[0]?.config.tier === 'avancado'
                  ? 'Avançado'
                  : game.rounds[0]?.config.tier
                    ? 'Intermediário'
                    : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {CONSTRUCTOR_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {VILA_CATALOGUE.map((game) => (
            <optgroup
              key={game.key}
              label={
                'Educação financeira · Explorador · ' +
                (game.rounds[0]?.config.tier === 'avancado'
                  ? 'Avançado'
                  : game.rounds[0]?.config.tier
                    ? 'Intermediário'
                    : 'Básico') +
                ' · ' +
                game.title
              }
            >
              {VILA_ROUNDS.filter((o) => o.activity === game).map((o) => (
                <option key={o.key} value={o.key}>
                  Rodada {o.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          {EXPLORADOR_INTERMEDIARIO_ACTIVITIES.map((activity) => (
            <optgroup
              key={`exi-${activity.number}`}
              label={`Explorador Intermediário ${activity.number}. ${activity.title}`}
            >
              {EXPLORER_INTERMEDIATE_ROUNDS.filter((item) => item.activity === activity).map(
                (item) => (
                  <option key={item.key} value={item.key}>
                    Rodada {item.index + 1}
                  </option>
                ),
              )}
            </optgroup>
          ))}
          {EXPLORADOR_AVANCADO_ACTIVITIES.map((activity) => (
            <optgroup
              key={`exa-${activity.number}`}
              label={`Explorador Avançado ${activity.number}. ${activity.title}`}
            >
              {EXPLORER_ADVANCED_ROUNDS.filter((item) => item.activity === activity).map((item) => (
                <option key={item.key} value={item.key}>
                  Rodada {item.index + 1}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label="Brincadeiras novas do Intermediário (modelo)">
            {NEW_MECHANICS.map((mechanic) => (
              <option key={mechanic} value={`novo-${mechanic}`}>
                {MECHANIC_LABELS[mechanic]}
              </option>
            ))}
          </optgroup>
        </Select>
      </Field>
      <p className="text-sm text-muted-foreground">
        <strong>{MECHANIC_LABELS[config.mechanic]}</strong> · treina: {guide.skill}.
      </p>

      {isExploradorGame(config) ? (
        <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
          Brincadeira do Explorador: o desenho, os números e as regras vêm da rodada pronta, porque
          o avaliador confere a partir deles. Aqui dá para ajustar o enunciado, as dicas e o cartão
          de desafio. Para mudar o brinquedo, peça à equipe de conteúdo para mudar o catálogo do
          Explorador (`core/src/activity-games/catalog-explorador-m1.ts` a `-m5.ts` no Básico e
          `catalog-explorador-i1.ts` a `-i5.ts` no Intermediário).
        </p>
      ) : MONEY_MECHANICS.includes(config.mechanic) ? (
        <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
          Brincadeira da Educação financeira: as moedinhas, os preços e os potes vêm da rodada
          pronta, porque o avaliador confere a partir deles. Para mudar, peça à equipe de conteúdo
          para mudar o catálogo em{' '}
          <code>
            {config.mechanic === 'fin_realizador'
              ? config.tier
                ? 'core/src/activity-games/realizador-intermediario-cenas.json'
                : 'core/src/activity-games/realizador-cenas.json'
              : config.mechanic === 'fin_visionario'
                ? config.tier
                  ? `core/src/activity-games/visionario-${config.tier}-cenas.json`
                  : 'core/src/activity-games/visionario-cenas.json'
                : config.mechanic === 'fin_arquiteto'
                  ? config.tier
                    ? `core/src/activity-games/arquiteto-${config.tier}-cenas.json`
                    : 'core/src/activity-games/arquiteto-cenas.json'
                  : config.mechanic === 'fin_inventor'
                    ? config.tier
                      ? `core/src/activity-games/inventor-${config.tier}-cenas.json`
                      : 'core/src/activity-games/inventor-cenas.json'
                    : config.mechanic === 'fin_construtor'
                      ? config.tier
                        ? `core/src/activity-games/construtor-${config.tier}-cenas.json`
                        : 'core/src/activity-games/construtor-cenas.json'
                      : config.mechanic === 'vila'
                        ? config.tier
                          ? config.tier === 'avancado'
                            ? 'core/src/activity-games/vila-avancado.json'
                            : 'core/src/activity-games/vila-intermediario.json'
                          : 'core/src/activity-games/vila-cenas.json'
                        : config.mechanic === 'decisoes'
                          ? 'core/src/activity-games/catalog-decisoes.ts'
                          : config.mechanic === 'planejamento'
                            ? 'core/src/activity-games/catalog-planejamento.ts'
                            : 'core/src/activity-games/catalog-financas.ts'}
          </code>
          .
        </p>
      ) : usesAdvancedMode(config) ? (
        <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
          Brincadeira do Avançado: o desenho e as regras (criar, achar todos, o mínimo, a placa do
          Zappy) vêm da rodada pronta, porque o avaliador confere a partir deles. Aqui dá para
          ajustar o cartão de desafio. Para mudar o desenho, peça à equipe de conteúdo para mudar o
          catálogo do Avançado (`core/src/activity-games/catalog-avancado.ts`).
        </p>
      ) : (
        <>
          {config.mechanic === 'ninhos' && solution.mechanic === 'ninhos' ? (
            <NinhosFields
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'barquinho' && solution.mechanic === 'barquinho' ? (
            <BarquinhoFields
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'balanca' ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <IntField
                id={`${id}-balanca-left`}
                label="Maçãs no prato da esquerda"
                value={config.left}
                min={0}
                max={12}
                onChange={(left) => setConfig({ ...config, left })}
              />
              <IntField
                id={`${id}-balanca-right`}
                label="Maçãs no prato da direita"
                value={config.right}
                min={0}
                max={12}
                onChange={(right) => setConfig({ ...config, right })}
              />
              {config.melons ? null : (
                <IntField
                  id={`${id}-balanca-max`}
                  label="Máximo de passadas (0 = livre)"
                  value={config.maxMoves ?? 0}
                  min={0}
                  max={12}
                  onChange={(maxMoves) => {
                    const rest = without(config, 'maxMoves')
                    setConfig(maxMoves ? { ...rest, maxMoves } : rest)
                  }}
                />
              )}
            </div>
          ) : null}
          {config.mechanic === 'balanca' ? (
            <BalancaExtras id={id} config={config} onConfig={setConfig} />
          ) : null}
          {config.mechanic === 'colar' ? (
            <ColarExtras id={id} config={config} onConfig={setConfig} />
          ) : null}
          {config.mechanic === 'caminho' && solution.mechanic === 'caminho' ? (
            <CaminhoExtras
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'montagem' ? (
            <MontagemExtras id={id} config={config} onConfig={setConfig} />
          ) : null}
          {config.mechanic === 'medir' && solution.mechanic === 'medir' ? (
            <MedirExtras
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'sorteio' && solution.mechanic === 'sorteio' ? (
            <SorteioExtras
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'espelho' ? (
            <EspelhoFields id={id} config={config} onConfig={setConfig} />
          ) : null}
          {config.mechanic === 'roda' && solution.mechanic === 'roda' ? (
            <RodaFields
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'casas' && solution.mechanic === 'casas' ? (
            <CasasFields
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {config.mechanic === 'combinacoes' ? (
            <CombinacoesFields id={id} config={config} onConfig={setConfig} />
          ) : null}
          {config.mechanic === 'cubos3d' && solution.mechanic === 'cubos3d' ? (
            <CubosFields
              id={id}
              config={config}
              solution={solution}
              onConfig={setConfig}
              onSolution={setSolution}
            />
          ) : null}
          {['encaixe', 'montagem', 'sequencia', 'pistas', 'desenho', 'colar', 'caminho'].includes(
            config.mechanic,
          ) ? (
            <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
              O desenho desta brincadeira (peças, malha, figuras) vem da rodada pronta. Para criar
              um desenho novo, peça à equipe de conteúdo para incluí-lo no catálogo dos jogos.
            </p>
          ) : null}
        </>
      )}
      {MONEY_MECHANICS.includes(config.mechanic) ? null : (
        <CardEditor
          id={id}
          config={config}
          solution={solution}
          onChange={(nextConfig, nextSolution) =>
            onChange({ ...value, config: nextConfig, solution: nextSolution })
          }
        />
      )}
      <FaiscaGameTryOut key={JSON.stringify(config)} id={id} value={value} />
    </fieldset>
  )
}

/** As cartas de resposta (2 a 4 números de 0 a 12) e qual delas é a certa. */
function OptionsFields({
  id,
  options,
  answer,
  onOptions,
  onAnswer,
}: {
  id: string
  options: readonly number[]
  answer: number
  onOptions: (options: number[]) => void
  onAnswer: (answer: number) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        {options.map((option, index) => (
          <div key={`${id}-option-${index.toString()}`} className="flex items-end gap-1">
            <IntField
              id={`${id}-option-${index}`}
              label={`Carta ${index + 1}`}
              value={option}
              min={0}
              max={12}
              onChange={(next) => onOptions(options.map((old, at) => (at === index ? next : old)))}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remover carta ${index + 1}`}
              disabled={options.length <= 2}
              onClick={() => onOptions(options.filter((_, at) => at !== index))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          disabled={options.length >= 4}
          onClick={() => {
            const free =
              Array.from({ length: 13 }, (_, n) => n).find((n) => !options.includes(n)) ?? 0
            onOptions([...options, free])
          }}
        >
          <Plus /> Carta
        </Button>
      </div>
      <IntField
        id={`${id}-answer`}
        label="Resposta certa (precisa estar nas cartas)"
        value={answer}
        min={0}
        max={12}
        onChange={onAnswer}
      />
    </div>
  )
}

function NinhosFields({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'ninhos'>
  solution: SolutionOf<'ninhos'>
  onConfig: (config: ConfigOf<'ninhos'>) => void
  onSolution: (solution: SolutionOf<'ninhos'>) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <IntField
          id={`${id}-ninhos-birds`}
          label="Passarinhos (no tema filhotes, minhocas)"
          value={config.birds}
          min={1}
          max={12}
          onChange={(birds) => onConfig({ ...config, birds })}
        />
        <IntField
          id={`${id}-ninhos-nests`}
          label="Ninhos (no tema filhotes, filhotes)"
          value={config.nests}
          min={1}
          max={8}
          onChange={(nests) => onConfig({ ...config, nests })}
        />
        <Field label="Pergunta" htmlFor={`${id}-ninhos-question`}>
          <Select
            id={`${id}-ninhos-question`}
            value={config.question}
            onChange={(event) => {
              const question = event.target.value as ConfigOf<'ninhos'>['question']
              if (question === 'alimentar') onConfig({ ...without(config, 'options'), question })
              else
                onConfig({
                  ...config,
                  question,
                  options: config.options ?? [solution.answer, (solution.answer + 1) % 13],
                })
            }}
          >
            {Object.entries(QUESTION_LABELS).map(([question, label]) => (
              <option key={question} value={question}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <NinhosExtras id={id} config={config} onConfig={onConfig} />
      {config.options ? (
        <OptionsFields
          id={`${id}-ninhos`}
          options={config.options}
          answer={solution.answer}
          onOptions={(options) => onConfig({ ...config, options })}
          onAnswer={(answer) => onSolution({ ...solution, answer })}
        />
      ) : (
        <IntField
          id={`${id}-ninhos-answer`}
          label="Resposta certa"
          value={solution.answer}
          min={0}
          max={12}
          onChange={(answer) => onSolution({ ...solution, answer })}
        />
      )}
    </div>
  )
}

function BarquinhoFields({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'barquinho'>
  solution: SolutionOf<'barquinho'>
  onConfig: (config: ConfigOf<'barquinho'>) => void
  onSolution: (solution: SolutionOf<'barquinho'>) => void
}) {
  const moves = config.moves
  return (
    <div className="flex flex-col gap-3">
      <IntField
        id={`${id}-barquinho-start`}
        label={config.ask === 'inicio' ? 'Passageiros no FIM da viagem' : 'Passageiros no começo'}
        value={config.start}
        min={0}
        max={12}
        onChange={(start) => onConfig({ ...config, start })}
      />
      {moves ? (
        <>
          <ol className="flex flex-col gap-2">
            {moves.map((move, index) => (
              <li
                key={`${id}-move-${index.toString()}`}
                className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-3"
              >
                <Field label={`Fase ${index + 1}`} htmlFor={`${id}-move-${index}-dir`}>
                  <Select
                    id={`${id}-move-${index}-dir`}
                    value={move.dir}
                    onChange={(event) =>
                      onConfig({
                        ...config,
                        moves: moves.map((old, at) =>
                          at === index ? { ...old, dir: event.target.value as 'in' | 'out' } : old,
                        ),
                      })
                    }
                  >
                    <option value="in">Entram</option>
                    <option value="out">Saem</option>
                  </Select>
                </Field>
                <IntField
                  id={`${id}-move-${index}-count`}
                  label="Quantos"
                  value={move.count}
                  min={1}
                  max={5}
                  onChange={(count) =>
                    onConfig({
                      ...config,
                      moves: moves.map((old, at) => (at === index ? { ...old, count } : old)),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover fase ${index + 1}`}
                  disabled={moves.length <= 1}
                  onClick={() =>
                    onConfig({ ...config, moves: moves.filter((_, at) => at !== index) })
                  }
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            className="w-fit"
            disabled={moves.length >= 3}
            onClick={() => onConfig({ ...config, moves: [...moves, { dir: 'in', count: 1 }] })}
          >
            <Plus /> Fase
          </Button>
        </>
      ) : null}
      <BarquinhoExtras id={id} config={config} onConfig={onConfig} />
      {config.options ? (
        <OptionsFields
          id={`${id}-barquinho`}
          options={config.options}
          answer={solution.answer}
          onOptions={(options) => onConfig({ ...config, options })}
          onAnswer={(answer) => onSolution({ ...solution, answer })}
        />
      ) : null}
    </div>
  )
}

function CubosFields({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'cubos3d'>
  solution: SolutionOf<'cubos3d'>
  onConfig: (config: ConfigOf<'cubos3d'>) => void
  onSolution: (solution: SolutionOf<'cubos3d'>) => void
}) {
  const setCube = (index: number, axis: 0 | 1 | 2, next: number) =>
    onConfig({
      ...config,
      cubes: config.cubes.map((cube, at) => {
        if (at !== index) return cube
        const copy: [number, number, number] = [cube[0], cube[1], cube[2]]
        copy[axis] = next
        return copy
      }),
    })
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Cada cubinho tem uma posição (x, y, altura) de 0 a 3. Um cubinho no alto precisa de outro
        embaixo.
      </p>
      <ol className="flex flex-col gap-2">
        {config.cubes.map((cube, index) => (
          <li
            key={`${id}-cube-${index.toString()}`}
            className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-3"
          >
            {(['x', 'y', 'altura'] as const).map((axis, at) => (
              <IntField
                key={axis}
                id={`${id}-cube-${index}-${axis}`}
                label={`Cubinho ${index + 1}: ${axis}`}
                value={cube[at] ?? 0}
                min={0}
                max={3}
                onChange={(next) => setCube(index, at as 0 | 1 | 2, next)}
              />
            ))}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remover cubinho ${index + 1}`}
              disabled={config.cubes.length <= 1}
              onClick={() =>
                onConfig({ ...config, cubes: config.cubes.filter((_, at) => at !== index) })
              }
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        className="w-fit"
        disabled={config.cubes.length >= 12}
        onClick={() => {
          const used = new Set(config.cubes.map((cube) => cube.join(',')))
          const free =
            [0, 1, 2, 3]
              .flatMap((x) => [0, 1, 2, 3].map((y) => [x, y, 0] as const))
              .find((cube) => !used.has(cube.join(','))) ?? ([0, 0, 0] as const)
          onConfig({ ...config, cubes: [...config.cubes, free] })
        }}
      >
        <Plus /> Cubinho
      </Button>
      <CubosExtras id={id} config={config} onConfig={onConfig} />
      {config.options ? (
        <OptionsFields
          id={`${id}-cubos`}
          options={config.options}
          answer={solution.answer}
          onOptions={(options) => onConfig({ ...config, options })}
          onAnswer={(answer) => onSolution({ ...solution, answer })}
        />
      ) : null}
    </div>
  )
}

/** Jogar a rodada como a criança e conferir com o avaliador do servidor (nada é salvo). */
function FaiscaGameTryOut({ id, value }: { id: string; value: GameDefinition }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<ActivityFaiscaGameState>(() =>
    createFaiscaGameState(value.config),
  )
  const [said, setSaid] = useState<string | null>(null)
  const [result, setResult] = useState<ReturnType<typeof evaluateFaiscaGame> | null>(null)
  return (
    <details
      className="rounded-2xl border border-border p-4"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
        Jogar aqui e conferir
      </summary>
      {open ? (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Mexa como a criança e toque em Conferir: a resposta vem do mesmo avaliador do servidor.
            Nada fica salvo.
          </p>
          <FaiscaGameFields
            id={`${id}-try`}
            config={value.config}
            state={state}
            disabled={false}
            marks={new Set(result?.result === 'not_yet' ? (result.marks ?? []) : [])}
            onChange={(next) => {
              setState(next)
              setResult(null)
            }}
            onSay={setSaid}
          />
          {said ? <p className="text-sm">Zappy: {said}</p> : null}
          {value.config.card ? (
            <Field label="Alternativa escolhida no cartão" htmlFor={`${id}-try-choice`}>
              <Select
                id={`${id}-try-choice`}
                value={state.choice == null ? '' : String(state.choice)}
                onChange={(event) => {
                  setState({
                    ...state,
                    choice: event.target.value === '' ? null : Number(event.target.value),
                  })
                  setResult(null)
                }}
              >
                <option value="">Nenhuma</option>
                {FAISCA_CARD_LETTERS.map((letter, index) => (
                  <option key={letter} value={index}>
                    {letter}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                try {
                  setResult(evaluateFaiscaGame(value.config, value.solution, state))
                } catch {
                  setResult(null)
                }
              }}
            >
              Conferir
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setState(createFaiscaGameState(value.config))
                setResult(null)
                setSaid(null)
              }}
            >
              Recomeçar
            </Button>
          </div>
          {result ? (
            <p role="status" className="rounded-xl border border-border p-3 text-sm">
              <strong>{result.result === 'passed' ? 'Acertou.' : 'Ainda não.'}</strong>{' '}
              {result.feedback}
            </p>
          ) : null}
        </div>
      ) : null}
    </details>
  )
}
