import { documentoSonora, limitesPiano, SONORA } from '@sistemazero/core/activity-games/sonora'
import {
  Abas,
  ApoiosDaGaleriaContexto,
  BarraDaFerramenta,
  Botao,
  Janela,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import {
  ArrowLeftRight,
  ArrowUpDown,
  AudioLines,
  BoxSelect,
  CircleHelp,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Download,
  Drum,
  FileMusic,
  FolderOpen,
  Grid2x2,
  Layers,
  Minus,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat2,
  Settings2,
  Shuffle,
  SlidersHorizontal,
  Square,
  Trash2,
  Volume2,
  WandSparkles,
  X,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Arte } from './arte'
import { abrirComBiblioteca, duplicarEfeito, excluirSom, identificar, retrato } from './biblioteca'
import { Capa } from './capa-guardada'
import { ajustarSalto, conflitoDeNotas, limitesDoGesto } from './edicao-piano'
import { iniciais, listaDeSons, nomes, ultimoSom } from './efeitos'
import { AplicarNaParte, EscolherSom } from './escolha'
import { criarMusica, estaSoAqui, modelosDoPiano, temSom } from './galeria'
import { JanelaDeVersoes, MusicaPronta } from './janelas'
import { Laboratorio } from './laboratorio'
import { canais, paleta, tambores, timbres } from './motor'
import {
  abrirPiano,
  bar,
  beat,
  guardarPiano,
  id,
  note,
  renderWav,
  silence,
  sound,
  transport,
  wavDaPrevia,
} from './musica'
import { lengths, lerGrade, nomeDuracao, PassosNota } from './passos'
import { VOLUME } from './tempo'

const Midi = lazy(() => import('./janela-midi'))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  letter = (i) => 'ABCDEFGH'[i]
const names = 'Dó Dó♯ Ré Ré♯ Mi Fá Fá♯ Sol Sol♯ Lá Lá♯ Si'.split(' '),
  flats = 'Dó Ré♭ Ré Mi♭ Mi Fá Sol♭ Sol Lá♭ Lá Si♭ Si'.split(' ')
const black = (x) => [1, 3, 6, 8, 10].includes(x % 12)
const colors = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]
const icons = [Music, Drum, WandSparkles, AudioLines, SlidersHorizontal]

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, History } from 'lucide-react'
import { memoria } from './local'
import { Arranjo, Variacoes } from './variacoes'

// Cada música conserva o áudio usado nela. A edição mais recente fornece os sons pessoais.
function abrirProjeto(musica, livre) {
  const projeto = abrirPiano(musica)
  if (!livre) {
    // A aula recebe o arranjo inicial do servidor. Não substitua uma resposta retomada.
    const vazia =
      !musica.laboratorio &&
      !musica.partes[0].piano &&
      !temSom(musica) &&
      musica.fx.every(({ altura, dur, eco }) => altura === 0 && dur === 100 && eco === 0)
    return vazia ? { ...projeto, laboratorio: modelosDoPiano() } : projeto
  }
  if (musica.band === 'inventor') return projeto
  const ultima = livre.musicas.reduce(
    (a, b) => ((a.bibliotecaEm ?? 0) < (b.bibliotecaEm ?? 0) ? b : a),
    musica,
  )
  if (ultima === musica || !ultima.bibliotecaEm) return projeto
  const combinado = abrirComBiblioteca(ultima, retrato(projeto))
  if (combinado.laboratorio.length > limitesPiano.sons) return projeto
  return { ...combinado, bibliotecaEm: ultima.bibliotecaEm }
}

function Btn({ icon: I, label, children, active, ...rest }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} {...rest}>
      {I && <I size={19} />}
      {children}
    </button>
  )
}
function Range({ label, value, set, min = 0, max = 100 }) {
  return (
    <input
      type="range"
      aria-label={label}
      {...{ value, min, max }}
      onChange={(e) => set(+e.target.value)}
    />
  )
}

export function Estudio({ p: musica, faixa, audio, volume, ajustar, bloqueado, aoMudar, livre }) {
  const apoios = useContext(ApoiosDaGaleriaContexto)
  const inventor = faixa === 'inventor',
    arquitetura = faixa === 'arquiteto',
    realizador = faixa === 'realizador',
    comMixagem = SONORA[faixa].mixagem
  const limite = SONORA[faixa].partes,
    tracks = inventor ? [0, 1, 2] : [0, 1, 3, 2]
  const [solo, ouvirSo] = useState(-1)
  const [mixCompleta, abrirMix] = useState(
    () =>
      !!musica.swing || musica.pan.some(Boolean) || musica.mudo.some(Boolean) || musica.solo !== -1,
  )
  const chave = livre?.chave
  const preferencia = `preferencias:${chave}:grade`
  const [gradeInicial] = useState(() =>
    comMixagem ? (livre ? lerGrade(preferencia, realizador ? 2 : 1) : [0, 8]) : [0, 16],
  )
  const [pretas, mostrarPretas] = useState(!inventor)

  const [busy, U] = useState(false)

  const outras = livre?.musicas.filter((m) => m.id !== musica.id) ?? []
  const [item, alvo] = useState(null)
  const [nomeEmEdicao, digitar] = useState('')
  const [aviso, avisar] = useState('')
  const [p, definir] = useState(() => abrirProjeto(musica, livre)),
    [part, B] = useState(0),
    [c, C] = useState(() => {
      if (livre?.efeito) return 2
      const pista = realizador && livre ? Number(memoria.getItem(`${preferencia}:pista`)) : 0
      return [0, 1, 2, 3, 4].includes(pista) ? pista : 0
    }),
    [lab, setLab] = useState(true),
    [level, L] = useState(gradeInicial[0]),
    [res, R] = useState(gradeInicial[1]),
    [dur, D] = useState(0),
    [flat, H] = useState(false),
    [zoom, Z] = useState(1),
    [h, Y] = useState(47),
    [loop, O] = useState(false),
    [playing, A] = useState(false),
    [sel, S] = useState([]),
    [multi, M] = useState(false),
    [clip, K] = useState([]),
    [cursor, T] = useState(0),
    [modal, W] = useState(''),
    [draft, Q] = useState(null),
    [escolhido, J] = useState(() => {
      const i = livre?.efeito ? listaDeSons(p).findIndex((s) => s?.uid === livre.efeito) : -1
      return i < iniciais ? ultimoSom(p) : i
    })
  const [limiteAtingido, avisarLimite] = useState(false)
  function excedeu(q) {
    if (
      q.laboratorio?.length > limitesPiano.sons ||
      q.partes.some((b) => b.notes.length > limitesPiano.notasPorParte)
    ) {
      avisarLimite(true)
      return true
    }
    return false
  }
  function salvarEdicao(next) {
    if (bloqueado) return
    const q =
      livre && !inventor && next.laboratorio !== p.laboratorio
        ? { ...next, bibliotecaEm: Date.now() }
        : next
    definir(q)
    aoMudar(guardarPiano(q))
  }
  useEffect(() => {
    if (realizador && chave) memoria.setItem(`${preferencia}:pista`, String(c))
  }, [c, realizador, chave, preferencia])
  useEffect(() => {
    if (comMixagem && chave) {
      memoria.setItem(preferencia, `${level}/${res}`)
    }
  }, [level, res, chave, comMixagem, preferencia])
  const mixAtiva = p.mudo.some(Boolean) || p.solo !== -1
  const completa = realizador || mixCompleta || mixAtiva
  const sons = listaDeSons(p),
    fx = escolhido < sons.length ? escolhido : ultimoSom(p)
  const editing = !inventor && c === 2 && lab
  function fechar() {
    livre?.pararDeOuvir()
    stop(false)
    W('')
  }
  function isolada(i) {
    const next = solo === i ? -1 : i
    ouvirSo(next)
    if (playing) audio.mix({ ...p, solo: next })
  }
  useEffect(() => {
    const ocultar = () => {
      if (document.hidden) {
        run.current?.()
        run.current = null
        silence(audio)
        A(false)
      }
    }
    document.addEventListener('visibilitychange', ocultar)
    return () => {
      document.removeEventListener('visibilitychange', ocultar)
      run.current?.()
      silence(audio)
    }
  }, [audio])

  const undo = useRef([]),
    redo = useRef([]),
    run = useRef(),
    grid = useRef(),
    drag = useRef(),
    held = useRef(new Map()),
    file = useRef()
  const b = p.partes[part],
    total = b.bars * bar,
    unit = bar / res,
    pitched = c === 0 || c === 3,
    base = c === 3 ? 36 : 60,
    top = pitched ? base + (level ? 24 : 12) : c === 2 ? sons.length - 1 : 5,
    low = pitched ? base - (level ? 12 : 0) : 0,
    rows = top - low + 1,
    row = pitched ? h : c === 2 ? 49 : 65
  const selected = useMemo(() => new Set(sel), [sel])
  const notes = useMemo(
    () => (draft ?? b.notes).filter((n) => n.track === c && n.pitch >= low && n.pitch <= top),
    [draft, b.notes, c, low, top],
  )
  const chosen = useMemo(
    () => (selected.size ? notes.filter((n) => selected.has(n.id)) : []),
    [notes, selected],
  )
  const title = (x) =>
    pitched
      ? (flat ? flats : names)[x % 12] + (x % 12 === 0 ? Math.floor(x / 12) - 1 : '')
      : c === 1
        ? tambores[x]
        : (p.laboratorio?.[x]?.nome ?? nomes[x])
  const paint = (x) => paleta[pitched ? colors[x % 12] : [5, 0, 1, 6, 3, 4, 2, 7][x % 8]]
  const left = (t) => `${(100 * t) / total}%`

  function stop(reset = true) {
    run.current?.()
    run.current = null
    silence(audio)
    A(false)
    if (reset) T(0)
  }
  function tempo(bpm) {
    const next = { ...p, bpm }
    change(next)
    if (playing) play(cursor, part, loop, next)
  }
  function play(t = cursor, i = part, repeating = loop, project = p) {
    stop(false)
    S([])
    A(true)
    // O transporte já ordena os eventos. Para o início só precisamos das partes anteriores.
    let start = Math.min(t, project.partes[i].bars * bar - 1)
    for (let j = 0; j < i; j++) start += project.partes[j].bars * bar
    run.current = transport(
      audio,
      !comMixagem && solo >= 0 ? { ...project, solo } : project,
      start,
      repeating,
      (j, x) => {
        B(j)
        T(x)
      },
      () => {
        stop()
        B(0)
      },
    )
  }
  function change(q) {
    if (excedeu(q)) return
    stop(false)
    undo.current = [...undo.current.slice(-59), p]
    redo.current = []
    salvarEdicao(q)
  }
  function edit(n) {
    change({ ...p, partes: p.partes.map((v, i) => (i === part ? { ...v, notes: n } : v)) })
  }
  function update(fn) {
    const next = b.notes.map((n) => (selected.has(n.id) ? fn(n) : n))
    if (
      next.some((n, i) => n.start !== b.notes[i].start || n.pitch !== b.notes[i].pitch) &&
      conflitoDeNotas(next, selected, c)
    )
      return W('espaço')
    edit(next)
  }
  function history(from, to) {
    if (!from.current.length) return
    stop()
    to.current.push(p)
    const q = from.current.pop()
    salvarEdicao(q)
    if (listaDeSons(q).length !== sons.length) {
      J(ultimoSom(q))
      K([])
    }
    B(Math.min(part, q.partes.length - 1))
    S([])
  }
  function go(i) {
    stop()
    S([])
    B(i)
    if (grid.current) grid.current.scrollLeft = 0
  }
  function add(copy) {
    if (p.partes.length >= limite) return
    const next = copy
      ? { ...b, notes: b.notes.map((n) => ({ ...n, id: id() })) }
      : { bars: b.bars, notes: [] }
    change({ ...p, partes: [...p.partes, next] })
    go(p.partes.length)
  }
  function preview(x) {
    sound(audio, p, note(c, x, 0, 0), undefined, pitched ? 0.32 : undefined)
  }
  function paste(list, t) {
    if (
      !list.length ||
      list[0].track !== c ||
      (c === 2 && list.some((n) => n.pitch >= sons.length))
    )
      return
    const begin = Math.min(...list.map((n) => n.start)),
      span = Math.max(...list.map((n) => n.start + n.duration)) - begin
    if (span > total) return W('espaço')
    const at = clamp(t, 0, total - span)
    const copies = list.map((n) => ({ ...n, id: id(), start: n.start - begin + at }))
    const next = [...b.notes, ...copies]
    const ids = copies.map((n) => n.id)
    if (conflitoDeNotas(next, new Set(ids), c)) return W('espaço')
    if (next.length > limitesPiano.notasPorParte) return avisarLimite(true)
    edit(next)
    S(ids)
  }
  function duplicate() {
    if (chosen.length) paste(chosen, Math.max(...chosen.map((n) => n.start + n.duration)))
  }
  function remove() {
    if (chosen.length) {
      edit(b.notes.filter((n) => !selected.has(n.id)))
      S([])
    }
  }
  useEffect(() => {
    if (bloqueado) return
    function key(e) {
      if (document.querySelector('dialog[open]') || e.defaultPrevented) return
      if (e.key === 'Escape') {
        stop(false)
        W('')
        S([])
        return
      }
      if (modal || /INPUT|SELECT/.test(e.target.tagName)) return
      const mod = e.ctrlKey || e.metaKey,
        k = e.key.toLowerCase()
      if (editing && !(mod && ['z', 'y'].includes(k))) return
      if (mod && 'zcyvad'.includes(k)) {
        e.preventDefault()
        if (k === 'z' && !e.shiftKey) history(undo, redo)
        else if (k === 'y' || k === 'z') history(redo, undo)
        else if (k === 'c') K(chosen)
        else if (k === 'v') paste(clip, Math.round(cursor / unit) * unit)
        else if (k === 'a') S(notes.map((n) => n.id))
        else if (k === 'd') duplicate()
      } else if (k === 'delete' || k === 'backspace') remove()
      else if (k === ' ' && e.target.tagName !== 'BUTTON') {
        e.preventDefault()
        playing ? stop(false) : play()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useLayoutEffect(() => {
    if (!editing && grid.current) {
      const y = (top - fx) * row
      grid.current.scrollTop = pitched
        ? Math.max((top - base - 12) * row, (top - base + 1) * row + 46 - grid.current.clientHeight)
        : c === 2
          ? Math.max(0, y - 3 * row)
          : 0
    }
  }, [top, fx, row, pitched, base, c, editing])
  useEffect(() => {
    const g = grid.current
    if (!g || !playing) return
    const x = ((g.scrollWidth - 90) * cursor) / total
    if (x < g.scrollLeft || x > g.scrollLeft + g.clientWidth - 96) g.scrollLeft = x
  }, [cursor, playing, total])
  function down(e, n) {
    if (e.button !== 0 || drag.current) return
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const r = el.closest('.sheet').getBoundingClientRect()
    if (n) {
      const ids =
        multi || e.shiftKey
          ? selected.has(n.id)
            ? sel.filter((x) => x !== n.id)
            : [...sel, n.id]
          : selected.has(n.id)
            ? sel
            : [n.id]
      S(ids)
      stop(false)
      preview(n.pitch)
      if (c === 2) J(n.pitch)
      const group = new Set(ids)
      if (!group.has(n.id)) return
      drag.current = {
        n,
        ids: group,
        bounds: limitesDoGesto(b.notes, group),
        resize: e.target.tagName === 'I',
        x: e.clientX,
        y: e.clientY,
        w: r.width,
        pointer: e.pointerId,
      }
    } else drag.current = { x: e.clientX, y: e.clientY, r, pointer: e.pointerId }
  }
  function move(e) {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.moved && (d.resize ? Math.abs(dx) : Math.hypot(dx, dy)) < 5) return
    d.moved = true
    if (!d.n) return
    const { inicio, fim, grave, aguda } = d.bounds
    const delta = Math.round((d.n.start + (dx / d.w) * total) / unit) * unit - d.n.start
    const dt = clamp(Math.abs(dx) < 5 ? 0 : delta, -inicio, total - fim)
    let dp = clamp(-Math.round(dy / row), low - grave, top - aguda)
    if (inventor && pitched && !pretas && dp && black(d.n.pitch + dp)) {
      dp = ajustarSalto(dp, low - grave, top - aguda)
    }
    const duration = d.resize
      ? clamp(
          Math.round((d.n.duration + (dx / d.w) * total) / unit) * unit,
          unit,
          total - d.n.start,
        )
      : undefined
    // Eventos dentro da mesma casa não precisam redesenhar toda a grade.
    if (d.resize ? d.duration === duration : d.dt === dt && d.dp === dp) return
    d.duration = duration
    d.dt = dt
    d.next = b.notes.map((n) =>
      d.resize
        ? n === d.n
          ? { ...n, original: false, duration }
          : n
        : d.ids.has(n.id)
          ? { ...n, start: n.start + dt, pitch: n.pitch + dp }
          : n,
    )
    if (!d.resize && dp !== (d.dp || 0)) {
      preview(d.n.pitch + dp)
    }
    d.dp = dp
    Q(d.next)
  }
  function up(e) {
    const d = drag.current
    if (!d || e.pointerId !== d.pointer) return
    drag.current = null
    Q(null)
    if (e.type === 'pointercancel') return
    if (d.next) {
      if (!conflitoDeNotas(d.next, d.ids, c)) edit(d.next)
      return
    }
    if (d.n || d.moved) return
    if (multi) {
      S([])
      return
    }
    const pitch = clamp(top - Math.floor((e.clientY - d.r.top) / row), low, top)
    const start = clamp(
      Math.floor((((e.clientX - d.r.left) / d.r.width) * total) / unit) * unit,
      0,
      total - unit,
    )
    if (inventor && pitched && black(pitch) && !pretas) {
      mostrarPretas(true)
      preview(pitch)
      return
    }
    const n = note(c, pitch, start, Math.min(total - start, pitched && dur ? bar / dur : unit))
    if (notes.some((m) => m.start === start && m.pitch === pitch)) return
    if (c === 2) return inserirEvento(n, false)
    edit([...b.notes, n])
    S([n.id])
    preview(pitch)
  }
  function release(e) {
    if (pitched) held.current.get(e.pointerId)?.()
    held.current.delete(e.pointerId)
    e.currentTarget.classList.remove('pressed')
  }
  async function exportAudio(track) {
    U(true)
    try {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob(
          [
            realizador && livre
              ? await wavDaPrevia(p, track, volume || VOLUME)
              : renderWav(p, track),
          ],
          { type: 'audio/wav' },
        ),
      )
      a.download = `${p.nome + (track === -1 ? '' : ` - ${canais[track]}`)}.wav`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } finally {
      U(false)
    }
  }
  async function open(e) {
    try {
      const raw = JSON.parse(await e.target.files[0].text())
      if (raw.faixaProposta && raw.faixaProposta !== faixa) throw Error()
      delete raw.faixaProposta
      if (!raw.nome?.trim()) throw Error()
      const entrada = { ...raw, nome: raw.nome.trim(), band: faixa, id: id() }
      const musica = entrada.version === 2 ? guardarPiano(entrada) : entrada
      const q = documentoSonora.parse({ v: 1, musica, versoes: [] }).musica
      trocarMusica(q, null, true)
      W('')
    } catch {
      W('erro')
    }
    e.target.value = ''
  }
  const swing = (t) => t + (p.swing / 100) * (beat / 4 - Math.abs((t % (beat / 2)) - beat / 4))
  const playingNotes = new Set()
  const playingPitches = new Set()
  if (playing) {
    for (const n of notes) {
      if (swing(n.start) <= cursor && cursor < swing(n.start + n.duration)) {
        playingNotes.add(n)
        playingPitches.add(n.pitch)
      }
    }
  }
  const seq = Array.from({ length: rows }, (_, i) => top - i)
  function mixer(next) {
    if (!playing) {
      change(next)
      return
    }
    undo.current = [...undo.current.slice(-59), p]
    redo.current = []
    salvarEdicao(next)
    audio.mix(next)
  }
  function mix(key, i, v) {
    const next = { ...p, [key]: p[key].map((a, j) => (i === j ? v : a)) }
    mixer(next)
  }
  function mover(dx, dy) {
    if (!chosen.length) return
    const m = chosen[0]
    let pitch = m.pitch + dy
    if (inventor && !pretas && dy && black(pitch)) pitch += dy
    const t = m.start + unit * dx
    if (
      pitch < low ||
      pitch > top ||
      t < 0 ||
      t + m.duration > total ||
      notes.some((n) => n !== m && n.pitch === pitch && n.start === t)
    )
      return W('espaço')
    update((n) => ({ ...n, pitch, start: t }))
    preview(pitch)
  }
  const actions = (
    <>
      <Btn icon={Copy} label="Copiar" disabled={!chosen.length} onClick={() => K(chosen)} />
      <Btn
        icon={ClipboardPaste}
        label="Colar no marcador"
        disabled={clip[0]?.track !== c}
        onClick={() => paste(clip, Math.round(cursor / unit) * unit)}
      />
      <Btn icon={CopyPlus} label="Duplicar notas" disabled={!chosen.length} onClick={duplicate} />
      <Btn icon={Trash2} label="Excluir notas" disabled={!chosen.length} onClick={remove} />
    </>
  )
  const start = clamp(Math.round(cursor / unit) * unit, 0, total - unit)
  const posicao =
    'parte ' +
    letter(part) +
    ', compasso ' +
    (1 + Math.floor(start / bar)) +
    ', tempo ' +
    (1 + (start % bar) / beat).toLocaleString('pt-BR')
  const jaInserido = notes.some((n) => n.pitch === fx && n.start === start)
  const alvoSom = sons[item]
  const usos =
    modal === 'excluir'
      ? p.partes.reduce(
          (count, b) => count + b.notes.filter((n) => n.track === 2 && n.pitch === item).length,
          0,
        )
      : 0
  function gerenciar(i) {
    stop(false)
    alvo(i)
    avisar('')
    W('efeito')
  }
  function duplicarSom() {
    change(duplicarEfeito(p, item))
    J(sons.length)
    W('')
  }
  function renomear(e) {
    e.preventDefault()
    const nome = nomeEmEdicao.trim()
    if (!nome) return avisar('Escreva um nome para o efeito.')
    if (
      sons.some(
        (s, i) =>
          i !== item && (s?.nome ?? nomes[i])?.toLocaleLowerCase() === nome.toLocaleLowerCase(),
      )
    )
      return avisar('Este nome já está em uso. Escolha outro.')
    if (nome !== alvoSom.nome) change({ ...p, laboratorio: sons.with(item, { ...alvoSom, nome }) })
    J(item)
    W('')
  }
  function removerSom() {
    const next = excluirSom(p, item)
    change(next)
    K([])
    S([])
    J(fx === item ? ultimoSom(next) : fx > item ? fx - 1 : fx)
    W('')
  }
  function trocarMusica(destino, uid = null, importando = false) {
    const projeto = identificar(abrirPiano(destino))
    const proxima = inventor
      ? projeto
      : abrirComBiblioteca(p, importando ? projeto : retrato(projeto), importando)
    if (excedeu(proxima)) return
    if (!inventor) proxima.bibliotecaEm = Date.now()
    stop()
    livre.abrirMusica(guardarPiano(proxima), uid)
  }
  function novaMusica(uid) {
    const usados = [p, ...outras].map((q) => q.nome)
    let nome = 'Minha música',
      numero = 2
    while (usados.includes(nome)) nome = `Minha música ${numero++}`
    trocarMusica(criarMusica(faixa, nome), uid)
  }
  const [pedido, pedir] = useState(null)
  function abrirNaGrade(event) {
    setLab(false)
    S([event.id])
    T(event.start)
    M(false)
    requestAnimationFrame(() =>
      grid.current
        ?.querySelector('.chosen')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    )
  }
  function inserirEvento(n, doLab) {
    const antes = b.notes
      .filter((m) => m.track === 2 && m.start === n.start)
      .map((m) => ({ id: m.id, nome: title(m.pitch) }))
    const aplicar = (id) => {
      const velho = b.notes.find((m) => m.id === id)
      const evento = velho ? { ...velho, pitch: n.pitch } : n
      edit(velho ? b.notes.map((m) => (m === velho ? evento : m)) : [...b.notes, evento])
      J(n.pitch)
      if (doLab) abrirNaGrade(evento)
      else S([evento.id])
      preview(n.pitch)
    }
    if (!antes.length) return aplicar(null)
    stop(false)
    pedir({
      onde: doLab
        ? `na ${posicao}`
        : `no passo ${1 + Math.floor(n.start / unit)} da parte ${letter(part)}`,
      antes,
      novo: title(n.pitch),
      aplicar,
    })
  }
  function insertEffect() {
    const existing = notes.find((n) => n.start === start && n.pitch === fx)
    if (existing) abrirNaGrade(existing)
    else inserirEvento(note(2, fx, start, unit), true)
  }
  function toggleLab() {
    stop(false)
    S([])
    setLab(!lab)
  }
  const tabs = (
    <div className="trackRow">
      <Abas
        rotulo="Pistas"
        className="son-pistas"
        abas={[...tracks, 4].map((i) => ({
          id: String(i),
          nome: canais[i] || (comMixagem ? 'Mixagem' : 'Arranjo'),
          icone: icons[i],
        }))}
        aberta={String(c)}
        onAbrir={(id) => {
          if (editing || id === '2') stop(false)
          S([])
          if (!comMixagem) {
            ouvirSo(-1)
            audio.mix(p)
          }
          C(+id)
          M(false)
          setLab(true)
          if (innerWidth <= 940)
            requestAnimationFrame(() =>
              document.querySelector('.sonora-piano .wrap')?.scrollIntoView({ block: 'start' }),
            )
        }}
      />
      {c === 2 && !inventor && (
        <Botao papel="outro" icone={editing ? Grid2x2 : WandSparkles} onClick={toggleLab}>
          {editing ? 'Ver grade' : 'Editar som'}
        </Botao>
      )}
    </div>
  )
  return (
    <div className="sonora-piano" data-band={faixa} data-na-aula={livre ? undefined : ''}>
      <div
        className={livre?.familia ? 'family' : 'kids'}
        data-sz-ferramenta={livre?.familia ? '' : undefined}
      >
        {livre ? (
          <BarraDaFerramenta
            faixa={faixa}
            voltar={{ rotulo: 'Voltar para Minhas músicas', onClick: livre.sair }}
            miniatura={<Capa musica={musica} />}
            nome={p.nome}
            onMudarNome={() => {
              stop(false)
              W('nome')
            }}
            estado={estaSoAqui(livre.estado) ? 'guardado' : livre.estado}
            conta={
              estaSoAqui(livre.estado)
                ? {
                    tone: 'warn',
                    icon: 'cloud',
                    label: 'Neste computador',
                    text: 'Guardado só neste computador',
                  }
                : null
            }
            apoios={apoios}
            ajuda={livre.ajuda}
            naoGuardou={{
              frases: ['A música não foi guardada.', 'Não feche esta tela. Tente de novo.'],
              tentar: livre.tentar,
            }}
            desfazer={{ pode: !!undo.current.length, onClick: () => history(undo, redo) }}
            refazer={{ pode: !!redo.current.length, onClick: () => history(redo, undo) }}
            acoes={[
              {
                id: 'versoes',
                nome: 'Versões',
                icone: History,
                onClick: () => {
                  stop(false)
                  avisar('')
                  W('versoes')
                },
              },
              ...(realizador && livre
                ? [
                    {
                      id: 'midi',
                      nome: 'MIDI',
                      icone: FileMusic,
                      onClick: () => {
                        stop()
                        W('in')
                      },
                    },
                  ]
                : []),
              {
                id: 'baixar',
                nome: 'Baixar',
                icone: Download,
                onClick: () => {
                  stop()
                  W('pronto')
                },
              },
              ...(livre.ajuda
                ? []
                : [
                    {
                      id: 'ajuda',
                      nome: 'Como usar',
                      icone: CircleHelp,
                      onClick: () => W('ajuda'),
                    },
                  ]),
            ]}
            fim={{
              rotulo: 'Pronto!',
              onClick: () => {
                stop()
                W('fim')
              },
            }}
          />
        ) : (
          <div className="line son-da-aula">
            <Btn
              label="Desfazer"
              disabled={!undo.current.length}
              onClick={() => history(undo, redo)}
            >
              Desfazer
            </Btn>
            <Btn
              label="Refazer"
              disabled={!redo.current.length}
              onClick={() => history(redo, undo)}
            >
              Refazer
            </Btn>
            <Btn
              icon={Download}
              label="Baixar"
              onClick={() => {
                stop()
                W('pronto')
              }}
            />
            <Btn icon={CircleHelp} label="Ajuda" onClick={() => W('ajuda')} />
          </div>
        )}
        {editing ? (
          <Laboratorio
            key={p.id}
            {...{ audio, p, part, fx, tabs, gerenciar, posicao, jaInserido, faixa }}
            selecionar={J}
            alterar={change}
            aplicarParte={
              <AplicarNaParte
                {...{ p, fx, sons, change, go }}
                fechar={() => {
                  setLab(false)
                  M(false)
                }}
              />
            }
            grade={insertEffect}
            parar={stop}
          />
        ) : (
          <main className="wrap">
            <aside>
              {inventor && c === 2 ? (
                <Variacoes {...{ audio, p, part, fx, sons, change, J, gerenciar, go, stop }} />
              ) : (
                <section className="kz-carta son-cartao">
                  <h2>
                    {
                      ['Instrumentos', 'Toque os sons', 'Efeitos sonoros', 'Instrumento', 'Pistas'][
                        c
                      ]
                    }
                  </h2>
                  {c === 0 ? (
                    <div className="son-escolhas" data-instrumentos="">
                      {timbres.map((s, i) => (
                        <button
                          type="button"
                          key={s}
                          className="son-ficha"
                          aria-pressed={p.som === i}
                          onClick={() => {
                            change({ ...p, som: i })
                            sound(audio, { ...p, som: i }, note(0, 60), undefined, 0.5)
                          }}
                        >
                          <Arte n={i} />
                          <span>{s}</span>
                        </button>
                      ))}
                    </div>
                  ) : c === 2 ? (
                    <div className="son-escolhas fxbank">
                      {sons.map((som, i) => (
                        <button
                          type="button"
                          className="son-ficha"
                          key={som?.uid ?? nomes[i]}
                          aria-pressed={fx === i}
                          onClick={() => {
                            J(i)
                            preview(i)
                          }}
                        >
                          <span>{som?.nome ?? nomes[i]}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="instruments">
                      {(c === 1
                        ? tambores
                        : c === 3
                          ? ['Baixo']
                          : tracks.map((t) => canais[t])
                      ).map((s, i) => (
                        <Btn
                          key={s}
                          icon={c === 4 ? icons[tracks[i]] : icons[c]}
                          onClick={() => (c === 4 ? C(tracks[i]) : preview(c === 3 ? 36 : i))}
                        >
                          {s}
                        </Btn>
                      ))}
                    </div>
                  )}
                </section>
              )}
              <section className="kz-carta parts">
                <div className="line">
                  <h2>Partes</h2>
                  <small>
                    {p.partes.length} de {limite}
                  </small>
                  <div className="grow" />
                  <Btn
                    icon={Plus}
                    label="Nova parte"
                    disabled={p.partes.length >= limite}
                    onClick={() => add(false)}
                  />
                </div>
                {inventor && (
                  <p className="guiaParte">
                    {p.partes.length === 1
                      ? 'Comece na parte A. Duplique para criar a parte B.'
                      : 'Mude um som em B e compare com A.'}
                  </p>
                )}
                <div className="letters">
                  {p.partes.map((_, i) => (
                    <button
                      type="button"
                      key={letter(i)}
                      aria-pressed={part === i}
                      onClick={() => go(i)}
                    >
                      {letter(i)}
                    </button>
                  ))}
                </div>
                <div className="line">
                  <Btn
                    icon={CopyPlus}
                    disabled={p.partes.length >= limite}
                    onClick={() => add(true)}
                  >
                    Duplicar parte
                  </Btn>
                  <Btn
                    icon={Trash2}
                    label="Excluir parte"
                    disabled={p.partes.length === 1}
                    onClick={() => W('parte')}
                  />
                </div>
                {c !== 4 && p.partes.length > 1 && b.notes.some((n) => n.track === c) && (
                  <Btn
                    className="copiar"
                    icon={Copy}
                    onClick={() => {
                      stop(false)
                      W('copiar')
                    }}
                  >
                    Copiar pista
                  </Btn>
                )}
              </section>
              {(inventor || realizador) && (
                <div className="tip">
                  <span className="son-zappy-piano">
                    <ZappyDaCasa jeito="happy" />
                  </span>
                  <div>
                    <b>Dica do Zappy</b>
                    {realizador
                      ? c === 4
                        ? 'Use Solo para ouvir uma pista por vez.'
                        : pitched
                          ? 'Use as setas para mover a nota e os botões − e + para mudar sua duração.'
                          : 'Toque na grade para colocar um som.'
                      : p.partes.length === 1
                        ? 'Experimente alongar uma nota na parte A.'
                        : c === 2
                          ? 'Use uma variação do Laser na parte B e escute o que mudou.'
                          : pitched
                            ? 'Toque em um bloco e use as setas para movê-lo.'
                            : 'Experimente repetir a batida na parte B.'}
                  </div>
                </div>
              )}
            </aside>
            <section className="kz-carta desk">
              {tabs}

              {c !== 4 ? (
                <>
                  <div className="tools line">
                    {inventor ? (
                      pitched && (
                        <button
                          type="button"
                          className="picker"
                          aria-pressed={pretas}
                          onClick={() => mostrarPretas(!pretas)}
                        >
                          {pretas ? 'Todas as notas' : 'Notas naturais'}
                        </button>
                      )
                    ) : arquitetura ? (
                      pitched && (
                        <button
                          type="button"
                          className="picker"
                          aria-pressed={!!level}
                          onClick={() => {
                            L(level ? 0 : 1)
                            S([])
                          }}
                        >
                          {level ? 'Uma oitava' : 'Mais oitavas'}
                        </button>
                      )
                    ) : (
                      <div className="picker">
                        <Layers size={17} />
                        <select
                          aria-label="Modo"
                          value={level}
                          onChange={(e) => {
                            const l = +e.target.value
                            L(l)
                            S([])
                            R(Math.min(res, [8, 16, 32][l]))
                            M(false)
                            D(0)
                          }}
                        >
                          <option value="0">Simples</option>
                          <option value="1">Intermediário</option>
                          {realizador && <option value="2">Avançado</option>}
                        </select>
                      </div>
                    )}
                    {comMixagem && (
                      <div className="picker">
                        <Grid2x2 size={16} />
                        Grade
                        <select aria-label="Grade" value={res} onChange={(e) => R(+e.target.value)}>
                          {[4, 8, 16, 32].slice(0, level + 2).map((n) => (
                            <option key={n} value={n}>
                              1/{n}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="grow" />
                    {comMixagem && !level && (
                      <Btn
                        icon={Grid2x2}
                        onClick={() => {
                          L(1)
                          R(16)
                          M(false)
                          D(0)
                        }}
                      >
                        16 passos e força
                      </Btn>
                    )}
                    {level > 0 && comMixagem && (
                      <Btn
                        icon={BoxSelect}
                        label="Seleção múltipla"
                        active={multi}
                        onClick={() => M(!multi)}
                      />
                    )}
                    {actions}
                    <div className="sep" />
                    <Btn icon={Settings2} label="Ajustes da grade" onClick={() => W('ajustes')} />
                  </div>
                  <div
                    ref={grid}
                    className="grid"
                    style={{
                      height: (pitched ? 13 * h : 390) + 46,
                      '--key': pitched ? '90px' : '108px',
                    }}
                  >
                    <div
                      className="canvas"
                      style={{
                        width:
                          'max(' +
                          zoom * 100 +
                          '%, calc(var(--key) + ' +
                          Math.max(344, res * 46) * b.bars * zoom +
                          'px))',
                      }}
                    >
                      <div className="ruler">
                        <div className="corner">{letter(part)} · 4/4</div>
                        <button
                          type="button"
                          aria-label="Escolher posição na música"
                          className="time"
                          onClick={(e) => {
                            const r = e.currentTarget.getBoundingClientRect(),
                              t = clamp(
                                Math.floor((((e.clientX - r.left) / r.width) * total) / unit) *
                                  unit,
                                0,
                                total - unit,
                              )
                            playing ? play(t) : T(t)
                          }}
                        >
                          {Array.from({ length: b.bars * 4 }, (_, i) => (
                            <span key={letter(i)}>
                              {i % 4 ? (
                                (i % 4) + 1
                              ) : (
                                <b data-short={`C. ${i / 4 + 1}`}>Compasso {i / 4 + 1}</b>
                              )}
                            </span>
                          ))}
                          <i style={{ left: left(cursor) }} />
                        </button>
                      </div>
                      <div className="body">
                        <div className={c === 2 ? 'keys fxkeys' : 'keys'}>
                          {seq.map((x, i) => {
                            const dark = pitched && black(x),
                              above = pitched && i > 0 && black(x + 1),
                              below = pitched && i < rows - 1 && black(x - 1)
                            return (
                              <button
                                type="button"
                                key={x}
                                title={
                                  dark && inventor && !pretas
                                    ? 'Ouvir e liberar as teclas pretas'
                                    : title(x)
                                }
                                data-quiet={(dark && inventor && !pretas) || undefined}
                                aria-pressed={c === 2 ? fx === x : undefined}
                                className={
                                  (dark ? 'dark ' : '') + (playingPitches.has(x) ? 'lit' : '')
                                }
                                style={{
                                  top: (i - (above ? 0.5 : 0)) * row,
                                  height: (1 + (above ? 0.5 : 0) + (below ? 0.5 : 0)) * row,
                                  '--color': paint(x),
                                }}
                                onPointerDown={(e) => {
                                  e.currentTarget.setPointerCapture(e.pointerId)
                                  held.current.set(
                                    e.pointerId,
                                    sound(audio, p, note(c, x), undefined, pitched ? 3 : undefined),
                                  )
                                  e.currentTarget.classList.add('pressed')
                                  if (c === 2) J(x)
                                  if (inventor && dark) mostrarPretas(true)
                                }}
                                onLostPointerCapture={release}
                                onPointerCancel={release}
                                onPointerUp={release}
                                onClick={(e) => {
                                  if (!e.detail) {
                                    preview(x)
                                    if (c === 2) J(x)
                                    if (inventor && dark) mostrarPretas(true)
                                  }
                                }}
                              >
                                <span style={{ top: (above ? 0.5 : 0) * row, height: row }}>
                                  {title(x)}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                        <div
                          className="sheet"
                          style={{
                            height: rows * row,
                            '--division': left(unit),
                            '--beat': left(beat),
                            '--bar': left(bar),
                          }}
                          onPointerDown={(e) => down(e, null)}
                          onPointerMove={move}
                          onPointerUp={up}
                          onPointerCancel={up}
                        >
                          {seq.map((x) => (
                            <div
                              className={pitched && black(x) ? 'tinted' : ''}
                              key={x}
                              style={{ height: row }}
                            />
                          ))}
                          {notes.map((n) => (
                            <button
                              type="button"
                              key={n.id}
                              title={
                                title(n.pitch) +
                                ' · ' +
                                Number((n.duration / beat).toFixed(3)) +
                                ' tempo(s)'
                              }
                              className={
                                'block ' +
                                (selected.has(n.id) ? 'chosen ' : '') +
                                (playingNotes.has(n) ? 'lit' : '')
                              }
                              style={{
                                left: `calc(${left(n.start)} + 1px)`,
                                width: `calc(${left(n.duration)} - 2px)`,
                                top: (top - n.pitch) * row + 1.5,
                                height: row - 3,
                                '--color': paint(n.pitch),
                                color:
                                  [0, 5, 6].includes(colors[n.pitch % 12]) && pitched
                                    ? 'white'
                                    : '#15203e',
                              }}
                              onClick={(e) => {
                                if (!e.detail) {
                                  stop(false)
                                  S([n.id])
                                  preview(n.pitch)
                                  if (c === 2) J(n.pitch)
                                }
                              }}
                              onPointerDown={(e) => {
                                e.stopPropagation()
                                down(e, n)
                              }}
                            >
                              <span>{title(n.pitch)}</span>
                              {pitched && (
                                <i aria-hidden="true" title="Arraste para mudar a duração" />
                              )}
                            </button>
                          ))}
                          <div className="head" style={{ left: left(cursor) }} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="line under">
                    {pitched &&
                      !level &&
                      b.notes.some((n) => n.track === c && (n.pitch < low || n.pitch > top)) && (
                        <button type="button" onClick={() => L(1)}>
                          Ver outras oitavas
                        </button>
                      )}
                    {chosen.length ? (
                      <>
                        <b>
                          {chosen.length === 1 ? title(chosen[0].pitch) : `${chosen.length} notas`}
                        </b>
                        {pitched && chosen.length === 1 && (
                          <div className="line nudge">
                            {[
                              [ArrowLeft, 'Mover para a esquerda', -1, 0],
                              [ArrowRight, 'Mover para a direita', 1, 0],
                              [ArrowUp, 'Subir nota', 0, 1],
                              [ArrowDown, 'Descer nota', 0, -1],
                            ].map(([I, n, x, y]) => (
                              <Btn key={n} icon={I} label={n} onClick={() => mover(x, y)} />
                            ))}
                          </div>
                        )}
                        {pitched && <PassosNota {...{ chosen, unit, total, update, Btn }} />}
                        {pitched && (
                          <select
                            aria-label="Duração"
                            value={bar / chosen[0].duration}
                            onChange={(e) => {
                              const d = bar / +e.target.value
                              update((n) => ({
                                ...n,
                                original: false,
                                duration: Math.min(total - n.start, d),
                              }))
                            }}
                          >
                            <option hidden value={bar / chosen[0].duration}>
                              {nomeDuracao(chosen[0].duration)}
                            </option>
                            {lengths.map((s, i) => (
                              <option key={s} value={2 ** i}>
                                {s} · 1/{2 ** i}
                              </option>
                            ))}
                          </select>
                        )}
                        {(level > 0 || arquitetura) && (
                          <div className="line">
                            Força{' '}
                            <Range
                              label="Intensidade"
                              min={1}
                              max={127}
                              value={chosen[0].velocity}
                              set={(v) => update((n) => ({ ...n, velocity: v }))}
                            />
                          </div>
                        )}
                        {level === 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              update((n) => ({
                                ...n,
                                start: Math.min(
                                  total - n.duration,
                                  Math.round(n.start / unit) * unit,
                                ),
                              }))
                            }
                          >
                            Quantizar
                          </button>
                        )}
                        <Btn icon={X} label="Desmarcar" onClick={() => S([])} />
                      </>
                    ) : (
                      <span className="dicaNota">
                        {multi
                          ? 'Toque nas notas para selecionar.'
                          : inventor && pitched && !pretas
                            ? 'O primeiro toque em uma tecla preta toca o som e libera as notas entre as naturais.'
                            : inventor && pitched
                              ? 'As teclas pretas estão ativas. Toque na grade para escrever a nota.'
                              : c === 2
                                ? 'Toque na linha do efeito para colocá-lo na música.'
                                : 'Toque na grade para criar uma nota.'}
                      </span>
                    )}
                    <div className="grow" />
                    <div className="line zoom">
                      <Btn
                        icon={Minus}
                        label="Diminuir zoom horizontal"
                        disabled={zoom <= 1}
                        onClick={() => Z(Math.max(1, zoom - 0.25))}
                      />
                      <ArrowLeftRight size={17} />
                      <Btn
                        icon={Plus}
                        label="Aumentar zoom horizontal"
                        disabled={zoom >= 4}
                        onClick={() => Z(zoom + 0.25)}
                      />
                      {pitched && (
                        <>
                          <div className="sep" />
                          <Btn
                            icon={Minus}
                            label="Diminuir zoom vertical"
                            disabled={h <= 47}
                            onClick={() => Y(h - 3)}
                          />
                          <ArrowUpDown size={17} />
                          <Btn
                            icon={Plus}
                            label="Aumentar zoom vertical"
                            disabled={h >= 68}
                            onClick={() => Y(h + 3)}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </>
              ) : !comMixagem ? (
                <Arranjo
                  {...{ p, tracks, icons, canais, part, go, change, solo }}
                  C={(i) => {
                    ouvirSo(-1)
                    C(i)
                  }}
                  previewTrack={isolada}
                />
              ) : (
                <div className="mix">
                  {!realizador && (
                    <div className="mixAjuda">
                      <p>
                        {completa
                          ? 'Ajuste cada pista. Pan posiciona o som entre a esquerda e a direita.'
                          : 'Toque a música e equilibre os volumes. Dá para ouvir a melodia junto com a batida?'}
                      </p>
                      {mixAtiva ? (
                        <b>Desative Mudo e Solo para voltar aos dois volumes.</b>
                      ) : (
                        <Btn
                          icon={SlidersHorizontal}
                          aria-expanded={completa}
                          onClick={() => abrirMix(!completa)}
                        >
                          {completa ? 'Só melodia e ritmo' : 'Mixagem completa'}
                        </Btn>
                      )}
                    </div>
                  )}
                  {canais.slice(0, completa ? 4 : 2).map((s, i) => (
                    <div key={s} className="line">
                      <Btn icon={icons[i]} onClick={() => C(i)}>
                        {s}
                      </Btn>
                      <div className="line">
                        Volume{' '}
                        <Range
                          label={`Volume ${s}`}
                          value={p.vol[i]}
                          set={(v) => mix('vol', i, v)}
                        />
                      </div>
                      {completa && (
                        <>
                          <div className="line">
                            Pan{' '}
                            <Range
                              label={`Pan ${s}`}
                              min={-100}
                              value={p.pan[i]}
                              set={(v) => mix('pan', i, v)}
                            />
                          </div>
                          <Btn active={p.mudo[i]} onClick={() => mix('mudo', i, !p.mudo[i])}>
                            Mudo
                          </Btn>
                          <Btn
                            active={p.solo === i}
                            onClick={() => mixer({ ...p, solo: p.solo === i ? -1 : i })}
                          >
                            Solo
                          </Btn>
                        </>
                      )}
                    </div>
                  ))}
                  {completa && (
                    <div className="line">
                      Balanço{' '}
                      <Range
                        label="Balanço"
                        max={42}
                        value={p.swing}
                        set={(v) => change({ ...p, swing: v })}
                      />
                    </div>
                  )}
                </div>
              )}
              <footer className="line">
                <Btn
                  className="kz-botao kz-botao--seguir"
                  icon={playing ? Pause : Play}
                  onClick={() => (playing ? stop(false) : play())}
                >
                  {playing ? 'Pausar' : 'Tocar'}
                </Btn>
                <Btn
                  icon={Square}
                  label="Parar"
                  onClick={() => {
                    stop()
                    B(0)
                  }}
                />
                <Btn
                  icon={Repeat2}
                  label="Repetir"
                  active={loop}
                  onClick={() => {
                    O(!loop)
                    if (playing) play(cursor, part, !loop)
                  }}
                />
                <div className="grow" />
                <Volume2 size={20} />
                <Range
                  label="Volume geral"
                  value={Math.round(volume * 100)}
                  set={(v) => {
                    ajustar(v / 100)
                  }}
                />
                <div className="grow" />
                <div className="line bpm">
                  <Btn
                    icon={Minus}
                    label="Mais devagar"
                    disabled={p.bpm <= 48}
                    onClick={() => tempo(p.bpm - 1)}
                  />
                  <button type="button" onClick={() => W('bpm')}>
                    {p.bpm} BPM
                  </button>
                  <Btn
                    icon={Plus}
                    label="Mais rápido"
                    disabled={p.bpm >= 200}
                    onClick={() => tempo(p.bpm + 1)}
                  />
                </div>
              </footer>
            </section>
          </main>
        )}
        {limiteAtingido && (
          <Janela titulo="Não há espaço para essa alteração" onFechar={() => avisarLimite(false)}>
            A música continua como estava. Remova algumas notas ou efeitos e tente novamente.
          </Janela>
        )}
        <EscolherSom pedido={pedido} fechar={() => pedir(null)} />
        {modal === 'nome' && (
          <JanelaDoNome
            ferramenta="sonora"
            titulo="Mudar o nome"
            rotulo="Nome da música"
            figura={<Capa musica={musica} />}
            tema="musica"
            atual={p.nome}
            usados={livre.nomesEmUso}
            botao="Guardar"
            onFechar={() => W('')}
            onGuardar={(nome) => {
              change({ ...p, nome })
              W('')
            }}
          />
        )}
        {modal === 'versoes' && (
          <JanelaDeVersoes
            versoes={livre.versoes}
            ouvindo={livre.ouvindo}
            aoOuvir={livre.ouvir}
            recado={aviso}
            aoGuardar={() =>
              avisar(
                livre.guardarVersao()
                  ? 'Versão guardada.'
                  : 'Esta versão não foi guardada. Tente de novo.',
              )
            }
            aoVoltar={(antiga) => {
              const anterior = abrirPiano({ ...antiga, nome: p.nome })
              const restaurada = inventor
                ? anterior
                : abrirComBiblioteca(p, retrato(anterior, true))
              change(restaurada)
              go(0)
              J(ultimoSom(restaurada))
              K([])
              fechar()
            }}
            aoFechar={fechar}
          />
        )}
        {modal === 'fim' && (
          <MusicaPronta
            p={musica}
            faixa={faixa}
            estado={livre.estado}
            ouvindo={livre.ouvindo}
            aoOuvir={livre.ouvir}
            aoBaixar={() => {
              livre.pararDeOuvir()
              W('pronto')
            }}
            aoFechar={fechar}
            aoSair={livre.sair}
            tentar={livre.tentar}
          />
        )}
        {realizador && livre && ['in', 'out'].includes(modal) && (
          <Suspense fallback={<Janela titulo="Abrindo MIDI…" onFechar={fechar} />}>
            <Midi
              {...{ audio, p, chave }}
              initial={modal}
              close={fechar}
              wav={exportAudio}
              prepare={(q) => guardarPiano(abrirComBiblioteca(p, identificar(abrirPiano(q)), true))}
              save={(q) => livre.abrirMusica({ ...q, bibliotecaEm: Date.now() }, null)}
            />
          </Suspense>
        )}
        {modal && !['in', 'out', 'nome', 'versoes', 'fim'].includes(modal) && (
          <Janela
            key={modal}
            titulo={
              {
                copiar: `Copiar ${canais[c]} da parte ${letter(part)}`,
                ajustes: 'Ajustes da grade',
                projeto: 'Sua música',
                musicas: 'Minhas músicas',
                usar: 'Usar em outra música',
                efeito: alvoSom?.nome,
                renomear: 'Renomear efeito',
                excluir: 'Excluir efeito?',
                pronto: 'Baixar',
                ajuda: 'Como usar',
                bpm: 'Andamento',
                parte: `Excluir parte ${letter(part)}?`,
                espaço: 'Escolha um espaço livre',
                erro: 'Não foi possível abrir',
              }[modal]
            }
            onFechar={fechar}
          >
            <div className="dialog">
              {modal === 'copiar' && (
                <>
                  <p>
                    Escolha o destino. Só a pista de {canais[c]} será substituída. Você pode
                    desfazer a mudança.
                  </p>
                  {p.partes.map(
                    (destino, i) =>
                      i !== part && (
                        <Btn
                          key={letter(i)}
                          icon={Copy}
                          onClick={() => {
                            const notas = b.notes
                              .filter((n) => n.track === c)
                              .map((n) => ({ ...n, id: id() }))
                            change({
                              ...p,
                              partes: p.partes.with(i, {
                                ...destino,
                                bars: Math.max(destino.bars, b.bars),
                                notes: [...destino.notes.filter((n) => n.track !== c), ...notas],
                              }),
                            })
                            go(i)
                            W('')
                          }}
                        >
                          Copiar para a parte {letter(i)}
                        </Btn>
                      ),
                  )}
                </>
              )}
              {modal === 'efeito' && alvoSom && (
                <>
                  <Btn icon={CopyPlus} onClick={duplicarSom}>
                    Duplicar
                  </Btn>
                  <Btn
                    icon={Pencil}
                    onClick={() => {
                      digitar(alvoSom.nome)
                      W('renomear')
                    }}
                  >
                    Renomear
                  </Btn>
                  {livre && !inventor && !alvoSom.local && (
                    <Btn icon={FileMusic} onClick={() => W('usar')}>
                      Usar em outra música
                    </Btn>
                  )}
                  <Btn icon={Trash2} className="danger" onClick={() => W('excluir')}>
                    Excluir
                  </Btn>
                </>
              )}
              {modal === 'renomear' && (
                <form className="renameForm" onSubmit={renomear}>
                  <input
                    onFocus={(e) => e.target.select()}
                    aria-label="Nome do efeito"
                    maxLength={24}
                    value={nomeEmEdicao}
                    onChange={(e) => {
                      digitar(e.target.value)
                      avisar('')
                    }}
                  />
                  {aviso && <p role="alert">{aviso}</p>}
                  <Botao papel="terminar" type="submit">
                    Salvar nome
                  </Botao>
                </form>
              )}
              {modal === 'excluir' && alvoSom && (
                <>
                  <p>
                    Excluir “{alvoSom.nome}” {alvoSom.local ? 'desta música' : 'de Meus efeitos'}?{' '}
                    {usos > 0 &&
                      (usos === 1
                        ? 'O efeito toca uma vez nesta música. Esse som será retirado da grade.'
                        : `Os ${usos} usos nesta música serão retirados da grade.`)}{' '}
                    As outras músicas ficam como estão.
                  </p>
                  <div className="line">
                    <Botao papel="outro" onClick={() => W('')}>
                      Cancelar
                    </Botao>
                    <Botao papel="tirar" onClick={removerSom}>
                      Excluir efeito
                    </Botao>
                  </div>
                </>
              )}
              {modal === 'usar' && (
                <>
                  <p>
                    {'Escolha a música em que quer usar “' +
                      alvoSom.nome +
                      '”. Depois escolha o momento na grade para o som tocar.'}
                  </p>
                  <Botao papel="projeto" icone={Plus} onClick={() => novaMusica(alvoSom.uid)}>
                    Nova música
                  </Botao>
                  {outras.map((q) => (
                    <Btn
                      className="songChoice"
                      key={q.id}
                      icon={Music}
                      onClick={() => trocarMusica(q, alvoSom.uid)}
                    >
                      {q.nome || 'Minha música'}
                    </Btn>
                  ))}
                </>
              )}
              {modal === 'ajustes' && (
                <>
                  {pitched && (
                    <>
                      <label>
                        Teclas pretas{' '}
                        <select value={+flat} onChange={(e) => H(!!+e.target.value)}>
                          <option value="0">Sustenidos ♯</option>
                          <option value="1">Bemóis ♭</option>
                        </select>
                      </label>
                      <label>
                        Novas notas{' '}
                        <select value={dur} onChange={(e) => D(+e.target.value)}>
                          <option value="0">Seguir grade</option>
                          {lengths.map((s, i) => (
                            <option value={2 ** i} key={s}>
                              {s} · 1/{2 ** i}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  {level === 2 && (
                    <label>
                      Compassos nesta parte
                      <select
                        value={b.bars}
                        onChange={(e) => {
                          change({
                            ...p,
                            partes: p.partes.map((x, i) =>
                              i === part ? { ...x, bars: +e.target.value } : x,
                            ),
                          })
                          T(0)
                        }}
                      >
                        {Array.from({ length: 8 }, (_, i) => (
                          <option
                            key={letter(i)}
                            disabled={b.notes.some((n) => n.start + n.duration > (i + 1) * bar)}
                          >
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <Btn
                    icon={Shuffle}
                    onClick={() => {
                      edit([
                        ...b.notes.filter((n) => n.track !== c),
                        ...Array.from({ length: 8 * b.bars }, (_, i) =>
                          note(
                            c,
                            pitched
                              ? base + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)]
                              : Math.floor(Math.random() * (c === 2 ? sons.length : 6)),
                            (i * beat) / 2,
                            beat / 2,
                          ),
                        ),
                      ])
                      S([])
                      W('')
                    }}
                  >
                    Surpresa
                  </Btn>
                  <Btn
                    icon={Trash2}
                    onClick={() => {
                      edit(b.notes.filter((n) => n.track !== c))
                      S([])
                      W('')
                    }}
                  >
                    Limpar esta pista
                  </Btn>
                </>
              )}
              {modal === 'parte' && (
                <button
                  type="button"
                  onClick={() => {
                    change({ ...p, partes: p.partes.filter((_, i) => i !== part) })
                    go(0)
                    W('')
                  }}
                >
                  Excluir parte
                </button>
              )}
              {modal === 'bpm' && (
                <div className="line">
                  {p.bpm} BPM{' '}
                  <Range label="Andamento" min={48} max={200} value={p.bpm} set={tempo} />
                </div>
              )}
              {modal === 'ajuda' && (
                <>
                  <p>
                    Toque nas teclas para ouvir e na grade para criar uma nota. Selecione um bloco
                    para movê-lo com as setas. Para mudar a duração, use − e + ao lado dos passos ou
                    arraste a ponta da nota.
                  </p>
                  <p>
                    {inventor
                      ? 'Escolha um som em Efeitos, crie uma variação e escolha onde usá-la. A versão original permanece nas outras partes.'
                      : 'Em Efeitos, escolha um modelo ou toque em Do zero. O primeiro ajuste cria uma cópia em Meus efeitos. Abra os três pontos para duplicar, renomear, excluir ou reutilizar.'}
                  </p>
                  <p>
                    Se o mesmo som tocar em várias partes, escolha “Criar cópia só para esta parte”
                    para mudar apenas a que você está editando. Para mudar todas, ajuste o som e
                    confirme as partes indicadas.
                  </p>
                  {!inventor && (
                    <p>
                      Ouvir toca o som sozinho. Para tocar na composição, use Ver grade, marque o
                      momento na régua e toque na linha do efeito. Você também pode usar Inserir na
                      música.
                    </p>
                  )}
                  <p>
                    {comMixagem
                      ? 'Use o modo Intermediário para selecionar várias notas, ajustar a intensidade e mudar a grade. Em Mixagem, confira o equilíbrio das pistas.'
                      : 'Em Arranjo, use o fone para ouvir uma pista ou selecione uma parte para editá-la.'}
                  </p>
                </>
              )}
              {modal === 'espaço' && <p>Escolha uma posição livre dentro desta parte.</p>}
              {modal === 'erro' && <p>Escolha uma música desta faixa salva em JSON.</p>}
              {modal === 'pronto' && (
                <>
                  {realizador && livre && (
                    <>
                      <Btn icon={FileMusic} onClick={() => W('out')}>
                        Baixar música em MIDI
                      </Btn>
                      <Btn icon={FolderOpen} onClick={() => W('in')}>
                        Importar MIDI
                      </Btn>
                    </>
                  )}
                  {livre && (
                    <button
                      type="button"
                      onClick={() => {
                        const a = document.createElement('a')
                        a.href = URL.createObjectURL(
                          new Blob([JSON.stringify(guardarPiano(retrato(p, true)))], {
                            type: 'application/json',
                          }),
                        )
                        a.download = `${p.nome || 'Sonora'}.json`
                        a.click()
                        setTimeout(() => URL.revokeObjectURL(a.href), 2000)
                      }}
                    >
                      <Download />
                      Baixar projeto
                    </button>
                  )}
                  <Btn icon={Download} disabled={busy} onClick={() => exportAudio(-1)}>
                    {busy ? 'Preparando…' : 'Baixar música em WAV'}
                  </Btn>
                  {tracks
                    .filter((i) => p.partes.some((b) => b.notes.some((n) => n.track === i)))
                    .map((i) => (
                      <Btn
                        key={canais[i]}
                        icon={Download}
                        disabled={busy}
                        onClick={() => exportAudio(i)}
                      >
                        Baixar {canais[i]} em WAV
                      </Btn>
                    ))}
                  {livre && (
                    <>
                      {' '}
                      <Btn icon={FolderOpen} onClick={() => file.current.click()}>
                        Abrir projeto JSON
                      </Btn>
                      <input hidden type="file" ref={file} accept=".json" onChange={open} />
                      <Btn icon={FileMusic} onClick={() => novaMusica(null)}>
                        Nova música
                      </Btn>
                    </>
                  )}
                </>
              )}
            </div>
          </Janela>
        )}
      </div>
    </div>
  )
}
