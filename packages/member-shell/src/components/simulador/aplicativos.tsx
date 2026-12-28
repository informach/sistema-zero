import type { VirtualFile } from '@sistemazero/core/activity-games/simulador'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Cloud,
  Copy,
  Download,
  Eraser,
  File,
  FileImage,
  FileMusic,
  FileSpreadsheet,
  FileText,
  Folder,
  Headphones,
  Home,
  Link2,
  Plus,
  Presentation,
  Save,
  Scissors,
  Search,
  SearchCheck,
  Send,
  Star,
  Trash2,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { App, Tela } from './index'
import { useGrade } from './use-grade'

export function Arquivos({ trash, s, act, read, notice }: Tela & { trash: boolean }) {
  const [popup, menu] = useState(false)
  const [dir, go] = useState(trash ? 'lixo' : 'pc'),
    [ids, pick] = useState<string[]>([]),
    [name, type] = useState(''),
    [mode, modeSet] = useState(''),
    [show, view] = useState(''),
    [multi, choose] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const folder = s.files.find((f) => f.id === dir),
    list = s.files.filter((f) => f.folder === dir)
  const one = list.find((f) => f.id === ids[0]),
    loaded = list.find((f) => f.id === show)
  function change(k: string) {
    if (k === 'nuvem' && s.values.net === 'off') {
      notice('A nuvem precisa de internet.')
      return
    }
    menu(false)
    go(k)
    pick([])
    view('')
    modeSet('')
  }
  function enter(f?: VirtualFile) {
    if (!f) return
    if (trash) {
      act('restaurar', f.id, 'Arquivo restaurado.')
      pick([])
      return
    }
    if (f.kind === 'pasta') change(f.id)
    else if (act('abrir', f.id, `Você abriu ${f.name}`)) {
      view(f.id)
      read(f)
    }
  }
  function action(a: string) {
    menu(false)
    if (a !== 'colar' && a !== 'nova' && !one) {
      notice('Toque primeiro no arquivo.')
      return
    }
    if (a === 'colar') {
      if (act(a, dir, 'Colado nesta pasta.')) pick([])
    } else if (a === 'nova' || (a === 'renomear' && one)) {
      modeSet(a)
      requestAnimationFrame(() => input.current?.select())
      type(a === 'nova' ? '' : one!.name)
    } else if (one) {
      if (a === 'excluir') {
        if (act(a, ids.join(','), ids.length > 1 ? 'Arquivos na Lixeira.' : 'Enviado à Lixeira.'))
          pick([])
      } else
        act(
          a,
          ids.join(','),
          a === 'copiar'
            ? 'Cópia pronta. Abra o destino e cole.'
            : 'Abra o destino e cole para mover.',
        )
    }
  }
  if (
    !trash &&
    (((dir === 'nuvem' || folder?.folder === 'nuvem') && s.values.net === 'off') ||
      (!folder && dir !== 'pc' && dir !== 'nuvem'))
  )
    return (
      <div className="sv-note">
        <p>Esta pasta não está disponível agora. Procure a cópia no computador.</p>
        <button type="button" onClick={() => change('pc')}>
          <Home />
          Este PC
        </button>
      </div>
    )
  function confirm() {
    if (act(`${mode}:${mode === 'nova' ? dir : one?.id}`, name, 'Nome salvo.')) modeSet('')
  }
  return (
    <div
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          modeSet('')
          menu(false)
          return
        }
        if (trash || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
          return
        const a =
          ({ c: 'copiar', v: 'colar', x: 'recortar' } as Record<string, string>)[
            e.ctrlKey || e.metaKey ? e.key.toLowerCase() : ''
          ] ?? (e.key === 'Delete' ? 'excluir' : e.key === 'F2' ? 'renomear' : '')
        if (a) {
          e.preventDefault()
          action(a)
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        const id =
          e.target instanceof Element
            ? e.target.closest<HTMLElement>('[data-arquivo]')?.dataset.arquivo
            : undefined
        if (id) pick([id])
        menu(!trash)
      }}
    >
      {popup && (
        <div className="sv-row sv-note">
          {[
            ['copiar', 'Copiar · Ctrl+C'],
            ['recortar', 'Recortar · Ctrl+X'],
            ['colar', 'Colar · Ctrl+V'],
          ].map(([key, label]) => (
            <button type="button" key={key} onClick={() => action(key!)}>
              {label}
            </button>
          ))}
          <button type="button" onClick={() => menu(false)}>
            Fechar menu
          </button>
        </div>
      )}
      {!trash && (
        <>
          <div className="sv-row">
            <button type="button" onClick={() => change(folder?.folder ?? 'pc')}>
              <ArrowLeft />
              Voltar
            </button>
            <button type="button" aria-pressed={dir === 'pc'} onClick={() => change('pc')}>
              <Home />
              Este PC
            </button>
            <button type="button" aria-pressed={dir === 'nuvem'} onClick={() => change('nuvem')}>
              <Cloud />
              Nuvem
            </button>
            {folder && <strong>› {folder.name}</strong>}
          </div>
          <div className="sv-row">
            <button type="button" onClick={() => action('nova')}>
              <Plus />
              Pasta
            </button>
            <button type="button" disabled={!one} onClick={() => action('copiar')}>
              <Copy />
              Copiar
            </button>
            <button type="button" disabled={!one} onClick={() => action('recortar')}>
              <Scissors />
              Recortar
            </button>
            <button type="button" disabled={!s.clip.length} onClick={() => action('colar')}>
              <ClipboardPaste />
              Colar
            </button>
            <button
              type="button"
              disabled={!one || ids.length !== 1}
              onClick={() => action('renomear')}
            >
              Renomear
            </button>
            <button type="button" disabled={!one} onClick={() => action('excluir')}>
              <Trash2 />
              Excluir
            </button>
            <button
              type="button"
              aria-pressed={multi}
              onClick={() => {
                choose(!multi)
                pick([])
              }}
            >
              Vários
            </button>
          </div>
        </>
      )}
      {mode && (
        <div className="sv-row">
          <input
            ref={input}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                confirm()
              }
            }}
            aria-label="Nome"
            placeholder="Digite o nome"
            value={name}
            maxLength={48}
            onChange={(e) => type(e.target.value)}
          />
          <button type="button" onClick={confirm}>
            Confirmar
          </button>
          <button type="button" onClick={() => modeSet('')}>
            Cancelar
          </button>
        </div>
      )}
      {!!s.clip.length && !trash && (
        <div className="sv-clip">
          <ClipboardPaste /> {s.cut ? 'Mover' : 'Copiar'} ·{' '}
          {s.clip.map((id) => s.files.find((f) => f.id === id)?.name).join(', ')}
        </div>
      )}
      <div className="sv-row sv-files">
        {list.map((f) => (
          <button
            type="button"
            key={f.id}
            data-arquivo={f.id}
            aria-pressed={ids.includes(f.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                enter(f)
              }
            }}
            onDoubleClick={() => enter(f)}
            onClick={(e) => {
              view('')
              modeSet('')
              pick(
                multi || e.ctrlKey
                  ? ids.includes(f.id)
                    ? ids.filter((x) => x !== f.id)
                    : [...ids, f.id]
                  : [f.id],
              )
            }}
          >
            <FileIcon kind={f.kind} />
            {f.name}
          </button>
        ))}
        {!list.length &&
          (trash
            ? 'A Lixeira está vazia.'
            : s.clip.length
              ? 'Pasta vazia. Use Colar para trazer o arquivo.'
              : 'Esta pasta está vazia.')}
      </div>
      {one && ids.length === 1 && (
        <div className="sv-row">
          <button className="sv-open" type="button" onClick={() => enter(one)}>
            {trash ? 'Restaurar' : 'Abrir'} {one.name}
          </button>
          {!trash && one.folder === 'nuvem' && one.kind !== 'pasta' && (
            <label>
              Compartilhar{' '}
              <select
                value={s.values[`acesso:${one.id}`] ?? 'Só eu'}
                onChange={(e) => act(`acesso:${one.id}`, e.target.value)}
              >
                <option>Só eu</option>
                <option>Leitura</option>
                <option>Edição</option>
              </select>
            </label>
          )}
        </div>
      )}
      {loaded && (
        <div className="sv-note">
          {['imagem', 'projeto'].includes(loaded.kind) && /^[0-3]{64}$/.test(loaded.body) ? (
            <Pixels body={loaded.body} />
          ) : (
            loaded.body
          )}
        </div>
      )}
    </div>
  )
}
function FileIcon({ kind }: { kind: VirtualFile['kind'] }) {
  const I = {
    pasta: Folder,
    texto: FileText,
    imagem: FileImage,
    som: FileMusic,
    slides: Presentation,
    link: Link2,
    tabela: FileSpreadsheet,
    projeto: File,
  }[kind]
  return <I data-kind={kind} aria-hidden />
}
type Tab = { q: string; history: { id: string; q: string }[]; at: number }
const empty: Tab = { q: '', history: [{ id: '', q: '' }], at: 0 }
export function Navegador({ s, c, act }: Tela) {
  const [tabs, set] = useState<Tab[]>([
      { q: s.values.busca ?? '', at: 0, history: [{ id: '', q: s.values.busca ?? '' }] },
    ]),
    [i, select] = useState(0)
  const stars = s.seen.filter((k) => s.values[`fav:${k}`])
  const tab = tabs[i]!,
    v = s.values
  const page = c.pages.find((p) => p.id === tab.history[tab.at]?.id)
  function go(at: number) {
    const entry = tab.history[at]
    if (!entry) return
    if (entry.q !== v.busca && !act('busca', entry.q)) return
    update({ q: entry.q, at })
  }
  function update(t: Partial<Tab>) {
    set(tabs.map((a, n) => (n === i ? { ...a, ...t } : a)))
  }
  function navigate(id: string, q: string) {
    const url = q.trim().match(/^reserva\.local\/([a-z0-9-]+)$/i)
    if (url?.[1]) {
      if (!act('endereco', url[1])) return
      id = url[1]
    } else if (!act('busca', q)) return
    update({ history: [...tab.history.slice(0, tab.at + 1), { id, q }], at: tab.at + 1, q })
  }
  function visit(id: string) {
    if (act('pagina', id))
      update({
        history: [...tab.history.slice(0, tab.at + 1), { id, q: v.busca ?? '' }],
        at: tab.at + 1,
        q: v.busca ?? '',
      })
  }
  if (v.net === 'off') return <p>Sem internet. Abra Ajustes para conectar.</p>
  return (
    <div>
      <div className="sv-row">
        {tabs.map((a, n) => (
          <button
            type="button"
            key={String(n + 1)}
            aria-pressed={n === i}
            onClick={() => {
              if (a.history[a.at]?.q !== v.busca) act('busca', a.history[a.at]?.q ?? '')
              select(n)
            }}
          >
            Aba {n + 1}
          </button>
        ))}
        <button
          type="button"
          disabled={tabs.length >= 4}
          onClick={() => {
            set([...tabs, empty])
            select(tabs.length)
            act('busca', '')
          }}
        >
          <Plus />
          Aba
        </button>
        {tabs.length > 1 && (
          <button
            type="button"
            aria-label="Fechar aba"
            onClick={() => {
              const rest = tabs.filter((_, n) => n !== i)
              set(rest)
              select(0)
              act('busca', rest[0]!.history[rest[0]!.at]?.q ?? '')
            }}
          >
            ×
          </button>
        )}{' '}
        Busca simulada
      </div>
      <div className="sv-row">
        <button type="button" aria-label="Voltar" disabled={!tab.at} onClick={() => go(tab.at - 1)}>
          <ArrowLeft />
        </button>
        <button
          type="button"
          aria-label="Avançar"
          disabled={tab.at === tab.history.length - 1}
          onClick={() => go(tab.at + 1)}
        >
          <ArrowRight />
        </button>
        <input
          aria-label="Pesquisar"
          placeholder="O que você procura?"
          title="Palavras ou endereço reserva.local"
          value={tab.q}
          maxLength={80}
          onChange={(e) => update({ q: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              navigate('', tab.q)
            }
          }}
        />
        <button type="button" onClick={() => navigate('', tab.q)}>
          <Search />
          Buscar
        </button>
      </div>
      {page ? (
        <article>
          <small>reserva.local/{page.id}</small>
          <br />
          <strong>{page.title}</strong>
          <p>
            {page.author} · {page.date} {page.ad ? ' · Publicidade' : ''}
          </p>
          <p>{page.body}</p>
          <div className="sv-row">
            <button
              type="button"
              aria-pressed={v.citar?.split(',').includes(page.id) ?? false}
              onClick={() =>
                act(
                  'citar',
                  page.id,
                  v.citar?.split(',').includes(page.id)
                    ? 'Fonte retirada.'
                    : 'Fonte guardada. Use Voltar para continuar a pesquisa.',
                )
              }
            >
              <SearchCheck />
              Citar fonte
            </button>
            <button
              type="button"
              aria-pressed={stars.includes(page.id)}
              onClick={() => act('favorito', page.id)}
            >
              <Star />
              Favorito
            </button>
            <button type="button" onClick={() => act('baixar', page.id, 'Salvo em Este PC.')}>
              <Download />
              Baixar
            </button>
          </div>
        </article>
      ) : (
        <div>
          {s.results.map((id) => {
            const p = c.pages.find((x) => x.id === id)!
            return (
              <button type="button" key={id} className="sv-result" onClick={() => visit(id)}>
                <span>
                  <small>
                    {p.date} · {p.ad ? 'Anúncio' : 'Notícia'}
                  </small>
                  <br />
                  {p.title}
                </span>
              </button>
            )
          })}
          {!v.busca && (
            <p className="sv-note">Use uma ou duas palavras da missão. Procure o nome do lugar.</p>
          )}
          {v.busca && !s.results.length && 'Tente outra palavra do assunto.'}
        </div>
      )}
      {s.seen.length > 0 && (
        <details>
          <summary>Histórico e favoritos</summary>
          {s.seen.map((id) => (
            <button
              type="button"
              key={id}
              onClick={() =>
                update({ history: [...tab.history, { id, q: tab.q }], at: tab.history.length })
              }
            >
              {stars.includes(id) && <Star />}
              {c.pages.find((p) => p.id === id)?.title}
            </button>
          ))}
        </details>
      )}
      {c.pages
        .filter((p) => v.citar?.split(',').includes(p.id))
        .map((p) => (
          <div key={p.id} className="sv-note">
            ✓ {p.author} · {p.date} · {p.body}{' '}
            <button
              type="button"
              aria-label={`Retirar ${p.author}`}
              onClick={() => act('citar', p.id)}
            >
              Retirar
            </button>
          </div>
        ))}
    </div>
  )
}
function Pixels({ body, paint }: { body: string; paint?: (i: number) => void }) {
  const celula = useGrade(8)
  return (
    <div
      className="sv-pixels"
      role="group"
      aria-label={paint ? 'Desenho. Use as setas para escolher e Enter para pintar.' : 'Imagem'}
      onPointerMove={(e) => {
        if (!paint || !(e.buttons & 1)) return
        const cell = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>('[data-pixel]')
        if (cell && e.currentTarget.contains(cell)) paint(Number(cell.dataset.pixel))
      }}
    >
      {[...body].map((a, i) => (
        <button
          type="button"
          key={String(i + 1)}
          aria-label={`Ponto ${i + 1}`}
          {...celula(i)}
          aria-description={['Branco', 'Verde', 'Azul', 'Amarelo'][Number(a)]}
          disabled={!paint}
          data-pixel={i}
          onPointerDown={(e) => {
            if (e.button === 0) paint?.(i)
          }}
          onClick={(e) => {
            if (!e.detail) paint?.(i)
          }}
          style={{
            background: [
              'white',
              'var(--kz-verde,#148568)',
              'var(--kz-azul,#3363df)',
              'var(--kz-amarelo,#ffc42b)',
            ][Number(a)],
          }}
        />
      ))}
    </div>
  )
}
function Conta() {
  const [a, set] = useState(''),
    [op, oper] = useState(''),
    [b, second] = useState('')
  function press(k: string) {
    if (a === 'Erro' && /^[0-9]$/.test(k)) {
      set(k)
      oper('')
      second('')
      return
    }
    if (k === 'C') {
      set('')
      oper('')
      second('')
      return
    }
    if (/[0-9,]/.test(k)) {
      const t = op ? b : a
      if (t.length < 10 && !(k === ',' && t.includes(','))) (op ? second : set)(t + k)
      return
    }
    if (!op || !b) {
      if (k !== '=') oper(k)
      return
    }
    const x = Number(a.replace(',', '.')),
      y = Number(b.replace(',', '.'))
    const r = op === '+' ? x + y : op === '−' ? x - y : op === '×' ? x * y : x / y
    set(Number.isFinite(r) ? String(+r.toFixed(6)).replace('.', ',') : 'Erro')
    second('')
    oper(k === '=' ? '' : k)
  }
  return (
    <div className="sv-calc">
      <output>
        {a || 0} {op} {b}
      </output>
      {[...'789÷456×123−0,=+C'].map((k) => (
        <button type="button" key={k} onClick={() => press(k)}>
          {k}
        </button>
      ))}
    </div>
  )
}
export function Editor({ app, c, s, act, file, notice }: Tela & { app: App; file?: VirtualFile }) {
  const kind = app === 'Texto' ? 'texto' : app === 'Slides' ? 'slides' : 'projeto',
    f = app !== 'Mensagens' && file?.kind === kind ? file : undefined
  const body = s.values[`rascunho:${app}`] ?? f?.body ?? (app === 'Desenho' ? '0'.repeat(64) : '')
  const set = (value: string) => act(`rascunho:${app}`, value)
  const name = s.values[`nomeEditor:${app}`] ?? f?.name ?? ''
  const [color, ink] = useState('1'),
    [slide, next] = useState(-1),
    bold = (s.values.formato ?? s.values[`formato:${f?.name}`]) === 'forte',
    [dest, to] = useState(f?.folder ?? 'pc')
  const v = s.values
  if (app === 'Calculadora') return <Conta />
  if (app === 'Ajustes')
    return (
      <div className="sv-row">
        <div className="sv-summary">{v.net === 'off' ? <WifiOff /> : <Wifi />}Internet</div>
        {['on', 'off'].map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={(v.net ?? 'on') === k}
            onClick={() => act('net', k)}
          >
            {k === 'on' ? <Wifi /> : <WifiOff />}
            {k === 'on' ? 'Ligada' : 'Desligada'}
          </button>
        ))}{' '}
        <div className="sv-summary">
          <Volume2 />
          Saída de áudio
        </div>
        {['Fones', 'Caixas'].map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={(v.saida ?? 'Fones') === k}
            onClick={() => act('saida', k)}
          >
            {k === 'Fones' ? <Headphones /> : <Volume2 />}
            {k}
          </button>
        ))}
        <p className="sv-note">
          {v.saida === 'Caixas'
            ? 'O som se espalha pela sala.'
            : 'O som chega só a quem usa os fones.'}
        </p>
      </div>
    )
  if (app === 'Mensagens')
    return (
      <div>
        <div className="sv-summary">
          <Send />
          Para a equipe da reserva · Simulação
        </div>
        {c.files.some((x) => x.id === 'arte') && (
          <p>
            Registros da equipe · 1 e 4 foram visitas. O 2 foi um ensaio. O 3 repetiu a primeira
            visita. A turma desenhou a ilustração.
          </p>
        )}
        <textarea
          value={body}
          aria-label="Recado para a equipe"
          placeholder="Escreva só sobre a missão"
          maxLength={140}
          onChange={(e) => set(e.target.value)}
        />
        <div className="sv-row">
          <select
            aria-label="Anexar"
            value={v.anexo ?? ''}
            onChange={(e) => act('anexo', e.target.value)}
          >
            <option disabled value="">
              Anexar arquivo
            </option>
            {s.files
              .filter((x) => x.folder !== 'lixo' && x.kind !== 'pasta')
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
          <button type="button" onClick={() => act('enviar', body, 'Mensagem de treino enviada.')}>
            <Send />
            Enviar
          </button>
        </div>
        {v.enviado && (
          <div className="sv-note">
            <CheckCircle2 /> Recado enviado com {s.files.find((x) => x.id === v.enviadoId)?.name}
            <p>{v.enviado}</p>
          </div>
        )}
      </div>
    )
  const slides = body.split('~')
  function save(ext: string) {
    if (!name.trim()) {
      notice('Digite um nome para o arquivo antes de salvar.')
      return false
    }
    if (name.includes('|')) {
      notice('Escolha um nome sem a barra vertical.')
      return false
    }
    return act(
      `salvar:${dest}`,
      [ext, ext === 'imagem' ? `${name.slice(0, 40)}.png` : name, body].join('|'),
      'Salvo em Arquivos.',
    )
  }
  return (
    <div>
      {app === 'Desenho' ? (
        <div className="sv-art">
          <div>
            <div className="sv-row">
              {['Borracha', 'Verde', 'Azul', 'Amarelo'].map((k, i) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={String(i) === color}
                  onClick={() => ink(String(i))}
                >
                  {i === 0 ? <Eraser /> : <i className="sv-swatch" data-ink={i} />}
                  {k}
                </button>
              ))}
            </div>
            <div className="sv-row">
              <button
                type="button"
                onClick={() =>
                  set([...body].map((p, i) => (i >= 16 && i <= 47 ? color : p)).join(''))
                }
              >
                Faixa
              </button>
              <button
                type="button"
                onClick={() =>
                  set(
                    [...body]
                      .map((p, i) =>
                        [11, 12, 18, 21, 25, 30, 33, 38, 42, 45, 51, 52].includes(i) ? color : p,
                      )
                      .join(''),
                  )
                }
              >
                Círculo
              </button>
              <button type="button" onClick={() => set('0'.repeat(64))}>
                Limpar
              </button>
            </div>
          </div>
          <Pixels
            body={body}
            paint={(i) => act('traco', i.toString(16).padStart(2, '0') + color)}
          />
        </div>
      ) : app === 'Slides' ? (
        <>
          {slide < 0 ? (
            [0, 1].map((i) => (
              <label className="sv-slide" key={i}>
                {' '}
                {i === 0 ? '1 · Assunto' : '2 · Sua ideia'}
                <input
                  aria-label={`Slide ${i + 1}`}
                  maxLength={100}
                  placeholder={`Slide ${i + 1}`}
                  value={slides[i] ?? ''}
                  onChange={(e) => {
                    slides[i] = e.target.value.replaceAll('~', '')
                    set(slides.join('~'))
                  }}
                />
              </label>
            ))
          ) : (
            <div className="sv-slide sv-show" key={slide}>
              <small>Tela {slide + 1} de 2</small>
              <h2>{slides[slide]}</h2>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              if (
                slide >= 0 ||
                (s.files.some(
                  (x) => x.kind === 'slides' && x.body === body && x.folder !== 'lixo',
                ) &&
                  act('apresentar', body))
              )
                next(slide === 1 ? -1 : slide + 1)
              else notice('Preencha as duas telas e salve antes de apresentar.')
            }}
          >
            {slide < 0 ? 'Apresentar após salvar' : slide ? 'Voltar' : 'Próximo'}
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            aria-pressed={bold}
            onClick={() => act('formato', bold ? 'normal' : 'forte')}
          >
            Negrito
          </button>
          <textarea
            style={{ fontWeight: bold ? 900 : 400 }}
            aria-label="Texto"
            value={body}
            maxLength={320}
            onChange={(e) => set(e.target.value)}
          />
        </>
      )}
      <div className="sv-row sv-save">
        <input
          maxLength={48}
          aria-label="Nome do arquivo"
          placeholder="Nome do arquivo"
          value={name}
          onChange={(e) => act('nome', `${app}|${e.target.value}`)}
        />
        <select aria-label="Salvar em" value={dest} onChange={(e) => to(e.target.value)}>
          <option value="pc">Este PC</option>
          <option value="nuvem">Nuvem</option>
          {s.files
            .filter((x) => x.kind === 'pasta' && x.folder === 'pc')
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
        <button type="button" onClick={() => save(kind)}>
          <Save />
          Salvar
        </button>
        {app === 'Desenho' && (
          <button type="button" onClick={() => save('imagem')}>
            Exportar imagem
          </button>
        )}
      </div>
    </div>
  )
}
