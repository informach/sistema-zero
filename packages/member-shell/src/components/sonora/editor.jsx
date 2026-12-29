'use client'
import { SONORA } from '@sistemazero/core/activity-games/sonora'
import {
  BarraDoEditor,
  Botao,
  BotaoDePainel,
  BotaoDeDesenho as Btn,
  Janela as Dialogo,
  Guardado,
  Ladrilho,
  Voltar,
} from '@sistemazero/ui/kids'
import {
  ArrowUpFromLine,
  AudioLines,
  Bot,
  Bubbles,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Coins,
  Copy,
  Download,
  Drum,
  Ellipsis,
  FileMusic,
  FolderOpen,
  History,
  Lightbulb,
  Minus,
  Music,
  Music2,
  Pause,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Repeat2,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Square,
  Star,
  Timer,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFocusMode } from '../creator/focus-mode'
import { Arte, Espaco, Foguete } from './arte'
import { ContaSonora } from './conta'
import { chaveSonora, lerGaleria } from './galeria'
import {
  AudioSonora,
  canais,
  criar,
  efeitos,
  eventos,
  hora,
  notas,
  novoCompasso,
  paleta,
  sample,
  tamanho,
  tambores,
  tempos,
  timbres,
  tipos,
  wav,
} from './motor.js'

const icones = [Music, Drum, WandSparkles, AudioLines, SlidersHorizontal]
const icFx = [ArrowUpFromLine, Coins, Zap, Bubbles, Star, Bot]
const tones = ['#4667e8', '#dc4b74', '#7a50e5', '#098672', '#b15d11']
const keys = 'asdfghjk'
const limite = (v, a, b) => Math.max(a, Math.min(b, v))
const letras = 'ABCDEFGH'
function inicial(b, chave, missao) {
  if (missao)
    return { lista: [{ ...missao.arranjo, band: b, id: missao.id, nome: 'Sonora' }], versoes: {} }
  try {
    const db = lerGaleria(chave, b)
    if (db?.lista.length) return { ...db, lida: true }
  } catch {
    // A gravação é bloqueada abaixo para preservar o original.
    return { lista: [criar(b, 'Minha música')], versoes: {}, bloqueada: true }
  }
  return {
    lista: [
      criar(
        b,
        SONORA[b].sequencia
          ? 'Minha canção'
          : b === 'visionario'
            ? 'Órbita lunar'
            : 'Viagem espacial',
        true,
      ),
    ],
    versoes: {},
  }
}
function baixar(p, n) {
  const bytes = wav(p, n == null ? null : [2, n])
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${(n == null ? p.nome : efeitos[n]).replace(/[\\/:*?"<>|]/g, '-')}.wav`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
function useControleDeTempo(audio, p, repetir, aoPasso) {
  const [tocando, tocar] = useState(false),
    [pos, set] = useState(-1)
  const id = useRef(),
    marca = useRef(0),
    live = useRef(p),
    loop = useRef(repetir)
  live.current = p
  loop.current = repetir
  const parar = useCallback(
    (pausa = false) => {
      clearInterval(id.current)
      id.current = null
      audio.sessao()
      tocar(false)
      if (!pausa) {
        set(-1)
        marca.current = 0
      }
    },
    [audio],
  )
  function comecar(desde = 0) {
    const ctx = audio.iniciar()
    parar()
    audio.mix(live.current)
    tocar(true)
    let s = desde,
      next = ctx.currentTime + 0.038,
      fila = []
    function tick() {
      const obj = live.current,
        now = ctx.currentTime
      if (now - next > 0.15) {
        next = now + 0.02
        fila = []
      }
      if (!tamanho(obj)) {
        parar()
        return
      }
      while (next <= now + 0.085) {
        if (s >= tamanho(obj)) {
          if (!loop.current) {
            if (now >= next) {
              clearInterval(id.current)
              id.current = null
              tocar(false)
              marca.current = 0
              set(-1)
            }
            break
          }
          s = 0
        }
        const part = Math.floor(s / 16)
        for (const [c, n] of eventos(obj, s % 16, part)) audio.nota(obj, c, n, next)
        fila.push([s, next])
        next += hora(obj, s + 1) - hora(obj, s)
        s++
      }
      while (fila.length && fila[0][1] <= now + 0.012) {
        const [i] = fila.shift()
        marca.current = i + 1
        set(i)
        aoPasso(i)
      }
    }
    tick()
    id.current = setInterval(tick, 18)
  }
  function alternar() {
    if (tocando) parar(true)
    else comecar(marca.current < tamanho(p) ? marca.current : 0)
  }
  useEffect(() => {
    audio.mix(p)
  }, [p, audio])
  useEffect(() => {
    const off = () => {
      if (document.hidden) parar()
    }
    document.addEventListener('visibilitychange', off)
    return () => {
      document.removeEventListener('visibilitychange', off)
      clearInterval(id.current)
      audio.sessao()
    }
  }, [audio, parar])
  return { pos, tocando, parar, alternar, comecar }
}
function Janela({ titulo, sair, children }) {
  return (
    <Dialogo titulo={titulo} onFechar={sair} aEsquerda>
      {children}
    </Dialogo>
  )
}
function Barra({ label, val, min = 0, max = 100, passo = 1, sufixo = '', change, classe = '' }) {
  return (
    <label className={`slider ${classe}`}>
      <span>
        {label}
        <b>
          {val}
          {sufixo}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={val}
        aria-label={label}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  )
}
function Onda({ p, n }) {
  const wave = sample(p, 2, n)
  const barras = Array.from(Array(112).keys()).map((i) => {
    let val = 0
    for (let j = Math.floor((i * wave.length) / 112); j < ((i + 1) * wave.length) / 112; j += 4)
      val = Math.max(val, Math.abs(wave[j] || 0))
    const h = limite(val * 116, 2, 60)
    return (
      <rect
        key={i * 4 + 1}
        x={i * 4 + 1}
        width="2.8"
        y={32 - h / 2}
        height={h}
        rx="1.4"
        fill="currentColor"
      />
    )
  })
  return (
    <svg className="wave" viewBox="0 0 448 64" aria-label={`Onda sonora de ${efeitos[n]}`}>
      {barras}
    </svg>
  )
}
function Topo({ volume, volumeMudar, ajuda }) {
  const prev = useRef(0.54)
  return (
    <header className="top">
      <div className="topbox">
        <div className="brand">
          <Ladrilho icone={Music} cor="amarelo" />
          Sonora
        </div>
        <div className="volume">
          <button
            type="button"
            onClick={() => {
              if (volume) prev.current = volume
              volumeMudar(volume ? 0 : prev.current)
            }}
            aria-label={volume ? 'Silenciar' : 'Ativar som'}
            title={volume ? 'Silenciar' : 'Ativar som'}
          >
            {volume ? <Volume2 /> : <VolumeX />}
          </button>
          <input
            type="range"
            aria-label="Volume geral"
            value={Math.round(volume * 100)}
            onChange={(e) => volumeMudar(+e.target.value / 100)}
            max="100"
          />
          <Btn icone={CircleHelp} rotulo="Ajuda" title="Ajuda" onClick={ajuda} />
        </div>
      </div>
    </header>
  )
}
function Transporte({ p, play, repetir, loop, editar, ativo, tocar }) {
  const f = Boolean(SONORA[p.band].sequencia)
  return (
    <div className="transport">
      <div className="buttons">
        <Botao papel="seguir" disabled={!ativo} icone={play.tocando ? Pause : Play} onClick={tocar}>
          {play.tocando ? 'Pausar' : 'Tocar'}
        </Botao>
        <Btn
          icone={Square}
          rotulo="Parar"
          title="Parar"
          className="stop"
          onClick={() => play.parar()}
        />
        <Btn
          icone={Repeat2}
          rotulo="Repetir"
          title="Repetir"
          aria-pressed={repetir}
          onClick={() => loop(!repetir)}
        />
      </div>
      {f ? (
        <div className="speed">
          {['Devagar', 'Normal', 'Rápido'].map((nome, i) => (
            <button
              type="button"
              key={nome}
              aria-pressed={p.bpm === tempos[i]}
              onClick={() => editar((o) => (o.bpm = tempos[i]))}
            >
              {nome}
            </button>
          ))}
        </div>
      ) : (
        <div className="tempo">
          <Timer />
          <span>Andamento</span>
          <Btn
            icone={Minus}
            rotulo="Diminuir andamento"
            disabled={p.bpm <= 48}
            onClick={() => editar((q) => (q.bpm = Math.max(48, q.bpm - 4)))}
          />
          <label title="Batidas por minuto">
            <input
              type="number"
              aria-label="Batidas por minuto"
              min={48}
              max={200}
              key={p.bpm}
              defaultValue={p.bpm}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur()
              }}
              onBlur={(e) => {
                const el = e.target
                const novo = limite(Math.round(+el.value || p.bpm), 48, 200)
                el.value = novo
                editar((q) => (q.bpm = novo))
              }}
            />
            <b>BPM</b>
          </label>
          <Btn
            icone={Plus}
            rotulo="Aumentar andamento"
            disabled={p.bpm >= 200}
            onClick={() => editar((q) => (q.bpm = Math.min(200, q.bpm + 4)))}
          />
        </div>
      )}
    </div>
  )
}
function Grade({
  p,
  canal,
  parte,
  play,
  editar,
  ouvir,
  fx,
  selecionar,
  pagina,
  mudarPagina,
  compacto,
}) {
  const ehNota = canal === 0 || canal === 3
  const sons = ehNota ? notas : canal === 1 ? tambores : efeitos
  const valores = p.partes[parte][tipos[canal]]
  const gesto = useRef(null),
    mouse = useRef(false)
  const hoje = play.pos >= 0 && Math.floor(play.pos / 16) === parte ? play.pos % 16 : -1
  const vezes = compacto ? 8 : 16,
    offset = compacto ? pagina * 8 : 0
  const cols = Array.from({ length: vezes }, (_, i) => i + offset)
  function marca(n, t, colocar, arrasta = false) {
    const a = n + t * 8
    if (colocar === undefined) colocar = !valores.includes(a)
    if (canal === 2) selecionar(n)
    if (colocar && !play.tocando) ouvir(canal, n)
    editar((q) => {
      const b = q.partes[parte],
        k = tipos[canal]
      if (colocar && !b[k].includes(a)) b[k].push(a)
      if (!colocar) b[k] = b[k].filter((x) => x !== a)
    }, arrasta)
  }
  useEffect(() => {
    const off = () => (gesto.current = null)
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
      .closest('.grade')
      .querySelector(`[data-cell="${r + dir[0]}-${i + dir[1]}"]`)
      ?.focus()
  }
  return (
    <div className={`grade grade-${canal}`} style={{ '--cols': vezes, '--linhas': sons.length }}>
      <div className="row ticks">
        <div className="pages">
          {compacto ? (
            <button
              type="button"
              aria-label={pagina ? 'Passos 1 a 8' : 'Passos 9 a 16'}
              onClick={() => mudarPagina(1 - pagina)}
            >
              {pagina ? <ChevronLeft /> : null}
              {pagina ? '9–16' : '1–8'}
              {!pagina ? <ChevronRight /> : null}
            </button>
          ) : (
            <span>{ehNota ? 'Notas' : 'Sons'}</span>
          )}
        </div>
        {cols.map((t) => (
          <button
            type="button"
            key={t}
            className={`tick ${t === hoje ? 'now' : ''}`}
            title={`Tocar do passo ${t + 1}`}
            onClick={() => play.comecar(parte * 16 + t)}
          >
            {t + 1}
          </button>
        ))}
      </div>
      {sons.map((_, r) => {
        const n = ehNota ? sons.length - 1 - r : r
        const nome = sons[n] + (ehNota && n === 7 ? ' ↑' : '')
        const acesa = valores.includes(hoje * 8 + n)
        const Icon = canal === 2 ? icFx[n] : canal === 1 ? Drum : Music2
        const cor = ehNota
          ? paleta[n]
          : [paleta[5], paleta[0], paleta[1], paleta[6], paleta[3], paleta[4]][n]
        return (
          <div className="row" key={nome} style={{ '--cor': cor }}>
            <button
              type="button"
              className={`note ${acesa ? 'hit ' : ''}${canal === 2 && fx === n ? 'selected' : ''}`}
              onClick={() => {
                if (canal === 2) selecionar(n)
                ouvir(canal, n)
              }}
              aria-label={`Ouvir ${nome}`}
              title={`Ouvir ${nome} (${keys[n].toUpperCase()})`}
            >
              {ehNota ? <span className="keydot" /> : <Icon />}
              {nome}
            </button>
            {cols.map((t, i) => {
              const ativa = valores.includes(t * 8 + n)
              return (
                <button
                  type="button"
                  key={t}
                  data-cell={`${r}-${i}`}
                  aria-label={`${nome}, passo ${t + 1}`}
                  aria-pressed={ativa}
                  className={
                    'tile ' +
                    (t === hoje ? 'now ' : '') +
                    (Math.floor(t / 4) % 2 ? 'second ' : '') +
                    (ativa ? 'on ' : '') +
                    (n === 2 && ehNota ? 'sun' : '')
                  }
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
                  {ativa ? (
                    ehNota ? (
                      <Music2 strokeWidth={3.2} fill="currentColor" />
                    ) : (
                      <Icon strokeWidth={2.8} />
                    )
                  ) : null}
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
function Faísca({ p, canal, editar, play, adicionar }) {
  const sons = [notas, tambores, efeitos][canal]
  return (
    <div className="kids">
      <div className="playground">
        <Espaco playing={play.tocando} />
        <div className="toy">
          {sons.map((nome, i) => {
            const Ic = canal === 0 ? Music2 : canal === 1 ? Drum : icFx[i]
            const ativo =
              play.pos >= 0 && p.seq[play.pos]?.[0] === canal && p.seq[play.pos]?.[1] === i
            return (
              <button
                type="button"
                key={paleta[i]}
                className={ativo ? 'sound' : ''}
                style={{ '--cor': paleta[i], '--pos': i }}
                onClick={() => adicionar(canal, i)}
                aria-label={`Tocar ${nome}${i === 7 ? ' agudo' : ''}`}
              >
                <Ic strokeWidth={3} />
                {nome}
                {i === 7 ? ' ↑' : ''}
              </button>
            )
          })}
        </div>
      </div>
      <div className="sequence">
        <div className="between">
          <h2>Minha sequência</h2>
          <span>
            {p.seq.length} de {SONORA[p.band].sequencia}
          </span>
        </div>
        <div className="slots">
          {Array.from(Array(SONORA[p.band].sequencia).keys()).map((i) => {
            const item = p.seq[i],
              Icon = item && (item[0] === 0 ? Music2 : item[0] === 1 ? Drum : icFx[item[1]])
            return (
              <button
                type="button"
                key={i + 1}
                className={play.pos === i ? 'active' : ''}
                disabled={!item}
                onClick={() => {
                  play.parar()
                  editar((q) => q.seq.splice(i, 1))
                }}
                style={{ '--cor': item ? paleta[item[1]] : null }}
                aria-label={
                  item
                    ? 'Retirar ' +
                      [notas, tambores, efeitos][item[0]][item[1]] +
                      ' da posição ' +
                      (i + 1)
                    : `Espaço ${i + 1}`
                }
              >
                {item ? (
                  <>
                    <Icon />
                    <span>
                      {[notas, tambores, efeitos][item[0]][item[1]]}
                      {item[1] === 7 ? ' ↑' : ''}
                    </span>
                  </>
                ) : (
                  i + 1
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
function Mixer({ p, editar, ir }) {
  return (
    <div className="mixer">
      <div className="mixTracks">
        {canais.map((nome, i) => {
          const Icon = icones[i]
          return (
            <section className="track" key={nome} style={{ '--cor': tones[i] }}>
              <button type="button" onClick={() => ir(i)}>
                <Icon />
                {nome}
                <ChevronRight />
              </button>
              <div className="mini-grid">
                {Array.from(Array(16).keys()).map((s) => (
                  <i
                    key={s + 1}
                    style={{
                      height:
                        4 +
                        p.partes.flatMap((a) => a[tipos[i]]).filter((a) => Math.floor(a / 8) === s)
                          .length *
                          6,
                    }}
                  />
                ))}
              </div>
              <Barra
                label="Volume"
                val={p.vol[i]}
                sufixo="%"
                change={(v) => editar((o) => (o.vol[i] = v))}
              />
              <Barra
                label="Pan"
                min={-100}
                val={p.pan[i]}
                change={(v) => editar((o) => (o.pan[i] = v))}
              />
              <div className="mixmodes">
                <button
                  type="button"
                  aria-pressed={p.mudo[i]}
                  onClick={() => editar((q) => (q.mudo[i] = !q.mudo[i]))}
                >
                  {p.mudo[i] ? 'Ativar' : 'Mudo'}
                </button>
                <button
                  type="button"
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
      <div className="swing">
        <b>Balanço</b>
        <input
          type="range"
          aria-label="Balanço"
          min={0}
          max={42}
          value={p.swing}
          onChange={(e) => editar((q) => (q.swing = +e.target.value))}
        />
        {p.swing}%
      </div>
    </div>
  )
}
const tips = [
  [
    'Toque nas casas para criar uma melodia. Cada coluna é um passo.',
    'Combine os sons na mesma coluna para criar uma batida.',
    'Escolha um efeito e marque quando ele vai tocar.',
    'Use poucas notas graves para dar apoio à melodia.',
    'Use Solo para ouvir uma pista por vez.',
  ],
  [
    'Toque nas cores para montar sua música!',
    'Toque nos tambores para criar uma batida!',
    'Escolha um som para sua música!',
  ],
]
function Lateral({
  p,
  canal,
  editar,
  ouvir,
  fx,
  audio,
  download,
  play,
  ajuda,
  parte,
  irParte,
  duplicar,
  remover,
}) {
  const f = Boolean(SONORA[p.band].sequencia),
    v = SONORA[p.band].partes > 1
  const efeito = p.fx[fx]
  const fala = tips[+f][canal]
  return (
    <aside>
      {canal === 2 && !f ? (
        <section className="card lab">
          <h2>
            <WandSparkles />
            {efeitos[fx]}
          </h2>
          <Onda p={p} n={fx} />
          <Barra
            label="Altura"
            val={efeito.altura}
            min={-12}
            max={12}
            change={(x) => editar((o) => (o.fx[fx].altura = x))}
          />
          <Barra
            label="Duração"
            val={efeito.dur}
            min={40}
            max={200}
            passo={5}
            sufixo="%"
            change={(x) => editar((o) => (o.fx[fx].dur = x))}
          />
          <Barra
            label="Eco"
            val={efeito.eco}
            sufixo="%"
            change={(x) => editar((o) => (o.fx[fx].eco = x))}
          />
          <div className="labbuttons">
            <Botao papel="outro" icone={Play} onClick={() => ouvir(2, fx)}>
              Ouvir
            </Botao>
            <Btn
              icone={RotateCcw}
              rotulo="Restaurar efeito"
              title="Restaurar efeito"
              onClick={() => editar((o) => (o.fx[fx] = { altura: 0, dur: 100, eco: 0 }))}
            />
          </div>
          <Botao papel="projeto" icone={Download} onClick={() => download(fx)}>
            Baixar efeito
          </Botao>
        </section>
      ) : canal === 0 ? (
        <section className="card instruments">
          <h2>{f ? 'Escolha o som' : 'Instrumentos'}</h2>
          <div className="instruments-list">
            {timbres.map((t, i) => (
              <button
                type="button"
                key={t}
                aria-pressed={p.som === i}
                onClick={() => {
                  editar((q) => (q.som = i))
                  audio.nota({ ...p, som: i }, 0, 2)
                }}
              >
                <Arte n={i} />
                <span>{t}</span>
                {p.som === i ? <Check className="check" strokeWidth={3} /> : null}
              </button>
            ))}
          </div>
        </section>
      ) : f || canal === 1 ? (
        <section className="card pads">
          <h2>{f ? 'Ouça antes de usar' : 'Toque os sons'}</h2>
          <div>
            {(canal === 1 ? tambores : efeitos).map((n, i) => {
              const Icon = canal === 1 ? Drum : icFx[i]
              return (
                <button
                  type="button"
                  key={n}
                  aria-label={`Experimentar ${n}`}
                  style={{ '--cor': paleta[f ? i : [5, 0, 1, 6, 3, 4][i]] }}
                  onClick={() => ouvir(canal, i)}
                >
                  <Icon />
                  {n}
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="card settings">
          <h2>{canal === 3 ? 'Baixo' : 'Mixagem'}</h2>
          <p>
            {canal === 3
              ? 'As notas do baixo soam duas oitavas abaixo da melodia.'
              : 'Ajuste cada pista. O controle Pan move o som para a esquerda ou para a direita.'}
          </p>
          <Botao
            papel="outro"
            onClick={() =>
              editar((q) => {
                q.pan = [0, 0, 0, 0]
                q.vol = [79, 57, 60, 52]
                q.mudo = [false, false, false, false]
                q.solo = -1
                q.swing = 0
              })
            }
            icone={RotateCcw}
          >
            Zerar ajustes
          </Botao>
        </section>
      )}
      {v ? (
        <section className="card arrange">
          <div className="between">
            <h2>Partes</h2>
            <span>
              {p.partes.length}/{SONORA[p.band].partes}
            </span>
          </div>
          <div className="partes">
            {p.partes.map((_, i) => (
              <button
                type="button"
                key={letras[i]}
                aria-pressed={i === parte}
                onClick={() => irParte(i)}
              >
                {letras[i]}
              </button>
            ))}
            <button
              type="button"
              aria-label="Nova parte"
              title="Nova parte"
              onClick={() => duplicar(false)}
              disabled={p.partes.length >= SONORA[p.band].partes}
            >
              <Plus />
            </button>
          </div>
          <div className="duplicar">
            <button
              type="button"
              onClick={() => duplicar(true)}
              aria-label="Duplicar"
              title="Duplicar parte"
              disabled={p.partes.length >= SONORA[p.band].partes}
            >
              <Copy /> Duplicar
            </button>
            <button
              type="button"
              aria-label="Excluir parte"
              title="Excluir parte"
              onClick={remover}
              disabled={p.partes.length === 1}
            >
              <Trash2 />
            </button>
          </div>
        </section>
      ) : f ? (
        <section className="card hint">
          <h2>
            <Lightbulb fill="#ffcc2c" />
            Dica do Zappy
          </h2>
          <p>{fala}</p>
          <button type="button" className="tip" onClick={ajuda}>
            Como brincar
            <ChevronRight />
          </button>
        </section>
      ) : (
        <div className="card zappy">
          <Espaco playing={play.tocando} />
          <button type="button" className="tip" onClick={ajuda}>
            <Lightbulb fill="#ffcc2c" />
            Dica do Zappy
            <ChevronRight />
          </button>
        </div>
      )}
    </aside>
  )
}
/** A música `id` no começo da lista: é ela que o editor abre. */
function naFrente(base, id) {
  const musica = base.lista.find((m) => m.id === id)
  return musica ? { ...base, lista: [musica, ...base.lista.filter((m) => m !== musica)] } : base
}
export function Editor({ band: b, perfil, conta, musica, missao, onArranjo, bloqueado }) {
  const root = useRef(null)
  const [audio] = useState(() => new AudioSonora())
  const chave = chaveSonora(perfil, b)
  const [db, guardar] = useState(() => naFrente(inicial(b, chave, missao), musica)),
    p = db.lista[0]
  const [local, salvo] = useState('guardado')
  const [estadoConta, situacao] = useState('guardando')
  const saved = !conta || local === 'falhou' ? local : estadoConta
  const [falhaLeitura, avisarLeitura] = useState(false)
  const [conflito, informarCopia] = useState(false)
  const sincronizador = useRef(null)
  const editando = useRef(false)
  const falhaLocal = useRef(false)
  const relerGaleria = useRef(null)
  // O `?musica=` vale uma vez: se ela não estiver aqui nem na conta, fica a galeria.
  const pedida = useRef(p.id === musica ? undefined : musica)
  const exemplo = useRef(conta && !db.lida && !db.bloqueada ? p.id : null)
  const [modal, abrir] = useState(''),
    [msg, aviso] = useState(''),
    [volume, nivel] = useState(audio.volume)
  const [canal, escolher] = useState(0),
    [fx, setFx] = useState(0),
    [parte, setParte] = useState(0),
    [pagina, pag] = useState(0)
  const [repetir, loop] = useState(false),
    [width, largura] = useState(1024)
  const f = Boolean(SONORA[b].sequencia),
    v = SONORA[b].partes > 1,
    compacto = width < 800
  const passado = useRef([]),
    futuro = useRef([]),
    flash = useRef(),
    atual = useRef(p)
  const [galeria, gal] = useState(!missao && p.id !== musica)
  const { setWorkspaceActive } = useFocusMode()
  const livre = !missao
  useLayoutEffect(() => {
    if (!livre || galeria) return
    setWorkspaceActive(true)
    return () => setWorkspaceActive(false)
  }, [livre, galeria, setWorkspaceActive])
  const play = useControleDeTempo(audio, p, repetir, (i) => {
    setParte(Math.floor(i / 16))
    pag(Math.floor((i % 16) / 8))
  })
  const ativo = f ? p.seq.length > 0 : p.partes.some((a) => tipos.some((k) => a[k].length))
  const [nova, setNova] = useState('')
  function notify(text) {
    aviso(text)
    clearTimeout(flash.current)
    flash.current = setTimeout(() => aviso(''), 2500)
  }
  function mostrar(nome) {
    play.parar()
    aviso('')
    abrir(nome)
  }
  // A galeria é imutável. Reabrir o projeto atual não exige serializar seu histórico.
  const persistida = useRef(db.lida || conta ? db : null)
  useLayoutEffect(() => {
    editando.current = !galeria
    if (galeria) relerGaleria.current?.()
  }, [galeria])
  useLayoutEffect(() => {
    if (!conta || !livre || persistida.current?.bloqueada) return
    function receber(base, duplicada) {
      if (falhaLocal.current || !base.lista.length) return
      if (duplicada) informarCopia(true)
      const id = atual.current.id
      const mudouId = duplicada?.original === id
      // Não trocar a música aberta por uma atualização de outra aba ou de outro projeto.
      if (editando.current && !mudouId) return
      const chegou = base.lista.some((m) => m.id === pedida.current)
      const nova = naFrente(base, chegou ? pedida.current : mudouId ? duplicada.nova : id)
      const primeiro = nova.lista[0]
      if (chegou) {
        pedida.current = undefined
        gal(false)
      }
      persistida.current = nova
      atual.current = primeiro
      guardar(nova)
    }
    const sync = new ContaSonora(b, conta, receber, situacao, () =>
      editando.current ? atual.current.id : undefined,
    )
    sincronizador.current = sync
    const atualizar = () => {
      void sync.atualizar().then((ok) => {
        if (sincronizador.current !== sync) return
        avisarLeitura(!ok)
        pedida.current = undefined
      })
    }
    const reler = () => {
      if (!editando.current) {
        try {
          const dados = sync.ler()
          if (dados) receber(dados)
        } catch {
          situacao('aqui')
        }
      }
      atualizar()
    }
    relerGaleria.current = reler
    window.addEventListener('online', atualizar)
    window.addEventListener('focus', reler)
    const intervalo = setInterval(() => {
      if (!document.hidden && !editando.current) reler()
    }, 60000)
    atualizar()
    return () => {
      clearInterval(intervalo)
      window.removeEventListener('online', atualizar)
      window.removeEventListener('focus', reler)
      relerGaleria.current = null
      sincronizador.current = null
      sync.fechar()
    }
  }, [b, conta, livre])
  const gravar = useCallback(
    (base) => {
      if (missao || base.bloqueada) return false
      if (persistida.current === base) return true
      try {
        const { lista, versoes } = base
        if (conta) {
          if (!sincronizador.current) return false
          sincronizador.current.guardar(base, persistida.current)
          exemplo.current = null
        } else localStorage.setItem(chave, JSON.stringify({ lista, versoes }))
        persistida.current = base
        return true
      } catch {
        return false
      }
    },
    [chave, missao, conta],
  )
  useLayoutEffect(() => {
    if (missao) return
    falhaLocal.current = !gravar(db)
    salvo(falhaLocal.current ? 'falhou' : 'guardado')
  }, [db, gravar, missao])
  useEffect(() => {
    if (missao || local !== 'falhou') return
    const avisar = (e) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [missao, local])
  useLayoutEffect(() => {
    const el = root.current
    const ro = new ResizeObserver(() => largura(el.clientWidth))
    ro.observe(el)
    largura(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  useEffect(
    () => () => {
      clearTimeout(flash.current)
      audio.ctx?.close().catch(() => {})
    },
    [audio],
  )
  function projetar(obj) {
    if (bloqueado) return
    if (missao) {
      const { id, band, nome, ...arranjo } = obj
      onArranjo(arranjo)
    }
    atual.current = obj
    guardar((prev) => ({ ...prev, lista: [obj, ...prev.lista.slice(1)] }))
    setParte((x) => Math.min(obj.partes.length - 1, x))
  }
  function editar(fn, junto = false) {
    const old = atual.current,
      q = structuredClone(old)
    fn(q)
    if (JSON.stringify(old) === JSON.stringify(q)) return
    if (!junto) passado.current = [...passado.current.slice(-64), old]
    futuro.current = []
    projetar(q)
  }
  function voltar(refazer = false) {
    const [from, to] = refazer
      ? [futuro.current, passado.current]
      : [passado.current, futuro.current]
    if (!from.length) return
    play.parar()
    to.push(atual.current)
    projetar({ ...from.pop(), id: atual.current.id })
  }
  function abrirProjeto(base) {
    play.parar()
    abrir('')
    guardar(base)
    atual.current = base.lista[0]
    setParte(0)
    pag(0)
    escolher(0)
    setFx(0)
    loop(false)
    passado.current = []
    futuro.current = []
    gal(false)
    aviso('')
  }
  function novo() {
    const obj = criar(b, nova.trim() || `Minha música ${db.lista.length + 1}`)
    abrirProjeto({ ...db, lista: [obj, ...db.lista.filter((m) => m.id !== exemplo.current)] })
    setNova('')
  }
  function entrar(obj) {
    if (obj === p) return abrirProjeto(db)
    abrirProjeto({
      ...db,
      lista: [obj, ...db.lista.filter((x) => x.id !== obj.id)],
    })
  }
  function ouvir(c, n) {
    audio.nota(atual.current, c, n)
  }
  function adicionar(c, n) {
    play.parar()
    ouvir(c, n)
    if (p.seq.length >= SONORA[b].sequencia) {
      notify('Toque em um som da sequência para tirá-lo.')
      return
    }
    editar((q) => q.seq.push([c, n]))
  }
  function sortear() {
    play.parar()
    const rand = (n) => Math.floor(Math.random() * n)
    editar((q) => {
      if (f)
        q.seq = Array.from({ length: SONORA[p.band].sequencia }, () => [canal, rand(canal ? 6 : 8)])
      else {
        const a = q.partes[parte]
        const base = [0, 2, 3, 4, 5, 7]
        a[tipos[canal]] = Array.from(Array(16).keys()).flatMap((i) => {
          const k = i * 8
          if (canal === 1)
            return [
              i % 4 === 0 ? k + (i % 8 === 0 ? 0 : 1) : k + (2 + rand(4)),
              ...(i % 4 === 0 ? [k + 2] : []),
            ]
          if (canal === 2) return i % 4 === 2 ? [k + rand(6)] : []
          if (canal === 3) return i % 2 === 0 ? [k + base[rand(5)]] : []
          return i === 0 || i === 15 ? [k] : [k + base[rand(6)]]
        })
      }
    })
  }
  function limpar() {
    play.parar()
    if (f ? !!p.seq.length : !!p.partes[parte][tipos[canal]].length) {
      editar((q) => {
        if (f) q.seq = []
        else q.partes[parte][tipos[canal]] = []
      })
      notify(
        f
          ? 'Sequência limpa. Use Desfazer para recuperar.'
          : 'Pista limpa. Use Desfazer para recuperar.',
      )
    }
  }

  function download(n) {
    try {
      baixar(p, n)
      notify('WAV preparado para baixar.')
    } catch (e) {
      notify(e.message)
    }
  }
  function tocar() {
    if (!volume && !play.tocando) notify('O som está desativado. Use o alto-falante para ouvir.')
    if (!ativo) {
      notify('Escolha sons para começar.')
      return
    }
    play.alternar()
  }
  function ajustar(g) {
    audio.nivel(g)
    nivel(g)
  }
  function irParte(i) {
    play.parar()
    setParte(i)
    pag(0)
  }
  function duplicar(copiar) {
    if (p.partes.length >= SONORA[p.band].partes) return
    editar((o) => o.partes.push(copiar ? structuredClone(o.partes[parte]) : novoCompasso()))
    irParte(p.partes.length)
  }
  function versao() {
    const vs = db.versoes[p.id] || []
    const proxima = {
      ...db,
      versoes: {
        ...db.versoes,
        [p.id]: [{ data: Date.now(), p }, ...vs].slice(0, 12),
      },
    }
    if (!gravar(proxima)) {
      notify('Não foi possível guardar esta versão. Confira o espaço e as permissões do navegador.')
      return
    }
    guardar(proxima)
    notify(conta ? 'Versão adicionada à música.' : 'Versão guardada neste navegador.')
  }
  useEffect(() => {
    const tecla = (e) => {
      if (
        bloqueado ||
        !root.current?.contains(e.target) ||
        e.target.closest('input,textarea,select,dialog,[contenteditable]') ||
        e.repeat ||
        galeria ||
        modal
      )
        return
      if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyZ' || e.code === 'KeyY') {
          e.preventDefault()
          voltar(e.shiftKey || e.code === 'KeyY')
        }
        return
      }
      if (e.altKey) return
      if (e.code === 'Space' && !e.target.closest('button')) {
        e.preventDefault()
        tocar()
        return
      }
      if (e.code === 'Escape') {
        play.parar()
        return
      }
      const n = keys.indexOf(e.key.toLowerCase())
      if (n < 0 || canal === 4 || ((canal === 1 || canal === 2) && n >= 6)) return
      if (f) adicionar(canal, n)
      else {
        if (canal === 2) setFx(n)
        ouvir(canal, n)
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  const painel = (nome, Icon, action, props = {}) => (
    <BotaoDePainel icone={Icon} title={nome} aria-label={nome} onClick={action} {...props}>
      {nome}
    </BotaoDePainel>
  )
  const anteriores = db.versoes[p.id] || []
  const ajuda = () => mostrar('ajuda')
  const dicas = () => mostrar('dica')
  const exportar = () => mostrar('baixar')
  const tabs = SONORA[b].mixagem ? [0, 1, 3, 2, 4] : SONORA[b].baixo ? [0, 1, 3, 2] : [0, 1, 2]
  const tituloFaixa = SONORA[b].nome
  const duplo = (
    <>
      <Btn
        icone={Undo2}
        rotulo="Desfazer"
        title="Desfazer"
        disabled={!passado.current.length}
        onClick={() => voltar()}
      />
      <Btn
        icone={Redo2}
        rotulo="Refazer"
        title="Refazer"
        disabled={!futuro.current.length}
        onClick={() => voltar(true)}
      />
    </>
  )
  const status =
    exemplo.current === p.id && saved !== 'falhou' ? (
      <span>Exemplo · Edite para guardar</span>
    ) : (
      <Guardado estado={saved} naBarra />
    )
  function sair() {
    play.parar()
    if (falhaLocal.current && !db.bloqueada) {
      if (!gravar(db)) {
        mostrar('fim')
        return
      }
      falhaLocal.current = false
      salvo('guardado')
    }
    abrir('')
    gal(true)
  }
  const t = tips[+f][canal]
  return (
    <div
      ref={root}
      className="sonora"
      data-band={b}
      data-missao={missao ? 'sim' : undefined}
      data-sequencia={SONORA[b].sequencia || undefined}
      data-partes={SONORA[b].partes}
      data-avancado={SONORA[b].baixo || undefined}
      tabIndex={-1}
    >
      {!missao && <Topo volume={volume} volumeMudar={ajustar} ajuda={ajuda} />}
      {galeria ? (
        <div className="gallery">
          <div className="between">
            <h1>Minhas músicas</h1>
            <Botao
              papel="seguir"
              icone={Plus}
              disabled={db.bloqueada}
              onClick={() => mostrar('nova')}
            >
              Nova música
            </Botao>
          </div>
          <div className="between">
            <p>
              {tituloFaixa}
              {!conta && ' · Projetos deste navegador'}
            </p>
            {conta && (
              <div className="between">
                {exemplo.current === p.id && saved !== 'falhou'
                  ? estadoConta === 'guardando' && <Guardado estado="guardando" naBarra />
                  : status}
                <Btn
                  icone={RefreshCw}
                  rotulo="Sincronizar músicas"
                  title="Sincronizar músicas"
                  onClick={() => relerGaleria.current?.()}
                />
              </div>
            )}
          </div>
          {db.bloqueada ? (
            <p role="alert">
              Não conseguimos ler as músicas deste aparelho. Os dados originais foram preservados.
              Confira as permissões do navegador e recarregue a página.
            </p>
          ) : (
            falhaLeitura && (
              <p role="status">
                Não foi possível atualizar todas as músicas da conta. Tente sincronizar de novo.
              </p>
            )
          )}
          {conflito && (
            <p role="status">
              A música mudou em outro lugar. Guardamos as duas versões como músicas separadas.
            </p>
          )}
          <div className="records">
            {db.lista.map((o) => (
              <article key={o.id} className="card">
                <button type="button" onClick={() => entrar(o)}>
                  <Espaco playing={false} />
                  <h2>{o.nome}</h2>
                </button>
                <div className="between">
                  <span>{o.id === exemplo.current ? 'Exemplo' : `${o.bpm} BPM`}</span>
                  <Botao papel="outro" icone={FileMusic} onClick={() => entrar(o)}>
                    Abrir
                  </Botao>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="workspace">
          {missao ? (
            <div className="barra-atividade">
              {duplo}
              <Btn icone={Download} rotulo="Baixar" onClick={exportar} />
              <Btn icone={CircleHelp} rotulo="Ajuda" onClick={ajuda} />
            </div>
          ) : (
            <BarraDoEditor
              voltar={
                <Voltar como="button" para="Minhas músicas" onClick={sair} title="Minhas músicas" />
              }
              miniatura={<Foguete />}
              nome={p.nome}
              onMudarNome={(nome) => editar((q) => (q.nome = nome))}
              campoDoNome="Nome da música"
              guardado={status}
              fim={
                <Botao papel="terminar" aria-label="Pronto!" onClick={() => mostrar('fim')}>
                  Pronto!
                </Botao>
              }
            >
              {width >= 490 && duplo}
              {!f && width >= 900 && painel('Versões', History, () => mostrar('versoes'))}
              {width > 680 && painel('Baixar', Download, exportar)}
              {width <= 680 || (!f && width < 900) ? (
                <Btn rotulo="Mais opções" icone={Ellipsis} onClick={() => mostrar('mais')} />
              ) : null}
            </BarraDoEditor>
          )}
          <div className="studio">
            <Lateral
              {...{
                p,
                canal,
                editar,
                ouvir,
                fx,
                audio,
                download,
                play,
                parte,
                irParte,
                duplicar,
              }}
              remover={() => mostrar('remover')}
              ajuda={dicas}
            />
            <section className="card composer">
              <div className="tools">
                <fieldset className="tabs" aria-label="Pistas">
                  {tabs.map((i) => {
                    const Icon = icones[i]
                    return (
                      <button
                        type="button"
                        key={i}
                        aria-pressed={canal === i}
                        onClick={() => escolher(i)}
                      >
                        <Icon />
                        {i === 4 ? 'Mixagem' : canais[i]}
                      </button>
                    )
                  })}
                </fieldset>
                <div className="actions">
                  {canal !== 4 && (
                    <>
                      <button
                        type="button"
                        aria-label="Surpresa"
                        title="Criar uma sequência surpresa"
                        onClick={sortear}
                      >
                        <Shuffle />
                        <span>Surpresa</span>
                      </button>
                      <button
                        type="button"
                        aria-label={f ? 'Limpar sequência' : 'Limpar pista'}
                        title={f ? 'Limpar sequência' : 'Limpar pista'}
                        onClick={limpar}
                      >
                        <Trash2 />
                      </button>
                    </>
                  )}
                </div>
              </div>
              {f ? (
                <Faísca {...{ p, canal, editar, play, adicionar }} />
              ) : canal === 4 ? (
                <Mixer p={p} editar={editar} ir={escolher} />
              ) : (
                <Grade
                  {...{
                    p,
                    canal,
                    parte,
                    play,
                    editar,
                    ouvir,
                    fx,
                    pagina,
                    compacto,
                  }}
                  selecionar={setFx}
                  mudarPagina={pag}
                />
              )}
              <Transporte {...{ p, play, repetir, loop, editar, ativo, tocar }} />
            </section>
          </div>
        </div>
      )}
      {modal && (
        <Janela
          titulo={
            {
              nova: 'Nova música',
              dica: 'Dica do Zappy',
              ajuda: 'Como usar o Sonora',
              fim: 'Minha criação',
              baixar: 'Baixar áudio',
              mais: 'Mais opções',
              remover: `Excluir parte ${letras[parte]}?`,
              versoes: 'Versões da música',
            }[modal]
          }
          sair={() => abrir('')}
        >
          {modal === 'nova' && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                novo()
              }}
            >
              <label>
                Nome da música
                <input
                  name="nome"
                  maxLength={120}
                  value={nova}
                  placeholder="Minha música"
                  onChange={(e) => setNova(e.target.value)}
                />
              </label>
              <Botao papel="seguir" type="submit" icone={Plus}>
                Criar
              </Botao>
            </form>
          )}
          {(modal === 'dica' || modal === 'ajuda') && (
            <div className="stack">
              <Espaco playing={false} />
              {galeria ? (
                <p>
                  Abra uma criação ou escolha Nova música para começar do zero. Cada faixa tem sua
                  própria galeria. Quando aparecer “Guardado”, você pode continuar em outro
                  dispositivo com o mesmo perfil.
                </p>
              ) : (
                <>
                  <p>
                    <strong>{t}</strong>
                  </p>
                  {f ? (
                    <p>
                      Misture até {SONORA[b].sequencia} sons. Para tirar um deles, toque nele na
                      sequência. Aperte Tocar para escutar tudo!
                    </p>
                  ) : (
                    <p>
                      Toque de novo numa casa para apagar o som. Toque no número acima dela para
                      começar dali. As letras A S D F G H J K do teclado tocam as notas.
                    </p>
                  )}
                  {v && (
                    <p>
                      Crie até {SONORA[b].partes} partes. Elas tocam em ordem, de A a{' '}
                      {letras[SONORA[b].partes - 1]}.{' '}
                      {SONORA[b].mixagem ? 'Abra Mixagem para ajustar as pistas.' : ''}
                    </p>
                  )}
                  {modal === 'ajuda' && !missao && (
                    <p>
                      Use a seta de voltar para ver suas músicas. Em Baixar, salve a música ou um
                      efeito em WAV.
                    </p>
                  )}
                </>
              )}
              <Botao papel="seguir" icone={Check} onClick={() => abrir('')}>
                Entendi
              </Botao>
            </div>
          )}
          {modal === 'fim' && (
            <div className="stack">
              <Espaco playing={true} />
              <h2>{p.nome}</h2>
              <p>
                {saved === 'falhou'
                  ? 'Seu navegador não conseguiu guardar a música. Baixe o áudio antes de sair.'
                  : exemplo.current === p.id
                    ? 'Edite o exemplo para guardar sua música.'
                    : !conta || saved === 'aqui'
                      ? 'Sua criação está neste navegador. Volte à galeria para sincronizar.'
                      : saved === 'guardando'
                        ? 'Guardando na sua conta. Você pode acompanhar o envio na galeria.'
                        : 'Sua criação está guardada na sua conta. No Estúdio, abra Materiais → Sons → Trazer do Sonora.'}
              </p>
              {saved === 'falhou' && !db.bloqueada ? (
                <Botao papel="denovo" icone={RefreshCw} onClick={sair}>
                  Tentar guardar de novo
                </Botao>
              ) : (
                <Botao papel="terminar" icone={FolderOpen} onClick={sair}>
                  Minhas músicas
                </Botao>
              )}
              <Botao papel="outro" icone={Download} onClick={exportar}>
                Baixar áudio
              </Botao>
              <Botao papel="outro" icone={Music} onClick={() => abrir('')}>
                Continuar criando
              </Botao>
            </div>
          )}
          {modal === 'remover' && (
            <div className="stack">
              <p>
                Isso apaga todas as pistas desta parte. Você pode usar Desfazer para recuperá-las.
              </p>
              <Botao papel="outro" icone={X} onClick={() => abrir('')}>
                Cancelar
              </Botao>
              <Botao
                papel="tirar"
                icone={Trash2}
                onClick={() => {
                  editar((q) => q.partes.splice(parte, 1))
                  irParte(0)
                  abrir('')
                }}
              >
                Excluir parte
              </Botao>
            </div>
          )}
          {modal === 'mais' && (
            <div className="stack">
              {status}
              {width < 490 && <div className="between">{duplo}</div>}
              {!f && (
                <Botao papel="outro" icone={History} onClick={() => mostrar('versoes')}>
                  Versões
                </Botao>
              )}
              <Botao papel="projeto" icone={Download} onClick={exportar}>
                Baixar
              </Botao>
            </div>
          )}
          {modal === 'versoes' && (
            <div className="stack">
              <p>Guarde até 12 versões desta música para voltar a uma ideia anterior.</p>
              <Botao papel="projeto" icone={Plus} onClick={versao}>
                Guardar versão
              </Botao>
              {anteriores.map(({ data, p: ant }) => (
                <div key={data} className="between version">
                  <div>
                    <b>{ant.nome}</b>
                    <br />
                    {new Date(data).toLocaleString('pt-BR')}
                  </div>
                  <Botao
                    papel="outro"
                    icone={History}
                    onClick={() => {
                      editar((q) => Object.assign(q, structuredClone(ant)))
                      irParte(0)
                      abrir('')
                      notify('Versão restaurada.')
                    }}
                  >
                    Restaurar
                  </Botao>
                </div>
              ))}
            </div>
          )}
          {modal === 'baixar' && (
            <div className="stack">
              <h2>{p.nome}</h2>
              <p>
                {ativo
                  ? 'Baixe sua música completa em WAV estéreo.'
                  : 'Inclua um som para baixar a música.'}
              </p>
              <Botao papel="seguir" disabled={!ativo} icone={Download} onClick={() => download()}>
                Baixar música
              </Botao>
              <hr />
              <h2>Efeito para seu jogo</h2>
              <div className="fxlist">
                {efeitos.map((n, i) => {
                  const I = icFx[i]
                  return (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={i === fx}
                      onClick={() => {
                        setFx(i)
                        ouvir(2, i)
                      }}
                    >
                      <I />
                      {n}
                    </button>
                  )
                })}
              </div>
              <Botao papel="projeto" icone={Download} onClick={() => download(fx)}>
                Baixar {efeitos[fx]}.wav
              </Botao>
            </div>
          )}
          {msg && (
            <p className="message" role="status">
              {msg}
            </p>
          )}
        </Janela>
      )}
      {msg && !modal && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  )
}
