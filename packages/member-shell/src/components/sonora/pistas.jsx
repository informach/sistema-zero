import { SONORA } from '@sistemazero/core/activity-games/sonora'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import {
  ArrowUpFromLine,
  AudioLines,
  Bot,
  Bubbles,
  ChevronRight,
  Coins,
  Drum,
  Music,
  Music2,
  SlidersHorizontal,
  Star,
  WandSparkles,
  Zap,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Espaco } from './arte'
import { canais, efeitos, notas, paleta, tambores, tipos } from './motor.js'

/** Na ordem dos canais do motor: Melodia, Ritmo, Efeitos, Baixo e a Mixagem. */
export const ICONES = [Music, Drum, WandSparkles, AudioLines, SlidersHorizontal]
export const ICONES_DOS_EFEITOS = [ArrowUpFromLine, Coins, Zap, Bubbles, Star, Bot]
/** A letra do teclado que toca cada som. */
export const TECLAS = 'asdfghjk'
const TONS_DAS_PISTAS = ['#1b5cf3', '#c8246f', '#6d3bf5', '#0e7c86']
/** Do Construtor em diante, tambores e efeitos têm as seis cores da grade. */
const CORES_DA_GRADE = [5, 0, 1, 6, 3, 4].map((i) => paleta[i])
/** Os tons em que a letra escura ficaria apagada, mais claros. */
const CLAROS = {
  '#8452ec': '#b39bff',
  '#2586f5': '#5ba8ff',
  '#f04858': '#ff7a83',
  '#ed52a3': '#ff86c4',
}
const comLetra = (cor) => CLAROS[cor] ?? cor

export const corDoSom = (sequencia, i) => (sequencia ? paleta[i] : CORES_DA_GRADE[i])
export const sonsDoCanal = (canal) => (canal === 1 ? tambores : canal === 2 ? efeitos : notas)
export const iconeDoSom = (canal, i) =>
  canal === 1 ? Drum : canal === 2 ? ICONES_DOS_EFEITOS[i] : Music2
/** O segundo Dó é o agudo. */
const comSeta = (canal, n) =>
  sonsDoCanal(canal)[n] + ((canal === 0 || canal === 3) && n === 7 ? ' ↑' : '')
const dito = (canal, n) =>
  sonsDoCanal(canal)[n] + ((canal === 0 || canal === 3) && n === 7 ? ' agudo' : '')

/** As notas ou os sons na altura e o tempo na largura. Cada casa tem o tamanho do dedo. */
export function Grade({ p, canal, parte, play, editar, ouvir, fx, selecionar, pagina, compacto }) {
  const ehNota = canal === 0 || canal === 3
  const sons = sonsDoCanal(canal)
  const valores = p.partes[parte][tipos[canal]]
  const gesto = useRef(null)
  const mouse = useRef(false)
  const hoje = play.pos >= 0 && Math.floor(play.pos / 16) === parte ? play.pos % 16 : -1
  const vezes = compacto ? 8 : 16
  const passos = Array.from({ length: vezes }, (_, i) => i + (compacto ? pagina * 8 : 0))
  function marca(n, t, colocar = !valores.includes(n + t * 8), arrasta = false) {
    const casa = n + t * 8
    if (canal === 2) selecionar(n)
    if (colocar && !play.tocando) ouvir(canal, n)
    editar((q) => {
      const b = q.partes[parte]
      const k = tipos[canal]
      if (colocar && !b[k].includes(casa)) b[k].push(casa)
      if (!colocar) b[k] = b[k].filter((x) => x !== casa)
    }, arrasta)
  }
  useEffect(() => {
    const off = () => {
      gesto.current = null
    }
    window.addEventListener('pointerup', off)
    window.addEventListener('pointercancel', off)
    return () => {
      window.removeEventListener('pointerup', off)
      window.removeEventListener('pointercancel', off)
    }
  }, [])
  function navegar(e, r, i) {
    const dir = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }[e.key]
    if (!dir) return
    e.preventDefault()
    e.currentTarget
      .closest('.son-grade')
      .querySelector(`[data-casa="${r + dir[0]}-${i + dir[1]}"]`)
      ?.focus()
  }
  return (
    <div
      className="son-grade"
      data-canal={tipos[canal]}
      style={{ '--son-passos': vezes, '--son-linhas': sons.length }}
    >
      <span className="son-grade__titulo">{ehNota ? 'Notas' : 'Sons'}</span>
      {passos.map((t) => (
        <button
          type="button"
          key={t}
          className="son-passo"
          data-agora={t === hoje || undefined}
          aria-label={`Tocar a partir do passo ${t + 1}`}
          onClick={() => play.comecar(parte * 16 + t)}
        >
          {t + 1}
        </button>
      ))}
      {sons.map((_, r) => {
        const n = ehNota ? sons.length - 1 - r : r
        const nome = comSeta(canal, n)
        const Icone = iconeDoSom(canal, n)
        return (
          <div
            className="son-linha"
            key={nome}
            style={{ '--cor': ehNota ? paleta[n] : corDoSom(false, n) }}
          >
            <button
              type="button"
              className="son-nome"
              data-soando={valores.includes(hoje * 8 + n) || undefined}
              aria-pressed={canal === 2 ? fx === n : undefined}
              onClick={() => {
                if (canal === 2) selecionar(n)
                ouvir(canal, n)
              }}
              aria-label={`Ouvir ${dito(canal, n)}`}
              title={`Tecla ${TECLAS[n].toUpperCase()}`}
            >
              {ehNota ? <i /> : <Icone aria-hidden="true" />}
              <span>{nome}</span>
            </button>
            {passos.map((t, i) => {
              const ativa = valores.includes(t * 8 + n)
              return (
                <button
                  type="button"
                  key={t}
                  data-casa={`${r}-${i}`}
                  aria-label={`${dito(canal, n)}, passo ${t + 1}`}
                  aria-pressed={ativa}
                  className="son-casa"
                  data-agora={t === hoje || undefined}
                  data-par={Math.floor(t / 4) % 2 ? '' : undefined}
                  onClick={(e) => {
                    if (!e.detail || !mouse.current) marca(n, t)
                    mouse.current = false
                  }}
                  onPointerDown={(e) => {
                    mouse.current = e.pointerType === 'mouse'
                    if (!mouse.current || e.button !== 0) return
                    gesto.current = { add: !ativa, seen: new Set([n + 8 * t]) }
                    marca(n, t)
                  }}
                  onPointerEnter={(e) => {
                    const g = gesto.current
                    if (g && e.buttons === 1 && !g.seen.has(n + 8 * t)) {
                      g.seen.add(n + t * 8)
                      marca(n, t, g.add, true)
                    }
                  }}
                  onKeyDown={(e) => navegar(e, r, i)}
                >
                  <span>{ativa ? <Icone aria-hidden="true" strokeWidth={2.8} /> : null}</span>
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

const COMO_TIRAR = 'Para tirar um som, toque nele aqui embaixo.'

/** Da Faísca e do Explorador: as barras coloridas no espaço e a sequência embaixo. */
export function Brinquedo({ p, canal, editar, play, adicionar }) {
  const cabem = SONORA[p.band].sequencia
  const agora = p.seq[play.pos]
  return (
    <>
      <div className="son-palco">
        <Espaco playing={play.tocando} />
        <div className="son-barras" data-sons={sonsDoCanal(canal).length}>
          {sonsDoCanal(canal).map((_, i) => {
            const Icone = iconeDoSom(canal, i)
            return (
              <button
                type="button"
                key={paleta[i]}
                className="son-barra"
                data-soando={(agora?.[0] === canal && agora[1] === i) || undefined}
                style={{ '--cor': comLetra(paleta[i]), '--son-lugar': i }}
                onClick={() => adicionar(canal, i)}
                aria-label={`Pôr ${dito(canal, i)}`}
              >
                <Icone aria-hidden="true" strokeWidth={2.8} />
                {comSeta(canal, i)}
              </button>
            )
          })}
        </div>
      </div>
      <section aria-label="Minha sequência" className="son-sequencia">
        <div className="kz-linha">
          <h2 className="kz-nome">Minha sequência</h2>
          <Dizer frases={['Minha sequência.', COMO_TIRAR]} rotulo="Ouvir como tirar um som" />
          <b className="kz-apoio kz-solto">
            {p.seq.length} de {cabem}
          </b>
        </div>
        <ol data-cabem={cabem}>
          {Array.from({ length: cabem }, (_, i) => {
            const [c, n] = p.seq[i] ?? []
            const lugar = `lugar-${i + 1}`
            if (c === undefined)
              return (
                <li key={lugar} className="son-vazio">
                  {i + 1}
                </li>
              )
            const Icone = iconeDoSom(c, n)
            return (
              <li key={lugar}>
                <button
                  type="button"
                  className="son-guardado"
                  data-agora={play.pos === i || undefined}
                  style={{ '--cor': comLetra(paleta[n]) }}
                  aria-label={`${dito(c, n)}, ${i + 1}. Tirar da sequência`}
                  onClick={() => {
                    play.parar()
                    editar((q) => q.seq.splice(i, 1))
                  }}
                >
                  <Icone aria-hidden="true" strokeWidth={2.8} />
                </button>
              </li>
            )
          })}
        </ol>
      </section>
    </>
  )
}

/** Uma régua de arrastar, com 44 pontos de altura para o dedo. */
export function Regua({ rotulo, valor, min = 0, max = 100, passo = 1, diz, onMudar }) {
  const texto = diz ?? String(valor)
  return (
    <div className="son-regua">
      <span>
        {rotulo}
        <b>{texto}</b>
      </span>
      <Trilho
        rotulo={rotulo}
        valor={valor}
        min={min}
        max={max}
        passo={passo}
        diz={texto}
        onMudar={onMudar}
      />
    </div>
  )
}
export function Trilho({ rotulo, valor, min = 0, max = 100, passo = 1, diz, onMudar }) {
  return (
    <input
      type="range"
      className="son-trilho"
      style={{ '--son-cheio': `${((valor - min) / (max - min)) * 100}%` }}
      min={min}
      max={max}
      step={passo}
      value={valor}
      aria-label={rotulo}
      aria-valuetext={diz}
      onChange={(e) => onMudar(+e.target.value)}
    />
  )
}

const lado = (pan) => (pan ? `${pan < 0 ? 'Esquerda' : 'Direita'} ${Math.abs(pan)}%` : 'Centro')

/** Do Visionário em diante: o volume e o lado de cada pista. */
export function Mixagem({ p, editar, ir }) {
  return (
    <div className="son-mixagem">
      <div className="son-mixagem__pistas">
        {canais.map((nome, i) => {
          const Icone = ICONES[i]
          const quantos = Array(16).fill(0)
          for (const parte of p.partes) for (const casa of parte[tipos[i]]) quantos[casa >> 3]++
          return (
            <section key={nome} aria-label={nome} style={{ '--cor': TONS_DAS_PISTAS[i] }}>
              <button type="button" className="son-mixagem__nome" onClick={() => ir(i)}>
                <Icone aria-hidden="true" />
                <span className="kz-nome">{nome}</span>
                <ChevronRight aria-hidden="true" />
              </button>
              <span className="son-mixagem__barras" aria-hidden="true">
                {quantos.map((n, s) => (
                  <i
                    // biome-ignore lint/suspicious/noArrayIndexKey: os dezesseis passos são fixos.
                    key={s}
                    data-som={n > 0 || undefined}
                    style={{ height: `${n ? Math.min(100, 40 + n * 20) : 6}%` }}
                  />
                ))}
              </span>
              <Regua
                rotulo="Volume"
                valor={p.vol[i]}
                diz={`${p.vol[i]}%`}
                onMudar={(v) => editar((q) => (q.vol[i] = v))}
              />
              <Regua
                rotulo="Pan"
                min={-100}
                valor={p.pan[i]}
                diz={lado(p.pan[i])}
                onMudar={(v) => editar((q) => (q.pan[i] = v))}
              />
              <div className="son-mixagem__modos">
                <button
                  type="button"
                  className="son-ficha"
                  aria-pressed={p.mudo[i]}
                  onClick={() => editar((q) => (q.mudo[i] = !q.mudo[i]))}
                >
                  Mudo
                </button>
                <button
                  type="button"
                  className="son-ficha"
                  aria-pressed={p.solo === i}
                  onClick={() =>
                    editar((q) => {
                      q.solo = q.solo === i ? -1 : i
                      q.mudo[i] = false
                    })
                  }
                >
                  Solo
                </button>
              </div>
            </section>
          )
        })}
      </div>
      <div className="son-balanco">
        <b>Balanço</b>
        <Trilho
          rotulo="Balanço"
          max={42}
          valor={p.swing}
          diz={`${p.swing}%`}
          onMudar={(v) => editar((q) => (q.swing = v))}
        />
        <b>{p.swing}%</b>
      </div>
    </div>
  )
}
