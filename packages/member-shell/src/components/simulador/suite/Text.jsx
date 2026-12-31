import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { TextSelection } from '@tiptap/pm/state'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowUpDown,
  Bold,
  BookOpen,
  ChartColumn,
  Code,
  FilePlus2,
  FileText,
  Focus,
  Highlighter,
  Italic,
  Link,
  List,
  ListOrdered,
  ListTree,
  MessageSquareText,
  Minus,
  Image as Picture,
  Plus,
  Printer,
  Redo2,
  RemoveFormatting,
  Search,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ChartPicker from './ChartPicker'
import { Title } from './main'
import { seguro } from './seguro'
import { B, download, escapar, Menu, Modal, pickFile, printable, Swatches, usePC, Zoom } from './ui'

const templates = {
  Currículo:
    '<h1>Seu nome</h1><p>Cidade · E-mail · Telefone</p><h2>Perfil profissional</h2><p>Descreva sua área de atuação e seus objetivos.</p><h2>Experiência</h2><p>Empresa — Cargo e período</p><h2>Formação</h2><p>Curso e instituição</p><h2>Competências</h2><p>Ferramentas e idiomas</p>',
  Proposta:
    '<h1>Proposta de projeto</h1><h2>Objetivo</h2><p>O que queremos alcançar?</p><h2>Plano de trabalho</h2><p>Etapas e responsáveis</p><h2>Orçamento</h2><p>Custos previstos</p>',
  Relatório:
    '<h1>Relatório</h1><p>Autoria e data</p><h2>Resumo</h2><p>Contexto e objetivo</p><h2>Resultados</h2><p>Dados e análise</p><h2>Conclusão</h2><p>Próximos passos</p><h2>Referências</h2><p>Fontes consultadas</p>',
}
const fonts = ['Nunito', 'Arial', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New']
export default function Text() {
  const { command, doc, patch, change, notify, ask, pop, close, create, focus, setFocus } = usePC()
  const [z, zoom] = useState(100),
    [outline, toggle] = useState(false),
    [size, resize] = useState(null),
    [line, spacing] = useState(1.6)
  const page = useRef()
  const e = useEditor({
    immediatelyRender: false,
    onTransaction: ({ transaction, editor }) => {
      if (
        command?.bold &&
        (transaction.docChanged || transaction.storedMarksSet) &&
        editor.isActive('bold') !== command.strong &&
        !transaction.docChanged
      )
        command.bold()
    },
    editorProps: {
      attributes: { 'aria-label': 'Meu texto', role: 'textbox', 'aria-multiline': 'true' },
      transformPastedHTML: seguro,
      handleDOMEvents: {
        // A seta pode recolher a seleção no navegador antes do evento
        // selectionchange. Enter precisa partir do cursor que está na tela.
        keydown(view, event) {
          if (event.key !== 'Enter' || event.isComposing || view.state.selection.empty) return false
          const cursor = view.dom.ownerDocument.getSelection()
          if (!cursor?.isCollapsed || !view.dom.contains(cursor.anchorNode)) return false
          const pos = view.posAtDOM(cursor.anchorNode, cursor.anchorOffset)
          if (pos >= 0 && pos <= view.state.doc.content.size) {
            view.dispatch(
              view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(pos))),
            )
          }
          return false
        },
      },
    },
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TextStyleKit,
      Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: true }),
      TableKit,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: seguro(doc.data),
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => change(editor.getHTML(), editor.getText({ blockSeparator: '\n' })),
  })
  useEffect(() => {
    if (e && doc.data !== e.getHTML())
      e.commands.setContent(seguro(doc.data), { emitUpdate: false })
  }, [doc.data, e])
  if (!e) return null
  const run =
    (cmd, ...args) =>
    () =>
      e
        .chain()
        .focus()
        [cmd](...args)
        .run()
  const style = e.getAttributes('textStyle'),
    font = style.fontFamily || 'Nunito',
    level = e.getAttributes('heading').level || 0,
    fs = Number.parseInt(style.fontSize, 10) || [17, 38, 25, 20][level] || 16
  const printHtml = () =>
    `<!doctype html><meta charset="utf-8"><title>${escapar(doc.name)}</title><style>body{max-width:760px;margin:4em auto;font:17px/${line} Arial;color:#0f1a33}img{max-width:100%;border-radius:10px}table{border-collapse:collapse}td,th{border:1px solid #aaa;padding:6px}h2{color:#5430bc}@media print{body{margin:0 auto}}</style><body>${seguro(e.getHTML())}</body>`
  const print = () => printable(printHtml()),
    downloads = [
      ['Imprimir ou salvar em PDF', print, Printer],
      ['Documento HTML', () => download(`${doc.name}.html`, printHtml(), 'text/html'), Code],
      ['Texto simples (.txt)', () => download(`${doc.name}.txt`, e.getText()), FileText],
    ]
  const image = () => pickFile('image/*', (src, alt) => run('setImage', { src, alt })(), notify)
  const link = () =>
    ask('Inserir link', 'Endereço', e.getAttributes('link').href || 'https://', (v) => {
      try {
        const u = new URL(v)
        if (!['https:', 'http:'].includes(u.protocol)) throw Error()
        if (e.state.selection.empty && !e.isActive('link'))
          e.chain()
            .focus()
            .insertContent([
              { type: 'text', text: v, marks: [{ type: 'link', attrs: { href: u.href } }] },
            ])
            .run()
        else e.chain().focus().extendMarkRange('link').setLink({ href: u.href }).run()
      } catch {
        notify('Informe um endereço válido com https://')
      }
    })
  const table = run('insertTable', { rows: 3, cols: 3, withHeaderRow: true })
  const edit = [
    ['Desfazer', run('undo'), Undo2],
    ['Refazer', run('redo'), Redo2],
    ['Selecionar tudo', run('selectAll')],
    [
      'Localizar',
      () =>
        ask(
          'Localizar',
          'Buscar no texto',
          '',
          (s) => {
            let p
            e.state.doc.descendants((n, pos) => {
              if (n.isText && p == null) {
                const i = n.text.toLowerCase().indexOf(s.toLowerCase())
                if (i >= 0) p = pos + i
              }
            })
            if (p != null)
              e.chain()
                .focus()
                .setTextSelection({ from: p, to: p + s.length })
                .scrollIntoView()
                .run()
            else notify('Texto não encontrado')
          },
          'Buscar',
        ),
      Search,
    ],
  ]
  const ins = [
    [
      'Gráfico da planilha',
      () => pop(<ChartPicker insert={(src, alt) => run('setImage', { src, alt })()} />),
      ChartColumn,
    ],
    [
      'Comentário privado',
      () => pop(<PrivateNote doc={doc} close={close} patch={patch} />),
      MessageSquareText,
    ],
    ['Imagem', image, Picture],
    ['Tabela', table, Table2],
    ['Link', link, Link],
    e.isActive('link') && ['Remover link', run('unsetLink')],
    ['Linha horizontal', run('setHorizontalRule'), Minus],
    ['Data de hoje', run('insertContent', new Date().toLocaleDateString('pt-BR'))],
    ['-'],
    ...Object.entries(templates).map(([k, v]) => [
      `Novo ${k.toLowerCase()}`,
      () => create(0, v, k),
      FilePlus2,
    ]),
  ]
  const fmt = [
    ['Negrito', 'bold', Bold],
    ['Itálico', 'italic', Italic],
    ['Sublinhado', 'underline', Underline],
    ['Tachado', 'strike', Strikethrough],
    ['Lista', 'bulletList', List],
    ['Lista numerada', 'orderedList', ListOrdered],
  ].map(([t, mark, i]) => [
    t,
    run(`toggle${mark.charAt(0).toUpperCase()}${mark.slice(1)}`),
    i,
    e.isActive(mark),
  ])
  const reset = () => e.chain().focus().unsetAllMarks().clearNodes().run()
  const align = ['left', 'center', 'right', 'justify'].map((a, i) => [
    ['Alinhar à esquerda', 'Centralizar', 'Alinhar à direita', 'Justificar'][i],
    run('setTextAlign', a),
    [AlignLeft, AlignCenter, AlignRight, AlignJustify][i],
    e.isActive({ textAlign: a }),
  ])
  const blocks = ['Texto normal', 'Título 1', 'Título 2', 'Título 3'].map((t, i) => [
    t,
    i ? run('setHeading', { level: i }) : run('setParagraph'),
    null,
    i === level,
  ])
  const view = [
    [
      'Comentário privado',
      () => pop(<PrivateNote doc={doc} close={close} patch={patch} />),
      MessageSquareText,
    ],
    ['Índice do documento', () => toggle(!outline), ListTree, outline],
    ['Modo foco', () => setFocus(!focus), Focus],
    ['Zoom original', () => zoom(100)],
  ]
  const setSize = (n) => run('setFontSize', `${Math.min(96, Math.max(8, +n || 16))}px`)()
  const count = e.getText().trim().split(/\s+/).filter(Boolean).length
  const headings = []
  e.state.doc.descendants((n, pos) => {
    if (n.type.name === 'heading') headings.push([n.textContent, pos])
  })
  function mark(k) {
    const [t, fn, I, active] = fmt[k]
    return (
      <B
        i={I}
        key={t}
        t={t}
        active={active}
        onClick={() => {
          if (k === 0 && command?.bold && !e.state.selection.empty) command.bold()
          fn()
        }}
      />
    )
  }
  return (
    <>
      <Title
        menus={[
          ['Editar', edit],
          ['Inserir', ins],
          ['Formatar', [...fmt, ...align, ['Limpar formatação', reset, RemoveFormatting]]],
          ['Exibir', view],
        ]}
        downloads={downloads}
      />
      <div
        role="toolbar"
        className="kz-suite-toolbar"
        onMouseDown={(ev) => {
          if (ev.target.tagName !== 'INPUT') ev.preventDefault()
        }}
      >
        <B i={Undo2} t="Desfazer" onClick={run('undo')} disabled={!e.can().undo()} />
        <B i={Redo2} t="Refazer" disabled={!e.can().redo()} onClick={run('redo')} />
        <B i={Printer} t="Imprimir" onClick={print} />
        <i className="kz-suite-sep" />
        <Menu className="kz-suite-field" items={blocks}>
          {blocks[level]?.[0] || 'Título'}
        </Menu>
        <Menu
          className="kz-suite-field kz-suite-font"
          items={fonts.map((f) => [f, run('setFontFamily', f), null, font === f])}
        >
          {font}
        </Menu>
        <div className="kz-suite-stepper">
          <B i={Minus} size={15} t="Diminuir fonte" onClick={() => setSize(fs - 1)} />
          <input
            aria-label="Tamanho da fonte"
            value={size ?? fs}
            onChange={(ev) => resize(ev.target.value)}
            onFocus={(ev) => ev.target.select()}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') ev.target.blur()
            }}
            onBlur={() => {
              if (size !== null) setSize(size)
              resize(null)
            }}
          />
          <B i={Plus} size={15} t="Aumentar fonte" onClick={() => setSize(fs + 1)} />
        </div>
        <i className="kz-suite-sep" />
        {[0, 1, 2, 3].map(mark)}
        <Menu
          t="Cor do texto"
          arrow={false}
          items={(done) => (
            <Swatches
              pick={(c) => {
                run('setColor', c)()
                done()
              }}
              clear={() => {
                run('unsetColor')()
                done()
              }}
            />
          )}
        >
          <span className="kz-suite-ink" style={{ borderColor: style.color || 'var(--kz-roxo)' }}>
            A
          </span>
        </Menu>
        <Menu
          t="Realce"
          arrow={false}
          items={(done) => (
            <Swatches
              pick={(c) => {
                run('setHighlight', { color: c })()
                done()
              }}
              clear={() => {
                run('unsetHighlight')()
                done()
              }}
            />
          )}
        >
          <Highlighter
            size={19}
            style={{
              borderBottom: `3px solid ${e.getAttributes('highlight').color || '#ffc02e'}`,
            }}
          />
        </Menu>
        <i className="kz-suite-sep" />
        <Menu i={align.find((x) => x[3])?.[2] || AlignLeft} t="Alinhamento" items={align} />
        <Menu
          i={ArrowUpDown}
          t="Espaçamento"
          items={[1, 1.15, 1.5, 1.6, 2].map((n) => [
            String(n).replace('.', ','),
            () => spacing(n),
            null,
            n === line,
          ])}
        />
        {[4, 5].map(mark)}
        <i className="kz-suite-sep" />
        <B i={Link} t="Inserir link" onClick={link} active={e.isActive('link')} />
        <B i={Picture} t="Inserir imagem" onClick={image} />
        <B i={Table2} t="Inserir tabela" onClick={table} />
        <B i={RemoveFormatting} t="Limpar formatação" onClick={reset} />
      </div>
      {e.isActive('table') && (
        <div role="toolbar" className="kz-suite-toolbar">
          {[
            ['Linha +', 'addRowAfter'],
            ['Coluna +', 'addColumnAfter'],
            ['Excluir linha', 'deleteRow'],
            ['Excluir coluna', 'deleteColumn'],
            ['Excluir tabela', 'deleteTable'],
          ].map(([s, a]) => (
            <B key={a} onClick={run(a)}>
              {s}
            </B>
          ))}
        </div>
      )}
      <div className="kz-suite-workarea">
        <B
          className="kz-suite-outlineBtn"
          i={ListTree}
          t="Índice do documento"
          active={outline}
          onClick={() => toggle(!outline)}
        />
        {outline && (
          <aside className="kz-suite-outline">
            <h3>Índice</h3>
            {headings.length
              ? headings.map(([h, p]) => (
                  <B
                    key={p}
                    onClick={() => {
                      e.chain()
                        .focus()
                        .setTextSelection(p + 1)
                        .run()
                      e.view.nodeDOM(p)?.scrollIntoView({ block: 'center' })
                      toggle(false)
                    }}
                  >
                    {h || 'Título'}
                  </B>
                ))
              : 'Use títulos no documento para criar o índice.'}
          </aside>
        )}
        <div className="kz-suite-paperScroll">
          <div
            className="kz-suite-paper"
            ref={page}
            style={{ zoom: z / 100, '--lineheight': line }}
          >
            <EditorContent editor={e} />
          </div>
        </div>
      </div>
      <footer>
        <BookOpen size={16} />
        <span>
          {count} {count === 1 ? 'palavra' : 'palavras'}
        </span>
        <i className="kz-suite-sep" />
        <span className="kz-suite-optional">{e.getText().length} caracteres</span>
        <div className="kz-suite-flex" />
        <Zoom z={z} set={zoom} />
        <i className="kz-suite-sep" />
        <B
          i={Focus}
          t={focus ? 'Sair do modo foco' : 'Modo foco'}
          active={focus}
          onClick={() => setFocus(!focus)}
        />
      </footer>
    </>
  )
}

function PrivateNote({ doc, close, patch }) {
  const [note, set] = useState(doc.note || '')
  return (
    <Modal close={close} title="Comentário privado">
      <p>Este comentário fica fora do documento e das exportações.</p>
      <label>
        Minhas anotações
        <textarea rows={6} value={note} onChange={(e) => set(e.target.value)} />
      </label>
      <B
        className="kz-suite-primary"
        onClick={() => {
          patch(doc.id, { note })
          close()
        }}
      >
        Salvar comentário
      </B>
    </Modal>
  )
}
