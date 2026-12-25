'use client'

import {
  EXPLORADOR_ARROWS,
  EXPLORADOR_BOOT_DIRECTIONS,
  EXPLORADOR_SHAPES,
  FAISCA_BEAD_COLORS,
  FAISCA_CARD_LETTERS,
  type FAISCA_CHANCE_ITEMS,
  type FAISCA_COMBO_ITEMS,
  type FAISCA_HOUSE_ITEMS,
  FAISCA_HOUSE_RULES,
  FAISCA_PAPER_SHAPES,
  FAISCA_PATH_COMMANDS,
  FAISCA_TRAIL_COLORS,
  FAISCA_WAYPOINTS,
  FAISCA_WEEK_DAYS,
  type FaiscaCardOption,
  type FaiscaGameConfig,
  type FaiscaGameMechanic,
  type FaiscaGameSolution,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { checkboxClass } from './activity-fields'

/**
 * Autoria do que o Intermediário trouxe aos jogos da Faísca: as quatro brincadeiras novas, os
 * campos opcionais das brincadeiras do Básico e o cartão de desafio. Campo opcional desligado
 * some da configuração (nunca vira valor padrão): as revisões já publicadas mantêm o hash.
 */
export type ConfigOf<M extends FaiscaGameMechanic> = Extract<FaiscaGameConfig, { mechanic: M }>
export type SolutionOf<M extends FaiscaGameMechanic> = Extract<FaiscaGameSolution, { mechanic: M }>
type Cell = readonly [number, number]
type Bead = (typeof FAISCA_BEAD_COLORS)[number]
type Chance = (typeof FAISCA_CHANCE_ITEMS)[number]
type HouseItem = (typeof FAISCA_HOUSE_ITEMS)[number]
type ComboItem = (typeof FAISCA_COMBO_ITEMS)[number]
type Command = (typeof FAISCA_PATH_COMMANDS)[number]

/** Tira uma chave do objeto: o jeito de “desligar” um campo opcional. */
export function without<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const { [key]: _gone, ...rest } = value
  return rest
}

// ── Rótulos ─────────────────────────────────────────────────────────────────────────────

const BEAD_LABELS: Record<Bead, string> = {
  amarelo: 'Amarelo',
  azul: 'Azul',
  verde: 'Verde',
  rosa: 'Rosa',
  roxo: 'Roxo',
  vermelho: 'Vermelho',
  laranja: 'Laranja',
}
const SHAPE_LABELS = {
  bola: 'Bolinha',
  triangulo_esquerda: 'Triângulo para a esquerda',
  triangulo_direita: 'Triângulo para a direita',
} as const
const HOUSE_ITEM_LABELS: Record<HouseItem, string> = {
  gato: 'Gato',
  cachorro: 'Cachorro',
  coelho: 'Coelho',
  ana: 'Ana',
  bia: 'Bia',
  caio: 'Caio',
  lia: 'Lia',
  teo: 'Téo',
  debinha: 'Debinha',
  dede: 'Dedé',
  zappy: 'Zappy',
}
const HOUSE_RULE_LABELS = {
  em: 'mora na casa',
  nao_em: 'não mora na casa',
  pontas: 'mora numa ponta',
  nao_pontas: 'não mora nas pontas',
  direita: 'mora à direita de',
  antes: 'é mais alto(a) que',
} as const
const HOUSE_SLOTS = ['Azul (esquerda)', 'Amarela (meio)', 'Verde (direita)'] as const
const QUEUE_SLOTS = ['1º (mais alto)', '2º', '3º (mais baixo)'] as const
const COMBO_LABELS: Record<ComboItem, string> = {
  cartola: 'Cartola',
  bone: 'Boné',
  amarela: 'Camiseta amarela',
  verde: 'Camiseta verde',
  roxa: 'Camiseta roxa',
  morango: 'Morango',
  chocolate: 'Chocolate',
  menta: 'Menta',
  granulado: 'Granulado',
  calda: 'Calda',
  vermelha: 'Vermelha',
  azul: 'Azul',
}
const COMBO_GROUPS = {
  roupas: [
    ['cartola', 'bone'],
    ['amarela', 'verde', 'roxa'],
  ],
  sorvete: [
    ['morango', 'chocolate', 'menta'],
    ['granulado', 'calda'],
  ],
  bandeiras: [
    ['vermelha', 'azul', 'amarela'],
    ['vermelha', 'azul', 'amarela'],
  ],
} as const satisfies Record<string, readonly [readonly ComboItem[], readonly ComboItem[]]>
const COMMAND_LABELS: Record<Command, string> = {
  up: 'Cima',
  right: 'Direita',
  down: 'Baixo',
  left: 'Esquerda',
}
const CARD_KIND_LABELS: Record<FaiscaCardOption['kind'], string> = {
  numero: 'Carta de bolinhas',
  compra: 'Escolha ilustrada',
  casa: 'Casa da malha',
  folha: 'Papel aberto',
  peca: 'Peça',
  dia: 'Dia da semana',
  pessoas: 'Crianças',
  trilha: 'Caminho da formiga',
  figura: 'Figura de casas (dominós)',
  vista: 'Vista de cima (malha 3 × 3)',
  forma: 'Forma (Explorador)',
  seta: 'Seta (Explorador)',
  caixa: 'Caixa de cubinhos (Explorador)',
  bota: 'Bota girada (Explorador)',
  texto: 'Texto ou figura do ano (Explorador)',
}

// ── Modelos das brincadeiras novas (a primeira rodada de cada jogo do Intermediário) ──────

export const NEW_MECHANIC_TEMPLATES = {
  espelho: {
    prompt: 'Pinte a outra asa igual no espelho.',
    hints: ['Olhe um quadradinho pintado. Quantas casas ele está longe do meio?'],
    config: {
      mechanic: 'espelho',
      mode: 'pintar',
      columns: 3,
      rows: 4,
      colors: ['rosa'],
      cells: [
        { x: 0, y: 0, color: 'rosa' },
        { x: 1, y: 1, color: 'rosa' },
        { x: 2, y: 1, color: 'rosa' },
      ],
      marks: [],
    },
    solution: {
      mechanic: 'espelho',
      explanation: 'Isso! No espelho, o que está perto do meio fica perto do meio.',
    },
  },
  roda: {
    prompt: 'Hoje é segunda. A natação é daqui a dois dias. Toque no dia da natação.',
    hints: ['Ande com o Zappy duas vezes e veja onde ele para.'],
    config: { mechanic: 'roda', start: 1, label: 'hoje', steps: 2 },
    solution: {
      mechanic: 'roda',
      answer: 3,
      explanation: 'Isso! De segunda, dois dias depois: terça, quarta.',
    },
  },
  casas: {
    prompt: 'Cada bicho mora numa casa. Ouça as pistas e leve cada um para a sua casa.',
    hints: ['Comece pela pista que diz certinho onde o bicho mora.'],
    config: {
      mechanic: 'casas',
      mode: 'casas',
      items: ['gato', 'cachorro', 'coelho'],
      clues: [
        { item: 'gato', rule: 'em', slot: 1 },
        { item: 'coelho', rule: 'nao_em', slot: 2 },
      ],
    },
    solution: {
      mechanic: 'casas',
      slots: [1, 2, 0],
      explanation: 'Isso! O gato na amarela. O coelho não podia na verde: foi para a azul.',
    },
  },
  combinacoes: {
    prompt: 'Vista o Zappy de todos os jeitos e tire uma foto de cada. Sem repetir!',
    hints: ['Fique com um chapéu e troque só a camiseta.'],
    config: {
      mechanic: 'combinacoes',
      theme: 'roupas',
      rows: ['cartola', 'bone'],
      columns: ['amarela', 'verde'],
    },
    solution: {
      mechanic: 'combinacoes',
      explanation: 'Isso! Dois chapéus e duas camisetas: quatro fotos.',
    },
  },
} as const satisfies Record<
  'espelho' | 'roda' | 'casas' | 'combinacoes',
  {
    prompt: string
    hints: readonly string[]
    config: FaiscaGameConfig
    solution: FaiscaGameSolution
  }
>

// ── Peças de formulário ───────────────────────────────────────────────────────────────────

export function IntField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        step={1}
        min={min}
        max={max}
        value={value}
        onChange={(event) =>
          onChange(
            Number.isFinite(event.target.valueAsNumber)
              ? Math.min(max, Math.max(min, Math.trunc(event.target.valueAsNumber)))
              : min,
          )
        }
      />
    </Field>
  )
}

function Pick<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (value: T) => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </Select>
    </Field>
  )
}

function Check({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label htmlFor={id} className="flex min-h-11 items-center gap-2 text-sm">
      <input
        id={id}
        type="checkbox"
        className={checkboxClass}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}

/** Uma seção opcional: desligada, o campo some da configuração. */
function Optional({
  id,
  label,
  on,
  onToggle,
  children,
}: {
  id: string
  label: string
  on: boolean
  onToggle: (on: boolean) => void
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
      <Check id={id} label={label} checked={on} onChange={onToggle} />
      {on ? children : null}
    </div>
  )
}

/** Lista com remover e acrescentar, cada item numa linha. */
function List<T>({
  id,
  noun,
  items,
  min,
  max,
  onChange,
  create,
  render,
}: {
  id: string
  noun: string
  items: readonly T[]
  min: number
  max: number
  onChange: (items: T[]) => void
  create: () => T
  render: (item: T, index: number, set: (next: T) => void) => ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-2">
        {items.map((item, index) => (
          <li
            key={`${id}-${index.toString()}`}
            className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-3"
          >
            {render(item, index, (next) =>
              onChange(items.map((old, at) => (at === index ? next : old))),
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remover ${noun} ${index + 1}`}
              disabled={items.length <= min}
              onClick={() => onChange(items.filter((_, at) => at !== index))}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        className="w-fit"
        disabled={items.length >= max}
        onClick={() => onChange([...items, create()])}
      >
        <Plus /> {noun[0]?.toUpperCase()}
        {noun.slice(1)}
      </Button>
    </div>
  )
}

const beadOptions = FAISCA_BEAD_COLORS.map((color) => [color, BEAD_LABELS[color]] as const)
const dayOptions = FAISCA_WEEK_DAYS.map((day, index) => [String(index), day] as const)
const chanceOptions = [
  ['estrela', 'Estrela'],
  ['lua', 'Lua'],
  ['coracao', 'Coração'],
  ['azul', 'Azul (meia ou bola)'],
  ['vermelho', 'Vermelho (meia ou bola)'],
] as const

function XY({
  id,
  label,
  value,
  max,
  onChange,
}: {
  id: string
  label: string
  value: { x: number; y: number }
  max: readonly [number, number]
  onChange: (value: { x: number; y: number }) => void
}) {
  return (
    <>
      <IntField
        id={`${id}-x`}
        label={`${label}: coluna`}
        value={value.x}
        min={0}
        max={max[0]}
        onChange={(x) => onChange({ ...value, x })}
      />
      <IntField
        id={`${id}-y`}
        label={`${label}: linha`}
        value={value.y}
        min={0}
        max={max[1]}
        onChange={(y) => onChange({ ...value, y })}
      />
    </>
  )
}

function CellsList({
  id,
  noun,
  cells,
  min,
  max,
  onChange,
}: {
  id: string
  noun: string
  cells: readonly Cell[]
  min: number
  max: number
  onChange: (cells: Cell[]) => void
}) {
  return (
    <List
      id={id}
      noun={noun}
      items={cells}
      min={min}
      max={max}
      onChange={onChange}
      create={() => {
        const used = new Set(cells.map((cell) => cell.join(',')))
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) if (!used.has(`${x},${y}`)) return [x, y] as const
        return [0, 0] as const
      }}
      render={(cell, index, set) => (
        <XY
          id={`${id}-${index}`}
          label={`${noun[0]?.toUpperCase()}${noun.slice(1)} ${index + 1}`}
          value={{ x: cell[0], y: cell[1] }}
          max={[12, 12]}
          onChange={({ x, y }) => set([x, y])}
        />
      )}
    />
  )
}

// ── Campos opcionais das brincadeiras do Básico ───────────────────────────────────────────

export function NinhosExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'ninhos'>
  onConfig: (config: ConfigOf<'ninhos'>) => void
}) {
  return (
    <Optional
      id={`${id}-ninhos-pernest`}
      label="Cada lugar recebe mais de um (ex.: duas minhocas para cada filhote)"
      on={config.perNest !== undefined}
      onToggle={(on) => onConfig(on ? { ...config, perNest: 2 } : without(config, 'perNest'))}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <IntField
          id={`${id}-ninhos-pernest-value`}
          label="Quantos em cada lugar"
          value={config.perNest ?? 2}
          min={2}
          max={3}
          onChange={(perNest) => onConfig({ ...config, perNest })}
        />
        <Check
          id={`${id}-ninhos-theme`}
          label="Tema filhotes e minhocas"
          checked={config.theme === 'filhotes'}
          onChange={(on) =>
            onConfig(on ? { ...config, theme: 'filhotes' } : without(config, 'theme'))
          }
        />
      </div>
    </Optional>
  )
}

export function BarquinhoExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'barquinho'>
  onConfig: (config: ConfigOf<'barquinho'>) => void
}) {
  const stops = config.stops
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Check
          id={`${id}-barquinho-onibus`}
          label="Tema ônibus"
          checked={config.theme === 'onibus'}
          onChange={(on) =>
            onConfig(on ? { ...config, theme: 'onibus' } : without(config, 'theme'))
          }
        />
        <Check
          id={`${id}-barquinho-inicio`}
          label="Voltar o filme: o número do começo é o do FIM e a pergunta é quantos havia antes"
          checked={config.ask === 'inicio'}
          onChange={(on) => onConfig(on ? { ...config, ask: 'inicio' } : without(config, 'ask'))}
        />
      </div>
      <Optional
        id={`${id}-barquinho-stops`}
        label="Paradas em que entra e sai gente ao mesmo tempo (no lugar das fases)"
        on={stops !== undefined}
        onToggle={(on) =>
          onConfig(
            on
              ? { ...without(config, 'moves'), stops: [{ in: 1, out: 0 }] }
              : { ...without(config, 'stops'), moves: [{ dir: 'in', count: 1 }] },
          )
        }
      >
        <List
          id={`${id}-stop`}
          noun="parada"
          items={stops ?? []}
          min={1}
          max={3}
          onChange={(next) => onConfig({ ...config, stops: next })}
          create={() => ({ in: 1, out: 0 })}
          render={(stop, index, set) => (
            <>
              <IntField
                id={`${id}-stop-${index}-in`}
                label={`Parada ${index + 1}: entram`}
                value={stop.in}
                min={0}
                max={5}
                onChange={(value) => set({ ...stop, in: value })}
              />
              <IntField
                id={`${id}-stop-${index}-out`}
                label="Saem"
                value={stop.out}
                min={0}
                max={5}
                onChange={(value) => set({ ...stop, out: value })}
              />
            </>
          )}
        />
      </Optional>
    </div>
  )
}

export function BalancaExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'balanca'>
  onConfig: (config: ConfigOf<'balanca'>) => void
}) {
  const melons = config.melons
  return (
    <Optional
      id={`${id}-balanca-melons`}
      label="Melancias no prato da esquerda (fixo) e cesta de maçãs para a direita"
      on={melons !== undefined}
      onToggle={(on) =>
        onConfig(
          on
            ? {
                ...without(config, 'maxMoves'),
                melons: { count: 1, weight: 3 },
                basket: 6,
              }
            : without(without(config, 'melons'), 'basket'),
        )
      }
    >
      {melons ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <IntField
            id={`${id}-balanca-melons-count`}
            label="Melancias"
            value={melons.count}
            min={1}
            max={3}
            onChange={(count) => onConfig({ ...config, melons: { ...melons, count } })}
          />
          <IntField
            id={`${id}-balanca-melons-weight`}
            label="Uma melancia pesa como quantas maçãs"
            value={melons.weight}
            min={2}
            max={4}
            onChange={(weight) => onConfig({ ...config, melons: { ...melons, weight } })}
          />
          <IntField
            id={`${id}-balanca-basket`}
            label="Maçãs na cesta"
            value={config.basket ?? 1}
            min={1}
            max={12}
            onChange={(basket) => onConfig({ ...config, basket })}
          />
        </div>
      ) : null}
    </Optional>
  )
}

export function ColarExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'colar'>
  onConfig: (config: ConfigOf<'colar'>) => void
}) {
  const train = config.train
  const asks = train?.countOf !== undefined ? 'contar' : 'bandeira'
  return (
    <Optional
      id={`${id}-colar-train`}
      label="Tema trem: as contas são vagões (amarelo = sol, azul = lua, rosa = estrela) e o fim entra no túnel"
      on={train !== undefined}
      onToggle={(on) =>
        onConfig(
          on
            ? {
                ...config,
                train: {
                  wagons: Math.min(12, config.beads.length + 2),
                  flag: Math.min(12, config.beads.length + 2),
                },
              }
            : without(config, 'train'),
        )
      }
    >
      {train ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <IntField
            id={`${id}-colar-wagons`}
            label="Vagões no total"
            value={train.wagons}
            min={4}
            max={12}
            onChange={(wagons) => onConfig({ ...config, train: { ...train, wagons } })}
          />
          <Pick
            id={`${id}-colar-asks`}
            label="Pergunta"
            value={asks}
            options={[
              ['bandeira', 'O vagão da bandeira'],
              ['contar', 'Quantas figuras de uma cor'],
            ]}
            onChange={(next) =>
              onConfig({
                ...config,
                train:
                  next === 'bandeira'
                    ? { wagons: train.wagons, flag: train.wagons }
                    : { wagons: train.wagons, countOf: config.colors[0] ?? 'azul' },
              })
            }
          />
          {train.countOf !== undefined ? (
            <Pick
              id={`${id}-colar-countof`}
              label="Contar a cor"
              value={train.countOf}
              options={beadOptions}
              onChange={(countOf) => onConfig({ ...config, train: { ...train, countOf } })}
            />
          ) : (
            <IntField
              id={`${id}-colar-flag`}
              label="Vagão da bandeira"
              value={train.flag ?? train.wagons}
              min={1}
              max={12}
              onChange={(flag) => onConfig({ ...config, train: { ...train, flag } })}
            />
          )}
        </div>
      ) : null}
    </Optional>
  )
}

export function CaminhoExtras({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'caminho'>
  solution: SolutionOf<'caminho'>
  onConfig: (config: ConfigOf<'caminho'>) => void
  onSolution: (solution: SolutionOf<'caminho'>) => void
}) {
  const max = [config.columns - 1, config.rows - 1] as const
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <IntField
          id={`${id}-caminho-columns`}
          label="Colunas"
          value={config.columns}
          min={3}
          max={8}
          onChange={(columns) => onConfig({ ...config, columns })}
        />
        <IntField
          id={`${id}-caminho-rows`}
          label="Linhas"
          value={config.rows}
          min={2}
          max={6}
          onChange={(rows) => onConfig({ ...config, rows })}
        />
        <IntField
          id={`${id}-caminho-max`}
          label="Máximo de setas"
          value={config.maxCommands}
          min={1}
          max={12}
          onChange={(maxCommands) => onConfig({ ...config, maxCommands })}
        />
        <XY
          id={`${id}-caminho-start`}
          label="Zappy começa"
          value={config.start}
          max={max}
          onChange={(start) => onConfig({ ...config, start })}
        />
        <Pick
          id={`${id}-caminho-goal`}
          label="Para acertar"
          value={solution.goal}
          options={[
            ['reach', 'Chegar em casa'],
            ['shortest', 'Chegar com o menor número de setas'],
          ]}
          onChange={(goal) => onSolution({ ...solution, goal })}
        />
      </div>
      <Optional
        id={`${id}-caminho-home`}
        label="Casa do Zappy (desligue só quando as setas já vêm prontas)"
        on={config.home !== undefined}
        onToggle={(on) =>
          onConfig(on ? { ...config, home: { x: max[0], y: max[1] } } : without(config, 'home'))
        }
      >
        {config.home ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <XY
              id={`${id}-caminho-home-cell`}
              label="Casa"
              value={config.home}
              max={max}
              onChange={(home) => onConfig({ ...config, home })}
            />
          </div>
        ) : null}
      </Optional>
      <Optional
        id={`${id}-caminho-waypoints`}
        label="Paradas obrigatórias (maçã, flor)"
        on={config.waypoints !== undefined}
        onToggle={(on) =>
          onConfig(
            on
              ? { ...config, waypoints: [{ x: 1, y: 0, picture: 'maca' }] }
              : without(config, 'waypoints'),
          )
        }
      >
        <List
          id={`${id}-waypoint`}
          noun="parada"
          items={config.waypoints ?? []}
          min={0}
          max={2}
          onChange={(waypoints) => onConfig({ ...config, waypoints })}
          create={() => ({ x: 0, y: 0, picture: 'flor' as const })}
          render={(stop, index, set) => (
            <>
              <Pick
                id={`${id}-waypoint-${index}-picture`}
                label={`Parada ${index + 1}`}
                value={stop.picture}
                options={FAISCA_WAYPOINTS.map(
                  (item) => [item, item === 'maca' ? 'Maçã' : 'Flor'] as const,
                )}
                onChange={(picture) => set({ ...stop, picture })}
              />
              <XY
                id={`${id}-waypoint-${index}`}
                label="Lugar"
                value={stop}
                max={max}
                onChange={(cell) => set({ ...stop, ...cell })}
              />
            </>
          )}
        />
      </Optional>
      <Optional
        id={`${id}-caminho-given`}
        label="Setas já prontas: a criança só aperta Voar (brinquedo do cartão)"
        on={config.given !== undefined}
        onToggle={(on) => onConfig(on ? { ...config, given: ['right'] } : without(config, 'given'))}
      >
        <List
          id={`${id}-given`}
          noun="seta"
          items={config.given ?? []}
          min={1}
          max={12}
          onChange={(given) => onConfig({ ...config, given })}
          create={() => 'right' as Command}
          render={(command, index, set) => (
            <Pick
              id={`${id}-given-${index}`}
              label={`Seta ${index + 1}`}
              value={command}
              options={FAISCA_PATH_COMMANDS.map((item) => [item, COMMAND_LABELS[item]] as const)}
              onChange={set}
            />
          )}
        />
      </Optional>
    </div>
  )
}

export function MontagemExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'montagem'>
  onConfig: (config: ConfigOf<'montagem'>) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <Check
        id={`${id}-montagem-spare`}
        label="Há peças a mais: elas podem ficar na bandeja"
        checked={config.spare === true}
        onChange={(on) => onConfig(on ? { ...config, spare: true } : without(config, 'spare'))}
      />
      <Optional
        id={`${id}-montagem-blocked`}
        label="Casas já ocupadas (cinza), fora do alvo"
        on={config.blocked !== undefined}
        onToggle={(on) =>
          onConfig(on ? { ...config, blocked: [[0, 0]] } : without(config, 'blocked'))
        }
      >
        <CellsList
          id={`${id}-blocked`}
          noun="casa ocupada"
          cells={config.blocked ?? []}
          min={0}
          max={16}
          onChange={(blocked) => onConfig({ ...config, blocked })}
        />
      </Optional>
    </div>
  )
}

export function MedirExtras({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'medir'>
  solution: SolutionOf<'medir'>
  onConfig: (config: ConfigOf<'medir'>) => void
  onSolution: (solution: SolutionOf<'medir'>) => void
}) {
  const snakes = config.snakes
  const trails = config.trails
  const ask = (item: 'maior' | 'diferenca' | 'quantos', on: boolean) =>
    onConfig({
      ...config,
      asks: on ? [...config.asks, item] : config.asks.filter((value) => value !== item),
    })
  return (
    <div className="flex flex-col gap-3">
      {snakes ? (
        <>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['maior', 'Qual é maior?'],
                ['diferenca', 'Quantos a mais?'],
                ['quantos', 'Quantos blocos cobrem a segunda?'],
              ] as const
            ).map(([item, text]) => (
              <Check
                key={item}
                id={`${id}-medir-ask-${item}`}
                label={text}
                checked={config.asks.includes(item)}
                onChange={(on) => ask(item, on)}
              />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Pick
              id={`${id}-medir-bigger`}
              label="Cobrinha maior (resposta)"
              value={solution.bigger ?? ''}
              options={[['', '—'], ...snakes.map((snake) => [snake.id, snake.id] as const)]}
              onChange={(bigger) =>
                onSolution(bigger ? { ...solution, bigger } : without(solution, 'bigger'))
              }
            />
            {config.asks.includes('diferenca') ? (
              <IntField
                id={`${id}-medir-difference`}
                label="Quantos a mais (resposta)"
                value={solution.difference ?? 0}
                min={0}
                max={9}
                onChange={(difference) => onSolution({ ...solution, difference })}
              />
            ) : null}
            {config.asks.includes('quantos') ? (
              <IntField
                id={`${id}-medir-count`}
                label="Quantos blocos (resposta)"
                value={solution.count ?? 0}
                min={0}
                max={12}
                onChange={(count) => onSolution({ ...solution, count })}
              />
            ) : null}
          </div>
          <Optional
            id={`${id}-medir-options`}
            label="Cartas de resposta (para “quantos a mais?” e “quantos blocos?”)"
            on={config.options !== undefined}
            onToggle={(on) =>
              onConfig(on ? { ...config, options: [1, 2] } : without(config, 'options'))
            }
          >
            <List
              id={`${id}-medir-option`}
              noun="carta"
              items={config.options ?? []}
              min={2}
              max={4}
              onChange={(options) => onConfig({ ...config, options })}
              create={() =>
                Array.from({ length: 13 }, (_, n) => n).find(
                  (n) => !(config.options ?? []).includes(n),
                ) ?? 0
              }
              render={(option, index, set) => (
                <IntField
                  id={`${id}-medir-option-${index}`}
                  label={`Carta ${index + 1}`}
                  value={option}
                  min={0}
                  max={12}
                  onChange={set}
                />
              )}
            />
          </Optional>
          <Optional
            id={`${id}-medir-units`}
            label="Medir com blocos (1 = pequeno, 2 = grande)"
            on={config.units !== undefined}
            onToggle={(on) =>
              onConfig(
                on ? { ...config, units: [1, 2] } : without(without(config, 'units'), 'fill'),
              )
            }
          >
            {config.units ? (
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1].map((index) => (
                  <IntField
                    key={index}
                    id={`${id}-medir-unit-${index}`}
                    label={`Bloco da cobrinha ${index + 1}`}
                    value={config.units?.[index] ?? 1}
                    min={1}
                    max={2}
                    onChange={(unit) => {
                      const units: [number, number] = [
                        config.units?.[0] ?? 1,
                        config.units?.[1] ?? 1,
                      ]
                      units[index] = unit
                      onConfig({ ...config, units })
                    }}
                  />
                ))}
                <Check
                  id={`${id}-medir-fill`}
                  label="A criança põe os blocos"
                  checked={config.fill === true}
                  onChange={(on) =>
                    onConfig(on ? { ...config, fill: true } : without(config, 'fill'))
                  }
                />
              </div>
            ) : null}
          </Optional>
        </>
      ) : null}
      <Optional
        id={`${id}-medir-trails`}
        label="Caminhos da formiga na malha de pontos (só com cartão de desafio)"
        on={trails !== undefined}
        onToggle={(on) =>
          onConfig(
            on
              ? {
                  ...without(without(without(config, 'snakes'), 'units'), 'fill'),
                  asks: [],
                  trails: [
                    {
                      id: 'a',
                      color: 'azul',
                      points: [
                        { x: 0, y: 0 },
                        { x: 1, y: 0 },
                      ],
                    },
                    {
                      id: 'b',
                      color: 'laranja',
                      points: [
                        { x: 0, y: 1 },
                        { x: 1, y: 1 },
                      ],
                    },
                  ],
                }
              : {
                  ...without(config, 'trails'),
                  asks: ['maior'],
                  snakes: [
                    { id: 'a', color: 'verde', length: 4, offset: 0 },
                    { id: 'b', color: 'laranja', length: 6, offset: 0 },
                  ],
                },
          )
        }
      >
        <List
          id={`${id}-trail`}
          noun="caminho"
          items={trails ?? []}
          min={2}
          max={5}
          onChange={(next) => onConfig({ ...config, trails: next })}
          create={() => {
            const used = new Set((trails ?? []).map((trail) => trail.id))
            const free = ['a', 'b', 'c', 'd', 'e'].find((item) => !used.has(item)) ?? 'e'
            return {
              id: free,
              color: 'verde' as const,
              points: [
                { x: 0, y: 2 },
                { x: 1, y: 2 },
              ],
            }
          }}
          render={(trail, index, set) => (
            <div className="flex w-full flex-col gap-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <Pick
                  id={`${id}-trail-${index}-id`}
                  label={`Caminho ${index + 1}`}
                  value={trail.id}
                  options={['a', 'b', 'c', 'd', 'e'].map(
                    (item) => [item, item.toUpperCase()] as const,
                  )}
                  onChange={(value) => set({ ...trail, id: value })}
                />
                <Pick
                  id={`${id}-trail-${index}-color`}
                  label="Cor"
                  value={trail.color}
                  options={FAISCA_TRAIL_COLORS.map((item) => [item, item] as const)}
                  onChange={(color) => set({ ...trail, color })}
                />
              </div>
              <List
                id={`${id}-trail-${index}-point`}
                noun="ponto"
                items={trail.points}
                min={2}
                max={13}
                onChange={(points) => set({ ...trail, points })}
                create={() => ({ ...(trail.points.at(-1) ?? { x: 0, y: 0 }) })}
                render={(point, at, setPoint) => (
                  <XY
                    id={`${id}-trail-${index}-point-${at}`}
                    label={`Ponto ${at + 1}`}
                    value={point}
                    max={[9, 9]}
                    onChange={setPoint}
                  />
                )}
              />
            </div>
          )}
        />
      </Optional>
    </div>
  )
}

function ChanceList({
  id,
  noun,
  items,
  min,
  onChange,
}: {
  id: string
  noun: string
  items: readonly Chance[]
  min: number
  onChange: (items: Chance[]) => void
}) {
  return (
    <List
      id={id}
      noun={noun}
      items={items}
      min={min}
      max={6}
      onChange={onChange}
      create={() => 'lua' as Chance}
      render={(item, index, set) => (
        <Pick
          id={`${id}-${index}`}
          label={`${noun[0]?.toUpperCase()}${noun.slice(1)} ${index + 1}`}
          value={item}
          options={chanceOptions}
          onChange={set}
        />
      )}
    />
  )
}

export function SorteioExtras({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'sorteio'>
  solution: SolutionOf<'sorteio'>
  onConfig: (config: ConfigOf<'sorteio'>) => void
  onSolution: (solution: SolutionOf<'sorteio'>) => void
}) {
  const mode = config.compareWith
    ? 'comparar'
    : config.equalize
      ? 'igualar'
      : config.guarantee
        ? 'garantia'
        : 'perguntas'
  const base = without(
    without(without(without(config, 'compareWith'), 'equalize'), 'guarantee'),
    'arrange',
  )
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Pick
          id={`${id}-sorteio-mode`}
          label="Brincadeira"
          value={mode}
          options={[
            ['perguntas', 'Perguntas sobre o saquinho (da rodada pronta)'],
            ['comparar', 'Dois saquinhos: em qual é mais fácil?'],
            ['igualar', 'Arrumar para a mesma chance'],
            ['garantia', 'Tirar até ter certeza (brinquedo do cartão)'],
          ]}
          onChange={(next) => {
            const clean = { ...base, questions: [] as const }
            const solved = without(solution, 'pick')
            if (next === 'comparar') {
              onConfig({ ...clean, compareWith: ['estrela', 'lua', 'lua', 'lua'] })
              onSolution({ ...solved, answers: [], pick: 0 })
            } else if (next === 'igualar') {
              onConfig({ ...clean, equalize: ['lua', 'lua', 'lua'] })
              onSolution({ ...solved, answers: [] })
            } else if (next === 'garantia') {
              onConfig({ ...clean, guarantee: 'estrela' })
              onSolution({ ...solved, answers: [] })
            } else {
              onConfig({ ...base, questions: [{ target: 'estrela' }] })
              onSolution({ ...solved, answers: ['pode'] })
            }
          }}
        />
        <IntField
          id={`${id}-sorteio-draws`}
          label="Sorteios permitidos"
          value={config.draws}
          min={0}
          max={5}
          onChange={(draws) => onConfig({ ...config, draws })}
        />
      </div>
      <p className="text-sm font-medium">Saquinho{mode === 'comparar' ? ' A' : ''}</p>
      <ChanceList
        id={`${id}-bag`}
        noun="item"
        items={config.bag}
        min={1}
        onChange={(bag) => onConfig({ ...config, bag })}
      />
      {config.compareWith ? (
        <>
          <p className="text-sm font-medium">Saquinho B</p>
          <ChanceList
            id={`${id}-compare`}
            noun="item do B"
            items={config.compareWith}
            min={1}
            onChange={(compareWith) => onConfig({ ...config, compareWith })}
          />
          <Pick
            id={`${id}-sorteio-pick`}
            label="Saquinho com mais chance de estrela (resposta)"
            value={String(solution.pick ?? 0)}
            options={[
              ['0', 'A'],
              ['1', 'B'],
            ]}
            onChange={(pick) => onSolution({ ...solution, pick: Number(pick) })}
          />
        </>
      ) : null}
      {config.equalize ? (
        <>
          <p className="text-sm font-medium">Na mesa, para pôr no saquinho</p>
          <ChanceList
            id={`${id}-table`}
            noun="item da mesa"
            items={config.equalize}
            min={0}
            onChange={(equalize) => onConfig({ ...config, equalize })}
          />
        </>
      ) : null}
      {config.guarantee ? (
        <Pick
          id={`${id}-sorteio-guarantee`}
          label="Tirar até ter certeza de pegar"
          value={config.guarantee}
          options={chanceOptions}
          onChange={(guarantee) => onConfig({ ...config, guarantee })}
        />
      ) : null}
    </div>
  )
}

export function CubosExtras({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'cubos3d'>
  onConfig: (config: ConfigOf<'cubos3d'>) => void
}) {
  const target = config.target
  return (
    <Optional
      id={`${id}-cubos-target`}
      label="Caixa para completar: a pergunta vira “quantos faltam?”"
      on={target !== undefined}
      onToggle={(on) => onConfig(on ? { ...config, target: [2, 2, 2] } : without(config, 'target'))}
    >
      {target ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {(['Largura', 'Altura', 'Fundo'] as const).map((label, index) => (
            <IntField
              key={label}
              id={`${id}-cubos-target-${index}`}
              label={label}
              value={target[index] ?? 1}
              min={1}
              max={3}
              onChange={(value) => {
                const next: [number, number, number] = [target[0], target[1], target[2]]
                next[index] = value
                onConfig({ ...config, target: next })
              }}
            />
          ))}
        </div>
      ) : null}
    </Optional>
  )
}

// ── As brincadeiras novas ─────────────────────────────────────────────────────────────────

export function EspelhoFields({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'espelho'>
  onConfig: (config: ConfigOf<'espelho'>) => void
}) {
  const max = [config.columns - 1, config.rows - 1] as const
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Pick
          id={`${id}-espelho-mode`}
          label="Brincadeira"
          value={config.mode}
          options={[
            ['pintar', 'Pintar a outra asa'],
            ['dobra', 'Papel dobrado com furos (cartão)'],
          ]}
          onChange={(mode) =>
            onConfig(
              mode === 'pintar'
                ? {
                    ...config,
                    mode,
                    marks: [],
                    cells: [{ x: 0, y: 0, color: config.colors[0] ?? 'rosa' }],
                  }
                : {
                    ...config,
                    mode,
                    cells: [],
                    colors: [config.colors[0] ?? 'rosa'],
                    marks: [{ shape: 'bola', x: 0, y: 0 }],
                  },
            )
          }
        />
        <IntField
          id={`${id}-espelho-columns`}
          label="Colunas de cada metade"
          value={config.columns}
          min={2}
          max={4}
          onChange={(columns) => onConfig({ ...config, columns })}
        />
        <IntField
          id={`${id}-espelho-rows`}
          label="Linhas"
          value={config.rows}
          min={2}
          max={5}
          onChange={(rows) => onConfig({ ...config, rows })}
        />
      </div>
      <div className="flex flex-wrap gap-4">
        {FAISCA_BEAD_COLORS.map((color) => (
          <Check
            key={color}
            id={`${id}-espelho-color-${color}`}
            label={BEAD_LABELS[color]}
            checked={config.colors.includes(color)}
            onChange={(on) =>
              onConfig({
                ...config,
                colors: on
                  ? [...config.colors, color]
                  : config.colors.filter((item) => item !== color),
              })
            }
          />
        ))}
      </div>
      {config.mode === 'pintar' ? (
        <List
          id={`${id}-espelho-cell`}
          noun="quadradinho"
          items={config.cells}
          min={1}
          max={10}
          onChange={(cells) => onConfig({ ...config, cells })}
          create={() => ({ x: 0, y: 0, color: config.colors[0] ?? 'rosa' })}
          render={(cell, index, set) => (
            <>
              <XY
                id={`${id}-espelho-cell-${index}`}
                label={`Quadradinho ${index + 1}`}
                value={cell}
                max={max}
                onChange={(xy) => set({ ...cell, ...xy })}
              />
              <Pick
                id={`${id}-espelho-cell-${index}-color`}
                label="Cor"
                value={cell.color}
                options={beadOptions.filter(([color]) => config.colors.includes(color))}
                onChange={(color) => set({ ...cell, color })}
              />
            </>
          )}
        />
      ) : (
        <List
          id={`${id}-espelho-mark`}
          noun="furo"
          items={config.marks}
          min={1}
          max={4}
          onChange={(marks) => onConfig({ ...config, marks })}
          create={() => ({ shape: 'bola' as const, x: 0, y: 0 })}
          render={(mark, index, set) => (
            <>
              <Pick
                id={`${id}-espelho-mark-${index}-shape`}
                label={`Furo ${index + 1}`}
                value={mark.shape}
                options={FAISCA_PAPER_SHAPES.map((shape) => [shape, SHAPE_LABELS[shape]] as const)}
                onChange={(shape) => set({ ...mark, shape })}
              />
              <XY
                id={`${id}-espelho-mark-${index}`}
                label="Lugar na metade dobrada"
                value={mark}
                max={max}
                onChange={(xy) => set({ ...mark, ...xy })}
              />
            </>
          )}
        />
      )}
    </div>
  )
}

export function RodaFields({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'roda'>
  solution: SolutionOf<'roda'>
  onConfig: (config: ConfigOf<'roda'>) => void
  onSolution: (solution: SolutionOf<'roda'>) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Pick
        id={`${id}-roda-start`}
        label="O Zappy começa no dia"
        value={String(config.start)}
        options={dayOptions}
        onChange={(start) => onConfig({ ...config, start: Number(start) })}
      />
      <Pick
        id={`${id}-roda-label`}
        label="Esse dia é"
        value={config.label}
        options={[
          ['hoje', 'Hoje'],
          ['ontem', 'Ontem'],
        ]}
        onChange={(label) => onConfig({ ...config, label })}
      />
      <IntField
        id={`${id}-roda-steps`}
        label="Dias para andar (negativo volta)"
        value={config.steps}
        min={-6}
        max={13}
        onChange={(steps) => onConfig({ ...config, steps })}
      />
      <Pick
        id={`${id}-roda-answer`}
        label="Dia certo (resposta)"
        value={String(solution.answer)}
        options={dayOptions}
        onChange={(answer) => onSolution({ ...solution, answer: Number(answer) })}
      />
    </div>
  )
}

export function CasasFields({
  id,
  config,
  solution,
  onConfig,
  onSolution,
}: {
  id: string
  config: ConfigOf<'casas'>
  solution: SolutionOf<'casas'>
  onConfig: (config: ConfigOf<'casas'>) => void
  onSolution: (solution: SolutionOf<'casas'>) => void
}) {
  const fila = config.mode === 'fila'
  // Ana, Bia e Caio só para abrir o conteúdo antigo.
  const pool: readonly HouseItem[] = fila
    ? ['debinha', 'dede', 'zappy', 'ana', 'bia', 'caio']
    : ['gato', 'cachorro', 'coelho']
  const itemOptions = config.items.map((item) => [item, HOUSE_ITEM_LABELS[item]] as const)
  const slots = fila ? QUEUE_SLOTS : HOUSE_SLOTS
  const rules = FAISCA_HOUSE_RULES.filter((rule) => (rule === 'antes') === fila)
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-4">
        <Pick
          id={`${id}-casas-mode`}
          label="Brincadeira"
          value={config.mode}
          options={[
            ['casas', 'Bichos nas casas'],
            ['fila', 'Fila das alturas'],
          ]}
          onChange={(mode) =>
            onConfig(
              mode === 'fila'
                ? {
                    ...config,
                    mode,
                    items: ['debinha', 'dede', 'zappy'],
                    clues: [
                      { item: 'debinha', rule: 'antes', other: 'dede' },
                      { item: 'dede', rule: 'antes', other: 'zappy' },
                    ],
                  }
                : {
                    ...config,
                    mode,
                    items: ['gato', 'cachorro', 'coelho'],
                    clues: [{ item: 'gato', rule: 'em', slot: 1 }],
                  },
            )
          }
        />
        {config.items.map((item, index) => (
          <Pick
            key={`${id}-casas-item-${index.toString()}`}
            id={`${id}-casas-item-${index}`}
            label={`${fila ? 'Criança' : 'Bicho'} ${index + 1}`}
            value={item}
            options={pool.map((value) => [value, HOUSE_ITEM_LABELS[value]] as const)}
            onChange={(next) =>
              onConfig({
                ...config,
                items: config.items.map((old, at) => (at === index ? next : old)),
              })
            }
          />
        ))}
      </div>
      <p className="text-sm font-medium">Pistas</p>
      <List
        id={`${id}-clue`}
        noun="pista"
        items={config.clues}
        min={1}
        max={3}
        onChange={(clues) => onConfig({ ...config, clues })}
        create={() =>
          fila
            ? {
                item: config.items[0] ?? 'ana',
                rule: 'antes' as const,
                other: config.items[1] ?? 'bia',
              }
            : { item: config.items[0] ?? 'gato', rule: 'nao_em' as const, slot: 0 }
        }
        render={(clue, index, set) => (
          <>
            <Pick
              id={`${id}-clue-${index}-item`}
              label={`Pista ${index + 1}: quem`}
              value={clue.item}
              options={itemOptions}
              onChange={(item) => set({ ...clue, item })}
            />
            <Pick
              id={`${id}-clue-${index}-rule`}
              label="Regra"
              value={clue.rule}
              options={rules.map((rule) => [rule, HOUSE_RULE_LABELS[rule]] as const)}
              onChange={(rule) => {
                const base = without(without(clue, 'slot'), 'other')
                set(
                  rule === 'em' || rule === 'nao_em'
                    ? { ...base, rule, slot: clue.slot ?? 0 }
                    : rule === 'antes' || rule === 'direita'
                      ? {
                          ...base,
                          rule,
                          other: clue.other ?? config.items.find((item) => item !== clue.item),
                        }
                      : { ...base, rule },
                )
              }}
            />
            {clue.slot !== undefined ? (
              <Pick
                id={`${id}-clue-${index}-slot`}
                label="Casa"
                value={String(clue.slot)}
                options={HOUSE_SLOTS.map((text, at) => [String(at), text] as const)}
                onChange={(slot) => set({ ...clue, slot: Number(slot) })}
              />
            ) : null}
            {clue.other !== undefined ? (
              <Pick
                id={`${id}-clue-${index}-other`}
                label="Que"
                value={clue.other}
                options={itemOptions}
                onChange={(other) => set({ ...clue, other })}
              />
            ) : null}
          </>
        )}
      />
      <p className="text-sm font-medium">Resposta: onde fica cada um</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {config.items.map((item, index) => (
          <Pick
            key={`${id}-casas-slot-${index.toString()}`}
            id={`${id}-casas-slot-${index}`}
            label={HOUSE_ITEM_LABELS[item]}
            value={String(solution.slots[index] ?? 0)}
            options={slots.map((text, at) => [String(at), text] as const)}
            onChange={(slot) =>
              onSolution({
                ...solution,
                slots: solution.slots.map((old, at) => (at === index ? Number(slot) : old)),
              })
            }
          />
        ))}
      </div>
    </div>
  )
}

export function CombinacoesFields({
  id,
  config,
  onConfig,
}: {
  id: string
  config: ConfigOf<'combinacoes'>
  onConfig: (config: ConfigOf<'combinacoes'>) => void
}) {
  const [rowPool, columnPool] = COMBO_GROUPS[config.theme]
  const toggle = (list: readonly ComboItem[], item: ComboItem, on: boolean) =>
    on ? [...list, item] : list.filter((value) => value !== item)
  return (
    <div className="flex flex-col gap-3">
      <Pick
        id={`${id}-combinacoes-theme`}
        label="Tema"
        value={config.theme}
        options={[
          ['roupas', 'Roupas do Zappy (chapéus × camisetas)'],
          ['sorvete', 'Sorvetes (sabores × coberturas)'],
          ['bandeiras', 'Bandeiras de duas listras (cima × baixo, cores diferentes)'],
        ]}
        onChange={(theme) =>
          onConfig({
            ...config,
            theme,
            rows: [...COMBO_GROUPS[theme][0].slice(0, 2)],
            columns: [...COMBO_GROUPS[theme][1].slice(0, 2)],
          })
        }
      />
      <p className="text-sm font-medium">Linhas da tabela</p>
      <div className="flex flex-wrap gap-4">
        {rowPool.map((item) => (
          <Check
            key={item}
            id={`${id}-combinacoes-row-${item}`}
            label={COMBO_LABELS[item]}
            checked={config.rows.includes(item)}
            onChange={(on) => onConfig({ ...config, rows: toggle(config.rows, item, on) })}
          />
        ))}
      </div>
      <p className="text-sm font-medium">Colunas da tabela</p>
      <div className="flex flex-wrap gap-4">
        {columnPool.map((item) => (
          <Check
            key={item}
            id={`${id}-combinacoes-column-${item}`}
            label={COMBO_LABELS[item]}
            checked={config.columns.includes(item)}
            onChange={(on) => onConfig({ ...config, columns: toggle(config.columns, item, on) })}
          />
        ))}
      </div>
    </div>
  )
}

// ── Cartão de desafio ─────────────────────────────────────────────────────────────────────

/** Os tipos de alternativa que valem para a brincadeira (a mesma regra do núcleo). */
export function cardKindsFor(config: FaiscaGameConfig): FaiscaCardOption['kind'][] {
  const kinds: FaiscaCardOption['kind'][] = ['numero']
  if (config.mechanic === 'planejamento') kinds.push('compra')
  // O Explorador confere as próprias alternativas (formas, setas, dias e peças, além de números; no
  // Intermediário também as figuras de casas, nas vistas, e a folha dobrada duas vezes; no Avançado,
  // as caixas de cubinhos e a bota girada).
  if (isExploradorGame(config))
    return [...kinds, 'forma', 'seta', 'dia', 'peca', 'figura', 'folha', 'caixa', 'bota', 'texto']
  if (config.mechanic === 'caminho') kinds.push('casa')
  if (config.mechanic === 'espelho' && config.mode === 'dobra') kinds.push('folha')
  if (config.mechanic === 'montagem') kinds.push('peca')
  if (config.mechanic === 'roda' || config.mechanic === 'noites') kinds.push('dia')
  if (config.mechanic === 'casas' && config.mode !== 'casas') kinds.push('pessoas')
  if (config.mechanic === 'medir' && config.trails) kinds.push('trilha')
  if (config.mechanic === 'dominos') kinds.push('figura')
  if (config.mechanic === 'cubos3d' && config.view) kinds.push('vista')
  return kinds
}

function newOption(
  kind: FaiscaCardOption['kind'],
  index: number,
  config: FaiscaGameConfig,
): FaiscaCardOption {
  switch (kind) {
    case 'compra': {
      // O catálogo financeiro fornece a ilustração de cada alternativa.
      const option = config.card?.options[index]
      if (option?.kind !== 'compra') throw new Error('Escolha uma rodada financeira pronta.')
      return option
    }
    case 'numero':
      return { kind, value: index + 1 }
    case 'casa':
      return { kind, x: index, y: 0 }
    case 'folha':
      return { kind, marks: [{ shape: 'bola', x: index, y: 0 }] }
    case 'peca':
      return {
        kind,
        cells: Array.from({ length: index + 1 }, (_, at) => [at, 0] as const),
        color: 'azul',
      }
    case 'dia':
      return { kind, day: index }
    case 'pessoas':
      return {
        kind,
        ids: config.mechanic === 'casas' && config.items[index] ? [config.items[index]] : [],
      }
    case 'trilha':
      return {
        kind,
        id:
          (config.mechanic === 'medir' ? config.trails?.[index]?.id : undefined) ??
          (config.mechanic === 'medir' ? config.trails?.[0]?.id : undefined) ??
          'a',
      }
    case 'figura':
      return {
        kind,
        cells: Array.from({ length: index + 2 }, (_, at) => [at, 0] as const),
        label: `fila de ${index + 2}`,
      }
    case 'vista':
      return { kind, cells: Array.from({ length: index + 1 }, (_, at) => [at % 3, 2] as const) }
    case 'forma':
      return { kind, shape: EXPLORADOR_SHAPES[index % EXPLORADOR_SHAPES.length] ?? 'bola' }
    case 'seta':
      return { kind, arrow: EXPLORADOR_ARROWS[index % EXPLORADOR_ARROWS.length] ?? 'cima' }
    case 'caixa':
      return { kind, w: 2, d: 2, h: 1 + (index % 3) }
    case 'texto':
      return { kind, label: `resposta ${index + 1}` }
    case 'bota':
      return {
        kind,
        aponta: EXPLORADOR_BOOT_DIRECTIONS[index % EXPLORADOR_BOOT_DIRECTIONS.length] ?? 'direita',
        espelhada: index % 2 === 1,
      }
  }
}

function CardOptionFields({
  id,
  option,
  index,
  config,
  onChange,
}: {
  id: string
  option: FaiscaCardOption
  index: number
  config: FaiscaGameConfig
  onChange: (option: FaiscaCardOption) => void
}) {
  const letter = FAISCA_CARD_LETTERS[index]
  const kinds = cardKindsFor(config)
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <Pick
          id={`${id}-kind`}
          label={`Alternativa ${letter}`}
          value={option.kind}
          options={kinds.map((kind) => [kind, CARD_KIND_LABELS[kind]] as const)}
          onChange={(kind) => onChange(newOption(kind, index, config))}
        />
        {option.kind === 'numero' ? (
          <IntField
            id={`${id}-value`}
            label="Número"
            value={option.value}
            min={0}
            max={isExploradorGame(config) ? 999 : 20}
            onChange={(value) => onChange({ ...option, value })}
          />
        ) : null}
        {option.kind === 'casa' ? (
          <XY
            id={`${id}-cell`}
            label="Casa"
            value={option}
            max={[9, 9]}
            onChange={(xy) => onChange({ ...option, ...xy })}
          />
        ) : null}
        {option.kind === 'dia' ? (
          <Pick
            id={`${id}-day`}
            label="Dia"
            value={String(option.day)}
            options={dayOptions}
            onChange={(day) => onChange({ ...option, day: Number(day) })}
          />
        ) : null}
        {option.kind === 'trilha' && config.mechanic === 'medir' ? (
          <Pick
            id={`${id}-trail`}
            label="Caminho"
            value={option.id}
            options={(config.trails ?? []).map(
              (trail) => [trail.id, trail.id.toUpperCase()] as const,
            )}
            onChange={(trail) => onChange({ ...option, id: trail })}
          />
        ) : null}
        {option.kind === 'figura' ? (
          <Field label="Como o Zappy lê a figura" htmlFor={`${id}-figure-label`}>
            <Input
              id={`${id}-figure-label`}
              value={option.label}
              maxLength={40}
              onChange={(event) => onChange({ ...option, label: event.target.value })}
            />
          </Field>
        ) : null}
        {option.kind === 'forma' ? (
          <Pick
            id={`${id}-shape`}
            label="Forma"
            value={option.shape}
            options={EXPLORADOR_SHAPES.map((shape) => [shape, shape] as const)}
            onChange={(shape) => onChange({ ...option, shape })}
          />
        ) : null}
        {option.kind === 'seta' ? (
          <Pick
            id={`${id}-arrow`}
            label="Seta"
            value={option.arrow}
            options={EXPLORADOR_ARROWS.map((arrow) => [arrow, arrow] as const)}
            onChange={(arrow) => onChange({ ...option, arrow })}
          />
        ) : null}
        {option.kind === 'caixa' ? (
          <>
            <IntField
              id={`${id}-w`}
              label="Largura"
              value={option.w}
              min={1}
              max={4}
              onChange={(w) => onChange({ ...option, w })}
            />
            <IntField
              id={`${id}-d`}
              label="Fundo"
              value={option.d}
              min={1}
              max={4}
              onChange={(d) => onChange({ ...option, d })}
            />
            <IntField
              id={`${id}-h`}
              label="Altura"
              value={option.h}
              min={1}
              max={4}
              onChange={(h) => onChange({ ...option, h })}
            />
          </>
        ) : null}
        {option.kind === 'texto' ? (
          <Field label="Texto" htmlFor={`${id}-texto`}>
            <Input
              id={`${id}-texto`}
              value={option.label}
              maxLength={60}
              onChange={(event) => onChange({ ...option, label: event.target.value })}
            />
          </Field>
        ) : null}
        {option.kind === 'bota' ? (
          <>
            <Pick
              id={`${id}-aponta`}
              label="Bico para"
              value={option.aponta}
              options={EXPLORADOR_BOOT_DIRECTIONS.map((aponta) => [aponta, aponta] as const)}
              onChange={(aponta) => onChange({ ...option, aponta })}
            />
            <Check
              id={`${id}-espelhada`}
              label="Espelhada"
              checked={option.espelhada}
              onChange={(espelhada) => onChange({ ...option, espelhada })}
            />
          </>
        ) : null}
        {option.kind === 'peca' ? (
          <Pick
            id={`${id}-color`}
            label="Cor"
            value={option.color}
            options={beadOptions}
            onChange={(color) => onChange({ ...option, color })}
          />
        ) : null}
      </div>
      {option.kind === 'pessoas' && config.mechanic === 'casas' ? (
        <div className="flex flex-wrap gap-4">
          {config.items.map((item) => (
            <Check
              key={item}
              id={`${id}-person-${item}`}
              label={HOUSE_ITEM_LABELS[item]}
              checked={option.ids.includes(item)}
              onChange={(on) =>
                onChange({
                  ...option,
                  ids: on
                    ? [...option.ids, item].slice(-2)
                    : option.ids.filter((value) => value !== item),
                })
              }
            />
          ))}
          <span className="text-sm text-muted-foreground">
            {config.mode === 'cadeiras'
              ? 'Nenhuma: “não dá para saber”. Duas: “uma ou outra”.'
              : 'Nenhuma: “não dá para saber”. Duas: “são iguais”.'}
          </span>
        </div>
      ) : null}
      {option.kind === 'peca' ? (
        <CellsList
          id={`${id}-piece`}
          noun="quadradinho"
          cells={option.cells}
          min={1}
          max={16}
          onChange={(cells) => onChange({ ...option, cells })}
        />
      ) : null}
      {option.kind === 'figura' ? (
        <CellsList
          id={`${id}-figure`}
          noun="casa"
          cells={option.cells}
          min={1}
          max={16}
          onChange={(cells) => onChange({ ...option, cells })}
        />
      ) : null}
      {option.kind === 'vista' ? (
        <CellsList
          id={`${id}-view`}
          noun="casa pintada (x, fundo; 0 é lá atrás)"
          cells={option.cells}
          min={1}
          max={9}
          onChange={(cells) => onChange({ ...option, cells })}
        />
      ) : null}
      {option.kind === 'folha' ? (
        <List
          id={`${id}-mark`}
          noun="furo"
          items={option.marks}
          min={1}
          max={8}
          onChange={(marks) => onChange({ ...option, marks })}
          create={() => ({ shape: 'bola' as const, x: 0, y: 0 })}
          render={(mark, at, set) => (
            <>
              <Pick
                id={`${id}-mark-${at}-shape`}
                label={`Furo ${at + 1}`}
                value={mark.shape}
                options={FAISCA_PAPER_SHAPES.map((shape) => [shape, SHAPE_LABELS[shape]] as const)}
                onChange={(shape) => set({ ...mark, shape })}
              />
              <XY
                id={`${id}-mark-${at}`}
                label="Lugar no papel aberto"
                value={mark}
                max={[7, 4]}
                onChange={(xy) => set({ ...mark, ...xy })}
              />
            </>
          )}
        />
      ) : null}
    </div>
  )
}

/**
 * Liga e desliga o cartão de desafio: na configuração, as cinco alternativas e a fala do
 * brinquedo; na solução (servidor), a certa e o porquê de cada errada.
 */
export function CardEditor({
  id,
  config,
  solution,
  onChange,
}: {
  id: string
  config: FaiscaGameConfig
  solution: FaiscaGameSolution
  onChange: (config: FaiscaGameConfig, solution: FaiscaGameSolution) => void
}) {
  const card = config.card
  const answer = solution.card
  return (
    <Optional
      id={`${id}-card`}
      label="Cartão de desafio: figura parada e alternativas com letra (rodada 3)"
      on={card !== undefined}
      onToggle={(on) =>
        on
          ? onChange(
              {
                ...config,
                card: {
                  options: [0, 1, 2, 3, 4].map((index) => newOption('numero', index, config)),
                  toyPrompt: 'Teste no brinquedo e depois escolha no cartão.',
                },
              } as FaiscaGameConfig,
              {
                ...solution,
                card: { answer: 0, reasons: ['', '', '', '', ''] },
              } as FaiscaGameSolution,
            )
          : onChange(
              without(config, 'card') as FaiscaGameConfig,
              without(solution, 'card') as FaiscaGameSolution,
            )
      }
    >
      {card ? (
        <div className="flex flex-col gap-3">
          <Field
            label="O que o Zappy diz ao abrir o brinquedo"
            htmlFor={`${id}-card-toy`}
            hint="“Testar no brinquedo” abre esta mesma brincadeira e conta como apoio."
          >
            <Input
              id={`${id}-card-toy`}
              value={card.toyPrompt}
              maxLength={200}
              onChange={(event) =>
                onChange(
                  {
                    ...config,
                    card: { ...card, toyPrompt: event.target.value },
                  } as FaiscaGameConfig,
                  solution,
                )
              }
            />
          </Field>
          <fieldset className="flex flex-wrap gap-4">
            <legend className="text-sm font-medium">Alternativa certa</legend>
            {FAISCA_CARD_LETTERS.slice(0, card.options.length).map((letter, index) => (
              <label key={letter} className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  id={`${id}-card-answer-${letter}`}
                  type="radio"
                  name={`${id}-card-answer`}
                  className={checkboxClass}
                  checked={answer?.answer === index}
                  onChange={() =>
                    onChange(config, {
                      ...solution,
                      card: { answer: index, reasons: answer?.reasons ?? ['', '', '', '', ''] },
                    } as FaiscaGameSolution)
                  }
                />
                {letter}
              </label>
            ))}
          </fieldset>
          <ol className="flex flex-col gap-2">
            {card.options.map((option, index) => (
              <li
                key={`${id}-card-option-${index.toString()}`}
                className="flex flex-col gap-2 rounded-xl border border-border p-3"
              >
                <CardOptionFields
                  id={`${id}-card-option-${index}`}
                  option={option}
                  index={index}
                  config={config}
                  onChange={(next) =>
                    onChange(
                      {
                        ...config,
                        card: {
                          ...card,
                          options: card.options.map((old, at) => (at === index ? next : old)),
                        },
                      } as FaiscaGameConfig,
                      solution,
                    )
                  }
                />
                {answer?.answer === index ? (
                  <p className="text-sm text-muted-foreground">
                    Esta é a certa: a comemoração usa a resposta comentada da rodada.
                  </p>
                ) : (
                  <Field
                    label={`Por que a ${FAISCA_CARD_LETTERS[index]} não serve`}
                    htmlFor={`${id}-card-reason-${index}`}
                  >
                    <Input
                      id={`${id}-card-reason-${index}`}
                      value={answer?.reasons[index] ?? ''}
                      maxLength={300}
                      onChange={(event) =>
                        onChange(config, {
                          ...solution,
                          card: {
                            answer: answer?.answer ?? 0,
                            reasons: (answer?.reasons ?? ['', '', '', '', '']).map((old, at) =>
                              at === index ? event.target.value : old,
                            ),
                          },
                        } as FaiscaGameSolution)
                      }
                    />
                  </Field>
                )}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </Optional>
  )
}
