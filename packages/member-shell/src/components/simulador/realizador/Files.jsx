import {
  ArrowDownAZ,
  Check,
  ChevronRight,
  ClipboardPaste,
  Clock3,
  Copy,
  EllipsisVertical,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  PackageCheck,
  Pencil,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Share2,
  Star,
  Table2,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { importarCSV } from '../pessoal/contas'
import Delivery from './Delivery'
import { sheet } from './data'
import { Title } from './main'
import { apps, B, escapar, icons, Menu, Modal, pickFile, stamp, Tile, usePC } from './ui'

function Preview({ f }) {
  const d = f.data
  if (f.type > 4)
    return (
      <div className="kz-suite-preview">
        <Tile type={f.type} />
        {apps[f.type]}
      </div>
    )
  if (f.type === 2)
    return (
      <div
        className="kz-suite-preview"
        style={{
          background: 'var(--kz-noite)',
          color: 'white',
          textAlign: 'center',
          paddingTop: 10,
        }}
      >
        {d[0].title}
        {d[0].image && <img alt="" src={d[0].image} />}
      </div>
    )
  if (f.type === 1)
    return (
      <div className="kz-suite-preview">
        <table>
          <tbody>
            {d[0].rows.slice(0, 6).map((row, y) => (
              <tr key={String(y + 1)}>
                {row.slice(0, 4).map((s, x) => (
                  <td key={String.fromCharCode(65 + x)}>{s}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  return (
    <div className="kz-suite-preview">
      <div className="kz-suite-previewDoc">
        <strong>{f.name}</strong>
        <p>{f.plain?.slice(0, 140)}</p>
        <div className="kz-suite-lines" />
      </div>
    </div>
  )
}
export default function Files() {
  const {
    files,
    mission,
    command,
    patch,
    open,
    create,
    ask,
    rename,
    duplicate,
    notify,
    pop,
    close,
    folder,
    dir,
    view,
    filter,
  } = usePC()
  const [q, search] = useState(''),
    [list, setList] = useState(false),
    [sort, order] = useState('Mais recentes'),
    [kind, limit] = useState(-1)
  const trash = filter === 'Lixeira',
    root = filter === 'Todos',
    folders = files.filter((f) => f.type === 3 && !f.trash)
  const clean = (t) =>
    t
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const visible = files
    .filter(
      (f) =>
        Boolean(f.trash) === trash &&
        (!root || q || f.parent === folder) &&
        (filter !== 'Favoritos' || f.star) &&
        (filter !== 'Recentes' || f.type !== 3) &&
        clean(f.name).includes(clean(q)) &&
        (kind < 0 || f.type === kind),
    )
    .sort((a, b) =>
      sort === 'Nome'
        ? a.name.localeCompare(b.name, 'pt-BR')
        : sort === 'Tipo'
          ? a.type - b.type
          : b.time - a.time,
    )
  const path = []
  let id = folder
  while (id && !path.some((p) => p.id === id)) {
    const f = folders.find((x) => x.id === id)
    if (!f) break
    path.unshift(f)
    id = f.parent
  }
  function go(filter = 'Todos', id = '') {
    dir(id)
    view(filter)
    search('')
    limit(-1)
  }
  function move(f) {
    const choices = [{ id: '', name: 'Meus arquivos' }, ...folders.filter((x) => x.id !== f.id)]
    const options = choices.filter((x) => {
      let p = x
      const seen = new Set()
      while (p && !seen.has(p.id)) {
        seen.add(p.id)
        if (p.id === f.id) return false
        p = folders.find((parent) => parent.id === p.parent)
      }
      return true
    })
    pop(
      <Modal title="Mover para" close={close}>
        {options.map((x) => (
          <B
            key={x.id}
            i={Folder}
            disabled={x.id === f.parent}
            onClick={() => {
              if (patch(f.id, { parent: x.id }) === false) return
              close()
              notify(`Movido para ${x.name}`)
            }}
          >
            {x.name}
            {x.id === f.parent && <Check size={15} />}
          </B>
        ))}
      </Modal>,
    )
  }
  function remove(f) {
    if (f.type === 3 && files.some((x) => !x.trash && x.parent === f.id))
      return notify('Mova os itens da pasta antes de enviá-la à Lixeira.')
    if (patch(f.id, { trash: true }) === false) return
    notify('Item movido para a Lixeira')
  }
  function restore(f) {
    if (
      patch(f.id, {
        trash: false,
        parent: folders.find((x) => x.id === f.parent) ? f.parent : '',
      }) === false
    )
      return
    notify('Item restaurado')
  }
  function star(f) {
    return (
      <B
        size={17}
        t={f.star ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        className={f.star ? 'kz-suite-gold' : ''}
        i={Star}
        onClick={() => patch(f.id, { star: !f.star })}
      />
    )
  }
  function item(f) {
    const options = [
      ['Abrir', () => open(f), FolderOpen],
      mission &&
        f.type !== 3 && [
          'Copiar',
          () => command.executar('copiar', f.id, 'Escolha a pasta de destino e toque em Colar.'),
          Copy,
        ],
      mission &&
        f.type !== 3 && [
          'Recortar',
          () => command.executar('recortar', f.id, 'Escolha a pasta de destino e toque em Colar.'),
          Scissors,
        ],
      mission &&
        f.parent === 'nuvem' &&
        f.type !== 3 && [
          'Compartilhar',
          () =>
            pop(
              <Modal title={'Compartilhar · ' + f.name} close={close}>
                <p>Quem pode acessar este arquivo da atividade?</p>
                {['Só eu', 'Leitura', 'Edição'].map((acesso) => (
                  <B
                    key={acesso}
                    active={f.detalhe === acesso}
                    onClick={() => {
                      if (command.executar('acesso:' + f.id, acesso, 'Acesso atualizado.')) close()
                    }}
                  >
                    {acesso}
                  </B>
                ))}
              </Modal>,
            ),
          Share2,
        ],
      ['Renomear', () => rename(f), Pencil],
      ['Mover para', () => move(f), FolderInput],
      !mission && f.type !== 3 && ['Duplicar', () => duplicate(f), Copy],
      ['-'],
      ['Mover para a Lixeira', () => remove(f), Trash2],
    ]
    return (
      <article
        className={`kz-suite-filecard ${f.type === 3 ? 'kz-suite-folderCard' : ''}`}
        key={f.id}
      >
        <button
          type="button"
          className="kz-suite-fileOpen"
          aria-label={`Abrir ${f.name}`}
          onClick={() => {
            search('')
            limit(-1)
            open(f)
          }}
          disabled={trash}
        >
          {!list && f.type !== 3 && <Preview f={f} />}
          <span className="kz-suite-row">
            {f.type === 3 ? (
              <Folder color="#d99110" fill="#ffcd54" size={30} />
            ) : (
              <Tile type={f.type} size={31} />
            )}
            <span>
              {f.name}
              {f.type !== 3 && !list && (
                <small>{mission ? (f.detalhe ?? apps[f.type]) : stamp(f.time)}</small>
              )}
            </span>
          </span>
        </button>
        {list && (
          <>
            <span className="kz-suite-optional">{f.type === 3 ? 'Pasta' : apps[f.type]}</span>
            {!mission && <small className="kz-suite-optional">{stamp(f.time)}</small>}
          </>
        )}
        {trash ? (
          <B i={RotateCcw} t="Restaurar" onClick={() => restore(f)}>
            Restaurar
          </B>
        ) : (
          <div className="kz-suite-row kz-suite-filetools">
            {!mission && star(f)}
            <Menu
              t={`Opções de ${f.name}`}
              i={EllipsisVertical}
              size={17}
              arrow={false}
              items={mission && f.id === 'nuvem' ? [options[0]] : options}
            />
          </div>
        )}
      </article>
    )
  }
  const addFolder = () =>
    ask(
      'Nova pasta',
      'Nome da pasta',
      '',
      (name) => {
        go('Todos', folder)
        create(3, null, name)
      },
      'Criar',
    )
  const newItems = [
    ['Nova pasta', addFolder, FolderPlus],
    ['-'],
    ...apps.slice(0, 3).map((name, i) => [name, () => create(i), icons[i]]),
    ['-'],
    [
      'Importar CSV',
      () => pickFile('.csv', (s, n) => create(1, [sheet(importarCSV(s))], n), notify),
      Table2,
    ],
    [
      'Importar TXT',
      () =>
        pickFile(
          '.txt',
          (s, n) =>
            create(
              0,
              s
                .split(/\r?\n/)
                .map((l) => `<p>${escapar(l)}</p>`)
                .join(''),
              n,
            ),
          notify,
        ),
      FileText,
    ],
  ]
  const locations = [
    ['Todos', mission ? 'Este PC' : 'Meus arquivos', FolderOpen],
    ['Recentes', 'Recentes', Clock3],
    ['Favoritos', 'Favoritos', Star],
    ['Lixeira', 'Lixeira', Trash2],
  ]
  return (
    <>
      <Title
        actions={
          <>
            <label className="kz-suite-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Buscar arquivos"
                aria-label="Buscar arquivos"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {mission && root && command.podeColar && (
              <B
                i={ClipboardPaste}
                onClick={() => command.executar('colar', folder || 'pc', 'Arquivo colado.')}
              >
                Colar
              </B>
            )}
            <Menu className="kz-suite-primary" i={Plus} items={mission ? [newItems[0]] : newItems}>
              Novo
            </Menu>
          </>
        }
      />
      <div className="kz-suite-files">
        <aside>
          {locations
            .filter(([k]) => !mission || k !== 'Favoritos')
            .map(([k, l, I]) => (
              <B key={k} i={I} active={filter === k} onClick={() => go(k)}>
                {l}
              </B>
            ))}
          <hr />
          {!mission && (
            <B i={PackageCheck} onClick={() => pop(<Delivery />)}>
              Entrega
            </B>
          )}
          <hr />
          {folders
            .filter((f) => !f.parent)
            .map((f) => (
              <B
                className="kz-suite-optional"
                key={f.id}
                i={Folder}
                active={folder === f.id}
                onClick={() => go('Todos', f.id)}
              >
                {f.name}
              </B>
            ))}
        </aside>
        <div className="kz-suite-directory">
          <div className="kz-suite-row kz-suite-location">
            {q ? (
              <h3>Resultados da busca</h3>
            ) : root ? (
              <>
                <B onClick={() => go()}>Meus arquivos</B>
                {path.map((f) => (
                  <div className="kz-suite-row" key={f.id}>
                    <ChevronRight size={15} />
                    <B onClick={() => go('Todos', f.id)}>{f.name}</B>
                  </div>
                ))}
              </>
            ) : (
              <h3>{filter}</h3>
            )}
            <div className="kz-suite-flex" />
            <Menu
              items={['Todos os tipos', ...apps.slice(0, 3), 'Pastas'].map((n, k) => [
                n,
                () => limit(k - 1),
                null,
                k - 1 === kind,
              ])}
            >
              {kind < 0 ? 'Tipo' : kind === 3 ? 'Pastas' : apps[kind]}
            </Menu>
            <Menu
              i={ArrowDownAZ}
              t="Ordenar"
              items={['Mais recentes', 'Nome', 'Tipo'].map((n) => [
                n,
                () => order(n),
                null,
                n === sort,
              ])}
            >
              <span className="kz-suite-optional">{sort}</span>
            </Menu>
            <B i={LayoutGrid} t="Grade" active={!list} onClick={() => setList(false)} />
            <B i={List} t="Lista" active={list} onClick={() => setList(true)} />
          </div>
          {!visible.length && (
            <div className="kz-suite-noFiles">
              <FolderOpen size={45} />
              <h3>
                {trash
                  ? 'Lixeira vazia'
                  : q || kind >= 0
                    ? 'Nenhum resultado'
                    : filter === 'Favoritos'
                      ? 'Marque uma estrela para guardar um favorito.'
                      : 'Esta pasta está vazia.'}
              </h3>
            </div>
          )}
          {list ? (
            <div className="kz-suite-fileList">{visible.map(item)}</div>
          ) : (
            ['Pastas', 'Arquivos'].map((l, k) => {
              const items = visible.filter((f) => (k ? f.type !== 3 : f.type === 3))
              return (
                items.length > 0 && (
                  <div key={l}>
                    <h3>{l}</h3>
                    <div className="kz-suite-fileGrid">{items.map(item)}</div>
                  </div>
                )
              )
            })
          )}
        </div>
      </div>
      <footer>
        <HardDrive size={17} />
        {visible.length} {visible.length === 1 ? 'item' : 'itens'}
        <div className="kz-suite-flex" />
        Meus arquivos
      </footer>
    </>
  )
}
