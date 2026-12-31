import {
  CircleHelp,
  CloudCheck,
  Copy,
  Download,
  Ellipsis,
  FilePlus2,
  FolderOpen,
  History,
  Minus,
  Pencil,
  Save,
  Square,
  Star,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Calc from './Calc'
import { blank } from './data'
import Files from './Files'
import Sheet from './Sheet'
import Slides from './Slides'
import { plainText } from './seguro'
import Text from './Text'
import { Ask, apps, B, Ctx, colors, Menu, Modal, stamp, Tile, uid, usePC } from './ui'

const views = [Text, Sheet, Slides, Files, Calc]
const tips = [
  [
    'Selecione o texto para mudar a fonte, o tamanho e as cores. Use Ctrl+B, Ctrl+I e Ctrl+U para destacar um trecho.',
    'Em Inserir, adicione uma imagem, um link ou uma tabela. Clique em uma célula para editar a tabela.',
    'Use o índice à esquerda da folha para navegar entre títulos.',
  ],
  [
    'Clique em uma célula e digite. Use Enter para descer e Tab para avançar. Para editar o valor atual, clique duas vezes.',
    'Experimente =SOMA(D2:D7), =MÉDIA(C2:C5) ou =SE(B2>1;10;5). Use a vírgula para decimais.',
    'Arraste para selecionar várias células. Use Gráfico para comparar os valores.',
  ],
  [
    'Clique no título ou no texto para editar. Escolha o tema, o layout e a imagem de cada slide.',
    'Arraste uma miniatura para mudar a ordem. Use as setas para navegar durante a apresentação e Esc para sair.',
  ],
  [
    'Abra uma pasta ou um documento com um clique. No menu de cada item, você pode renomear, mover e duplicar arquivos.',
    'Marque uma estrela para incluir nos favoritos. Restaure arquivos excluídos pela Lixeira.',
  ],
  [
    'Use o teclado ou os botões. Enter resolve a conta e Esc limpa o visor. Clique em uma conta no histórico para reutilizar o resultado.',
    'Use M+ para somar à memória e MR para recuperar o valor. Em Financeira, simule juros e parcelamentos.',
  ],
]
export function Title({ menus = [], actions, downloads }) {
  const {
    app,
    doc,
    rename,
    help,
    versions,
    full,
    maximize,
    show,
    create,
    openFiles,
    duplicate,
    patch,
    save,
    mission,
    end,
  } = usePC()
  const fileMenu = doc && [
    ['Salvar', save, Save],
    !mission && ['Novo arquivo', () => create(app), FilePlus2],
    openFiles && ['Abrir arquivo', openFiles, FolderOpen],
    ['Renomear', () => rename(doc), Pencil],
    !mission && ['Fazer uma cópia', () => duplicate(doc), Copy],
    !mission && [
      doc.star ? 'Remover dos favoritos' : 'Adicionar aos favoritos',
      () => patch(doc.id, { star: !doc.star }),
      Star,
    ],
    ['Versões', versions, History],
    ['-'],
    ...downloads,
  ]
  return (
    <div className="kz-suite-titlebar">
      <Tile type={app} size={doc ? 47 : 40} />
      <div className="kz-suite-titleblock">
        <div className="kz-suite-row kz-suite-docname">
          {doc ? (
            <>
              <button
                type="button"
                className="kz-suite-rename"
                aria-label="Renomear"
                title="Renomear"
                onClick={() => rename(doc)}
              >
                {doc.name}
                <Pencil size={15} />
              </button>
              <span className="kz-suite-save">
                <CloudCheck size={17} />
                {mission ? 'Atividade' : 'Automático'}
              </span>
            </>
          ) : (
            <h2>{apps[app]}</h2>
          )}
        </div>
        {doc && (
          <div className="kz-suite-menuline">
            {[['Arquivo', fileMenu], ...menus, ['Ajuda', [['Como usar', help, CircleHelp]]]].map(
              ([name, items]) => (
                <Menu key={name} items={items} arrow={false}>
                  {name}
                </Menu>
              ),
            )}
          </div>
        )}
      </div>
      <div className="kz-suite-flex" />
      {doc && (
        <B i={Save} t="Salvar" onClick={save}>
          <span className="kz-suite-optional">Salvar</span>
        </B>
      )}
      {actions}
      {doc && (
        <>
          <B
            i={History}
            t="Histórico de versões"
            className="kz-suite-optional"
            size={21}
            onClick={versions}
          />
          <Menu
            className={app === 2 ? 'kz-suite-optional' : 'kz-suite-primary'}
            items={downloads}
            t="Baixar"
            i={Download}
          >
            <span className="kz-suite-optional">Baixar</span>
          </Menu>
          <Menu
            className="kz-suite-mobile"
            i={Ellipsis}
            t="Opções do arquivo"
            items={fileMenu}
            arrow={false}
          />
        </>
      )}
      {!mission && (
        <>
          <i className="kz-suite-sep" />
          <B i={Minus} t="Minimizar" onClick={() => show(-1)} />
          <B
            i={full ? Copy : Square}
            className="kz-suite-optional"
            size={16}
            t={full ? 'Restaurar janela' : 'Maximizar'}
            onClick={maximize}
          />
          <B className="kz-suite-close" i={X} t="Fechar" onClick={end} />
        </>
      )}
    </div>
  )
}

export default function Aplicativos({
  app,
  files,
  doc,
  write,
  launch,
  end,
  minimize,
  maximize,
  full,
  active,
  profile,
  status,
  sync,
  mission = false,
  command = undefined,

  positions,
  controls = null,
}) {
  const [modal, pop] = useState(),
    [msg, say] = useState(''),
    [folder, dir] = useState(''),
    [filter, view] = useState('Todos'),
    [epoch, reset] = useState(0),
    [focus, setFocus] = useState(false)
  const timer = useRef(),
    root = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!active) pop(null)
  }, [active])
  useEffect(() => {
    if (!active) return
    function key(e) {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') setFocus(false)
      if (doc && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    const el = root.current.closest('.kz-programa') ?? root.current
    el.addEventListener('keydown', key)
    return () => el.removeEventListener('keydown', key)
  })
  function save() {
    if (mission) command.save()
    else version(doc)
  }
  function show(i) {
    if (i === -1) minimize()
    else launch(i)
  }
  function open(f) {
    if (f.type === 3) {
      dir(f.id)
      view('Todos')
    } else launch(f.type, f)
  }
  function patch(id, attrs) {
    const f = doc?.id === id ? doc : files.find((x) => x.id === id)
    if (f) return write({ ...f, ...attrs, time: Date.now() }, attrs)
  }
  function notify(s) {
    say(s)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 3000)
  }
  const close = () => pop(null),
    ask = (title, label, initial, onOK, ok, desc) =>
      pop(<Ask {...{ title, label, initial, onOK, ok, desc, close }} />)
  function create(
    type,
    data = blank[type](),
    name,
    parent = app === 3 ? folder : doc?.parent || '',
  ) {
    const f = {
      id: uid(),
      type,
      name:
        name ||
        ['Documento sem título', 'Planilha sem título', 'Apresentação sem título', 'Nova pasta'][
          type
        ],
      data,
      parent,
      time: Date.now(),
      versions: [],
    }
    if (type === 0) f.plain = plainText(f.data)
    if (type === 3 && write(f) === false) return
    if (type > 4) {
      launch(type, { ...f, copyOf: doc?.id })
      return
    }
    if (type !== 3) open(f)
    else {
      view('Todos')
      notify('Pasta criada')
    }
  }
  function duplicate(f) {
    if (f.type > 4) {
      launch(f.type, { ...f, copyOf: f.id })
      return
    }
    create(f.type, f.data, `${f.name} (cópia)`, f.parent)
    notify('Cópia criada')
  }
  function rename(f) {
    ask(
      'Renomear',
      f.type === 3 ? 'Nome da pasta' : 'Nome do arquivo',
      f.name,
      (v) => patch(f.id, { name: v }),
      'Salvar',
    )
  }
  function version(f) {
    patch(f.id, { versions: [{ data: f.data, time: Date.now() }, ...f.versions].slice(0, 12) })
    close()
    notify('Versão guardada')
  }
  function versions() {
    pop(
      <Modal title="Histórico de versões" close={close}>
        <p>
          Guarde um ponto de retorno para o seu trabalho. Guarde até 12 versões para poder voltar a
          elas.
        </p>
        <B className="kz-suite-primary" i={Save} onClick={() => version(doc)}>
          Guardar versão atual
        </B>
        {doc.versions.map((v, i) => (
          <div className="kz-suite-row kz-suite-version" key={v.time}>
            {stamp(v.time)} · v{doc.versions.length - i}
            <div className="kz-suite-flex" />
            <B
              i={Undo2}
              onClick={() => {
                patch(doc.id, {
                  data: v.data,
                  plain: doc.type === 0 ? plainText(v.data) : undefined,
                  versions: [{ time: Date.now(), data: doc.data }, ...doc.versions].slice(0, 12),
                })
                reset((n) => n + 1)
                close()
                notify('Versão restaurada')
              }}
            >
              Restaurar
            </B>
          </div>
        ))}
      </Modal>,
    )
  }
  function help() {
    pop(
      <Modal title={app < 0 ? 'Meu computador' : apps[app]} close={close}>
        {(tips[app] || ['Selecione um aplicativo na lateral ou abra um trabalho recente.']).map(
          (t) => (
            <p key={t}>{t}</p>
          ),
        )}
        <p>
          <strong>Faixa Realizador</strong> · {status}
          {doc ? ' Ctrl+S guarda uma versão.' : ''}
        </p>
      </Modal>,
    )
  }
  const openFiles =
    mission && !command.hasFiles
      ? null
      : () => {
          view('Todos')
          dir('')
          show(3)
        }
  const View = views[app],
    ctx = {
      positions,
      files,
      app,
      doc,
      patch,
      change: (data, plain) => patch(doc.id, { data, plain }),
      open,
      openFiles,
      show,
      create,
      duplicate,
      rename,
      help,
      versions,
      full,
      maximize,
      active,
      profile,
      save,
      mission,
      command,
      end,
      root,
      status,
      ask,
      pop,
      close,
      notify,
      folder,
      dir,
      filter,
      view,
      focus,
      setFocus,
    }

  return (
    <Ctx.Provider value={ctx}>
      <div
        ref={root}
        className={`kz-suite ${focus ? 'kz-suite-focus' : ''}`}
        style={{ '--a': colors[app] }}
      >
        <div className="kz-suite-window">
          {doc || app >= 3 ? (
            <View key={`${doc?.id || app}:${epoch}`} />
          ) : (
            <B i={FolderOpen} onClick={openFiles}>
              Meus arquivos
            </B>
          )}
          {controls}
          {!mission && app !== 4 && (
            <div className="kz-suite-sync">
              <span role="status">{status}</span>
              {app === 3 && (
                <B i={CloudCheck} onClick={sync}>
                  Sincronizar
                </B>
              )}
              <B i={CircleHelp} t="Como usar" onClick={help} />
            </div>
          )}
          {modal}
          {msg && (
            <div role="status" className="kz-suite-toast">
              {msg}
            </div>
          )}
        </div>
      </div>
    </Ctx.Provider>
  )
}
