'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { BANDEJA_LOTADA } from '@sistemazero/core/activity-games/explorador/m4'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { ANEL, BALOO_M4, CartasM4, FiguraM4, M4, NUNITO_M4, PalcoM4 } from './m4-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E15 · As caixas da fábrica (protótipo `E15-Caixas`). R1: os biscoitos da mesa vão para as
 * bandejas (arrastar ou tocar: vão para a primeira que ainda não tem a conta); com todas certas,
 * aparece a contagem de 6 em 6 e as cartas. R2 e o brinquedo do cartão: o monte de biscoitos, as
 * caixas (tocar no monte guarda um; “Encher a próxima caixa” enche de uma vez) e “mais uma caixa”
 * para os que sobram.
 */

type Config = Extract<FaiscaGameConfig, { mechanic: 'bandejas' }>

function Biscoito({ size }: Readonly<{ size: number | '100%' }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="#e0a25a" stroke="#7a4a1f" strokeWidth="3" />
      <circle cx="14" cy="15" r="2.6" fill="#5a3214" />
      <circle cx="25" cy="13" r="2.3" fill="#5a3214" />
      <circle cx="23" cy="25" r="2.6" fill="#5a3214" />
      <circle cx="13" cy="26" r="2" fill="#5a3214" />
    </svg>
  )
}

const soma = (fill: readonly number[]) => fill.reduce((total, n) => total + n, 0)

/** R1: a mesa e as bandejas. */
function Bandejas({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'bandejas'>) {
  const naMesa = config.total - soma(play.fill)
  const conta = naMesa === 0 && play.fill.every((n) => n === config.size)
  const quantos = config.size

  function por(k: number) {
    if (disabled || naMesa <= 0 || conta) return
    if ((play.fill[k] ?? 0) >= BANDEJA_LOTADA) {
      onSay('Essa bandeja está lotada!')
      return
    }
    const fill = play.fill.map((n, i) => (i === k ? n + 1 : n))
    onPlay({ ...play, fill, answer: null })
    if (config.total - soma(fill) === 0 && fill.every((n) => n === quantos))
      onSay(
        `${quantos === 6 ? 'Seis' : quantos} em cada bandeja! Conte de ${quantos} em ${quantos}: ${fill.map((_, i) => (i + 1) * quantos).join(', ')}. Quantos biscoitos ao todo?`,
      )
  }
  function tocar() {
    const k = play.fill.findIndex((n) => n < quantos)
    if (k < 0) {
      onSay(`Todas as bandejas já têm ${quantos}.`)
      return
    }
    por(k)
  }
  function tirar(k: number) {
    if (disabled || conta || (play.fill[k] ?? 0) === 0) return
    onPlay({ ...play, fill: play.fill.map((n, i) => (i === k ? n - 1 : n)), answer: null })
  }
  const drag = useFaiscaDrag((_item, target) => por(Number(target.replace('bandeja-', ''))))
  let acumulado = 0

  return (
    <PalcoM4 className="@container/band">
      {/* Estreito (celular): biscoitos maiores e as quatro bandejas numa fila, mais estreitas. */}
      <div className="flex flex-col items-center gap-5">
        <div
          role="group"
          aria-label={conta ? 'Quantos biscoitos ao todo?' : `Mesa com ${naMesa} biscoitos`}
          className={cn('w-full rounded-3xl px-4 pt-2 pb-3', marks.has('mesa') && 'fg-wrong')}
          style={{
            background: M4.madeira,
            boxShadow: `inset 0 0 0 4px ${M4.madeiraBorda}`,
            minHeight: 166,
          }}
        >
          {conta ? (
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 py-2">
              <span
                className="w-[420px] max-w-full"
                style={{ ...BALOO_M4, fontSize: 40, color: M4.funda }}
              >
                Quantos biscoitos ao todo?
              </span>
              <CartasM4
                options={config.options ?? []}
                value={play.answer}
                marks={marks}
                disabled={disabled}
                onPick={(answer) => onPlay({ ...play, answer })}
              />
            </div>
          ) : (
            <>
              <span style={{ ...NUNITO_M4, fontSize: 18, color: M4.madeiraTexto }}>
                Mesa: {naMesa} biscoitos
              </span>
              <div className="flex flex-wrap gap-x-1.5 gap-y-1">
                {Array.from({ length: naMesa }, (_, i) => {
                  const ligar = drag.bind(`biscoito-${i}`, disabled)
                  return (
                    <button
                      // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
                      key={i}
                      type="button"
                      aria-label="Biscoito da mesa"
                      disabled={disabled}
                      onClick={drag.tap(tocar)}
                      onPointerDown={ligar.onPointerDown}
                      onPointerMove={ligar.onPointerMove}
                      onPointerUp={ligar.onPointerUp}
                      onPointerCancel={ligar.onPointerCancel}
                      className="grid size-[62px] cursor-grab touch-none place-items-center @max-[1083px]/band:size-[76px]"
                      style={ligar.style}
                    >
                      <span className="size-14 @max-[1083px]/band:size-[70px]">
                        <Biscoito size="100%" />
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-7 @max-[1083px]/band:gap-3">
          {play.fill.map((n, k) => {
            const ruim = marks.has(`bandeja-${k}`)
            acumulado += n
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a bandeja é a posição
              <div key={k} className="flex flex-col items-center gap-2">
                <div className="relative h-[222px] w-[250px] @max-[1083px]/band:h-[168px] @max-[1083px]/band:w-[120px]">
                  <button
                    type="button"
                    data-fg-drop={`bandeja-${k}`}
                    aria-label={`Bandeja ${k + 1}: ${n} biscoitos`}
                    disabled={disabled}
                    onClick={() => (naMesa > 0 ? por(k) : undefined)}
                    className={cn('absolute inset-0 rounded-[26px]', ruim && 'fg-wrong')}
                    style={{
                      background: '#eef2f8',
                      boxShadow: ruim
                        ? ANEL.errado
                        : n === quantos
                          ? ANEL.certo
                          : '0 0 0 3px #b8c3d6, 0 6px 0 3px #9aa8c0',
                    }}
                  >
                    <span
                      className="absolute top-1.5 left-3.5 text-[40px] @max-[1083px]/band:top-1 @max-[1083px]/band:left-3 @max-[1083px]/band:text-[30px]"
                      style={{
                        ...BALOO_M4,
                        color: n === quantos ? M4.verdeEscuro : M4.funda,
                      }}
                    >
                      {n}
                    </span>
                    <span className="absolute top-[70px] left-[22px] grid grid-cols-[repeat(3,50px)] gap-x-5 @max-[1083px]/band:top-[46px] @max-[1083px]/band:left-[18px] @max-[1083px]/band:grid-cols-[repeat(2,40px)] @max-[1083px]/band:gap-x-1.5 @max-[1083px]/band:gap-y-0.5">
                      {Array.from({ length: n }, (_, i) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
                          key={i}
                          className="size-[50px] @max-[1083px]/band:size-10"
                        >
                          <Biscoito size="100%" />
                        </span>
                      ))}
                    </span>
                  </button>
                  {n > 0 && !conta ? (
                    <button
                      type="button"
                      aria-label={`Tirar um biscoito da bandeja ${k + 1}`}
                      disabled={disabled}
                      onClick={() => tirar(k)}
                      className="absolute top-2 right-2 grid size-[58px] @max-[1083px]/band:hidden place-items-center rounded-[18px] bg-white active:translate-y-1"
                      style={{
                        ...BALOO_M4,
                        fontSize: 38,
                        color: M4.funda,
                        boxShadow: `0 0 0 3px ${M4.borda}, 0 5px 0 3px ${M4.borda}`,
                      }}
                    >
                      −
                    </button>
                  ) : null}
                </div>
                <span className="relative grid h-[54px] place-items-center @max-[1083px]/band:h-[76px]">
                  <span
                    aria-hidden={!conta}
                    style={{
                      ...BALOO_M4,
                      fontSize: 50,
                      color: M4.ilha,
                      visibility: conta ? 'visible' : 'hidden',
                    }}
                  >
                    {acumulado}
                  </span>
                  <span className="absolute inset-0 grid place-items-center">
                    {n > 0 && !conta ? (
                      <button
                        type="button"
                        aria-label={`Tirar um biscoito da bandeja ${k + 1}`}
                        disabled={disabled}
                        onClick={() => tirar(k)}
                        className="hidden size-[72px] place-items-center rounded-[20px] bg-white active:translate-y-1 @max-[1083px]/band:grid"
                        style={{
                          ...BALOO_M4,
                          fontSize: 38,
                          color: M4.funda,
                          boxShadow: `0 0 0 3px ${M4.borda}, 0 5px 0 3px ${M4.borda}`,
                        }}
                      >
                        −
                      </button>
                    ) : null}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </PalcoM4>
  )
}

/** R2 e o brinquedo do cartão: o monte, as caixas e as cartas. */
function Caixas({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'bandejas'>) {
  const cap = config.size
  const sobra = config.total - soma(play.fill)
  const atual = play.fill.findIndex((n) => n < cap)
  const cols = Math.ceil(cap / 2)
  const largura = cols * 48 + 20
  const cheias = play.fill.filter((n) => n === cap).length
  const parciais = play.fill.filter((n) => n > 0 && n < cap).length
  const verCartas = mode !== 'toy' && Boolean(config.options) && (sobra === 0 || atual < 0)
  const pilhaRuim = marks.has('pilha')

  function depois(fill: readonly number[]) {
    const sob = config.total - soma(fill)
    if (sob === 0) {
      if (mode === 'toy') {
        const parc = fill.filter((n) => n > 0 && n < cap).length
        const cheiasAgora = fill.filter((n) => n === cap).length
        onSay(
          `Todos guardados: ${cheiasAgora} caixas cheias${parc ? ' e mais uma' : ''}, ${cheiasAgora + parc} caixas. Volte ao cartão e escolha.`,
        )
      } else onSay('Todos guardados! Quantas caixas para guardar todos?')
      return
    }
    if (fill.findIndex((n) => n < cap) < 0) onSay(`Sobraram ${sob}. E agora?`)
  }
  function semEspaco() {
    onSay(`As caixas estão cheias e ainda sobram ${sobra}. Pegue mais uma caixa.`)
  }
  function guardar(quantos: number) {
    if (disabled) return
    if (sobra === 0) {
      onSay('Todos os biscoitos já estão guardados.')
      return
    }
    if (atual < 0) {
      semEspaco()
      return
    }
    const fill = play.fill.map((n, i) => (i === atual ? Math.min(cap, n + quantos, n + sobra) : n))
    onPlay({ ...play, fill, answer: null })
    depois(fill)
  }
  function maisCaixa() {
    if (disabled) return
    if (sobra === 0) {
      onSay('Não precisa: todos já estão guardados.')
      return
    }
    if (atual >= 0) {
      onSay('Ainda há lugar nas caixas. Encha antes de pegar outra.')
      return
    }
    if (play.fill.length >= config.max) return
    onPlay({ ...play, fill: [...play.fill, 0], answer: null })
    onSay('Mais uma caixa! Guarde os que sobraram.')
  }

  return (
    <PalcoM4 className="@container/caixa">
      {/* Estreito (celular): o monte mais baixo e o “Encher” ao lado dele. */}
      <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-5">
        <div className="flex w-[300px] flex-col gap-4 @max-[1051px]/caixa:w-auto @max-[1051px]/caixa:flex-row @max-[1051px]/caixa:items-stretch">
          <button
            type="button"
            aria-label={`Monte com ${sobra} biscoitos. Toque para guardar um.`}
            disabled={disabled}
            onClick={() => guardar(1)}
            className={cn(
              'relative h-[392px] w-[300px] shrink-0 rounded-[26px] @max-[1051px]/caixa:h-[262px] @max-[1051px]/caixa:w-[330px]',
              pilhaRuim && 'fg-wrong',
            )}
            style={{
              background: M4.madeira,
              boxShadow: pilhaRuim
                ? ANEL.errado
                : `0 0 0 4px ${M4.madeiraBorda}, 0 6px 0 4px #b08f5e`,
            }}
          >
            <span
              className="absolute top-2.5 left-[18px]"
              style={{ ...NUNITO_M4, fontSize: 22, color: M4.madeiraTexto }}
            >
              Biscoitos: {sobra}
            </span>
            <span className="absolute top-[52px] left-[30px] grid grid-cols-[repeat(5,42px)] gap-x-2 gap-y-3 @max-[1051px]/caixa:left-[18px] @max-[1051px]/caixa:grid-cols-[repeat(6,42px)] @max-[1051px]/caixa:gap-y-1.5">
              {Array.from({ length: sobra }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
                <Biscoito key={i} size={42} />
              ))}
            </span>
          </button>
          <button
            type="button"
            aria-label="Encher a próxima caixa"
            disabled={disabled}
            onClick={() => guardar(cap)}
            className="h-20 w-[300px] rounded-3xl bg-white active:translate-y-1 @max-[1051px]/caixa:h-auto @max-[1051px]/caixa:w-[200px] @max-[1051px]/caixa:px-3"
            style={{
              ...BALOO_M4,
              fontSize: 24,
              color: M4.funda,
              boxShadow: `0 0 0 3px ${M4.borda}, 0 6px 0 3px ${M4.borda}`,
            }}
          >
            Encher a próxima caixa
          </button>
        </div>
        <div className="flex w-[720px] max-w-full flex-col gap-4">
          <div className="flex flex-wrap gap-x-[30px] gap-y-3">
            {play.fill.map((q, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
              <div key={i} className="flex flex-col items-center gap-1">
                <div
                  role="img"
                  aria-label={`Caixa ${i + 1}: ${q === cap ? 'cheia' : `${q} de ${cap}`}`}
                  className="relative h-[124px] rounded-2xl"
                  style={{
                    width: largura,
                    background: '#f3d6a4',
                    boxShadow: i === atual ? ANEL.alvo : '0 0 0 4px #b07a3a, 0 5px 0 4px #8a5a2b',
                  }}
                >
                  {Array.from({ length: cap }, (_, j) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: lugares iguais
                      key={j}
                      className="absolute size-10 rounded-full"
                      style={{
                        left: 14 + (j % cols) * 48,
                        top: 16 + Math.floor(j / cols) * 50,
                        border: j < q ? '3px solid #7a4a1f' : '3px dashed #b07a3a',
                        background: j < q ? '#e0a25a' : 'rgba(255,255,255,.7)',
                      }}
                    >
                      {j < q ? (
                        <span className="absolute inset-0 grid place-items-center">
                          <Biscoito size={34} />
                        </span>
                      ) : null}
                    </span>
                  ))}
                </div>
                <span style={{ ...NUNITO_M4, fontSize: 20, color: M4.funda }}>
                  {q === cap ? 'cheia' : `${q} de ${cap}`}
                </span>
              </div>
            ))}
            {play.fill.length < config.max ? (
              <button
                type="button"
                aria-label="Pegar mais uma caixa"
                disabled={disabled}
                onClick={maisCaixa}
                className={cn('h-[124px] rounded-2xl', marks.has('mais') && 'fg-wrong')}
                style={{
                  ...BALOO_M4,
                  width: largura,
                  fontSize: 22,
                  color: M4.ilha,
                  border: `4px dashed ${M4.ilha}`,
                  background: 'rgba(255,255,255,.6)',
                }}
              >
                + mais uma caixa
              </button>
            ) : null}
          </div>
          {mode === 'toy' && sobra === 0 ? (
            <span style={{ ...BALOO_M4, fontSize: 28, color: M4.funda }}>
              {cheias} cheias{parciais ? ` + ${parciais} com ${config.total % cap}` : ''} ={' '}
              {cheias + parciais} caixas
            </span>
          ) : null}
          {verCartas ? (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <span className="w-[260px]" style={{ ...BALOO_M4, fontSize: 30 }}>
                Quantas caixas para guardar todos?
              </span>
              <CartasM4
                options={config.options ?? []}
                value={play.answer}
                marks={marks}
                disabled={disabled}
                onPick={(answer) => onPlay({ ...play, answer })}
              />
            </div>
          ) : null}
        </div>
      </div>
    </PalcoM4>
  )
}

export function BandejasGame(props: ExploradorGameProps<'bandejas'>) {
  return props.config.ask === 'todos' ? <Bandejas {...props} /> : <Caixas {...props} />
}

/** O cartão: os biscoitos soltos e uma caixa vazia. */
export function bandejasFigura(config: Config) {
  const n = Math.min(config.total, 27)
  const cap = config.size
  return (
    <FiguraM4
      label={`${config.total} biscoitos soltos e uma caixa vazia de ${cap} lugares.`}
      pergunta={`${config.total} biscoitos em caixas de ${cap}. Quantas caixas, no mínimo?`}
    >
      <g stroke="#7a4a1f" strokeWidth="3" fill="#e0a25a">
        {Array.from({ length: n }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
          <circle key={i} cx={90 + (i % 9) * 60} cy={110 + Math.floor(i / 9) * 66} r="24" />
        ))}
      </g>
      <g fill="#5a3214">
        {Array.from({ length: n }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
          <g key={i}>
            <circle cx={84 + (i % 9) * 60} cy={104 + Math.floor(i / 9) * 66} r="3" />
            <circle cx={96 + (i % 9) * 60} cy={116 + Math.floor(i / 9) * 66} r="3" />
          </g>
        ))}
      </g>
      <text
        x="330"
        y="232"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-nunito, 'Nunito'), sans-serif" }}
        fontWeight="900"
        fontSize="24"
        fill="#46536e"
      >
        {config.total} biscoitos
      </text>
      <rect
        x="720"
        y="84"
        width={Math.max(300, cap * 54 + 30)}
        height="104"
        rx="16"
        fill="#f3d6a4"
        stroke="#b07a3a"
        strokeWidth="4"
      />
      <g fill="#fff" stroke="#b07a3a" strokeWidth="3" strokeDasharray="6 5">
        {Array.from({ length: cap }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lugares iguais
          <circle key={i} cx={762 + i * 54} cy="136" r="22" />
        ))}
      </g>
      <text
        x="870"
        y="232"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-nunito, 'Nunito'), sans-serif" }}
        fontWeight="900"
        fontSize="24"
        fill="#46536e"
      >
        cabem {cap} em cada caixa
      </text>
    </FiguraM4>
  )
}
