import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  LayoutPanelLeft,
  Minus,
  Palette,
  Image as Picture,
  Play,
  Plus,
  Presentation,
  Printer,
  Redo2,
  StickyNote,
  Timer,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ChartPicker from './ChartPicker'
import { slide } from './data'
import { useHistory } from './hooks'
import { Title } from './main'
import { B, download, escapar, Menu, pickFile, printable, usePC } from './ui'

const themes = [
  ['Órbita', '#101d50', '#ffffff', '#90cfff'],
  ['Aurora', '#e8ddff', '#291a58', '#6d3bf5'],
  ['Floresta', '#093c36', '#ffffff', '#56edc4'],
  ['Solar', '#ffedc6', '#422500', '#ac4800'],
  ['Clássico', '#ffffff', '#0f1a33', '#1b5cf3'],
]
const layouts = ['Capa', 'Lado a lado', 'Destaque', 'Imagem inteira']
const css = `
.kz-suite-frame{width:100%;aspect-ratio:16/9;container-type:inline-size;flex:none;overflow:hidden;position:relative;text-align:left;box-shadow:0 2px 6px #0f1a331a}
.kz-suite-slide{position:absolute;inset:0;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;justify-content:center;padding:7%;isolation:isolate;overflow:hidden}
.kz-suite-slide img{position:absolute;z-index:-2;width:100%;height:100%;object-fit:cover;left:0;top:0}
.kz-suite-slide.kz-suite-s0.kz-suite-hasImg{color:var(--fg);justify-content:flex-start;padding-top:6%}
.kz-suite-slide.kz-suite-s0.kz-suite-hasImg img{height:64%;top:auto;bottom:0}
.kz-suite-slide.kz-suite-s0.kz-suite-hasImg:after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(var(--bg) 32%,transparent 60%)}
.kz-suite-slide.kz-suite-s1{padding-right:51%}
.kz-suite-slide.kz-suite-s1 img{width:46%;left:auto;right:0;object-position:63% center}
.kz-suite-slide img[src^="data:image/svg"]{object-fit:contain;background:white}.kz-suite-slide.kz-suite-s2,.kz-suite-slide.kz-suite-s3{text-align:center}
.kz-suite-slide.kz-suite-s2 .kz-suite-big{color:var(--accent);font-size:8cqw}
.kz-suite-slide.kz-suite-s3.kz-suite-hasImg{color:white}
.kz-suite-slide.kz-suite-s3.kz-suite-hasImg:after{content:'';position:absolute;inset:0;z-index:-1;background:#050d33a3}
.kz-suite-slide .kz-suite-inline{width:100%;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.27;position:relative;font-size:2.7cqw;font-weight:600}
.kz-suite-slide .kz-suite-big{font-weight:900;letter-spacing:-.04em;font-size:6cqw;line-height:1.08;margin-bottom:1.6cqw}
.kz-suite-slide .kz-suite-s0,.kz-suite-slide .kz-suite-s2{align-items:center}
.kz-suite-slide .kz-suite-inline:has(textarea){min-height:1.3em}
.kz-suite-inline textarea{position:absolute;inset:0;display:block;width:100%;height:100%;overflow:hidden;color:inherit;font:inherit;letter-spacing:inherit;background:none;resize:none;border:0;padding:0;text-align:inherit;outline-offset:3px}
.kz-suite-inline textarea::placeholder{color:inherit;opacity:.7}
.kz-suite-inline textarea:hover{outline:1px dashed currentColor}
.kz-suite-inline span:has(+textarea){visibility:hidden}
`
function Frame({ s, edit }) {
  const [, bg, fg, a] = themes[s.theme],
    pic = s.image
  return (
    <div className="kz-suite-frame">
      <div
        className={`kz-suite-slide kz-suite-s${s.layout}${pic ? ' kz-suite-hasImg' : ''}`}
        style={{
          '--bg': bg,
          '--fg': fg,
          '--accent': a,
          textAlign: s.center ? 'center' : undefined,
        }}
      >
        {pic && s.layout !== 2 && <img draggable={false} src={pic} alt="" />}
        {['title', 'body'].map((k, i) => (
          <div
            key={k}
            className={`kz-suite-inline ${!i ? 'kz-suite-big' : ''}`}
            style={{ fontSize: !i && s.size ? `${s.size}cqw` : undefined }}
          >
            <span>
              {s[k] || (!edit ? '' : i ? 'Adicione uma descrição' : 'Título do slide')}
              {s[k].endsWith('\n') ? ' ' : ''}
            </span>
            {edit && (
              <textarea
                value={s[k]}
                placeholder={i ? 'Adicione uma descrição' : 'Título do slide'}
                aria-label={i ? 'Descrição' : 'Título do slide'}
                onChange={(e) => edit({ [k]: e.target.value }, k)}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
function Player({ all, start, notes, exit }) {
  const [i, go] = useState(start),
    [t, sec] = useState(0)
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') exit()
      if (['ArrowRight', ' ', 'Enter'].includes(e.key)) go((v) => Math.min(all.length - 1, v + 1))
      if (e.key === 'ArrowLeft') go((v) => Math.max(0, v - 1))
    }
    window.addEventListener('keydown', key)
    const id = setInterval(() => sec((x) => x + 1), 1000)
    return () => {
      window.removeEventListener('keydown', key)
      clearInterval(id)
    }
  }, [all.length, exit])
  return (
    <div className="kz-suite-present">
      <button
        type="button"
        aria-label="Avançar slide"
        className="kz-suite-showFrame"
        onClick={() => i < all.length - 1 && go(i + 1)}
      >
        <Frame s={all[i]} />
      </button>
      {notes && (
        <div className="kz-suite-speaker">{all[i].notes || 'Este slide não tem notas.'}</div>
      )}
      <div className="kz-suite-controls kz-suite-row">
        <B i={ChevronLeft} t="Anterior" onClick={() => go(i - 1)} disabled={!i} />
        {i + 1} / {all.length}
        <B i={ChevronRight} t="Próximo" disabled={i === all.length - 1} onClick={() => go(i + 1)} />
        <Timer size={18} />
        {Math.floor(t / 60)}:{String(t % 60).padStart(2, '0')}
        <B i={X} onClick={() => exit(i)}>
          Encerrar
        </B>
      </div>
    </div>
  )
}
export default function Slides() {
  const { doc, notify, create, pop, positions, root, command, active } = usePC(),
    [all, update, undo, redo] = useHistory(),
    [n, go] = useState(positions.get(doc.id) || 0),
    [play, show] = useState(null),
    [notes, toggle] = useState(true),
    [panel, setPanel] = useState(globalThis.innerWidth > 920)
  const i = Math.min(n, all.length - 1),
    s = all[i],
    drag = useRef()
  useEffect(() => {
    positions.set(doc.id, i)
  }, [i, positions, doc.id])
  function edit(p, k) {
    update(
      all.map((x, y) => (i === y ? { ...x, ...p } : x)),
      k && i + k,
    )
  }
  function insert(copy = false) {
    const next = all.slice()
    next.splice(i + 1, 0, copy ? { ...s } : { ...slide(), theme: s.theme, layout: 2 })
    update(next)
    go(i + 1)
    setTimeout(
      () =>
        root.current
          ?.querySelector('.kz-suite-thumb.kz-suite-active')
          ?.scrollIntoView({ block: 'nearest' }),
      20,
    )
  }
  function remove() {
    if (all.length > 1) {
      update(all.filter((x, j) => j !== i))
      go(Math.min(i, all.length - 2))
    }
  }
  function move(a, b) {
    if (b >= all.length || b < 0 || a === b) return
    const next = all.slice()
    next.splice(b, 0, next.splice(a, 1)[0])
    go(b)
    update(next)
  }
  function upload() {
    pickFile(
      'image/*',
      (src) => edit({ image: src, layout: s.layout === 2 ? 1 : s.layout }),
      notify,
    )
  }
  const html = () =>
    `<!doctype html><meta charset="utf-8"><title>${escapar(doc.name)}</title><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#111}section{height:100dvh;display:grid;place-items:center;scroll-snap-align:start}html{scroll-snap-type:y mandatory}.kz-suite-frame{max-width:177.77vh}${css}@media print{@page{size:landscape;margin:0}body{background:white;print-color-adjust:exact}section{break-before:page}}</style>` +
    Array.from(root.current.querySelectorAll('.kz-suite-thumb .kz-suite-frame'))
      .map((el) => `<section>${el.outerHTML}</section>`)
      .join('')
  const downloads = [
    ['Apresentação HTML', () => download(`${doc.name}.html`, html(), 'text/html'), Download],
    ['Imprimir ou salvar em PDF', () => printable(html()), Printer],
  ]
  const change = [
    ['Novo slide', () => insert(), Plus],
    ['Duplicar slide', () => insert(true), Copy],
    ['Mover antes', i ? () => move(i, i - 1) : null, ArrowUp],
    ['Mover depois', i < all.length - 1 ? () => move(i, i + 1) : null, ArrowDown],
    ['Excluir slide', all.length > 1 ? remove : null, Trash2],
  ]
  return (
    <>
      <Title
        downloads={downloads}
        actions={
          <B
            className="kz-suite-primary"
            i={Play}
            t="Apresentar"
            onClick={() => {
              if (!command?.present || command.present()) show(0)
            }}
          >
            <span className="kz-suite-optional">Apresentar</span>
          </B>
        }
        menus={[
          ['Editar', [['Desfazer', undo], ['Refazer', redo], ...change]],
          [
            'Inserir',
            [
              ['Imagem', upload, Picture],
              [
                'Gráfico da planilha',
                () => pop(<ChartPicker insert={(src) => edit({ image: src, layout: 1 })} />),
                ChartColumn,
              ],
              ['Novo slide', () => insert(), Plus],
              [
                'Modelo de projeto',
                () =>
                  create(
                    2,
                    ['Projeto', 'Objetivo', 'Plano de ação', 'Próximos passos'].map((t) =>
                      slide(t),
                    ),
                    'Projeto',
                  ),
                FileText,
              ],
            ],
          ],
          [
            'Exibir',
            [
              ['Apresentar daqui', () => show(1), Play],
              ['Ensaiar com notas', () => show(2), Timer],
              ['Notas', () => toggle(!notes), StickyNote],
              ['Temas', () => setPanel(!panel), Palette],
            ],
          ],
        ]}
      />
      <div className="kz-suite-toolbar">
        <B t="Desfazer" i={Undo2} disabled={!undo} onClick={undo} />
        <B t="Refazer" i={Redo2} disabled={!redo} onClick={redo} />
        <i className="kz-suite-sep" />
        <B i={Plus} onClick={() => insert()}>
          Novo slide
        </B>
        <B i={Copy} t="Duplicar slide" onClick={() => insert(true)} />
        <B t="Excluir slide" disabled={all.length === 1} i={Trash2} onClick={remove} />
        <i className="kz-suite-sep" />
        <Menu
          i={LayoutPanelLeft}
          items={layouts.map((l, j) => [l, () => edit({ layout: j }), null, j === s.layout])}
        >
          Layout
        </Menu>
        <B i={Palette} active={panel} onClick={() => setPanel(!panel)}>
          Tema
        </B>
        <B i={Picture} onClick={upload}>
          Imagem
        </B>
        <i className="kz-suite-sep" />
        <B
          i={Minus}
          t="Diminuir título"
          onClick={() => edit({ size: Math.max(2, (s.size || 6) - 0.5) })}
        />
        <Type size={18} />
        <B
          t="Aumentar título"
          i={Plus}
          onClick={() => edit({ size: Math.min(14, (s.size || 6) + 0.5) })}
        />
        <B
          i={AlignCenter}
          active={s.center}
          t="Centralizar título e descrição"
          onClick={() => edit({ center: !s.center })}
        />
        <i className="kz-suite-sep" />
        <B i={Timer} onClick={() => show(2)}>
          Ensaiar
        </B>
      </div>
      <div className="kz-suite-stage">
        <div className="kz-suite-thumbs">
          {all.map((sl, j) => (
            <button
              type="button"
              key={String(j + 1)}
              draggable
              onDragStart={() => (drag.current = j)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => move(drag.current, j)}
              aria-label={`Slide ${j + 1}`}
              className={`kz-suite-thumb ${i === j ? 'kz-suite-active' : ''}`}
              onClick={() => go(j)}
            >
              {j + 1}
              <Frame s={sl} />
            </button>
          ))}
          <B i={Plus} onClick={() => insert()}>
            Novo slide
          </B>
        </div>
        <div className="kz-suite-slideMain">
          <div className="kz-suite-canvas">
            <Frame s={s} edit={edit} />
          </div>
          {notes && (
            <div className="kz-suite-notes">
              <div className="kz-suite-row">
                <StickyNote size={16} />
                Notas do apresentador
              </div>
              <textarea
                aria-label="Notas do apresentador"
                placeholder="Escreva o que você quer lembrar na hora de apresentar…"
                value={s.notes}
                onChange={(e) => edit({ notes: e.target.value }, 'notes')}
              />
            </div>
          )}
        </div>
        {panel && (
          <aside className="kz-suite-themes">
            <div className="kz-suite-row">
              <h3>Tema</h3>
              <div className="kz-suite-flex" />
              <B i={X} t="Fechar temas" onClick={() => setPanel(false)} />
            </div>
            {themes.map(([name, bg, fg, a], j) => (
              <B key={name} active={s.theme === j} onClick={() => edit({ theme: j })}>
                <span style={{ background: bg, color: fg, borderBottom: `5px solid ${a}` }}>
                  Aa
                </span>
                {name}
              </B>
            ))}
            <hr />
            <B onClick={() => update(all.map((v) => ({ ...v, theme: s.theme })))}>
              Aplicar a todos
            </B>
            {s.image && (
              <B i={Trash2} onClick={() => edit({ image: '' })}>
                Remover imagem
              </B>
            )}
          </aside>
        )}
      </div>
      <footer>
        <Presentation size={17} />
        Slide {i + 1} de {all.length}
        <B t="Slide anterior" i={ChevronLeft} disabled={!i} onClick={() => go(i - 1)} />
        <B
          t="Próximo slide"
          i={ChevronRight}
          disabled={i === all.length - 1}
          onClick={() => go(i + 1)}
        />
        <div className="kz-suite-flex" />
        <B i={StickyNote} active={notes} onClick={() => toggle(!notes)}>
          Notas
        </B>
      </footer>
      {active && play !== null && (
        <Player
          all={all}
          start={play ? i : 0}
          notes={play === 2}
          exit={(k) => {
            if (k != null) go(k)
            show(null)
          }}
        />
      )}
    </>
  )
}
