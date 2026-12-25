'use client'

import { figurinhasTotal } from '@sistemazero/core/activity-games/explorador/m1'
import { type CSSProperties, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { Crianca } from '../av-a-parque'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL_ACESO,
  BALOO,
  CartasDeAlgarismo,
  Cena,
  COR,
  em,
  extenso,
  maiuscula,
  NUNITO,
  Quadro,
  useRetrato,
} from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E01 · A loja de figurinhas (protótipo `E01-Figurinhas`). A loja (R1 e o brinquedo do cartão):
 * figurinhas soltas na mesa e envelopes que fecham com 10; tocar numa figurinha leva para o
 * envelope aberto, arrastar leva para o envelope de baixo do dedo. Comparar (R2): Dedé fixo e a
 * Debinha ganha pacotes de dez e soltas da loja até ficar igual.
 */
export function FigurinhasView(props: ExploradorGameProps<'figurinhas'>) {
  return props.config.stage === 'desenho' ? <Comparar {...props} /> : <Loja {...props} />
}

const CORES = ['#ffc02e', '#f368a6', '#1b5cf3', '#0f9a55', '#ff8a3d', '#6d3bf5']

/** A figurinha: cartãozinho com estrela colorida (46 × 58). */
function Figurinha({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg width="46" height="58" viewBox="0 0 46 58" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="42"
        height="54"
        rx="8"
        fill="#fff"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <path
        d="M23 12l4.2 9 9.8 1.2-7.2 6.6 2 9.8-8.8-5-8.8 5 2-9.8-7.2-6.6 9.8-1.2z"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A casa de cada figurinha na mesa, com o tremidinho do protótipo. */
const casa = (i: number, colunas: number) => ({
  x: 28 + (i % colunas) * 76 + ((i * 37) % 13) - 6,
  y: 64 + Math.floor(i / colunas) * 88 + ((i * 53) % 17) - 8,
})

/**
 * Quais figurinhas já foram guardadas: a jogada guarda só quantas; a tela lembra quais (as
 * tocadas somem), e completa com as do fim quando a jogada muda por fora (recomeçar).
 */
function guardadasDe(ordem: readonly number[], quantas: number, total: number): number[] {
  const lista = ordem.filter((id) => id < total).slice(0, quantas)
  for (let id = total - 1; lista.length < quantas && id >= 0; id--)
    if (!lista.includes(id)) lista.push(id)
  return lista
}

function Loja({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'figurinhas'>) {
  const loose = config.loose ?? 0
  const full = config.full ?? 0
  const packed = play.packed ?? []
  const stored = packed.reduce((sum, count) => sum + count, 0) - full * 10
  const [ordem, setOrdem] = useState<number[]>([])
  const guardadas = guardadasDe(ordem, stored, loose)
  const aberto = packed.findIndex((count) => count < 10)
  const tres = packed.length > 4
  const envH = tres ? 110 : 132
  /** Muitas figurinhas pedem a mesa mais larga (menos fileiras); com poucas, ela fica menor. */
  const colunas = loose > 24 ? 9 : 6
  const linhas = Math.ceil(loose / colunas)
  const mesaH = Math.max(tres ? 280 : 300, 64 + (linhas - 1) * 88 + 72 + 20)
  const temCartas = mode !== 'toy' && Boolean(config.options?.length)
  const envRows = Math.ceil(packed.length / (tres ? 3 : 2))
  const direitaH = Math.max(mesaH, envRows * (envH + 18) + (temCartas ? 150 : 0))

  function guardar(id: number, alvo: number) {
    if (disabled || guardadas.includes(id)) return
    if (config.palpite && play.palpite == null) {
      onSay('Primeiro o seu palpite. Toque num dos números.')
      return
    }
    if (alvo < 0) {
      onSay('Todos os envelopes estão cheios!')
      return
    }
    if ((packed[alvo] ?? 10) >= 10) {
      onSay('Esse envelope já tem 10. Ele está fechado!')
      return
    }
    const next = packed.map((count, k) => (k === alvo ? count + 1 : count))
    setOrdem([...guardadas, id])
    onPlay({ ...play, packed: next })
    if (next[alvo] !== 10) return
    const cheios = next.filter((count) => count === 10).length
    const resto = loose - (stored + 1)
    if (mode === 'toy' && next.every((count) => count === 10))
      onSay(
        `Fechou mais um envelope! Conte: ${extenso(cheios)} dezenas e ${extenso(resto)} soltas. Volte ao cartão e escolha.`,
      )
    else if (resto < 10)
      onSay(`${maiuscula(extenso(cheios))} envelopes cheios! As que sobraram não fecham outro.`)
    else onSay('Fechou! Dez figurinhas.')
  }

  const drag = useFaiscaDrag((item, target) => {
    if (!item.startsWith('fig-') || !target.startsWith('env-')) return
    guardar(Number(item.slice(4)), Number(target.slice(4)))
  })
  const acesoEnv = marks.has('envelopes')
  const acesoSoltas = marks.has('soltas')

  const [medida, retrato] = useRetrato()

  /** As figurinhas soltas na mesa (o desenho em pé usa casas menores, em 7 colunas). */
  const figurinhas = (onde: (id: number) => { x: number; y: number }, w: number, h: number) =>
    Array.from({ length: loose }, (_, id) => id)
      .filter((id) => !guardadas.includes(id))
      .map((id) => {
        const p = onde(id)
        const b = drag.bind(`fig-${id}`, disabled)
        const arrastando = drag.dragging === `fig-${id}`
        const style: CSSProperties = {
          ...em(p.x, p.y, w, h),
          display: 'grid',
          placeItems: 'center',
          borderRadius: 12,
          touchAction: 'none',
          cursor: 'grab',
          zIndex: arrastando ? 30 : 2,
          transform: b.style?.transform,
          filter: acesoSoltas ? 'drop-shadow(0 0 6px #f36a2b)' : undefined,
        }
        return (
          <button
            key={id}
            type="button"
            aria-label={`Figurinha solta ${id + 1}`}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => guardar(id, aberto))}
            style={style}
          >
            <Figurinha cor={CORES[id % CORES.length] ?? COR.amarelo} />
          </button>
        )
      })

  /** Um envelope: aberto (amarelo), com quantas tem, ou fechado (azul) com 10. */
  const envelope = (count: number, k: number, style: CSSProperties, fonte: number) => {
    const cheio = count === 10
    const eAberto = k === aberto
    return (
      <button
        key={k}
        type="button"
        data-fg-drop={`env-${k}`}
        aria-label={
          cheio
            ? `Envelope ${k + 1}: fechado com 10`
            : `Envelope ${k + 1}: ${count}${eAberto ? ', aberto' : ''}`
        }
        disabled={disabled}
        onClick={() =>
          onSay(
            cheio
              ? 'Esse envelope já tem 10. Ele está fechado!'
              : 'Toque nas figurinhas da mesa: elas vêm para o envelope aberto.',
          )
        }
        className={cn('relative', acesoEnv && 'fg-wrong')}
        style={{
          ...style,
          borderRadius: 20,
          background: cheio ? COR.azul : '#fff',
          boxShadow: acesoEnv
            ? ANEL_ACESO
            : eAberto
              ? `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
              : `0 0 0 3px ${COR.tinta}, 0 6px 0 3px ${COR.tinta}`,
        }}
      >
        <svg
          aria-hidden="true"
          width="100%"
          height="100%"
          viewBox="0 0 215 132"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0 }}
        >
          <path
            d={`M12 30 L107 ${cheio ? (fonte < 40 ? 62 : 84) : 30} L203 30`}
            fill="none"
            stroke={cheio ? '#fff' : COR.tinta}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: fonte < 40 ? 4 : fonte / 4,
            textAlign: 'center',
            fontSize: fonte,
            color: cheio ? '#fff' : COR.noite,
          }}
        >
          {count}
        </span>
      </button>
    )
  }
  /** Antes de contar vem o palpite (“perto de quantas?”); com ele dado, entram as cartas. */
  const semPalpite = Boolean(config.palpite) && play.palpite == null
  const palpites = (largura: number, altura: number, fonte: number) => (
    <div className="flex flex-col gap-2">
      <span style={{ ...NUNITO, fontSize: 24, color: COR.noite }}>Seu palpite: perto de…</span>
      <CartasDeAlgarismo
        options={config.palpite ?? []}
        value={null}
        disabled={disabled}
        marks={marks}
        label="Seu palpite: perto de quantas?"
        onPick={(palpite) => {
          onPlay({ ...play, palpite })
          onSay(`Seu palpite: perto de ${palpite}. Agora guarde de 10 em 10 e confira.`)
        }}
        largura={largura}
        altura={altura}
        fonte={fonte}
      />
    </div>
  )
  const cartas = (largura: number, altura: number, fonte: number) => (
    <CartasDeAlgarismo
      options={config.options ?? []}
      value={play.answer ?? null}
      disabled={disabled}
      marks={marks}
      label="Quantas figurinhas há?"
      onPick={(answer) => onPlay({ ...play, answer })}
      largura={largura}
      altura={altura}
      fonte={fonte}
    />
  )

  if (retrato) {
    // Em pé (celular): a mesa em cima, os envelopes numa fila e as cartas embaixo.
    const W = 440
    const mesaH = 12 + Math.ceil(loose / 7) * 62 + 6
    const envY = mesaH + 14
    const nEnv = packed.length
    const envW = (W - 16 - (nEnv - 1) * 10) / nEnv
    const cartasY = envY + 74 + 18
    const nCartas = config.options?.length ?? 0
    const cartaW = Math.min(110, (W - 16 - (nCartas - 1) * 14) / Math.max(1, nCartas))
    const H = temCartas ? cartasY + 74 + 14 : envY + 74 + 14
    const casaR = (i: number) => ({
      x: 10 + (i % 7) * 61 + ((i * 37) % 7) - 3,
      y: 12 + Math.floor(i / 7) * 62 + ((i * 53) % 5) - 2,
    })
    return (
      <div ref={medida}>
        <Quadro largura={W} altura={H} fundo="transparent" borda={false}>
          <div
            aria-hidden="true"
            style={{
              ...em(0, 0, W, mesaH),
              borderRadius: 24,
              background: COR.madeira,
              boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}`,
            }}
          />
          {figurinhas(casaR, 56, 58)}
          {packed.map((count, k) =>
            envelope(count, k, em(8 + k * (envW + 10), envY, envW, 74), 28),
          )}
          {temCartas ? (
            <div style={em(8, cartasY)}>
              {semPalpite ? palpites(cartaW, 52, 32) : cartas(cartaW, 74, 40)}
            </div>
          ) : null}
        </Quadro>
      </div>
    )
  }

  return (
    <div ref={medida}>
      <Cena>
        <Quadro largura={40 + colunas * 76} altura={mesaH} fundo={COR.madeira}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ borderRadius: 28, boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}` }}
          />
          <span style={{ ...em(22, 20), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
            Mesa da loja
          </span>
          {figurinhas((id) => casa(id, colunas), 64, 72)}
        </Quadro>
        <Quadro largura={448} altura={direitaH} fundo="transparent" borda={false}>
          <div
            className="absolute top-0 left-0 grid"
            style={{
              width: 448,
              gap: 18,
              gridTemplateColumns: `repeat(${tres ? 3 : 2}, minmax(0, 1fr))`,
              padding: 6,
              boxSizing: 'border-box',
            }}
          >
            {packed.map((count, k) => envelope(count, k, { height: envH - 6 }, 40))}
          </div>
          {temCartas ? (
            <div style={em(6, envRows * (envH + 18) + 8)}>
              {semPalpite ? palpites(120, 84, 42) : cartas(98, 100, 46)}
            </div>
          ) : null}
        </Quadro>
      </Cena>
    </div>
  )
}

// ── Comparar: Dedé e Debinha ─────────────────────────────────────────────────────────────

const BARRA = { w: 236, h: 44 }
const BOLA = 44
/** As peças da loja, que a criança toca: maiores, para o dedo acertar também em tela baixa. */
const DA_LOJA = { barraW: 316, barraH: 68, bola: 68 }

/** Um pacote de dez (barra com dez risquinhos) ou uma figurinha solta (bolinha). */
function Peca({
  barra,
  cor,
  riscos,
  largura = BARRA.w,
  margem = 4,
}: Readonly<{ barra: boolean; cor: string; riscos: string; largura?: number; margem?: number }>) {
  const passo = (largura - 2 * margem) / 10
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: margem,
        borderRadius: barra ? 8 : '50%',
        background: cor,
        boxShadow: `0 0 0 3px ${COR.tinta}`,
        backgroundImage: barra
          ? `repeating-linear-gradient(90deg, transparent 0 ${passo - 2.8}px, ${riscos} ${passo - 2.8}px ${passo}px)`
          : undefined,
      }}
    />
  )
}

const barraEm = (linha: number, k: number) => ({ x: 128, y: linha + k * 46 })
const bolaEm = (linha: number, k: number) => ({
  x: 388 + (k % 6) * 44,
  y: linha + Math.floor(k / 6) * 44,
})
const LINHA_DEDE = 10
const LINHA_DEB = 278

function Comparar({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'figurinhas'>) {
  const goal = config.goal ?? 0
  const have = config.have ?? 0
  const shop = config.shop ?? { tens: 0, ones: 0 }
  const tens = play.tens ?? 0
  const ones = play.ones ?? 0
  const total = figurinhasTotal(config, play)
  const deb = { tens: Math.floor(have / 10), ones: have % 10 }
  const dede = { tens: Math.floor(goal / 10), ones: goal % 10 }

  function mudar(next: { tens: number; ones: number }) {
    if (disabled) return
    if (next.tens < 0 || next.ones < 0 || next.tens > shop.tens || next.ones > shop.ones) return
    onPlay({ ...play, ...next })
    const agora = have + next.tens * 10 + next.ones
    if (agora > goal)
      onSay(`Passou! Agora Debinha tem ${agora}. Toque numa peça dela para devolver.`)
  }
  const dar = (barra: boolean) => mudar(barra ? { tens: tens + 1, ones } : { tens, ones: ones + 1 })
  const devolver = (barra: boolean) =>
    mudar(barra ? { tens: tens - 1, ones } : { tens, ones: ones - 1 })
  const drag = useFaiscaDrag(
    (item, target) => {
      const [de, tipo] = item.split('-')
      if (de === 'loja' && target === 'debinha') dar(tipo === 'barra')
      if (de === 'deb' && target === 'loja') devolver(tipo === 'barra')
    },
    { pode: (item, alvo) => alvo === (item.startsWith('loja') ? 'debinha' : 'loja') },
  )

  type Item = { key: string; x: number; y: number; barra: boolean }
  const fixos: (Item & { cor: string })[] = []
  for (let k = 0; k < dede.tens; k++)
    fixos.push({ key: `dt${k}`, ...barraEm(LINHA_DEDE, k), barra: true, cor: COR.noite })
  for (let k = 0; k < dede.ones; k++)
    fixos.push({ key: `do${k}`, ...bolaEm(LINHA_DEDE, k), barra: false, cor: COR.noite })
  for (let k = 0; k < deb.tens; k++)
    fixos.push({ key: `bt${k}`, ...barraEm(LINHA_DEB, k), barra: true, cor: '#7ea0ee' })
  for (let k = 0; k < deb.ones; k++)
    fixos.push({ key: `bo${k}`, ...bolaEm(LINHA_DEB, k), barra: false, cor: '#7ea0ee' })
  const ganhos: Item[] = [
    ...Array.from({ length: tens }, (_, k) => ({
      key: `deb-barra-${k}`,
      ...barraEm(LINHA_DEB, deb.tens + k),
      barra: true,
    })),
    ...Array.from({ length: ones }, (_, k) => ({
      key: `deb-bola-${k}`,
      ...bolaEm(LINHA_DEB, deb.ones + k),
      barra: false,
    })),
  ]
  const naLoja: Item[] = [
    ...Array.from({ length: shop.tens - tens }, (_, k) => ({
      key: `loja-barra-${k}`,
      x: 22,
      y: 54 + k * 76,
      barra: true,
    })),
    ...Array.from({ length: shop.ones - ones }, (_, k) => ({
      key: `loja-bola-${k}`,
      x: 22 + (k % 5) * 76,
      y: 300 + Math.floor(k / 5) * 84,
      barra: false,
    })),
  ]
  const peca = (item: Item, daLoja: boolean) => {
    const id = item.key
    const b = drag.bind(id, disabled)
    const arrastando = drag.dragging === id
    const [w, h] = daLoja
      ? item.barra
        ? [DA_LOJA.barraW, DA_LOJA.barraH]
        : [DA_LOJA.bola, DA_LOJA.bola]
      : item.barra
        ? [BARRA.w, BARRA.h]
        : [BOLA, BOLA]
    return (
      <button
        key={item.key}
        type="button"
        aria-label={`${item.barra ? 'Pacote de dez' : 'Figurinha solta'}${
          daLoja ? ' da loja, toque para dar à Debinha' : ' da Debinha, toque para devolver'
        }`}
        disabled={disabled}
        onPointerDown={b.onPointerDown}
        onPointerMove={b.onPointerMove}
        onPointerUp={b.onPointerUp}
        onPointerCancel={b.onPointerCancel}
        onClick={drag.tap(() => (daLoja ? dar(item.barra) : devolver(item.barra)))}
        style={{
          ...em(item.x, item.y, w, h),
          touchAction: 'none',
          cursor: 'grab',
          zIndex: arrastando ? 30 : 3,
          transform: arrastando ? b.style?.transform : undefined,
        }}
      >
        <Peca
          barra={item.barra}
          cor={daLoja ? COR.amarelo : COR.azul}
          riscos="rgba(15,26,51,.55)"
          largura={w}
          margem={daLoja ? 6 : 4}
        />
      </button>
    )
  }
  const acesa = marks.has('debinha')

  /**
   * Em pé (celular): Dedé e Debinha em cima, com as peças pequenas (só para ver), e a loja embaixo
   * com um monte de cada peça: tocar no monte dá uma à Debinha; tocar em “devolver” tira uma dela.
   */
  function comparaEmPe() {
    const W = 440
    const linhasT = (t: number) => Math.ceil(t / 2)
    const pequenas = (
      dono: string,
      y0: number,
      itens: readonly { barra: boolean; cor: string }[],
      dezenas: number,
    ) => {
      let t = 0
      let u = 0
      const yBolas = y0 + 12 + linhasT(dezenas) * 32
      return itens.map((item, k) => {
        const p = item.barra
          ? { x: 78 + (t % 2) * 118, y: y0 + 12 + Math.floor(t++ / 2) * 32, w: 112, h: 28 }
          : { x: 78 + (u % 9) * 29, y: yBolas + Math.floor(u++ / 9) * 30, w: 28, h: 28 }
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças iguais ficam na ordem
            key={`${dono}-${k}`}
            aria-hidden="true"
            style={em(p.x, p.y, p.w, p.h)}
          >
            <Peca
              barra={item.barra}
              cor={item.cor}
              riscos="rgba(255,255,255,.6)"
              largura={p.w}
              margem={2}
            />
          </span>
        )
      })
    }
    const pecasDe = (tens: number, ones: number, cor: string) => [
      ...Array.from({ length: tens }, () => ({ barra: true, cor })),
      ...Array.from({ length: ones }, () => ({ barra: false, cor })),
    ]
    const dedeH = 12 + linhasT(dede.tens) * 32 + Math.ceil(dede.ones / 9) * 30 + 14
    const debY = Math.max(dedeH, 112) + 10
    const debH =
      12 + linhasT(deb.tens + shop.tens) * 32 + Math.ceil((deb.ones + shop.ones) / 9) * 30 + 14
    const lojaY = debY + Math.max(debH, 112) + 12
    const H = lojaY + 206
    const monte = (barra: boolean, daLoja: boolean, quantas: number, x: number, y: number) => {
      const id = `${daLoja ? 'loja' : 'deb'}-${barra ? 'barra' : 'bola'}-0`
      const b = drag.bind(id, disabled)
      const arrastando = drag.dragging === id
      const largura = barra ? 250 : 154
      return (
        <button
          key={id}
          type="button"
          aria-label={`${barra ? 'Pacote de dez' : 'Figurinha solta'}${
            daLoja ? ' da loja, toque para dar à Debinha' : ' da Debinha, toque para devolver'
          }`}
          disabled={disabled}
          onPointerDown={b.onPointerDown}
          onPointerMove={b.onPointerMove}
          onPointerUp={b.onPointerUp}
          onPointerCancel={b.onPointerCancel}
          onClick={drag.tap(() => (daLoja ? dar(barra) : devolver(barra)))}
          className="active:translate-y-1"
          style={{
            ...em(x, y, largura, daLoja ? 76 : 68),
            borderRadius: 20,
            background: '#fff',
            boxShadow: `0 0 0 3px ${COR.madeiraBorda}, 0 6px 0 3px ${COR.madeiraBorda}`,
            touchAction: 'none',
            cursor: 'grab',
            zIndex: arrastando ? 30 : 3,
            transform: arrastando ? b.style?.transform : undefined,
          }}
        >
          <span aria-hidden="true" style={em(12, daLoja ? 18 : 14, barra ? 150 : 40, 40)}>
            <Peca
              barra={barra}
              cor={daLoja ? COR.amarelo : COR.azul}
              riscos="rgba(15,26,51,.55)"
              largura={barra ? 150 : 40}
              margem={3}
            />
          </span>
          <span
            aria-hidden="true"
            style={{
              ...em(barra ? 172 : 62, 0, largura - (barra ? 180 : 70), daLoja ? 76 : 68),
              ...(daLoja ? BALOO : NUNITO),
              display: 'grid',
              placeItems: 'center',
              fontSize: daLoja ? 38 : 18,
              color: COR.noite,
            }}
          >
            {daLoja ? quantas : 'devolver'}
          </span>
        </button>
      )
    }
    return (
      <Quadro largura={W} altura={H} fundo="transparent" borda={false}>
        <div
          aria-hidden="true"
          style={{
            ...em(0, 0, W, Math.max(dedeH, 112)),
            borderRadius: 22,
            background: '#fff',
            boxShadow: `inset 0 0 0 3px ${COR.azulClaro}`,
          }}
        />
        <div
          data-fg-drop="debinha"
          className={cn(acesa && 'fg-wrong')}
          style={{
            ...em(0, debY, W, Math.max(debH, 112)),
            borderRadius: 22,
            background: '#fff',
            border: `4px dashed ${COR.azul}`,
            boxSizing: 'border-box',
            boxShadow: acesa ? ANEL_ACESO : undefined,
          }}
        />
        <PessoaPequena nome="Dedé" indice={5} y={0} />
        <PessoaPequena nome="Debinha" indice={2} y={debY} />
        <span
          style={{
            ...em(340, 26, 88),
            ...BALOO,
            fontSize: 46,
            textAlign: 'right',
            color: COR.noite,
          }}
        >
          {goal}
        </span>
        <span
          aria-live="polite"
          style={{
            ...em(340, debY + 26, 88),
            ...BALOO,
            fontSize: 46,
            textAlign: 'right',
            color: COR.azul,
          }}
        >
          {total}
        </span>
        {pequenas('dede', 0, pecasDe(dede.tens, dede.ones, COR.noite), dede.tens)}
        {pequenas(
          'deb',
          debY,
          [
            ...pecasDe(deb.tens, 0, '#7ea0ee'),
            ...pecasDe(tens, 0, COR.azul),
            ...pecasDe(0, deb.ones, '#7ea0ee'),
            ...pecasDe(0, ones, COR.azul),
          ],
          deb.tens + tens,
        )}
        <div
          data-fg-drop="loja"
          style={{
            ...em(0, lojaY, W, 200),
            borderRadius: 22,
            background: COR.madeira,
            boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}`,
          }}
        >
          <span style={{ ...em(16, 8), ...NUNITO, fontSize: 20, color: COR.madeiraTexto }}>
            Loja
          </span>
          {shop.tens - tens > 0 ? monte(true, true, shop.tens - tens, 14, 36) : null}
          {shop.ones - ones > 0 ? monte(false, true, shop.ones - ones, 276, 36) : null}
          {tens > 0 ? monte(true, false, tens, 14, 124) : null}
          {ones > 0 ? monte(false, false, ones, 276, 124) : null}
        </div>
      </Quadro>
    )
  }
  const [medida, retrato] = useRetrato()
  if (retrato) return <div ref={medida}>{comparaEmPe()}</div>

  return (
    <div ref={medida}>
      <Cena>
        <Quadro largura={760} altura={516} fundo="transparent" borda={false}>
          <div
            aria-hidden="true"
            style={{
              ...em(0, 0, 760, 248),
              borderRadius: 26,
              background: '#fff',
              boxShadow: `inset 0 0 0 3px ${COR.azulClaro}`,
            }}
          />
          <div
            data-fg-drop="debinha"
            className={cn(acesa && 'fg-wrong')}
            style={{
              ...em(0, 266, 760, 250),
              borderRadius: 26,
              background: '#fff',
              border: `4px dashed ${COR.azul}`,
              boxSizing: 'border-box',
              boxShadow: acesa ? ANEL_ACESO : undefined,
            }}
          />
          <Pessoa nome="Dedé" indice={5} y={0} />
          <Pessoa nome="Debinha" indice={2} y={268} />
          <span style={{ ...em(664, 22), ...BALOO, fontSize: 54, color: COR.noite }}>{goal}</span>
          <span
            aria-live="polite"
            style={{ ...em(664, 290), ...BALOO, fontSize: 54, color: COR.azul }}
          >
            {total}
          </span>
          {fixos.map((item) => (
            <span
              key={item.key}
              aria-hidden="true"
              style={em(item.x, item.y, item.barra ? BARRA.w : BOLA, item.barra ? BARRA.h : BOLA)}
            >
              <Peca barra={item.barra} cor={item.cor} riscos="rgba(255,255,255,.6)" />
            </span>
          ))}
          {ganhos.map((item) => peca(item, false))}
        </Quadro>
        <Quadro largura={420} altura={516} fundo={COR.madeira} borda={false}>
          <div
            data-fg-drop="loja"
            className="absolute inset-0"
            style={{ borderRadius: 28, boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}` }}
          />
          <span style={{ ...em(22, 20), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
            Loja
          </span>
          {naLoja.map((item) => peca(item, true))}
        </Quadro>
      </Cena>
    </div>
  )
}

/** A criança da linha no desenho em pé (menor). */
function PessoaPequena({ nome, indice, y }: Readonly<{ nome: string; indice: number; y: number }>) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...em(8, y + 10, 64),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Crianca index={indice} width={48} height={62} />
      <span style={{ ...NUNITO, fontSize: 16, color: COR.tinta }}>{nome}</span>
    </div>
  )
}

/** A criança da linha (desenho do canvas) e o nome embaixo. */
function Pessoa({ nome, indice, y }: Readonly<{ nome: string; indice: number; y: number }>) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...em(14, y + 14, 100),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
      }}
    >
      <Crianca index={indice} width={74} height={96} />
      <span style={{ ...NUNITO, fontSize: 20, color: COR.tinta }}>{nome}</span>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: os envelopes cheios e as soltas, e a pergunta numa linha. */
export function FigurinhasCartao({
  envelopes,
  soltas,
}: Readonly<{ envelopes: number; soltas: number }>) {
  return (
    <svg
      role="img"
      aria-label={`${maiuscula(extenso(envelopes))} envelopes com dez figurinhas cada e ${soltas} figurinhas soltas.`}
      viewBox="0 53 1104 209"
      className="h-auto w-full"
    >
      <rect y="53" width="1104" height="209" rx="22" fill={COR.fundo} />
      <g fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="34" fill={COR.noite}>
        {Array.from({ length: envelopes }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: envelopes iguais
          <g key={i} transform={`translate(${36 + i * 120} 80)`}>
            <rect
              width="104"
              height="70"
              rx="12"
              fill={COR.azulClaro}
              stroke={COR.tinta}
              strokeWidth="3"
            />
            <path d="M6 14 L52 40 L98 14" fill="none" stroke={COR.tinta} strokeWidth="3" />
            <text x="52" y="108" textAnchor="middle">
              10
            </text>
          </g>
        ))}
      </g>
      {Array.from({ length: soltas }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: figurinhas iguais
        <g key={i}>
          <rect
            x={560 + (i % 7) * 72}
            y={78 + Math.floor(i / 7) * 84}
            width="52"
            height="64"
            rx="8"
            fill="#fff"
            stroke={COR.tinta}
            strokeWidth="2.5"
          />
          <circle
            cx={586 + (i % 7) * 72}
            cy={110 + Math.floor(i / 7) * 84}
            r="12"
            fill={COR.amarelo}
            stroke={COR.tinta}
            strokeWidth="1.6"
          />
        </g>
      ))}
      <text
        x="800"
        y="252"
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="24"
        fill={COR.cinzaTexto}
      >
        {`${soltas} soltas`}
      </text>
    </svg>
  )
}
