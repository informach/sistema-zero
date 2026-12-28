'use client'
import {
  type Command,
  executar,
  type Machine,
  reproduzir,
  type SimConfig,
  type VirtualFile,
} from '@sistemazero/core/activity-games/simulador'
import {
  ArrowRight,
  Brush,
  Calculator,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  Compass,
  FileText,
  Flag,
  FlaskConical,
  FolderOpen,
  Globe2,
  Landmark,
  LayoutGrid,
  Mail,
  Maximize,
  Minimize,
  Minus,
  Newspaper,
  Presentation,
  Settings,
  ShoppingBasket,
  Square,
  Table2,
  Trash2,
  Undo2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { Arquivos, Editor, Navegador } from './aplicativos'
import { Laboratorio } from './laboratorio'
import { orientar } from './trilha'

type Props = Pick<ExploradorGameProps<'simulador'>, 'config' | 'play' | 'disabled' | 'onPlay'>
export type App = SimConfig['apps'][number]
export type Tela = {
  c: SimConfig
  s: Machine
  act: (key: string, value: string | number, msg?: string) => boolean
  open: (app: App) => void
  read: (f: VirtualFile) => void
  notice: (text: string) => void
}
const icons = {
  Arquivos: FolderOpen,
  Navegador: Globe2,
  Texto: FileText,
  Desenho: Brush,
  Slides: Presentation,
  Planilha: Table2,
  Calculadora: Calculator,
  Mensagens: Mail,
  Ajustes: Settings,
  Lixeira: Trash2,
  Laboratório: FlaskConical,
  Mercado: ShoppingBasket,
  Banco: Landmark,
  Jornal: Newspaper,
  Investimentos: ChartNoAxesCombined,
}
function Icon({ app }: { app: App }) {
  const I = icons[app]
  return <I aria-hidden />
}
function Relogio() {
  const [now, set] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => set(new Date()), 30000)
    return () => clearInterval(id)
  }, [])
  return (
    <button type="button" title="Atualizar hora" onClick={() => set(new Date())}>
      {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
    </button>
  )
}
function Janela({
  app,
  focus,
  hide,
  close,
  children,
}: {
  app: App
  focus: () => void
  hide: () => void
  close: () => void
  children: ReactNode
}) {
  const [max, set] = useState(false)
  const [pos, move] = useState({ x: 0, y: 0 })
  return (
    <section
      className="sv-window"
      data-max={max}
      aria-label={app}
      onPointerDown={focus}
      onFocus={focus}
      style={{
        left: max ? 0 : `min(${pos.x}px, max(0px, 100% - 300px))`,
        top: max ? 0 : `min(${pos.y}px, max(0px, 100% - 215px))`,
      }}
    >
      <header
        onPointerDown={(e) => {
          if (e.target instanceof Element && !e.target.closest('button'))
            e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const h = e.currentTarget,
            w = h.parentElement,
            b = w?.parentElement
          if (!w || !b || max || !h.hasPointerCapture(e.pointerId)) return
          move((p) => ({
            x: Math.max(0, Math.min(b.clientWidth - w.offsetWidth, p.x + e.movementX)),
            y: Math.max(0, Math.min(b.clientHeight - w.offsetHeight, p.y + e.movementY)),
          }))
        }}
      >
        <Icon app={app} />
        <strong>{app}</strong>
        <button type="button" aria-label="Minimizar" onClick={hide}>
          <Minus />
        </button>
        <button
          type="button"
          aria-label={max ? 'Restaurar janela' : 'Maximizar'}
          onClick={() => set(!max)}
        >
          <Square />
        </button>
        <button type="button" aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </header>
      <div className="sv-content">{children}</div>
    </section>
  )
}
export default function MesaVirtual({ config: c, play, disabled, onPlay }: Props) {
  const [active, set] = useState<App[]>([])
  const [running, run] = useState<App[]>([])
  const [menu, start] = useState(false),
    [big, expand] = useState(false),
    [help, guide] = useState(false)
  const [file, edit] = useState<VirtualFile>()
  const questions = useRef<HTMLFieldSetElement>(null)
  const [msg, notice] = useState('')
  const s = useMemo(() => reproduzir(c, play.steps), [c, play.steps])
  function change(steps: Command[]) {
    const next = { ...play, steps }
    if (steps.length > 240 || JSON.stringify(next).length > 7300) {
      notice('Sem espaço. Desfaça uma ação ou reinicie a tentativa.')
      return false
    }
    onPlay(next)
    return true
  }
  function undo() {
    change(play.steps.slice(0, -1))
    notice('Última ação desfeita.')
  }
  if (!s)
    return (
      <button type="button" disabled={disabled} onClick={() => change([])}>
        Tentativa incompatível. Recomeçar
      </button>
    )
  const route = orientar(c, s)
  const next = route.app
  const jump = next && next !== active.at(-1)
  function open(app: App) {
    start(false)
    run((a) => (a.includes(app) ? a : [...a, app]))
    set((a) => [...a.filter((t) => t !== app), app])
    notice('')
  }
  function hide(app: App) {
    set((a) => a.filter((t) => t !== app))
  }
  const tela: Tela = {
    s,
    c,
    notice,
    open,
    read: (f) => {
      const app = (
        { texto: 'Texto', projeto: 'Desenho', slides: 'Slides', tabela: 'Planilha' } as Partial<
          Record<string, App>
        >
      )[f.kind]
      if (app && c.apps.includes(app)) {
        edit(f)
        open(app)
      }
    },
    act: (key, value, msg = '') => {
      if (disabled) return false
      if (key === 'canteiro' && c.model === 'geometria') {
        const i = Number(value)
        return change([
          ...play.steps,
          ['lado', String((i % 10) + 1)],
          ['altura', String(Math.floor(i / 10) + 1)],
        ])
      }
      const cmd: Command = [key, String(value)]
      if (
        key === 'traco' &&
        s.values['rascunho:Desenho']?.[Number.parseInt(cmd[1].slice(0, 2), 16)] === cmd[1][2]
      )
        return true
      const err = executar(c, structuredClone(s), cmd)
      if (err) {
        notice(err)
        return false
      }
      const steps = play.steps.slice()
      if (
        /^(rascunho:(?!Desenho)|nome$|campo:|cel:|pago$)/.test(key) &&
        steps.at(-1)?.[0] === key &&
        (key !== 'nome' || steps.at(-1)?.[1].split('|')[0] === cmd[1].split('|')[0])
      )
        steps.pop()
      if (key === 'traco' && steps.length >= 90) {
        let last = steps.length
        while (last > 0 && steps[last - 1]?.[0] === 'traco') last--
        if (steps.length - last > 60) {
          const cut = steps.length - 30
          const pic = reproduzir(c, steps.slice(0, cut))?.values['rascunho:Desenho']
          if (pic) steps.splice(last, cut - last, ['rascunho:Desenho', pic])
        }
      }
      if (!change([...steps, cmd])) return false
      notice(msg)
      return true
    },
  }
  const iconsList = c.apps.map((app, i) => (
    <button
      type="button"
      key={app}
      data-next={app === next}
      data-tone={i % 4}
      onClick={() => open(app)}
    >
      <Icon app={app} />
      {app}
    </button>
  ))
  return (
    <div
      className="sv"
      data-expanded={big}
      data-faixa={c.band}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (menu) start(false)
          else expand(false)
        }
        if (
          e.ctrlKey &&
          e.key === 'z' &&
          !disabled &&
          !e.defaultPrevented &&
          !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
        ) {
          e.preventDefault()
          undo()
        }
      }}
    >
      <div className="sv-row sv-guide">
        <strong>{c.goal}</strong>
        <button type="button" aria-label="Dica" aria-pressed={help} onClick={() => guide(!help)}>
          <CircleHelp />
        </button>
        <button type="button" aria-label={big ? 'Reduzir' : 'Ampliar'} onClick={() => expand(!big)}>
          {big ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="sv-compass">
        <span className="sv-sign" aria-hidden>
          {route.done === route.count && route.count > 0 ? <Flag /> : <Compass />}
        </span>
        <div className="sv-tip" role="status" aria-live="polite">
          <span>{route.tip}</span>
          {route.count > 1 && (
            <div
              className="sv-track"
              role="img"
              aria-label={`${route.done} de ${route.count} ações exploradas`}
            >
              {Array.from({ length: route.count }, (_, j) => (
                <i key={String(j + 1)} data-done={j < route.done} />
              ))}
            </div>
          )}
        </div>
        {next && jump && (
          <button type="button" aria-label={`Ir para ${next}`} onClick={() => open(next)}>
            <Icon app={next} />
            {next}
            <ArrowRight />
          </button>
        )}
        {!next && route.pending > 0 && (
          <button
            type="button"
            onClick={() => {
              const field = questions.current?.querySelector<HTMLElement>(
                '[data-pending="true"] button',
              )
              field?.focus({ preventScroll: true })
              field?.scrollIntoView({ block: 'center' })
            }}
          >
            Responder
            <ChevronDown />
          </button>
        )}
        {!next && !route.pending && big && (
          <button type="button" onClick={() => expand(false)}>
            Voltar à atividade
          </button>
        )}
      </div>
      <div role="status" className="sv-feedback">
        {msg}
      </div>
      {help && (
        <p className="sv-note">
          Abra um aplicativo pelo ícone. {c.help} Use a seta curva para desfazer.
        </p>
      )}
      <div className="sv-ground">
        <svg
          className="sv-land"
          aria-hidden
          viewBox="0 0 800 400"
          preserveAspectRatio="xMidYMax slice"
        >
          <circle cx="595" cy="134" r="69" fill="var(--kz-amarelo,#ffcb46)" />
          <path
            fill="white"
            d="M345 110a21 21 0 0142-4 31 31 0 0159 4q30 0 32 18H314q5-18 31-18M670 155q4-19 29-19a22 22 0 0144 0q23 0 31 19"
          />
          <path
            fill="currentColor"
            opacity=".4"
            d="M0 277 250 165 390 278 532 148 713 286 800 200V400H0Z"
          />
          <path
            d="M182 204l68-39 54 44-39-14-16 10-13-14zm309-17 41-39 65 49-51-19-11 10-13-13z"
            fill="white"
            opacity=".85"
          />
          <path d="M484 253Q619 180 800 238V335H456Z" fill="var(--kz-verde,#24b38d)" opacity=".5" />
          <path fill="var(--kz-verde,#24b38d)" d="M0 219Q271 152 500 295T800 229V400H0Z" />
          <path fill="currentColor" d="M0 360Q180 310 450 292T800 242V400H0Z" />
          <path
            fill="white"
            opacity=".5"
            d="M550 286Q435 323 546 337T682 400H450Q610 375 480 354T550 286"
          />
          <g fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".7">
            <path d="M161 325h57m34 20h68m-104 15h29m392-63h47m-53 68h78m-461-45h15" />
          </g>
          <g transform="translate(365 271)" className="sv-sail">
            <path fill="var(--sz-ink,#153451)" d="M0 35h74L62 47H14Z" />
            <path stroke="var(--sz-ink,#153451)" strokeWidth="3" d="M39 35V-18" />
            <path fill="white" d="M35-14V31H2Z" />
            <path fill="var(--kz-amarelo,#ffcb46)" d="M43 2V31H69Z" />
            <path
              stroke="white"
              opacity=".7"
              strokeLinecap="round"
              strokeWidth="4"
              d="M5 53H73M30 61h22"
            />
          </g>
          {[65, 100, 640, 710, 755].map((x, i) => (
            <path
              key={x}
              transform={`translate(${x} ${245 + i * 8})`}
              fill="var(--sz-ink,#133859)"
              opacity=".65"
              d="M0-82l-25 45h10L-35 0h30v18H5V0H35L15-37H25Z"
            />
          ))}
        </svg>
        <div className="sv-icons" inert={menu}>
          {iconsList}
        </div>
        {running.map((app) => (
          <div
            key={app}
            hidden={!active.includes(app)}
            className="sv-layer"
            style={{ zIndex: active.indexOf(app) + 1 }}
          >
            <Janela
              app={app}
              focus={() => {
                if (active.at(-1) !== app) open(app)
              }}
              hide={() => hide(app)}
              close={() => {
                hide(app)
                run((a) => a.filter((t) => t !== app))
              }}
            >
              <fieldset disabled={disabled}>
                {app === 'Arquivos' || app === 'Lixeira' ? (
                  <Arquivos {...tela} trash={app === 'Lixeira'} />
                ) : app === 'Navegador' ? (
                  <Navegador {...tela} />
                ) : ['Texto', 'Slides', 'Desenho', 'Mensagens', 'Ajustes', 'Calculadora'].includes(
                    app,
                  ) ? (
                  <Editor
                    {...tela}
                    app={app}
                    key={
                      file?.kind ===
                      (
                        { Texto: 'texto', Slides: 'slides', Desenho: 'projeto' } as Record<
                          string,
                          string
                        >
                      )[app]
                        ? file?.id
                        : app
                    }
                    file={file}
                  />
                ) : (
                  <Laboratorio {...tela} app={app} />
                )}
              </fieldset>
            </Janela>
          </div>
        ))}
        {menu && <div className="sv-menu">{iconsList}</div>}
      </div>
      <div className="sv-row sv-task">
        <button
          type="button"
          aria-label="Iniciar"
          aria-expanded={menu}
          onClick={() => start(!menu)}
        >
          <LayoutGrid />
        </button>
        {running.map((a) => (
          <button
            key={a}
            type="button"
            aria-label={a}
            aria-pressed={active.includes(a)}
            onClick={() => (active.at(-1) === a ? hide(a) : open(a))}
          >
            <Icon app={a} />
          </button>
        ))}
        <button
          type="button"
          disabled={!play.steps.length || disabled}
          onClick={undo}
          aria-label="Desfazer"
          title="Desfazer a última ação"
        >
          <Undo2 />
        </button>
        <span
          style={{ marginLeft: 'auto' }}
          aria-label={s.values.net === 'off' ? 'Sem internet' : 'Conectado'}
          role="img"
        >
          {s.values.net === 'off' ? <WifiOff /> : <Wifi />}
        </span>
        <Relogio />
      </div>

      {!!c.fields.length && (
        <fieldset ref={questions} disabled={disabled} className="sv-fields">
          {c.fields.map((f) => (
            <div className="sv-row" data-pending={!s.values[`campo:${f.id}`]} key={f.id}>
              <strong>{f.label}</strong>
              {f.choices.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={s.values[`campo:${f.id}`] === a}
                  onClick={() => tela.act(`campo:${f.id}`, a)}
                >
                  {a}
                </button>
              ))}
            </div>
          ))}
        </fieldset>
      )}
    </div>
  )
}
