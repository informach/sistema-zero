'use client'
import type {
  TreinoDeDigitacao as Missao,
  SimConfig,
} from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Bell,
  BellOff,
  ChartNoAxesColumn,
  ChevronRight,
  Keyboard as Keys,
  Lightbulb,
  Map as Mapa,
  Pause,
  RotateCcw,
  Star,
  Target,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Botao } from '../botao'
import { Ladrilho } from '../ladrilho'
import { HortaDoPc, MaoDoPc } from './arte-teclado'
import { carregar, type Historico, type Resultado, registrar, ritmo } from './historico-digitacao'
import { PraticaDireta, PraticaNaAula, Programa } from './programa'
import { marks, nextKey, nomeTecla, TecladoDoPc, virtualKey } from './teclado'
import { coresDaMissao, icones, niveis } from './treinos'

const fingers = [
  'mindinho',
  'anelar',
  'dedo médio',
  'indicador',
  'polegar',
  'polegar',
  'indicador',
  'dedo médio',
  'anelar',
  'mindinho',
]
const tabs = [
  ['Treino', Keys],
  ['Missões', Mapa],
  ['Evolução', ChartNoAxesColumn],
] as const

function empty() {
  return {
    pos: 0,
    errors: 0,
    hits: 0,
    elapsed: 0,
    start: 0,
    counts: {} as Resultado['counts'],
    bad: '',
  }
}
function Stats({ acc, ppm }: { acc: number | null; ppm: number | null }) {
  return (
    <div className="kz-dt-stats">
      <div>
        <Target />
        <span>
          <strong>{acc == null ? '—' : `${acc}%`}</strong>Precisão
        </span>
      </div>
      <div title="Palavras por minuto. Cada grupo de cinco caracteres conta como uma palavra.">
        <Zap />
        <span>
          <strong>
            {ppm || '—'} <small>PPM</small>
          </strong>
          Ritmo
        </span>
      </div>
    </div>
  )
}
function Stars({ n }: { n: number }) {
  return (
    <span role="img" className="kz-dt-stars" aria-label={`${n} de 3 estrelas`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} className={n >= i ? 'kz-dt-lit' : ''} />
      ))}
    </span>
  )
}
type Props = {
  direta?: boolean | 'aula'
  janela: Omit<ComponentProps<typeof Programa>, 'children'>
  faixa: AgeBand
  missions: readonly Missao[]
  tarefa?: NonNullable<SimConfig['typing']> & {
    titulo?: string
    dica?: string
    pista?: string
    concluir: (frase: string) => void
  }
  storage?: string
  ativo: boolean
  sound: (frequencia: number) => void
  ouvir: (texto: string) => ReactNode
  imagens: Record<'happy' | 'celebrating' | 'thinking' | 'speaking', string>
}
export function DigitacaoDoPc({
  direta,
  janela,
  faixa,
  missions,
  tarefa,
  storage,
  ativo,
  sound,
  ouvir,
  imagens,
}: Props) {
  const { happy, celebrating: celebrate, thinking, speaking } = imagens
  const inicio = faixa === 'faisca'
  const pequeno = inicio || faixa === 'explorador'
  const adulto = faixa === 'realizador'
  const simples = adulto || faixa === 'visionario' || faixa === 'arquiteto'
  const tituloDialogo = useId()
  const foco = useRef<HTMLDivElement>(null)
  const [tab, go] = useState(0),
    [mission, pick] = useState((tarefa?.level ?? 1) - 1),
    [round, level] = useState((tarefa?.round ?? 1) - 1),
    [history, save] = useState<Historico>({}),
    [persistente, persistir] = useState(false)
  useEffect(() => {
    const sincronizar = () => {
      const dados = carregar(storage, missions)
      persistir(dados !== null)
      if (dados) save(dados)
    }
    sincronizar()
    if (!storage) return
    const mudou = (e: StorageEvent) => {
      if (e.key === storage || e.key === null) sincronizar()
    }
    window.addEventListener('storage', mudou)
    return () => window.removeEventListener('storage', mudou)
  }, [storage, missions])
  const [s, update] = useState(empty),
    [modal, show] = useState<'' | 'pause' | 'restart' | 'finish' | 'close'>(''),
    [soundOn, volume] = useState(true),
    [tips, guide] = useState(
      faixa !== 'visionario' || Boolean(tarefa?.phrase && tarefa.level === 1),
    )
  const [shift, up] = useState(false),
    [caps, lock] = useState(false),
    [accent, mark] = useState(''),
    [flash, light] = useState(''),
    [stamp, tick] = useState(() => performance.now())
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    dialog = useRef<HTMLDialogElement>(null),
    keyboardFocus = useRef(false)
  const lesson = missions[mission] as Missao,
    phrase = tarefa?.phrase ?? lesson.lines[round] ?? lesson.lines[0],
    expected = phrase[s.pos] || ' '
  const target = nextKey(expected, accent, shift, caps),
    finger = target[1],
    goal = nomeTecla(target[0], shift)
  const running = tab === 0 && !modal && ativo
  const passed = (i: number) => [0, 1, 2].filter((j) => history[`${i}-${j}`]).length
  const total = Object.keys(history).length
  const elapsed = s.elapsed + (s.start ? Math.max(0, stamp - s.start) : 0)
  const acc = s.errors + s.hits ? Math.round((100 * s.hits) / (s.errors + s.hits)) : null
  const ppm = ritmo(s.pos, elapsed)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!running || pequeno || !s.start) return
    const t = setInterval(() => tick(performance.now()), 500)
    return () => clearInterval(t)
  }, [running, pequeno, s.start])
  useEffect(() => {
    if (!running) {
      up(false)
      update((v) =>
        v.start ? { ...v, elapsed: v.elapsed + performance.now() - v.start, start: 0 } : v,
      )
    } else update((v) => (v.hits + v.errors && !v.start ? { ...v, start: performance.now() } : v))
  }, [running])
  useEffect(() => {
    if (modal && ativo && dialog.current) {
      dialog.current.showModal()
      dialog.current.focus()
    }
    const el = dialog.current
    return () => el?.close()
  }, [modal, ativo])
  useEffect(() => {
    if (!running) return
    const el = foco.current
    el?.closest('.kz-programa__dentro')?.scrollTo(0, 0)
    el?.focus({ preventScroll: true })
  }, [running])
  useEffect(() => {
    if (!running) return
    const blur = () => {
      if (s.pos || s.errors || accent) show('pause')
      up(false)
    }
    const porToque = () => {
      keyboardFocus.current = false
    }
    const visibilidade = () => {
      if (document.hidden) blur()
    }
    const programa = foco.current?.closest('.kz-programa, .kz-pratica-direta, .kz-pratica-na-aula')
    programa?.addEventListener('pointerdown', porToque)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibilidade)
    return () => {
      programa?.removeEventListener('pointerdown', porToque)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibilidade)
    }
  }, [running, s.pos, s.errors, accent])
  function begin(i = mission, r = 0) {
    pick(i)
    level(r)
    update(empty())
    mark('')
    up(false)
    lock(false)
    light('')
    show('')
    go(0)
  }
  function dismiss() {
    if (modal === 'finish' && tarefa) return tarefa.concluir(phrase)
    if (modal === 'finish') {
      begin(mission, 0)
      go(1)
    } else show('')
  }
  function finish(v: ReturnType<typeof empty>) {
    // O progresso da trilha pertence à atividade. As estrelas são do treino livre.
    if (tarefa?.phrase) return show('finish')
    const record = {
      hits: v.hits,
      errors: v.errors,
      elapsed: v.elapsed,
      chars: v.pos,
      counts: v.counts,
    }
    const { dados, salvo } = registrar(storage, missions, history, `${mission}-${round}`, record)
    save(dados)
    persistir(salvo)
    show('finish')
  }
  function press(key: string, physical = false) {
    if (!running) return
    if (key === 'Shift') {
      up(!shift)
      return
    }
    if (key === 'Caps') {
      lock(!caps)
      return
    }
    if (key === 'Apagar') {
      if (accent) mark('')
      else update({ ...s, bad: '', pos: s.bad ? s.pos : Math.max(0, s.pos - 1) })
      return
    }
    let c = physical ? key : virtualKey(key, shift, caps)
    if (!physical) up(false)
    if (marks[c]) {
      if (inicio) return
      mark(c)
      update({ ...s, bad: '' })
      return
    }
    if (accent && !c.normalize('NFD')[1]) c = (c + marks[accent]).normalize('NFC')
    mark('')
    const time = performance.now()
    const ok = (pequeno ? c.toLowerCase() : c) === expected
    const v = { ...s, counts: { ...s.counts }, start: s.start || time, bad: ok ? '' : c }
    const [h, e] = v.counts[expected] || [0, 0]
    v.counts[expected] = [h + Number(ok), e + Number(!ok)]
    if (ok) {
      v.hits++
      v.pos++
    } else v.errors++
    if (soundOn) sound(ok ? (v.pos === phrase.length ? 880 : 550) : 185)
    light(key.toLowerCase())
    clearTimeout(timer.current)
    timer.current = setTimeout(() => light(''), 140)
    if (v.pos === phrase.length) {
      v.elapsed += time - v.start
      v.start = 0
      finish(v)
    }
    tick(time)
    update(v)
  }
  function down(e: KeyboardEvent<HTMLElement>) {
    if (
      !running ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.nativeEvent.isComposing ||
      !(e.target instanceof HTMLElement) ||
      e.target.closest('input,textarea,select,[contenteditable=true]')
    )
      return
    if (e.key === 'Escape') {
      if (direta === 'aula' && e.currentTarget.closest('.kz-missao-na-aula[data-cheia]')) return
      e.preventDefault()
      show('pause')
      return
    }
    if (pequeno && ['Shift', 'CapsLock'].includes(e.key)) return
    if (e.key === 'Shift') {
      up(true)
      return
    }
    if (e.key === 'CapsLock') {
      lock(e.getModifierState('CapsLock'))
      return
    }
    if (e.key === ' ' && e.target.closest?.('button') && keyboardFocus.current) return
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) {
      keyboardFocus.current = true
      return
    }
    if (e.key === 'Dead') {
      e.preventDefault()
      if (inicio || e.repeat) return
      const map: Record<string, string> = {
        Quote: e.shiftKey ? '^' : '~',
        BracketLeft: e.shiftKey ? '`' : '´',
      }
      press(map[e.code] || (marks[target[0]] && target[0]) || '´', true)
      return
    }
    if (e.key !== 'Backspace' && e.key.length !== 1) return
    e.preventDefault()
    if (e.repeat) return
    if (!pequeno) lock(e.getModifierState('CapsLock'))
    if (e.target.closest('button')) foco.current?.focus({ preventScroll: true })
    press(e.key === 'Backspace' ? 'Apagar' : e.key, true)
  }
  const nav = !tarefa && (
    <nav aria-label="Digitação">
      {tabs.map(([title, Icon], i) => (
        <button
          type="button"
          key={title}
          aria-current={i === tab ? 'page' : undefined}
          onClick={() => go(i)}
        >
          <Icon />
          {title}
        </button>
      ))}
    </nav>
  )
  const restart = () => (s.pos || s.errors || accent ? show('restart') : begin(mission, round))
  function orientacao() {
    if (inicio) {
      if (s.bad) return tips ? 'Tente a tecla iluminada.' : 'Tente outra vez.'
      return tarefa?.pista ?? 'Toque na tecla igual'
    }
    if (target[0] === 'Apagar') return 'Apague o acento.'
    if (accent) return marks[target[0]] ? 'Troque o acento.' : 'Agora complete o acento.'
    if (!s.bad) return tarefa?.pista ?? (pequeno ? 'Digite o que aparece' : 'Digite a frase')
    if (s.bad.toLowerCase() === expected.toLowerCase())
      return expected === expected.toLowerCase()
        ? 'Use a letra minúscula.'
        : 'Use a letra maiúscula.'
    if (expected === ' ') return 'Use a barra de espaço.'
    if (expected === 'ç') return 'Procure o Ç perto do L.'
    if (expected.normalize('NFD')[1]) return 'Acento antes da letra.'
    if (target[0] === 'Shift') return shift ? 'Solte o Shift.' : 'Use o Shift.'
    return 'Tente outra vez.'
  }
  const hint =
    target[0] === 'Shift' && shift
      ? 'Solte o Shift'
      : target[0] === 'Shift'
        ? 'Use o Shift'
        : target[0] === ' '
          ? 'Use o polegar'
          : `Use o ${fingers[finger]} ${finger < 5 ? 'esquerdo' : 'direito'}`
  const result = modal === 'finish',
    end = round === 2 && !tarefa
  const Moldura = direta === 'aula' ? PraticaNaAula : direta ? PraticaDireta : Programa
  return (
    <Moldura
      {...janela}
      className="kz-digitacao"
      onTecla={down}
      onSoltarTecla={(e) => {
        if (e.key === 'Shift') up(false)
      }}
      titulo={
        <>
          <span className="kz-dt-title">Digitação</span>
          {nav}
        </>
      }
      onFechar={() => (s.pos || s.errors || accent ? show('close') : janela.onFechar?.())}
    >
      {nav && <div className="kz-dt-mobileNav">{nav}</div>}
      {tab === 0 ? (
        <div
          className="kz-dt-train"
          data-treino-da-aula={direta === 'aula' || undefined}
          ref={foco}
          tabIndex={-1}
        >
          <div className="kz-dt-top">
            <div className="kz-dt-mission">
              <Ladrilho icone={icones[lesson.icon]} cor={coresDaMissao[mission]} />
              <div>
                <h1>{tarefa?.titulo ?? lesson.name}</h1>
                <div className="kz-dt-sub">
                  {niveis[mission]}
                  <b>•</b>Rodada {round + 1} de 3
                </div>
              </div>
            </div>
            {!pequeno && <Stats acc={acc} ppm={ppm} />}
            <div className="kz-dt-settings">
              {pequeno && ouvir(inicio ? `Toque na tecla ${goal}.` : `Digite ${phrase}.`)}
              <button
                type="button"
                className="kz-dt-square"
                aria-label={soundOn ? 'Desligar som' : 'Ligar som'}
                title={soundOn ? 'Desligar som' : 'Ligar som'}
                onClick={() => {
                  if (!soundOn) sound(560)
                  volume(!soundOn)
                }}
              >
                {pequeno ? soundOn ? <Bell /> : <BellOff /> : soundOn ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                type="button"
                className="kz-dt-square"
                title={tarefa?.dica ? 'Pausar e rever a dica' : 'Pausar'}
                aria-label="Pausar"
                onClick={() => show('pause')}
              >
                <Pause />
              </button>
            </div>
          </div>
          <div className={`kz-dt-scene ${s.bad ? 'kz-dt-wrong' : ''}`}>
            {!simples && <HortaDoPc />}
            {!adulto && (
              <img
                className="kz-dt-zappy"
                alt="Zappy"
                src={s.bad ? thinking : result ? celebrate : s.pos ? speaking : happy}
              />
            )}
            <div className="kz-dt-prompt" aria-live="polite">
              {orientacao()}
            </div>
            <div
              className={`kz-dt-phrase ${phrase.length > 17 ? 'kz-dt-long' : ''}`}
              role="img"
              aria-label={phrase}
            >
              {Array.from(phrase.matchAll(/\S+ */g), (match) => {
                const word = match[0]
                const start = match.index
                return (
                  <span className="kz-dt-word" aria-hidden key={phrase.slice(0, start + 1)}>
                    {[...word].map((c, j) => {
                      const i = start + j
                      return (
                        <span
                          key={phrase.slice(0, i + 1)}
                          className={i === s.pos ? 'kz-dt-cursor' : i < s.pos ? 'kz-dt-typed' : ''}
                        >
                          {c === ' ' ? (i === s.pos ? '␣' : ' ') : inicio ? c.toUpperCase() : c}
                        </span>
                      )
                    })}
                  </span>
                )
              })}
            </div>
            <div
              className="kz-dt-progress"
              role="progressbar"
              aria-label="Progresso da frase"
              aria-valuemax={phrase.length}
              aria-valuenow={s.pos}
            >
              <div style={{ width: `${(100 * s.pos) / phrase.length}%` }} />
            </div>
            <Star className="kz-dt-goalstar" />
          </div>
          <TecladoDoPc
            reduzido={inicio}
            target={target}
            tips={tips}
            onPress={(k) => press(k)}
            shift={shift}
            caps={caps}
            accent={accent}
            flash={flash}
          />
          <div className="kz-dt-bottom">
            <button
              type="button"
              className="kz-dt-subbtn"
              onClick={restart}
              aria-label="Recomeçar"
              title="Recomeçar"
            >
              <RotateCcw />
              <span>Recomeçar</span>
            </button>
            <div className="kz-dt-coach">
              {tips ? (
                <>
                  <MaoDoPc active={finger} />
                  <div className="kz-dt-guide" aria-live="polite">
                    <kbd>{goal}</kbd>
                    <strong>{inicio ? 'Ache a tecla igual' : hint}</strong>
                  </div>
                  <MaoDoPc right active={finger} />
                </>
              ) : (
                <strong>Treino sem dicas</strong>
              )}
            </div>
            <button
              type="button"
              className="kz-dt-subbtn kz-dt-tips"
              aria-label="Dicas"
              aria-pressed={tips}
              onClick={() => guide(!tips)}
            >
              <Lightbulb />
              <span>Dicas</span>
              <i />
            </button>
          </div>
        </div>
      ) : tab === 1 ? (
        <div className="kz-dt-panel">
          <h1>Missões de digitação</h1>
          <p>Escolha uma missão. Cada rodada completa vale uma estrela.</p>
          <div className="kz-dt-choices">
            {missions.map((m, i) => (
              <button
                type="button"
                key={m.name}
                onClick={() => {
                  const r = m.lines.findIndex((_, j) => !history[`${i}-${j}`])
                  if (i === mission && (s.pos || s.errors || accent)) go(0)
                  else begin(i, Math.max(0, r))
                }}
              >
                <Ladrilho icone={icones[m.icon]} cor={coresDaMissao[i]} />
                <div>
                  <small>{niveis[i]}</small>
                  <h2>{m.name}</h2>
                  <span className="kz-dt-skill">{m.skill}</span>
                </div>
                <Stars n={passed(i)} />
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Progress
          persistente={persistente}
          missions={missions}
          pequeno={pequeno}
          imagem={adulto ? undefined : total ? celebrate : happy}
          history={history}
          total={total}
          passed={passed}
          onGo={() => go(0)}
        />
      )}
      {modal && (
        <dialog
          tabIndex={-1}
          ref={dialog}
          aria-labelledby={tituloDialogo}
          onCancel={(e) => {
            e.preventDefault()
            dismiss()
          }}
        >
          {!adulto && (
            <img src={result ? celebrate : modal === 'pause' ? happy : thinking} alt="Zappy" />
          )}
          <h2 id={tituloDialogo}>
            {result
              ? end
                ? 'Missão cumprida!'
                : 'Rodada completa!'
              : modal === 'pause'
                ? 'Treino em pausa'
                : modal === 'close'
                  ? direta
                    ? 'Voltar à atividade?'
                    : 'Fechar o programa?'
                  : 'Recomeçar a rodada?'}
          </h2>
          {result ? (
            <>
              {!tarefa?.phrase && <Stars n={passed(mission)} />}
              <p>
                {end
                  ? lesson.name
                  : tarefa?.phrase && !pequeno
                    ? `Você digitou “${phrase}”.`
                    : 'Você conseguiu!'}
              </p>
              {!pequeno && <Stats acc={acc} ppm={ppm} />}
            </>
          ) : (
            <p>
              {modal === 'pause'
                ? (tarefa?.dica ?? 'A frase fica aqui esperando por você.')
                : modal === 'close'
                  ? direta
                    ? 'Ao voltar, você perde o que digitou nesta rodada.'
                    : 'Ao fechar, você perde o que digitou nesta rodada.'
                  : 'Você vai voltar ao começo desta frase.'}
            </p>
          )}
          <div className="kz-dt-actions">
            {result ? (
              <>
                <Botao papel="outro" icone={RotateCcw} onClick={() => begin(mission, round)}>
                  Repetir
                </Botao>
                <Botao
                  papel={tarefa || end ? 'terminar' : 'seguir'}
                  onClick={() => (tarefa || end ? dismiss() : begin(mission, round + 1))}
                >
                  {direta === 'aula'
                    ? 'Concluir rodada'
                    : tarefa
                      ? 'Voltar à atividade'
                      : end
                        ? 'Ver missões'
                        : 'Próxima rodada'}
                </Botao>
              </>
            ) : modal === 'pause' ? (
              <Botao papel="seguir" onClick={dismiss}>
                Continuar
              </Botao>
            ) : (
              <>
                <Botao papel="outro" onClick={dismiss}>
                  Cancelar
                </Botao>
                <Botao
                  papel={modal === 'close' ? 'tirar' : 'denovo'}
                  onClick={() => {
                    if (modal === 'close') janela.onFechar?.()
                    begin(mission, round)
                  }}
                >
                  {modal === 'close' ? (direta ? 'Voltar' : 'Fechar') : 'Recomeçar'}
                </Botao>
              </>
            )}
          </div>
        </dialog>
      )}
    </Moldura>
  )
}
function Progress({
  persistente,
  history,
  total,
  passed,
  onGo,
  missions,
  pequeno,
  imagem,
}: {
  persistente: boolean
  history: Historico
  total: number
  passed: (i: number) => number
  onGo: () => void
  missions: readonly Missao[]
  pequeno: boolean
  imagem?: string
}) {
  let hits = 0,
    errors = 0,
    elapsed = 0,
    chars = 0
  const practice = new Set<string>()
  for (const h of Object.values(history)) {
    hits += h.hits
    errors += h.errors
    elapsed += h.elapsed
    chars += h.chars
    Object.entries(h.counts).forEach(([c, [, e]]) => {
      if (e) practice.add(c === ' ' ? 'Espaço' : c)
    })
  }
  return (
    <div className="kz-dt-panel">
      <h1>Minha evolução</h1>
      <p>
        {persistente
          ? 'Último resultado de cada rodada neste navegador.'
          : 'A evolução fica disponível só enquanto o programa estiver aberto.'}
      </p>
      <div className="kz-dt-summary">
        {imagem && <img src={imagem} alt="Zappy" />}
        <div>
          <h2>{total} de 12 estrelas</h2>
          {!pequeno && (
            <Stats
              acc={hits ? Math.round((100 * hits) / (hits + errors)) : null}
              ppm={ritmo(chars, elapsed)}
            />
          )}
        </div>
      </div>
      <div className="kz-dt-results">
        {missions.map((m, i) => (
          <div key={m.name}>
            <Ladrilho cor={coresDaMissao[i]} icone={icones[m.icon]} />
            {m.name}
            <Stars n={passed(i)} />
          </div>
        ))}
      </div>
      <p>
        {practice.size
          ? `Pratique também ${[...practice].join(' · ')}`
          : total
            ? 'Você acertou as frases de primeira!'
            : 'Complete uma rodada para ganhar sua primeira estrela.'}
      </p>
      <Botao papel="seguir" onClick={onGo}>
        Voltar ao treino
      </Botao>
    </div>
  )
}
