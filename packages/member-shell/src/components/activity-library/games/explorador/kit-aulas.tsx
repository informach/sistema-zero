'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useCallback, useContext, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { FormatoDoPalco } from '../formato-do-palco'
import { BALOO, COR, NUNITO, Quadro, useRetrato } from './m1-pecas'

/**
 * O kit comum das experiências das aulas do Construtor (`aula_con_*`) e do Inventor (`aula_inv_*`),
 * como nos protótipos dos canvas de 18/12/2026 (`gen-aulas-con/base.py`, `gen-aulas-inv/base.py`).
 * As coordenadas são as do quadro do brinquedo (1152 × 552): as do protótipo, que são da tela
 * (1200 × 800), menos 24 e 112.
 *
 * - `QuadroAula`: o quadro com as cores do tema (`config.tema`), o plano no alto, e, no Inventor,
 *   a previsão antes de jogar (cobre o brinquedo até a escolha), o selo “Previsão: …” e o
 *   “Por quê?” depois do acerto (os três cartões; o errado treme, o Zappy diz o porquê).
 * - `useTeclado`, `TecladoAula`, `LacunaAula`: o registro parcial pelo teclado numérico de toque
 *   (1–9, apagar, 0, ✓). Nada de teclado do aparelho: os algarismos aparecem dentro da lacuna.
 *   O ✓ entrega o número à aula (`onPronto`), que o põe na jogada e decide; o servidor confere e
 *   devolve `lacuna-<i>` no número errado (a lacuna treme e fica vermelha até a criança digitar).
 */

export const AULA_LARGURA = 1152
export const AULA_ALTURA = 552
/** A altura da faixa do plano, no alto do quadro. */
const FAIXA_DO_PLANO = 58

// ── Tema ───────────────────────────────────────────────────────────────────────────────────
export type TemaAula = Readonly<{
  main: string
  step: string
  bg: string
  light: string
  edge: string
  deep: string
  board: string
}>

const mistura = (a: string, b: string, k: number) => {
  const canais = (cor: string) => [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16))
  const x = canais(a)
  const y = canais(b)
  return `#${x
    .map((c, i) =>
      Math.round(c + ((y[i] ?? c) - c) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Os temas do Construtor (A–E), escolhidos à mão no protótipo. */
const TEMAS_FIXOS: Readonly<Record<string, TemaAula>> = {
  '#1b5cf3': {
    main: '#1b5cf3',
    step: '#1343b8',
    bg: '#dde7fb',
    light: '#c4d5fb',
    edge: '#a9c4ff',
    deep: '#0a2a7a',
    board: '#f5f8ff',
  },
  '#0b7a54': {
    main: '#0b7a54',
    step: '#075c3f',
    bg: '#d9efe4',
    light: '#bfe3cf',
    edge: '#9cd1b5',
    deep: '#06472f',
    board: '#f4fcf7',
  },
  '#6637ca': {
    main: '#6637ca',
    step: '#4b22a3',
    bg: '#e6e0f8',
    light: '#d4caf3',
    edge: '#c1adee',
    deep: '#402184',
    board: '#faf7ff',
  },
  '#b5470a': {
    main: '#b5470a',
    step: '#8a3506',
    bg: '#fbe6d8',
    light: '#f6cdb3',
    edge: '#edbb99',
    deep: '#702900',
    board: '#fff9f4',
  },
  '#a51957': {
    main: '#a51957',
    step: '#741040',
    bg: '#f7deea',
    light: '#efc2d7',
    edge: '#ec9cbd',
    deep: '#730d39',
    board: '#fff6fa',
  },
}

/**
 * As cores do tema a partir da principal (`config.tema`): as do Construtor vêm da tabela do
 * protótipo; as outras (Inventor), da mesma mistura do protótipo. Sem tema, o azul.
 */
export function temaAula(principal: string | undefined): TemaAula {
  const main = principal ?? '#1b5cf3'
  return (
    TEMAS_FIXOS[main] ?? {
      main,
      step: mistura(main, '#000000', 0.28),
      bg: mistura(main, '#ffffff', 0.85),
      light: mistura(main, '#ffffff', 0.74),
      edge: mistura(main, '#ffffff', 0.58),
      deep: mistura(main, '#000000', 0.5),
      board: mistura(main, '#ffffff', 0.965),
    }
  )
}

/** As variáveis do tema para as peças comuns (`COR.ilha…`, `PainelPorque`). */
export const varsTema = (tema: TemaAula): CSSProperties =>
  ({
    '--fg-ilha': tema.main,
    '--fg-ilha-escura': tema.deep,
    '--fg-ilha-linha': tema.edge,
    '--fg-ilha-clara': tema.light,
  }) as CSSProperties

// ── O quadro da aula, com o plano, a previsão e o “Por quê?” ─────────────────────────────────
type KitConfigTela = Readonly<{
  apoio?: { estrategias: readonly string[]; sondagem?: readonly [string, string] }
  tema?: string
  plano?: readonly string[]
  previsao?: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque?: Readonly<{ pergunta: string; itens: readonly string[] }>
  revisao?: RevisaoTela
  fronteira?: FronteiraTela
  situacao?: SituacaoTela
}>
type KitJogadaTela = Readonly<{
  direta?: number | null
  previsao?: number | null
  porque?: number | null
  revisaoLinha?: number | null
  revisaoCorrecao?: number | null
  fronteiraCaso?: number | null
  fronteiraCondicao?: number | null
  situacaoMetodo?: number | null
  situacaoRazao?: number | null
}>
/** A situação nova do Realizador, como a config pública traz. */
export type SituacaoTela = Readonly<{
  contexto: string
  pedido?: string
  metodos: readonly string[]
  pergunta: string
  razoes: readonly string[]
}>
/** A fronteira do Visionário, como a config pública traz. */
export type FronteiraTela = Readonly<{
  afirmacao: string
  pedido?: string
  casos: readonly string[]
  pergunta: string
  condicoes: readonly string[]
}>
/** A revisão do Arquiteto, como a config pública traz. */
export type RevisaoTela = Readonly<{
  titulo: string
  pedido?: string
  linhas: readonly string[]
  pergunta: string
  itens: readonly string[]
}>

/**
 * O quadro do brinquedo de uma aula do Construtor ou do Inventor. `passo` é o passo do plano em
 * que a criança está (0, 1, …; os anteriores ficam feitos); com `disabled` (passou), todos feitos.
 * No Inventor, a previsão cobre o brinquedo até a escolha (`onPlay` com `previsao`), e o
 * “Por quê?” abre quando o servidor pede (`porque` nas marcas) ou depois da escolha (`onDecide`
 * com `porque`). No Arquiteto, no lugar do “Por quê?”, a revisão da solução de um colega abre
 * quando o servidor pede (`revisao` nas marcas): a criança toca a linha com o erro e depois
 * escolhe a correção (`onDecide` com `revisaoLinha` / `revisaoCorrecao`). No Visionário, a
 * fronteira abre do mesmo jeito (`fronteira` nas marcas): a pessoa toca o caso que testa a
 * afirmação e depois a condição que a deixa verdadeira (`onDecide` com `fronteiraCaso` /
 * `fronteiraCondicao`). No Realizador, a situação nova abre do mesmo jeito (`situacao` nas marcas):
 * a pessoa toca o caminho que usa a mesma matemática e depois a razão (`onDecide` com
 * `situacaoMetodo` / `situacaoRazao`). O brinquedo vai em `children`, nas coordenadas do quadro.
 */
export function QuadroAula<P extends KitJogadaTela>({
  config,
  play,
  marks,
  disabled,
  passo,
  onPlay,
  onDecide,
  medidas: pedidas,
  children,
}: Readonly<{
  config: KitConfigTela
  play: P
  marks: ReadonlySet<string>
  disabled: boolean
  passo: number
  onPlay: (play: P) => void
  onDecide?: (play: P) => void
  /** O tamanho do quadro que se arruma para o palco da biblioteca; ele mostra os passos por conta dele. */
  medidas?: Readonly<{ largura: number; altura: number }>
  children: ReactNode
}>) {
  const naAula = useContext(FormatoDoPalco) === 'aula'
  // Na biblioteca o palco é baixo: sem a faixa do plano, o quadro fica maior.
  const corte = config.plano && !naAula && !pedidas ? FAIXA_DO_PLANO : 0
  const semPlano = Boolean(pedidas) || !naAula
  const medidas = pedidas ?? { largura: AULA_LARGURA, altura: AULA_ALTURA - corte }
  const tema = temaAula(config.tema)
  const decide = onDecide ?? onPlay
  const [rascunho, anotar] = useState('')
  const [palpite, digitar] = useState(String(play.direta ?? ''))
  const [conferido, conferir] = useState(false)
  const desafio = config.apoio?.sondagem
  const previsao = config.previsao
  const prevendo = Boolean(previsao) && play.previsao == null && !disabled
  const prevista = previsao && play.previsao != null ? previsao.opcoes[play.previsao] : undefined
  const porque = config.porque
  const porqueAberto = Boolean(porque) && !prevendo && (marks.has('porque') || play.porque != null)
  const revisao = config.revisao
  const revisaoAberta =
    Boolean(revisao) && !prevendo && (marks.has('revisao') || play.revisaoLinha != null)
  const fronteira = config.fronteira
  const fronteiraAberta =
    Boolean(fronteira) && !prevendo && (marks.has('fronteira') || play.fronteiraCaso != null)
  const situacao = config.situacao
  const situacaoAberta =
    Boolean(situacao) && !prevendo && (marks.has('situacao') || play.situacaoMetodo != null)
  // As perguntas do Inventor precisam de espaço de leitura, mesmo em uma coluna estreita.
  // Preserve o palco das bibliotecas, que já calcula a escala de cada rodada.
  const [caixa, estreita] = useRetrato(720)
  const compacto = naAula && estreita && Boolean(porque)
  const pergunta =
    prevendo && previsao ? (
      <PrevisaoAula
        previsao={previsao}
        tema={tema}
        compacto={compacto}
        onEscolher={(indice) => onPlay({ ...play, previsao: indice })}
      />
    ) : porqueAberto && porque ? (
      <PorqueAula
        porque={porque}
        escolha={play.porque ?? null}
        marks={marks}
        passou={disabled}
        prevista={prevista}
        tema={tema}
        compacto={compacto}
        onEscolher={(indice) => decide({ ...play, porque: indice })}
      />
    ) : null
  if (compacto && pergunta) {
    return (
      <div ref={caixa} style={varsTema(tema)}>
        {pergunta}
      </div>
    )
  }
  return (
    <div ref={caixa} style={varsTema(tema)}>
      {config.apoio && (
        <aside className="kz-oficina">
          {desafio && !prevendo && !disabled && !revisaoAberta && (
            <fieldset>
              <legend>Resolva diretamente ou use o quadro abaixo</legend>
              <label>
                {desafio[0]}
                <input
                  inputMode="numeric"
                  value={palpite}
                  onChange={(e) => {
                    if (/^\d{0,6}$/.test(e.target.value)) {
                      if (play.direta != null) onPlay({ ...play, direta: null })
                      digitar(e.target.value)
                      conferir(false)
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className="kz-resposta-do-pc"
                disabled={!palpite}
                onClick={() => decide({ ...play, direta: Number(palpite) })}
              >
                Conferir solução direta
              </button>
              <button
                type="button"
                className="kz-resposta-do-pc"
                onClick={() => {
                  conferir(true)
                  onPlay({ ...play, direta: null })
                }}
              >
                Ainda vou descobrir · usar o quadro
              </button>
              {(conferido || marks.has('direta')) && (
                <output>{desafio[1]} Para retomar a conta por etapas, use o quadro abaixo.</output>
              )}
            </fieldset>
          )}
          <article>
            <details>
              <summary>Treino de estratégia</summary>
              {config.apoio.estrategias.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
              <label>
                Rascunho nesta tela · que argumento sustenta sua resposta?
                <textarea
                  value={rascunho}
                  placeholder="Mostre sua conta ou outro caminho."
                  maxLength={500}
                  onChange={(e) => anotar(e.target.value)}
                />
              </label>
              <small>
                Confira o resultado, justifique cada passagem e teste seu método em outro caso.
              </small>
            </details>
          </article>
        </aside>
      )}
      {/* No palco da biblioteca, mais largo que o quadro, ele fica no meio. */}
      <Quadro
        largura={medidas.largura}
        altura={medidas.altura}
        fundo={tema.board}
        borda={false}
        className="mx-auto"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ borderRadius: 28, boxShadow: `inset 0 0 0 3px ${tema.edge}`, zIndex: 60 }}
        />
        <div className="absolute inset-x-0 bottom-0" style={{ top: -corte }}>
          {config.plano && !semPlano ? (
            <PlanoAula
              passos={config.plano}
              passo={disabled ? config.plano.length : passo}
              tema={tema}
            />
          ) : null}
          {prevista !== undefined ? <SeloPrevisao texto={prevista} tema={tema} /> : null}
          {naAula && porque ? (
            <div className="contents" inert={Boolean(pergunta)}>
              {children}
            </div>
          ) : (
            children
          )}
          {pergunta}
          {revisaoAberta && revisao ? (
            <RevisaoAula
              revisao={revisao}
              linha={play.revisaoLinha ?? null}
              correcao={play.revisaoCorrecao ?? null}
              marks={marks}
              passou={disabled}
              prevista={prevista}
              tema={tema}
              onLinha={(indice) => decide({ ...play, revisaoLinha: indice, revisaoCorrecao: null })}
              onCorrecao={(indice) => decide({ ...play, revisaoCorrecao: indice })}
            />
          ) : null}
          {fronteiraAberta && fronteira ? (
            <FronteiraAula
              fronteira={fronteira}
              caso={play.fronteiraCaso ?? null}
              condicao={play.fronteiraCondicao ?? null}
              marks={marks}
              passou={disabled}
              prevista={prevista}
              tema={tema}
              onCaso={(indice) =>
                decide({ ...play, fronteiraCaso: indice, fronteiraCondicao: null })
              }
              onCondicao={(indice) => decide({ ...play, fronteiraCondicao: indice })}
            />
          ) : null}
          {situacaoAberta && situacao ? (
            <SituacaoAula
              situacao={situacao}
              metodo={play.situacaoMetodo ?? null}
              razao={play.situacaoRazao ?? null}
              marks={marks}
              passou={disabled}
              prevista={prevista}
              tema={tema}
              onMetodo={(indice) =>
                decide({ ...play, situacaoMetodo: indice, situacaoRazao: null })
              }
              onRazao={(indice) => decide({ ...play, situacaoRazao: indice })}
            />
          ) : null}
        </div>
      </Quadro>
    </div>
  )
}

const CHECK = (tamanho: number) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke="#ffffff"
      strokeWidth="3.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/** O número de um passo: feito em verde, o de agora em amarelo. */
function Bolinha({ i, passo, tema }: Readonly<{ i: number; passo: number; tema: TemaAula }>) {
  const feito = i < passo
  const agora = i === passo
  return (
    <span
      className="grid shrink-0 place-items-center"
      style={{
        ...BALOO,
        width: 32,
        height: 32,
        borderRadius: '50%',
        fontSize: 18,
        background: feito ? COR.verde : agora ? '#e8a317' : tema.edge,
        color: feito ? '#fff' : agora ? '#3a2600' : tema.deep,
      }}
    >
      {feito ? CHECK(18) : i + 1}
    </span>
  )
}

/** Os passos só com os números, para o quadro da biblioteca, que não tem a faixa do plano. */
export function PassosDoPlano({
  passos,
  passo,
  tema,
}: Readonly<{ passos: readonly string[]; passo: number; tema: TemaAula }>) {
  const agora = passos[passo]
  return (
    <span
      role="img"
      aria-label={agora ? `Passo ${passo + 1} de ${passos.length}: ${agora}` : 'Passos feitos'}
      className="flex shrink-0 gap-1.5"
    >
      {passos.map((texto, i) => (
        <Bolinha key={texto} i={i} passo={passo} tema={tema} />
      ))}
    </span>
  )
}

/** O plano curto (2 a 4 passos) no alto do quadro: feitos em verde, o atual em amarelo. */
export function PlanoAula({
  passos,
  passo,
  tema,
  left = 20,
  top = 14,
}: Readonly<{
  passos: readonly string[]
  passo: number
  tema: TemaAula
  left?: number
  top?: number
}>) {
  return (
    <div
      role="list"
      aria-label="Plano"
      className="absolute flex items-center"
      style={{ left, top, height: 46, gap: 8, zIndex: 8 }}
    >
      <span
        className="flex items-center"
        style={{
          ...BALOO,
          height: 46,
          padding: '0 14px',
          borderRadius: 16,
          background: tema.main,
          color: '#fff',
          fontSize: 20,
        }}
      >
        Plano
      </span>
      {passos.map((texto, i) => {
        const feito = i < passo
        const agora = i === passo
        return (
          <span
            key={texto}
            role="listitem"
            aria-current={agora ? 'step' : undefined}
            className="flex items-center"
            style={{
              ...NUNITO,
              height: 46,
              padding: '0 14px 0 6px',
              gap: 8,
              borderRadius: 16,
              fontSize: 17,
              background: feito ? COR.verdeClaro : agora ? COR.amareloClaro : '#ffffff',
              boxShadow: feito
                ? `0 0 0 2px ${COR.verde}`
                : agora
                  ? `0 0 0 3px ${COR.amarelo}`
                  : `0 0 0 2px ${tema.edge}`,
              color: feito ? COR.verdeEscuro : COR.tinta,
            }}
          >
            <Bolinha i={i} passo={passo} tema={tema} />
            {texto}
          </span>
        )
      })}
    </div>
  )
}

/** O selo da previsão, no canto direito da faixa do plano. */
export function SeloPrevisao({ texto, tema }: Readonly<{ texto: string; tema: TemaAula }>) {
  return (
    <div
      role="status"
      aria-label={`Sua previsão: ${texto}`}
      className="absolute flex items-center overflow-hidden whitespace-nowrap"
      style={{
        ...NUNITO,
        right: 20,
        top: 14,
        height: 46,
        maxWidth: 360,
        padding: '0 14px',
        gap: 8,
        borderRadius: 16,
        background: '#ffffff',
        boxShadow: `0 0 0 2px ${tema.edge}`,
        zIndex: 9,
        fontSize: 16,
        color: tema.deep,
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle cx="12" cy="12" r="9" fill="none" stroke={tema.main} strokeWidth="2.4" />
        <path
          d="M12 7v5l3 2"
          stroke={tema.main}
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      {/* A previsão longa (“Só dois a mais, um por passo”) quebra em duas linhas dentro do selo,
          em vez de ser cortada; a curta fica numa linha só, como sempre. */}
      <span
        style={{
          minWidth: 0,
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: 2,
          overflow: 'hidden',
          whiteSpace: 'normal',
          lineHeight: 1.12,
        }}
      >
        <span style={{ color: '#5b6880', marginRight: 4 }}>Previsão:</span> {texto}
      </span>
    </div>
  )
}

/** “Antes de fazer, preveja”: cobre o brinquedo até a escolha. Não é corrigida agora. */
export function PrevisaoAula({
  previsao,
  tema,
  compacto = false,
  onEscolher,
}: Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  compacto?: boolean
  tema: TemaAula
  onEscolher: (indice: number) => void
}>) {
  // Pergunta de três linhas com três opções passava da borda do tabuleiro no tablet deitado: com
  // três opções ou pergunta longa, os espaços e os botões ficam mais baixos (revisão do Faça você).
  const denso = previsao.opcoes.length > 2 || previsao.pergunta.length > 80
  return (
    <div
      className={compacto ? 'px-1 pt-1 pb-4' : 'absolute inset-0 grid place-items-center'}
      style={compacto ? undefined : { background: 'rgba(255,255,255,.88)', zIndex: 50 }}
    >
      <section
        aria-label="Antes de fazer, preveja"
        className="fg-pop flex flex-col items-center"
        style={{
          width: compacto ? '100%' : 880,
          padding: compacto ? '16px' : denso ? '22px 36px 26px' : '30px 36px 36px',
          gap: denso ? 14 : 20,
          borderRadius: 32,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}, 0 10px 0 3px ${tema.edge}`,
        }}
      >
        <span
          className="flex items-center"
          style={{
            ...BALOO,
            height: 36,
            padding: '0 16px',
            borderRadius: 999,
            background: tema.main,
            color: '#fff',
            fontSize: compacto ? 15 : 20,
          }}
        >
          Antes de fazer, preveja
        </span>
        <strong
          style={{
            ...BALOO,
            fontSize: compacto ? 19 : 32,
            lineHeight: 1.12,
            color: tema.deep,
            textAlign: 'center',
          }}
        >
          {previsao.pergunta}
        </strong>
        <div
          className={compacto ? 'flex w-full flex-col' : 'flex flex-wrap justify-center'}
          style={{ gap: denso ? 14 : 18 }}
        >
          {previsao.opcoes.map((texto, indice) => (
            <button
              key={texto}
              type="button"
              onClick={() => onEscolher(indice)}
              className="border-0 active:translate-y-1"
              style={{
                ...BALOO,
                minWidth: compacto ? 0 : 220,
                width: compacto ? '100%' : undefined,
                minHeight: compacto ? 48 : undefined,
                height: compacto ? 'auto' : denso ? 76 : 96,
                padding: compacto ? '10px 14px' : '0 26px',
                borderRadius: 26,
                background: '#ffffff',
                boxShadow: `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                fontSize: compacto ? 17 : 28,
                color: tema.deep,
                cursor: 'pointer',
              }}
            >
              {texto}
            </button>
          ))}
        </div>
        <span style={{ ...NUNITO, fontSize: compacto ? 15 : 17, color: '#5b6880' }}>
          Não precisa acertar: depois você confere.
        </span>
      </section>
    </div>
  )
}

/** A frase que compara a previsão com o que aconteceu (pelas marcas do servidor). */
function comparaPrevisao(prevista: string | undefined, marks: ReadonlySet<string>) {
  const certa = marks.has('previsao-certa')
  const diferente = marks.has('previsao-diferente')
  if (prevista === undefined || (!certa && !diferente)) return { texto: '', certa }
  return {
    texto: certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
    certa,
  }
}

/**
 * A revisão do Arquiteto: à esquerda, a solução de um colega (título e 3 ou 4 linhas tocáveis);
 * à direita, a comparação com a previsão e, depois de achar a linha com o erro, a pergunta e os
 * três cartões de correção. Uma linha certa tocada (`revisao-linha-<i>`) treme; a linha com o
 * erro, achada (`revisao-corrigir` ou passou), fica riscada; a correção errada
 * (`revisao-correcao-<i>`) treme e fica vermelha; a certa, depois de passar, verde.
 */
export function RevisaoAula({
  revisao,
  linha,
  correcao,
  marks,
  passou,
  prevista,
  tema,
  onLinha,
  onCorrecao,
}: Readonly<{
  revisao: RevisaoTela
  linha: number | null
  correcao: number | null
  marks: ReadonlySet<string>
  passou: boolean
  prevista: string | undefined
  tema: TemaAula
  onLinha: (indice: number) => void
  onCorrecao: (indice: number) => void
}>) {
  const comparacao = comparaPrevisao(prevista, marks)
  const corrigindo = linha != null && (passou || marks.has('revisao-corrigir'))
  return (
    <div
      className="absolute inset-0 grid place-items-center"
      style={{ background: 'rgba(255,255,255,.86)', zIndex: 50 }}
    >
      <section
        aria-label={revisao.titulo}
        className="fg-pop flex"
        style={{ width: 1100, gap: 20, alignItems: 'stretch' }}
      >
        <div
          className="flex flex-col"
          style={{
            flex: '1 1 0',
            minWidth: 0,
            padding: '20px 24px 24px',
            gap: 10,
            borderRadius: 32,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}, 0 10px 0 3px ${tema.edge}`,
          }}
        >
          <span
            className="flex flex-none items-center self-start"
            style={{
              ...BALOO,
              height: 34,
              padding: '0 16px',
              borderRadius: 999,
              background: tema.main,
              color: '#fff',
              fontSize: 19,
            }}
          >
            Revise a solução
          </span>
          <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: tema.deep }}>
            {revisao.titulo}
          </strong>
          {revisao.linhas.map((texto, indice) => {
            const tremendo = !corrigindo && linha === indice && marks.has(`revisao-linha-${indice}`)
            const riscada = corrigindo && linha === indice
            return (
              <button
                key={texto}
                type="button"
                disabled={passou || corrigindo}
                aria-pressed={linha === indice}
                onClick={() => onLinha(indice)}
                className={cn(
                  'flex w-full items-center border-0 text-left active:translate-y-1',
                  tremendo && 'fg-wrong',
                )}
                style={{
                  minHeight: 62,
                  padding: '8px 16px 8px 10px',
                  gap: 12,
                  borderRadius: 18,
                  cursor: passou || corrigindo ? 'default' : 'pointer',
                  background: riscada ? COR.vermelhoClaro : tremendo ? '#fff7d6' : '#ffffff',
                  boxShadow: riscada
                    ? `0 0 0 4px ${COR.vermelho}`
                    : tremendo
                      ? '0 0 0 4px #e8b400'
                      : `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="grid flex-none place-items-center"
                  style={{
                    ...BALOO,
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: riscada ? COR.vermelho : tema.light,
                    color: riscada ? '#ffffff' : tema.deep,
                    fontSize: 21,
                  }}
                >
                  {indice + 1}
                </span>
                <span
                  style={{
                    ...NUNITO,
                    fontSize: 19,
                    lineHeight: 1.2,
                    color: COR.tinta,
                    textDecorationLine: riscada ? 'line-through' : 'none',
                    textDecorationColor: COR.vermelho,
                    textDecorationThickness: 3,
                  }}
                >
                  {texto}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-col" style={{ flex: '1 1 0', minWidth: 0, gap: 12 }}>
          <span
            role="status"
            style={{
              ...NUNITO,
              fontSize: 17,
              minHeight: 22,
              fontWeight: 800,
              color: comparacao.certa ? COR.verdeEscuro : '#8a5a00',
            }}
          >
            {comparacao.texto}
          </span>
          {corrigindo ? (
            <>
              <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: tema.deep }}>
                {revisao.pergunta}
              </strong>
              {revisao.itens.map((texto, indice) => {
                const errado = correcao === indice && marks.has(`revisao-correcao-${indice}`)
                const ok = passou && correcao === indice
                return (
                  <button
                    key={texto}
                    type="button"
                    disabled={passou}
                    aria-pressed={correcao === indice}
                    onClick={() => onCorrecao(indice)}
                    className={cn(
                      'flex w-full items-center border-0 text-left active:translate-y-1',
                      errado && 'fg-wrong',
                    )}
                    style={{
                      minHeight: 76,
                      padding: '10px 18px 10px 12px',
                      gap: 14,
                      borderRadius: 22,
                      cursor: passou ? 'default' : 'pointer',
                      background: ok ? COR.verdeClaro : errado ? COR.vermelhoClaro : '#ffffff',
                      boxShadow: ok
                        ? `0 0 0 4px ${COR.verde}`
                        : errado
                          ? `0 0 0 4px ${COR.vermelho}`
                          : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="grid flex-none place-items-center"
                      style={{
                        ...BALOO,
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        background: tema.light,
                        color: tema.deep,
                        fontSize: 23,
                      }}
                    >
                      {'ABC'[indice]}
                    </span>
                    <span style={{ ...NUNITO, fontSize: 19, lineHeight: 1.2, color: COR.tinta }}>
                      {texto}
                    </span>
                  </button>
                )
              })}
            </>
          ) : (
            <div
              className="grid flex-1 place-items-center text-center"
              style={{
                padding: 24,
                borderRadius: 28,
                background: '#fff7d6',
                boxShadow: '0 0 0 3px #f1d37a',
              }}
            >
              <strong style={{ ...BALOO, fontSize: 26, lineHeight: 1.2, color: '#5b3d00' }}>
                Toque na linha que tem o erro.
              </strong>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/**
 * A fronteira do Visionário: à esquerda, a afirmação (“Vale sempre?”) e os 3 casos para testar;
 * à direita, a comparação com a previsão e, depois de achar o caso que testa, a pergunta e as 3
 * condições. Um caso que não testa (`fronteira-caso-<i>`) treme; o caso certo, achado
 * (`fronteira-condicao` ou passou), ganha o selo “testa!”; a condição errada
 * (`fronteira-condicao-<i>`) treme e fica vermelha; a certa, depois de passar, verde.
 */
export function FronteiraAula({
  fronteira,
  caso,
  condicao,
  marks,
  passou,
  prevista,
  tema,
  onCaso,
  onCondicao,
}: Readonly<{
  fronteira: FronteiraTela
  caso: number | null
  condicao: number | null
  marks: ReadonlySet<string>
  passou: boolean
  prevista: string | undefined
  tema: TemaAula
  onCaso: (indice: number) => void
  onCondicao: (indice: number) => void
}>) {
  const comparacao = comparaPrevisao(prevista, marks)
  const condicionando = caso != null && (passou || marks.has('fronteira-condicao'))
  return (
    <div
      className="absolute inset-0 grid place-items-center"
      style={{ background: '#ffffff', zIndex: 50 }}
    >
      <section
        aria-label="Isso vale sempre?"
        className="fg-pop flex"
        style={{ width: 1100, gap: 20, alignItems: 'stretch' }}
      >
        <div
          className="flex flex-col"
          style={{
            flex: '1 1 0',
            minWidth: 0,
            padding: '20px 24px 24px',
            gap: 12,
            borderRadius: 32,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}, 0 10px 0 3px ${tema.edge}`,
          }}
        >
          <span
            className="flex flex-none items-center self-start"
            style={{
              ...BALOO,
              height: 34,
              padding: '0 16px',
              borderRadius: 999,
              background: tema.main,
              color: '#fff',
              fontSize: 19,
            }}
          >
            Vale sempre?
          </span>
          <div
            className="flex flex-col"
            style={{ padding: '12px 16px', gap: 4, borderRadius: 18, background: tema.light }}
          >
            <span style={{ ...NUNITO, fontSize: 14, fontWeight: 800, color: tema.deep }}>
              AFIRMAÇÃO
            </span>
            <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: COR.tinta }}>
              {fronteira.afirmacao}
            </strong>
          </div>
          <span style={{ ...NUNITO, fontSize: 16, fontWeight: 800, color: tema.deep }}>
            Casos para testar
          </span>
          {fronteira.casos.map((texto, indice) => {
            const tremendo =
              !condicionando && caso === indice && marks.has(`fronteira-caso-${indice}`)
            const achado = condicionando && caso === indice
            return (
              <button
                key={texto}
                type="button"
                disabled={passou || condicionando}
                aria-pressed={caso === indice}
                onClick={() => onCaso(indice)}
                className={cn(
                  'flex w-full items-center border-0 text-left active:translate-y-1',
                  tremendo && 'fg-wrong',
                )}
                style={{
                  minHeight: 62,
                  padding: '8px 16px',
                  gap: 12,
                  borderRadius: 18,
                  cursor: passou || condicionando ? 'default' : 'pointer',
                  background: achado ? '#fff7d6' : tremendo ? COR.vermelhoClaro : '#ffffff',
                  boxShadow: achado
                    ? '0 0 0 4px #e8b400'
                    : tremendo
                      ? `0 0 0 4px ${COR.vermelho}`
                      : `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
                }}
              >
                <span
                  style={{
                    ...BALOO,
                    flex: '1 1 auto',
                    fontSize: 22,
                    lineHeight: 1.15,
                    color: COR.tinta,
                  }}
                >
                  {texto}
                </span>
                {achado ? (
                  <span
                    className="flex-none"
                    style={{ ...NUNITO, fontSize: 16, fontWeight: 900, color: '#8a5a00' }}
                  >
                    testa!
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        <div className="flex flex-col" style={{ flex: '1 1 0', minWidth: 0, gap: 12 }}>
          <span
            role="status"
            style={{
              ...NUNITO,
              fontSize: 17,
              minHeight: 22,
              fontWeight: 800,
              color: comparacao.certa ? COR.verdeEscuro : '#8a5a00',
            }}
          >
            {comparacao.texto}
          </span>
          {condicionando ? (
            <>
              <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: tema.deep }}>
                {fronteira.pergunta}
              </strong>
              {fronteira.condicoes.map((texto, indice) => {
                const errado = condicao === indice && marks.has(`fronteira-condicao-${indice}`)
                const ok = passou && condicao === indice
                return (
                  <button
                    key={texto}
                    type="button"
                    disabled={passou}
                    aria-pressed={condicao === indice}
                    onClick={() => onCondicao(indice)}
                    className={cn(
                      'flex w-full items-center border-0 text-left active:translate-y-1',
                      errado && 'fg-wrong',
                    )}
                    style={{
                      minHeight: 76,
                      padding: '10px 18px 10px 12px',
                      gap: 14,
                      borderRadius: 22,
                      cursor: passou ? 'default' : 'pointer',
                      background: ok ? COR.verdeClaro : errado ? COR.vermelhoClaro : '#ffffff',
                      boxShadow: ok
                        ? `0 0 0 4px ${COR.verde}`
                        : errado
                          ? `0 0 0 4px ${COR.vermelho}`
                          : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="grid flex-none place-items-center"
                      style={{
                        ...BALOO,
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        background: tema.light,
                        color: tema.deep,
                        fontSize: 23,
                      }}
                    >
                      {'ABC'[indice]}
                    </span>
                    <span style={{ ...NUNITO, fontSize: 19, lineHeight: 1.2, color: COR.tinta }}>
                      {texto}
                    </span>
                  </button>
                )
              })}
            </>
          ) : (
            <div
              className="grid flex-1 place-items-center text-center"
              style={{
                padding: 24,
                borderRadius: 28,
                background: '#fff7d6',
                boxShadow: '0 0 0 3px #f1d37a',
              }}
            >
              <strong style={{ ...BALOO, fontSize: 26, lineHeight: 1.2, color: '#5b3d00' }}>
                Toque no caso que testa a afirmação de verdade.
              </strong>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/**
 * A situação nova do Realizador: à esquerda, o caso do dia a dia (“Situação nova”) e os 3
 * caminhos possíveis; à direita, a comparação com a previsão e, depois de achar o caminho que usa
 * a mesma matemática, a pergunta e as 3 razões. Um caminho que não serve (`situacao-metodo-<i>`)
 * treme; o certo, achado (`situacao-razao` ou passou), ganha o selo “mesma ideia”; a razão errada
 * (`situacao-razao-<i>`) treme e fica vermelha; a certa, depois de passar, verde.
 */
export function SituacaoAula({
  situacao,
  metodo,
  razao,
  marks,
  passou,
  prevista,
  tema,
  onMetodo,
  onRazao,
}: Readonly<{
  situacao: SituacaoTela
  metodo: number | null
  razao: number | null
  marks: ReadonlySet<string>
  passou: boolean
  prevista: string | undefined
  tema: TemaAula
  onMetodo: (indice: number) => void
  onRazao: (indice: number) => void
}>) {
  const comparacao = comparaPrevisao(prevista, marks)
  const razoando = metodo != null && (passou || marks.has('situacao-razao'))
  return (
    <div
      className="absolute inset-0 grid place-items-center"
      style={{ background: '#ffffff', zIndex: 50 }}
    >
      <section
        aria-label="Situação nova"
        className="fg-pop flex"
        style={{ width: 1100, gap: 20, alignItems: 'stretch' }}
      >
        <div
          className="flex flex-col"
          style={{
            flex: '1 1 0',
            minWidth: 0,
            padding: '20px 24px 24px',
            gap: 12,
            borderRadius: 32,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.edge}, 0 10px 0 3px ${tema.edge}`,
          }}
        >
          <span
            className="flex flex-none items-center self-start"
            style={{
              ...BALOO,
              height: 34,
              padding: '0 16px',
              borderRadius: 999,
              background: tema.main,
              color: '#fff',
              fontSize: 19,
            }}
          >
            Situação nova
          </span>
          <div
            className="flex flex-col"
            style={{ padding: '12px 16px', gap: 4, borderRadius: 18, background: tema.light }}
          >
            <span style={{ ...NUNITO, fontSize: 14, fontWeight: 800, color: tema.deep }}>
              NO DIA A DIA
            </span>
            <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: COR.tinta }}>
              {situacao.contexto}
            </strong>
          </div>
          <span style={{ ...NUNITO, fontSize: 16, fontWeight: 800, color: tema.deep }}>
            Caminhos possíveis
          </span>
          {situacao.metodos.map((texto, indice) => {
            const tremendo =
              !razoando && metodo === indice && marks.has(`situacao-metodo-${indice}`)
            const achado = razoando && metodo === indice
            return (
              <button
                key={texto}
                type="button"
                disabled={passou || razoando}
                aria-pressed={metodo === indice}
                onClick={() => onMetodo(indice)}
                className={cn(
                  'flex w-full items-center border-0 text-left active:translate-y-1',
                  tremendo && 'fg-wrong',
                )}
                style={{
                  minHeight: 62,
                  padding: '8px 16px',
                  gap: 12,
                  borderRadius: 18,
                  cursor: passou || razoando ? 'default' : 'pointer',
                  background: achado ? '#fff7d6' : tremendo ? COR.vermelhoClaro : '#ffffff',
                  boxShadow: achado
                    ? '0 0 0 4px #e8b400'
                    : tremendo
                      ? `0 0 0 4px ${COR.vermelho}`
                      : `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
                }}
              >
                <span
                  style={{
                    ...BALOO,
                    flex: '1 1 auto',
                    fontSize: 22,
                    lineHeight: 1.15,
                    color: COR.tinta,
                  }}
                >
                  {texto}
                </span>
                {achado ? (
                  <span
                    className="flex-none"
                    style={{ ...NUNITO, fontSize: 16, fontWeight: 900, color: '#8a5a00' }}
                  >
                    mesma ideia
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        <div className="flex flex-col" style={{ flex: '1 1 0', minWidth: 0, gap: 12 }}>
          <span
            role="status"
            style={{
              ...NUNITO,
              fontSize: 17,
              minHeight: 22,
              fontWeight: 800,
              color: comparacao.certa ? COR.verdeEscuro : '#8a5a00',
            }}
          >
            {comparacao.texto}
          </span>
          {razoando ? (
            <>
              <strong style={{ ...BALOO, fontSize: 24, lineHeight: 1.15, color: tema.deep }}>
                {situacao.pergunta}
              </strong>
              {situacao.razoes.map((texto, indice) => {
                const errado = razao === indice && marks.has(`situacao-razao-${indice}`)
                const ok = passou && razao === indice
                return (
                  <button
                    key={texto}
                    type="button"
                    disabled={passou}
                    aria-pressed={razao === indice}
                    onClick={() => onRazao(indice)}
                    className={cn(
                      'flex w-full items-center border-0 text-left active:translate-y-1',
                      errado && 'fg-wrong',
                    )}
                    style={{
                      minHeight: 76,
                      padding: '10px 18px 10px 12px',
                      gap: 14,
                      borderRadius: 22,
                      cursor: passou ? 'default' : 'pointer',
                      background: ok ? COR.verdeClaro : errado ? COR.vermelhoClaro : '#ffffff',
                      boxShadow: ok
                        ? `0 0 0 4px ${COR.verde}`
                        : errado
                          ? `0 0 0 4px ${COR.vermelho}`
                          : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="grid flex-none place-items-center"
                      style={{
                        ...BALOO,
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        background: tema.light,
                        color: tema.deep,
                        fontSize: 23,
                      }}
                    >
                      {'ABC'[indice]}
                    </span>
                    <span style={{ ...NUNITO, fontSize: 19, lineHeight: 1.2, color: COR.tinta }}>
                      {texto}
                    </span>
                  </button>
                )
              })}
            </>
          ) : (
            <div
              className="grid flex-1 place-items-center text-center"
              style={{
                padding: 24,
                borderRadius: 28,
                background: '#fff7d6',
                boxShadow: '0 0 0 3px #f1d37a',
              }}
            >
              <strong style={{ ...BALOO, fontSize: 26, lineHeight: 1.2, color: '#5b3d00' }}>
                Qual caminho usa a mesma matemática da aula?
              </strong>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/**
 * O “Por quê?” do Inventor: a pergunta, a comparação com a previsão (pelas marcas
 * `previsao-certa` / `previsao-diferente`) e os três cartões A, B, C. O errado (`porque-<i>`)
 * treme e fica vermelho; o certo, depois de passar, verde.
 */
export function PorqueAula({
  porque,
  escolha,
  marks,
  passou,
  prevista,
  tema,
  compacto = false,
  onEscolher,
}: Readonly<{
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
  escolha: number | null
  marks: ReadonlySet<string>
  passou: boolean
  prevista: string | undefined
  compacto?: boolean
  tema: TemaAula
  onEscolher: (indice: number) => void
}>) {
  const certa = marks.has('previsao-certa')
  const diferente = marks.has('previsao-diferente')
  const comparacao =
    prevista === undefined || (!certa && !diferente)
      ? ''
      : certa
        ? `Sua previsão: ${prevista}. Deu certo!`
        : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`
  return (
    <div
      className={compacto ? 'px-1 pt-1 pb-4' : 'absolute inset-0 grid place-items-center'}
      style={compacto ? undefined : { background: 'rgba(255,255,255,.86)', zIndex: 50 }}
    >
      <section
        aria-label={porque.pergunta}
        className="fg-pop flex flex-col"
        style={{
          width: compacto ? '100%' : 980,
          padding: compacto ? '16px' : '24px 32px 30px',
          gap: 12,
          borderRadius: 32,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}, 0 10px 0 3px ${tema.edge}`,
        }}
      >
        <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
          <span
            className="flex flex-none items-center"
            style={{
              ...BALOO,
              height: 36,
              padding: '0 16px',
              borderRadius: 999,
              background: tema.main,
              color: '#fff',
              fontSize: compacto ? 15 : 20,
            }}
          >
            Por quê?
          </span>
          <strong
            style={{ ...BALOO, fontSize: compacto ? 18 : 27, lineHeight: 1.12, color: tema.deep }}
          >
            {porque.pergunta}
          </strong>
        </div>
        <span
          role="status"
          style={{
            ...NUNITO,
            fontSize: compacto ? 15 : 17,
            minHeight: 22,
            color: certa ? COR.verdeEscuro : '#8a5a00',
          }}
        >
          {comparacao}
        </span>
        {porque.itens.map((texto, indice) => {
          const errado = escolha === indice && marks.has(`porque-${indice}`)
          const ok = passou && escolha === indice
          return (
            <button
              key={texto}
              type="button"
              disabled={passou}
              aria-pressed={escolha === indice}
              onClick={() => onEscolher(indice)}
              className={cn(
                'flex w-full items-center border-0 text-left active:translate-y-1',
                errado && 'fg-wrong',
              )}
              style={{
                minHeight: compacto ? 56 : 80,
                padding: '10px 20px 10px 12px',
                gap: compacto ? 10 : 16,
                borderRadius: 22,
                cursor: passou ? 'default' : 'pointer',
                background: ok ? COR.verdeClaro : errado ? COR.vermelhoClaro : '#ffffff',
                boxShadow: ok
                  ? `0 0 0 4px ${COR.verde}`
                  : errado
                    ? `0 0 0 4px ${COR.vermelho}`
                    : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              }}
            >
              <span
                aria-hidden="true"
                className="grid flex-none place-items-center"
                style={{
                  ...BALOO,
                  width: compacto ? 32 : 44,
                  height: compacto ? 32 : 44,
                  borderRadius: 14,
                  background: tema.light,
                  color: tema.deep,
                  fontSize: compacto ? 18 : 24,
                }}
              >
                {'ABC'[indice]}
              </span>
              <span
                style={{
                  ...NUNITO,
                  fontSize: compacto ? 16 : 21,
                  lineHeight: 1.2,
                  color: COR.tinta,
                }}
              >
                {texto}
              </span>
            </button>
          )
        })}
      </section>
    </div>
  )
}

// ── O teclado numérico de toque e as lacunas ─────────────────────────────────────────────────
export type Teclado = Readonly<{
  /** A lacuna aberta agora (`null` = teclado fechado). */
  alvo: string | null
  /** Os algarismos tocados na lacuna aberta. */
  digitos: string
  max: number
  abre: (alvo: string, max: number) => void
  fecha: () => void
  tecla: (digito: number) => void
  apaga: () => void
  pronto: () => void
}>

/**
 * O estado do teclado (só da tela: o que está sendo tocado). `onPronto(alvo, valor)` recebe o
 * número no ✓; a aula o põe na jogada e decide. Os algarismos limpam quando a lacuna muda.
 */
export function useTeclado({
  onSay,
  onPronto,
}: Readonly<{
  onSay: (texto: string) => void
  onPronto: (alvo: string, valor: number) => void
}>): Teclado {
  const [estado, setEstado] = useState<{ alvo: string; max: number; digitos: string } | null>(null)
  const abre = useCallback((alvo: string, max: number) => setEstado({ alvo, max, digitos: '' }), [])
  const fecha = useCallback(() => setEstado(null), [])
  const tecla = (digito: number) => {
    if (!estado) return
    if (estado.digitos.length >= estado.max) {
      onSay(
        estado.max === 1 ? 'Cabe só 1 algarismo aqui.' : `Cabem só ${estado.max} algarismos aqui.`,
      )
      return
    }
    setEstado({
      ...estado,
      digitos: estado.digitos === '0' ? String(digito) : estado.digitos + digito,
    })
  }
  const apaga = () => {
    if (estado) setEstado({ ...estado, digitos: estado.digitos.slice(0, -1) })
  }
  const pronto = () => {
    if (!estado) return
    if (!estado.digitos) {
      onSay('Toque nos números primeiro.')
      return
    }
    const valor = Number(estado.digitos)
    setEstado({ ...estado, digitos: '' })
    onPronto(estado.alvo, valor)
  }
  return {
    alvo: estado?.alvo ?? null,
    digitos: estado?.digitos ?? '',
    max: estado?.max ?? 0,
    abre,
    fecha,
    tecla,
    apaga,
    pronto,
  }
}

/**
 * O teclado de toque (1–9, apagar, 0, ✓), 84 × 62 cada tecla. Aparece só com uma lacuna aberta.
 * Padrão: à direita do quadro (left 832, top 150; o protótipo usa 844).
 */
export function TecladoAula({
  teclado,
  tema,
  disabled,
  left = 832,
  top = 150,
}: Readonly<{
  teclado: Teclado
  tema: TemaAula
  disabled?: boolean
  left?: number
  top?: number
}>) {
  if (!teclado.alvo || disabled) return null
  const tecla = (conteudo: ReactNode, rotulo: string, acao: () => void, tipo?: 'ok' | 'apaga') => (
    <ControleDoJogo
      tom={tipo === 'ok' ? 'verde' : 'branco'}
      key={rotulo}
      type="button"
      aria-label={rotulo}
      onClick={acao}
      className="grid place-items-center border-0 p-0 active:translate-y-1"
      style={{
        ...BALOO,
        width: 84,
        height: 62,
        borderRadius: 18,
        fontSize: 38,
        cursor: 'pointer',
        background: tipo === 'ok' ? COR.verde : tipo === 'apaga' ? '#eef2f7' : '#ffffff',
        color: tipo === 'ok' ? '#ffffff' : tema.deep,
        boxShadow:
          tipo === 'ok'
            ? `0 6px 0 ${COR.verdeEscuro}`
            : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
      }}
    >
      {conteudo}
    </ControleDoJogo>
  )
  return (
    <div
      role="group"
      aria-label="Teclado de números"
      className="absolute grid"
      style={{
        left,
        top,
        gridTemplateColumns: 'repeat(3, 84px)',
        gap: 10,
        padding: 12,
        borderRadius: 26,
        background: '#ffffff',
        boxShadow: `0 0 0 3px ${tema.edge}`,
        zIndex: 35,
      }}
    >
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => tecla(d, String(d), () => teclado.tecla(d)))}
      {tecla(
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M9 5h11v14H9l-6-7z"
            fill="none"
            stroke={tema.deep}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M12 9.5l5 5M17 9.5l-5 5"
            stroke={tema.deep}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>,
        'Apagar',
        teclado.apaga,
        'apaga',
      )}
      {tecla(0, '0', () => teclado.tecla(0))}
      {tecla(CHECK(36), 'Pronto', teclado.pronto, 'ok')}
    </div>
  )
}

/**
 * Uma lacuna do registro: caixas de algarismo (54 × 70). Mostra o que está sendo tocado (com o
 * cursor amarelo), ou o número da jogada: verde se certo, vermelho e tremendo se o servidor
 * marcou (`errada`). Tocar na lacuna a abre no teclado (se ainda não está certa).
 */
export function LacunaAula({
  teclado,
  alvo,
  max,
  valor,
  errada = false,
  certa,
  tema,
  left,
  top,
  largura = 54,
  altura = 70,
  tamanho = 44,
  gap = 6,
  disabled,
  rotulo,
}: Readonly<{
  teclado: Teclado
  alvo: string
  max: number
  /** O número que está na jogada (ou `null`). */
  valor: number | null | undefined
  /** O servidor marcou este número como errado (`lacuna-<i>`). */
  errada?: boolean
  /** O número já está certo (padrão: tem valor e não está errado). */
  certa?: boolean
  tema: TemaAula
  left: number
  top: number
  largura?: number
  altura?: number
  tamanho?: number
  gap?: number
  disabled?: boolean
  rotulo?: string
}>) {
  const ativa = teclado.alvo === alvo
  const tocando = ativa && (teclado.digitos !== '' || valor == null)
  const fixa = certa ?? (valor != null && !errada)
  const texto = tocando ? teclado.digitos : valor != null ? String(valor) : ''
  const n = Math.max(max, texto.length)
  const ruim = errada && !tocando
  return (
    <button
      type="button"
      aria-label={rotulo ?? `Lacuna: ${texto || 'vazia'}`}
      disabled={disabled || (fixa && !ativa)}
      onClick={() => teclado.abre(alvo, max)}
      className={cn('absolute flex border-0 bg-transparent p-0', ruim && 'fg-wrong')}
      style={{ left, top, gap, zIndex: 12, cursor: disabled || fixa ? 'default' : 'pointer' }}
    >
      {Array.from({ length: n }, (_, i) => {
        const cursor = tocando && i === texto.length
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as caixas de algarismo são fixas
            key={i}
            className="grid place-items-center"
            style={{
              ...BALOO,
              width: largura,
              height: altura,
              borderRadius: 14,
              fontSize: tamanho,
              color: tema.deep,
              background: ruim
                ? COR.vermelhoClaro
                : fixa && !tocando
                  ? COR.verdeClaro
                  : ativa
                    ? '#fffbe9'
                    : '#ffffff',
              boxShadow: ruim
                ? `0 0 0 3px ${COR.vermelho}`
                : fixa && !tocando
                  ? `0 0 0 3px ${COR.verde}`
                  : cursor
                    ? `0 0 0 4px ${COR.amarelo}`
                    : ativa
                      ? '0 0 0 3px #e8a317'
                      : `0 0 0 3px ${tema.edge}`,
            }}
          >
            {texto[i] ?? ''}
          </span>
        )
      })}
    </button>
  )
}

/** Uma lacuna de fração (Inventor): numerador em cima, traço, denominador embaixo. */
export function LacunaFracao({
  teclado,
  alvos,
  max,
  valores,
  erradas = [false, false],
  tema,
  left,
  top,
  disabled,
}: Readonly<{
  teclado: Teclado
  alvos: readonly [string, string]
  max: number
  valores: readonly [number | null | undefined, number | null | undefined]
  erradas?: readonly [boolean, boolean]
  tema: TemaAula
  left: number
  top: number
  disabled?: boolean
}>) {
  const largura = max * 54 + (max - 1) * 6
  return (
    <>
      <LacunaAula
        teclado={teclado}
        alvo={alvos[0]}
        max={max}
        valor={valores[0]}
        errada={erradas[0]}
        tema={tema}
        left={left}
        top={top}
        disabled={disabled}
        rotulo="Numerador"
      />
      <span
        aria-hidden="true"
        className="absolute"
        style={{
          left: left - 6,
          top: top + 80,
          width: largura + 12,
          height: 5,
          borderRadius: 3,
          background: tema.deep,
        }}
      />
      <LacunaAula
        teclado={teclado}
        alvo={alvos[1]}
        max={max}
        valor={valores[1]}
        errada={erradas[1]}
        tema={tema}
        left={left}
        top={top + 94}
        disabled={disabled}
        rotulo="Denominador"
      />
    </>
  )
}

/** Uma linha do registro: texto em Baloo com as lacunas no meio (posição absoluta). */
export function TextoRegistro({
  children,
  left,
  top,
  tamanho = 40,
  tema,
}: Readonly<{ children: ReactNode; left: number; top: number; tamanho?: number; tema: TemaAula }>) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute whitespace-nowrap"
      style={{ ...BALOO, left, top, fontSize: tamanho, color: tema.deep }}
    >
      {children}
    </span>
  )
}

/** O registro com o número `valor` na lacuna `indice` (os outros ficam). */
export function registroCom(
  registro: readonly (number | null)[],
  indice: number,
  valor: number | null,
  quantas = registro.length,
): (number | null)[] {
  const novo = Array.from({ length: Math.max(quantas, indice + 1) }, (_, i) => registro[i] ?? null)
  novo[indice] = valor
  return novo
}
