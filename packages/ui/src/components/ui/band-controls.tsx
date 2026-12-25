'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
// `clsx` e não o `cn` (que leva o tailwind-merge, ~25 kB): estes controles entram na primeira
// tela das ferramentas (a lista do Estúdio tem teto, `initialBundleBudget.test.ts`) e só juntam
// as classes próprias com a do chamador, sem conflito de utilitárias para resolver.
import { clsx as cn } from 'clsx'
import { Check, ChevronDown } from 'lucide-react'
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'

/**
 * Os controles da faixa (proposta "Atividades, perfil, apoios e ferramentas nas 7 faixas",
 * 12/12/2026): o `Interruptor` no lugar da caixa de marcar, a `Escolha` no lugar da lista de
 * escolha e do rádio, e os `Dias` no lugar da data nativa. Um desenho para cada faixa, nas medidas
 * dos tokens que o host põe no <html> (`--fx-int-w`, `--fx-toque`, `--fx-raio`, `--fx-relevo`; ver
 * `ui/src/kids/regua.css`). Onde a régua não é carregada (o Família), valem as medidas do meio da
 * escala. O desenho mora em `src/styles/band-controls.css` (importada pelo `tool-chrome.css`).
 *
 * `faixa` só escolhe o que muda de ESTRUTURA: o "Ligado/Desligado" escrito (Faísca e Explorador),
 * os cartões com ícone da `Escolha` (Faísca e Explorador) e o jeito do ícone da linha (ladrilho
 * colorido até o Inventor, traço com marcador no Arquiteto e no Visionário, traço no Realizador).
 */
export type FaixaDosControles = AgeBand | null | undefined

/** A Faísca e o Explorador: o estado escrito ao lado do trilho e as escolhas em cartões. */
export function faixaPequena(faixa: FaixaDosControles): boolean {
  return faixa === 'faisca' || faixa === 'explorador'
}

/** O jeito do ícone da linha: ladrilho colorido, traço com marcador da cor, ou só traço. */
export function jeitoDoIcone(faixa: FaixaDosControles): 'ladrilho' | 'marcador' | 'traco' {
  if (
    faixa === 'faisca' ||
    faixa === 'explorador' ||
    faixa === 'construtor' ||
    faixa === 'inventor'
  )
    return 'ladrilho'
  if (faixa === 'arquiteto' || faixa === 'visionario') return 'marcador'
  return 'traco'
}

// ── Interruptor ──────────────────────────────────────────────────────────────────

/**
 * O interruptor: um `<input type="checkbox" role="switch">` escondido para os olhos (é ele que o
 * teclado e o leitor de tela usam) e o trilho desenhado por cima. Quem chama dá o nome (`nome`, ou
 * `aria-labelledby` pela linha). Na Faísca e no Explorador o estado aparece escrito ("Ligado" /
 * "Desligado"), para o Ouvir ler e para quem ainda lê pouco reconhecer a palavra.
 */
export function Interruptor({
  ligado,
  onMudar,
  nome,
  rotuloId,
  descricaoId,
  desligado = false,
  faixa,
  className,
}: {
  ligado: boolean
  onMudar: (ligado: boolean) => void
  /** O nome falado, quando não há uma linha com título (`rotuloId`). */
  nome?: string
  rotuloId?: string
  descricaoId?: string
  desligado?: boolean
  faixa?: FaixaDosControles
  className?: string
}) {
  const escrito = faixaPequena(faixa)
  return (
    <span
      className={cn('sz-int', className)}
      data-on={ligado ? 'true' : 'false'}
      data-faixa={faixa ?? undefined}
    >
      <input
        type="checkbox"
        role="switch"
        className="sz-int__campo"
        checked={ligado}
        aria-checked={ligado}
        aria-label={rotuloId ? undefined : nome}
        aria-labelledby={rotuloId}
        aria-describedby={descricaoId}
        disabled={desligado}
        onChange={(event) => onMudar(event.target.checked)}
      />
      {escrito ? (
        <span className="sz-int__estado" aria-hidden>
          {ligado ? 'Ligado' : 'Desligado'}
        </span>
      ) : null}
      <span className="sz-int__trilho" aria-hidden />
    </span>
  )
}

/**
 * A linha com ícone, nome, uma frase do que a opção faz e o `Interruptor` (o desenho da linha
 * "Botões maiores" da Faísca, levado às 7 faixas). A linha inteira é o rótulo: tocar em qualquer
 * parte muda o interruptor.
 */
export function LinhaInterruptor({
  icone,
  cor,
  titulo,
  frase,
  ligado,
  onMudar,
  desligado = false,
  faixa,
  className,
}: {
  icone: ReactNode
  /** A cor do ladrilho (ou do traço e do marcador, nas faixas mais velhas). */
  cor: string
  titulo: string
  frase?: string
  ligado: boolean
  onMudar: (ligado: boolean) => void
  desligado?: boolean
  faixa?: FaixaDosControles
  className?: string
}) {
  const id = useId()
  const jeito = jeitoDoIcone(faixa)
  return (
    <label
      className={cn('sz-op-linha', className)}
      data-faixa={faixa ?? undefined}
      data-desligado={desligado ? 'true' : undefined}
      style={{ '--sz-op-cor': cor } as CSSProperties}
    >
      <span className="sz-op-linha__icone" data-jeito={jeito} aria-hidden>
        {icone}
        {jeito === 'marcador' ? <i className="sz-op-linha__marcador" /> : null}
      </span>
      <span className="sz-op-linha__texto">
        <b id={`${id}-t`}>{titulo}</b>
        {frase ? <small id={`${id}-f`}>{frase}</small> : null}
      </span>
      <Interruptor
        ligado={ligado}
        onMudar={onMudar}
        rotuloId={`${id}-t`}
        descricaoId={frase ? `${id}-f` : undefined}
        desligado={desligado}
        faixa={faixa}
      />
    </label>
  )
}

// ── Escolha ──────────────────────────────────────────────────────────────────────

export interface OpcaoDaEscolha<V extends string> {
  valor: V
  rotulo: string
  /** Uma frase curta embaixo do rótulo (as respostas do Arquiteto). */
  frase?: string
  /** O ícone do cartão (Faísca e Explorador) ou ao lado do rótulo (as outras faixas). */
  icone?: ReactNode
  /** A cor do ladrilho do ícone, nos cartões. */
  cor?: string
}

/** Até quatro opções ficam à vista, lado a lado; mais que isso vira a lista que abre por baixo. */
export const ESCOLHA_MAXIMO_A_VISTA = 4

/**
 * A escolha da faixa: até 4 opções em botões lado a lado (`aria-pressed`, o marcado em relevo na
 * cor de ação); na Faísca e no Explorador, com ícone, em cartões. Mais de 4 opções vira uma lista
 * que abre por baixo, com o mesmo desenho (`ListaDaEscolha`).
 */
export function Escolha<V extends string>({
  rotulo,
  rotuloOculto = false,
  opcoes,
  valor,
  onMudar,
  desligado = false,
  faixa,
  className,
}: {
  rotulo: string
  /** O rótulo só para o leitor de tela (quando a tela já tem um título acima). */
  rotuloOculto?: boolean
  opcoes: readonly OpcaoDaEscolha<V>[]
  valor: V | null | undefined
  onMudar: (valor: V) => void
  desligado?: boolean
  faixa?: FaixaDosControles
  className?: string
}) {
  const id = useId()
  if (opcoes.length > ESCOLHA_MAXIMO_A_VISTA)
    return (
      <ListaDaEscolha
        rotulo={rotulo}
        rotuloOculto={rotuloOculto}
        opcoes={opcoes}
        valor={valor}
        onMudar={onMudar}
        desligado={desligado}
        faixa={faixa}
        className={className}
      />
    )
  const cartoes = faixaPequena(faixa) && opcoes.every((opcao) => opcao.icone)
  return (
    <div className={cn('sz-escolha-bloco', className)} data-faixa={faixa ?? undefined}>
      <p id={`${id}-r`} className={rotuloOculto ? 'sz-escolha__oculto' : 'sz-escolha__rotulo'}>
        {rotulo}
      </p>
      <div
        role="group"
        aria-labelledby={`${id}-r`}
        className="sz-escolha"
        data-cartoes={cartoes ? 'true' : undefined}
        data-faixa={faixa ?? undefined}
      >
        {opcoes.map((opcao) => {
          const marcado = opcao.valor === valor
          return (
            <button
              key={opcao.valor}
              type="button"
              className="sz-escolha__opcao"
              aria-pressed={marcado}
              disabled={desligado}
              onClick={() => {
                if (!marcado) onMudar(opcao.valor)
              }}
            >
              {opcao.icone ? (
                <span
                  className="sz-escolha__icone"
                  style={opcao.cor ? ({ '--sz-op-cor': opcao.cor } as CSSProperties) : undefined}
                  aria-hidden
                >
                  {opcao.icone}
                </span>
              ) : null}
              <span className="sz-escolha__texto">
                <b>{opcao.rotulo}</b>
                {opcao.frase ? <small>{opcao.frase}</small> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * A lista que abre por baixo (mais de 4 opções): um botão com `aria-haspopup="listbox"` e a lista
 * `role="listbox"`. Setas, Home e End andam; Enter ou espaço escolhem; Esc e Tab fecham; o foco volta
 * ao botão. Clicar fora fecha.
 */
export function ListaDaEscolha<V extends string>({
  rotulo,
  rotuloOculto = false,
  opcoes,
  valor,
  onMudar,
  desligado = false,
  faixa,
  className,
  vazio = 'Escolha uma opção',
}: {
  rotulo: string
  rotuloOculto?: boolean
  opcoes: readonly OpcaoDaEscolha<V>[]
  valor: V | null | undefined
  onMudar: (valor: V) => void
  desligado?: boolean
  faixa?: FaixaDosControles
  className?: string
  /**
   * O texto do botão quando nada está escolhido (C4, 12/12/2026): a lista que é uma AÇÃO, como o
   * "Mover para grupo…" do Molda, fica sempre sem valor e mostra o convite.
   */
  vazio?: string
}) {
  const id = useId()
  const [aberta, setAberta] = useState(false)
  const marcada = Math.max(
    0,
    opcoes.findIndex((opcao) => opcao.valor === valor),
  )
  const [ativa, setAtiva] = useState(marcada)
  const raiz = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const atual = opcoes.find((opcao) => opcao.valor === valor)

  useEffect(() => {
    if (!aberta) return
    lista.current?.focus()
    const fora = (event: PointerEvent) => {
      if (event.target instanceof Node && !raiz.current?.contains(event.target)) setAberta(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberta])

  function abrir() {
    if (desligado) return
    setAtiva(marcada)
    setAberta(true)
  }
  function fechar(devolverFoco = true) {
    setAberta(false)
    if (devolverFoco) botao.current?.focus()
  }
  function escolher(indice: number) {
    const opcao = opcoes[indice]
    if (!opcao) return
    if (opcao.valor !== valor) onMudar(opcao.valor)
    fechar()
  }
  function teclaNoBotao(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      abrir()
    }
  }
  function teclaNaLista(event: KeyboardEvent<HTMLDivElement>) {
    const ultimo = opcoes.length - 1
    if (event.key === 'ArrowDown') setAtiva((i) => Math.min(ultimo, i + 1))
    else if (event.key === 'ArrowUp') setAtiva((i) => Math.max(0, i - 1))
    else if (event.key === 'Home') setAtiva(0)
    else if (event.key === 'End') setAtiva(ultimo)
    else if (event.key === 'Enter' || event.key === ' ') escolher(ativa)
    else if (event.key === 'Escape') fechar()
    else if (event.key === 'Tab') {
      setAberta(false)
      return
    } else return
    event.preventDefault()
  }

  return (
    <div
      ref={raiz}
      className={cn('sz-escolha-bloco sz-escolha-lista', className)}
      data-faixa={faixa ?? undefined}
    >
      <p id={`${id}-r`} className={rotuloOculto ? 'sz-escolha__oculto' : 'sz-escolha__rotulo'}>
        {rotulo}
      </p>
      <button
        ref={botao}
        type="button"
        className="sz-escolha__opcao sz-escolha-lista__botao"
        aria-haspopup="listbox"
        aria-expanded={aberta}
        aria-controls={`${id}-l`}
        aria-labelledby={`${id}-r ${id}-v`}
        disabled={desligado}
        onClick={() => (aberta ? fechar() : abrir())}
        onKeyDown={teclaNoBotao}
      >
        <span id={`${id}-v`} className="sz-escolha__texto">
          <b>{atual?.rotulo ?? vazio}</b>
        </span>
        <ChevronDown className="sz-escolha-lista__seta" aria-hidden />
      </button>
      <div
        ref={lista}
        id={`${id}-l`}
        role="listbox"
        tabIndex={-1}
        hidden={!aberta}
        aria-labelledby={`${id}-r`}
        aria-activedescendant={aberta ? `${id}-o${ativa}` : undefined}
        className="sz-escolha-lista__opcoes"
        onKeyDown={teclaNaLista}
      >
        {opcoes.map((opcao, indice) => (
          // O teclado mora na lista (`aria-activedescendant`); a opção só recebe o clique.
          <div
            key={opcao.valor}
            id={`${id}-o${indice}`}
            role="option"
            tabIndex={-1}
            aria-selected={opcao.valor === valor}
            data-ativa={indice === ativa ? 'true' : undefined}
            className="sz-escolha-lista__opcao"
            onPointerMove={() => setAtiva(indice)}
            onClick={() => escolher(indice)}
          >
            <span>{opcao.rotulo}</span>
            {opcao.valor === valor ? <Check className="size-4" aria-hidden /> : null}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Dias ─────────────────────────────────────────────────────────────────────────

const SEMANA_CURTA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
const SEMANA_LONGA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** A data local em `AAAA-MM-DD` (o formato da data nativa que os `Dias` substituem). */
export function diaIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

function deIso(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(ano ?? 1970, (mes ?? 1) - 1, dia ?? 1)
}

/** "sábado, 13 de março": o nome falado de cada pastilha. */
export function diaPorExtenso(iso: string): string {
  const data = deIso(iso)
  return `${SEMANA_LONGA[data.getDay()]}, ${data.getDate()} de ${MESES[data.getMonth()]}`
}

/** Os próximos `quantos` dias a partir de `hoje`, em `AAAA-MM-DD`. */
export function proximosDias(hoje: Date, quantos: number): string[] {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return Array.from({ length: quantos }, (_, i) =>
    diaIso(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)),
  )
}

export interface PeriodoDosDias {
  inicio: string | null
  fim: string | null
}

/**
 * O próximo período depois de um toque: sem começo (ou com o período fechado), o toque marca o
 * começo; com o começo marcado, marca o fim (antes do começo, os dois trocam de lugar).
 */
export function tocarDia(periodo: PeriodoDosDias, dia: string): PeriodoDosDias {
  if (!periodo.inicio || periodo.fim) return { inicio: dia, fim: null }
  return dia < periodo.inicio
    ? { inicio: dia, fim: periodo.inicio }
    : { inicio: periodo.inicio, fim: dia }
}

/**
 * A fila dos próximos dias em pastilhas ("Proteja sua sequência"): tocar no primeiro e no último
 * dia. As pontas ficam na cor de ação; o meio, no tom claro dela. Cada pastilha é um botão com o
 * dia por extenso como nome e `aria-pressed` quando está no período.
 */
export function Dias({
  rotulo,
  periodo,
  onMudar,
  hoje,
  quantos = 14,
  desligado = false,
  faixa,
  className,
}: {
  rotulo: string
  periodo: PeriodoDosDias
  onMudar: (periodo: PeriodoDosDias) => void
  /** O primeiro dia da fila (quem chama passa a data de hoje; nos testes, uma fixa). */
  hoje: Date
  quantos?: number
  desligado?: boolean
  faixa?: FaixaDosControles
  className?: string
}) {
  const dias = proximosDias(hoje, quantos)
  const fim = periodo.fim ?? periodo.inicio
  return (
    <div
      role="group"
      aria-label={rotulo}
      className={cn('sz-dias', className)}
      data-faixa={faixa ?? undefined}
    >
      {dias.map((dia) => {
        const data = deIso(dia)
        const ponta = dia === periodo.inicio || dia === periodo.fim
        const meio = !ponta && !!periodo.inicio && !!fim && dia > periodo.inicio && dia < fim
        return (
          <button
            key={dia}
            type="button"
            className="sz-dia"
            data-dia={dia}
            data-ponta={ponta ? 'true' : undefined}
            data-meio={meio ? 'true' : undefined}
            aria-pressed={ponta || meio}
            aria-label={diaPorExtenso(dia)}
            disabled={desligado}
            onClick={() => onMudar(tocarDia(periodo, dia))}
          >
            <small aria-hidden>{SEMANA_CURTA[data.getDay()]}</small>
            <b aria-hidden>{data.getDate()}</b>
          </button>
        )
      })}
    </div>
  )
}
