import {
  type AppDoComputador,
  type Machine,
  type MachineFile,
  marcaDe,
  type SimConfig,
  type VirtualFile,
} from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  type ArquivoNaTela,
  Comando,
  Programa as JanelaDoPrograma,
  NOME_DO_TIPO,
  Quadradinhos,
  type TintaDoPc,
} from '@sistemazero/ui/kids/computador'
import { ListChecks, PanelsTopLeft } from 'lucide-react'
import {
  type ComponentProps,
  createContext,
  lazy,
  type ReactNode,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { desde } from '../kids'
import { Figura } from './figura'
import type { Programa } from './programas'
import { aplicativos } from './suite/modelo'

/** A prévia é inerte, inclusive para os atalhos ouvidos no documento. */
export const EmDemonstracao = createContext(false)
type PropsDaJanela = ComponentProps<typeof JanelaDoPrograma>

/** O que cada programa recebe do computador. */
export interface Tela {
  memoriaDaMissao?: Map<string, unknown>
  historico?: readonly import('@sistemazero/core/activity-games/simulador').Command[]
  perfilLivre?: string
  bloqueada?: boolean
  c: SimConfig
  s: Machine
  faixa: AgeBand
  programa: Programa
  /** Faz uma ação. Quando não dá, o Zappy explica no balão e a resposta é `false`. */
  act: (chave: string, valor: string | number, feito?: string) => boolean
  /** O que o Zappy diz agora, no lugar do pedido. */
  dizer: (texto: string) => void
  abrir: (app: AppDoComputador) => void
  /** Abre o arquivo no programa dele. `false`: ninguém nesta missão abre este tipo. */
  ler: (f: VirtualFile) => boolean
  pesquisa?: { celulas: string[]; preencher: (valores: string[]) => void }
  verEmArquivos?: (f: MachineFile) => void
  /** O que revisar, depois de Conferir: `marcaDe('campo', id)` ou `marcaDe('arquivo', id)`. */
  marcas: ReadonlySet<string>
  /** Os botões da janela, dados pelo computador. */
  janela: Pick<
    PropsDaJanela,
    | 'emUso'
    | 'cheia'
    | 'onUsar'
    | 'onMinimizar'
    | 'onAumentar'
    | 'onFechar'
    | 'solta'
    | 'lado'
    | 'escondida'
  >
}

const FerramentaDaMissao = lazy(() => import('./suite/atividade'))

/** A janela do programa, com os botões que o computador deu a ela. */
export const Janela = ({
  tela,
  ...resto
}: { tela: Tela } & Pick<PropsDaJanela, 'children'> &
  Partial<Omit<PropsDaJanela, 'programa' | 'children'>>) => {
  const { c, programa } = tela
  const completa =
    tela.faixa === 'realizador' &&
    aplicativos.some((a) => a === programa.id) &&
    !resto.className?.includes('kz-programa--par')
  const [guiada, alternar] = useState(
    () =>
      !!(
        c.lab ||
        c.estudo ||
        c.workshop ||
        c.slides?.choices ||
        c.id === 'aq-0-12-4' ||
        c.id === 'aq-0-13-3'
      ),
  )
  const memoria = useRef(new Map())
  const mostrar = completa && !guiada
  const podeAlternar = completa && (programa.id !== 'Calculadora' || c.lab || c.workshop)
  const comandos = podeAlternar ? (
    <>
      <Comando
        icone={guiada ? PanelsTopLeft : ListChecks}
        compacto
        onClick={() => alternar(!guiada)}
      >
        {guiada ? `Abrir ${programa.nome}` : 'Etapas da missão'}
      </Comando>
      {guiada && resto.comandos}
    </>
  ) : (
    resto.comandos
  )
  return (
    <JanelaDoPrograma
      programa={tela.programa}
      {...tela.janela}
      {...resto}
      comandos={comandos}
      className={mostrar ? 'kz-com-suite' : resto.className}
    >
      {tela.c.treinoLivre && tela.programa.id === tela.c.apps[0] && (
        <button
          type="button"
          disabled={tela.bloqueada}
          className="kz-resposta-do-pc"
          onClick={() => tela.abrir('Digitação')}
        >
          Treino opcional · {tela.c.treinoLivre}
        </button>
      )}
      {mostrar ? (
        <Suspense fallback={resto.children}>
          <FerramentaDaMissao
            tela={tela}
            guia={() => alternar(true)}
            memoria={tela.memoriaDaMissao ?? memoria.current}
          />
        </Suspense>
      ) : (
        resto.children
      )}
    </JanelaDoPrograma>
  )
}

export const semInternet = (s: Machine) => s.values.net === 'off'

/* ── dinheiro e números ── */
export const reais = (n: number) =>
  `${n < 0 ? '− ' : ''}R$ ${Math.abs(n).toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
export const escrito = (n: number) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }).replace('-', '−')
export const plural = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`

/* ── o desenho em quadradinhos ── */
const TINTAS: Record<string, TintaDoPc> = {
  amarelo: { nome: 'Amarelo', cor: '#ffc02e' },
  vermelho: { nome: 'Vermelho', cor: '#ef5b4c' },
  verde: { nome: 'Verde', cor: '#17a562' },
  azul: { nome: 'Azul', cor: '#1b5cf3' },
  escuro: { nome: 'Escuro', cor: '#26324c' },
  claro: { nome: 'Claro', cor: '#7cc4ff' },
  laranja: { nome: 'Laranja', cor: '#ff8a3d' },
  roxo: { nome: 'Roxo', cor: '#7a4df6' },
}
export const tintasDe = (cores: readonly string[]) => cores.flatMap((k) => TINTAS[k] ?? [])

/** A figura de um arquivo de imagem: um desenho do catálogo ou o que a criança pintou. */
export function imagemDe(f: VirtualFile, tintas: readonly TintaDoPc[]): ReactNode {
  if (f.art) return <Figura nome={f.art} />
  const lado = Math.sqrt(f.body.length)
  return /^\d+$/.test(f.body) && Number.isInteger(lado) ? (
    <Quadradinhos rotulo="" pintura={f.body} tintas={tintas} lado={lado} />
  ) : (
    <Figura nome="cartaz" />
  )
}

/* ── arquivos na tela ── */
export const nomeDoLugar = (s: Machine, k: string) =>
  k === 'pc'
    ? 'Este PC'
    : k === 'nuvem'
      ? 'Nuvem'
      : k === 'lixo'
        ? 'Lixeira'
        : (s.files.find((f) => f.id === k)?.name ?? 'Este PC')

/** O arquivo que um programa mostra. O que foi para a Lixeira some dele também. */
export const abertoEm = (s: Machine, onde: string) =>
  s.files.find((f) => f.id === s.values[onde] && f.folder !== 'lixo')

export function naTela(tela: Tela, f: MachineFile, escolhidos: readonly string[]): ArquivoNaTela {
  const { s, faixa, marcas } = tela
  const dentro = (arquivos: readonly { folder: string }[]) =>
    arquivos.filter((x) => x.folder === f.id).length
  const itens = dentro(s.files)
  // A nota da pasta ("1 arquivo", "vazia") conta o começo: mexeu na pasta, quem conta é a tela.
  const mexeu = f.kind === 'pasta' && itens !== dentro(tela.c.files ?? [])
  return {
    id: f.id,
    nome: f.name,
    // Quem ainda não lê distingue o passarinho do violão pelo desenho, não pela nota musical.
    tipo: faixa === 'faisca' && f.kind === 'som' && f.art ? 'imagem' : f.kind,
    imagem: imagemDe(f, tintasDe(tela.c.draw?.colors ?? ['verde', 'azul', 'amarelo'])),
    nota:
      (mexeu ? undefined : f.note) ??
      (f.kind === 'pasta' && desde(faixa, 'construtor') && f.folder !== 'lixo'
        ? itens
          ? plural(itens, 'arquivo', 'arquivos')
          : 'vazia'
        : faixa === 'construtor' && f.folder !== 'lixo'
          ? NOME_DO_TIPO[f.kind]
          : undefined),
    escolhido: escolhidos.includes(f.id),
    novo: s.values.chegou === f.id && f.folder !== 'lixo',
    naNuvem: f.folder === 'nuvem',
    revisar: marcas.has(marcaDe('arquivo', f.origin)),
  }
}

/** Escuta os atalhos do teclado só quando o foco não está num campo de escrever. */
export function escrevendo(alvo: EventTarget) {
  return (
    alvo instanceof HTMLInputElement ||
    alvo instanceof HTMLTextAreaElement ||
    alvo instanceof HTMLSelectElement
  )
}

/**
 * Os atalhos do programa em uso. Fora do computador, e com um texto da página selecionado, o teclado
 * continua do navegador.
 */
export function useAtalhos(ligado: boolean, atalho: (tecla: string, e: KeyboardEvent) => boolean) {
  const demonstracao = useContext(EmDemonstracao)
  const agora = useRef(atalho)
  agora.current = atalho
  useEffect(() => {
    if (!ligado || demonstracao) return
    const ouvir = (e: KeyboardEvent) => {
      const alvo = e.target
      if (e.defaultPrevented || !(alvo instanceof Element)) return
      if (alvo.closest('.kz-suite')) return
      if (alvo !== document.body && !alvo.closest('.kz-computador')) return
      const ctrl = e.ctrlKey || e.metaKey
      const tecla = `${ctrl ? 'Ctrl ' : ''}${e.key.length === 1 ? e.key.toUpperCase() : e.key}`
      // No campo de escrever, copiar e colar são do texto.
      if (escrevendo(alvo) && !['Ctrl S', 'Ctrl B'].includes(tecla)) return
      if (ctrl && !escrevendo(alvo) && window.getSelection()?.toString()) return
      if (agora.current(tecla, e)) e.preventDefault()
    }
    document.addEventListener('keydown', ouvir)
    return () => document.removeEventListener('keydown', ouvir)
  }, [ligado, demonstracao])
}

/** Um campo que nasce por um toque já recebe o foco. */
export function useFocoAoNascer<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return ref
}

export type TelaDaPratica = Pick<
  Tela,
  'c' | 's' | 'act' | 'faixa' | 'programa' | 'janela' | 'bloqueada' | 'perfilLivre'
>
