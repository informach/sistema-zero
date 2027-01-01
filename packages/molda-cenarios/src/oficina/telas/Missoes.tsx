import {
  catalogoMissoes,
  definirMissao,
  type MarcadorDeCenario,
  type Missao,
  missaoDe,
  type PontoAtivo,
  vinculos,
} from '@sistemazero/molda-cenarios-core/v2'
import { Flag, Plus, Undo2 } from 'lucide-react'
import { useState } from 'react'

const faixas = [
  'Faísca',
  'Explorador',
  'Construtor',
  'Inventor',
  'Arquiteto',
  'Visionário',
  'Realizador',
]
const nova = () => ({ texto: '', alvos: [] as string[], todos: false })
const botao = 'sz-tool-pill'

export function EditorMissao({
  marcador,
  marcas,
  pontos,
  oficial,
  bloqueado,
  salvar,
}: {
  marcador: MarcadorDeCenario
  marcas: MarcadorDeCenario[]
  pontos: PontoAtivo[]
  oficial: boolean
  bloqueado: boolean
  salvar: (m: MarcadorDeCenario) => boolean
}) {
  const atual = missaoDe(marcador)
  const [m, editar] = useState<Missao>(
    atual ?? {
      nome: marcador.nome,
      premio: '',
      etapas: [nova()],
      variantes: [],
      obrigatoria: false,
    },
  )
  const [chaves, identificar] = useState(() => m.etapas.map(() => crypto.randomUUID()))
  const [modo, escolher] = useState(''),
    [nome, digitar] = useState(''),
    [erro, avisar] = useState('')
  const v = m.variantes.find((a) => a.modo === modo)
  const versao = { etapas: m.etapas.map((e, i) => ({ ...e, ...v?.etapas[i] })) }
  const alvos = pontos.filter(
    (p) =>
      !['area', 'bloco', 'portao'].includes(p.tipo) &&
      !(
        p.tipo === 'sequencia' &&
        pontos.some((q) => q.tipo === 'sequencia' && p.grupo === q.grupo && p.ordem < q.ordem)
      ),
  )
  function guardar(apagar = false) {
    try {
      const alvo = definirMissao(marcador, apagar ? null : m)
      if (!apagar) catalogoMissoes(marcas.map((p) => (p.id === alvo.id ? alvo : p)))
      avisar(salvar(alvo) ? '' : 'Não consegui guardar a missão.')
    } catch (e) {
      avisar(
        e instanceof Error && e.name !== 'ZodError'
          ? e.message
          : 'Preencha o nome, a instrução e pelo menos um alvo em cada etapa.',
      )
    }
  }
  function mudar(i: number, d: Missao['variantes'][number]['etapas'][number]) {
    const copia = structuredClone(m)
    if (v) {
      const campos = copia.variantes.find((x) => x.modo === modo)!.etapas
      while (campos.length <= i) campos.push(null)
      campos[i] = d ? { ...campos[i], ...d } : null
    } else if (d) copia.etapas[i] = { ...copia.etapas[i]!, ...d }
    editar(copia)
  }
  function herdar(i: number, k: string) {
    const copia = structuredClone(m)
    const etapas = copia.variantes.find((x) => x.modo === modo)!.etapas
    const dados = etapas[i]
    if (!dados) return
    Reflect.deleteProperty(dados, k)
    if (!Object.keys(dados).length) etapas[i] = null
    editar(copia)
  }
  function adicionar(modos: string[]) {
    const novos = modos.filter((k) => k && !m.variantes.some((x) => x.modo === k))
    if (!novos.length || novos.length + m.variantes.length > 24) {
      avisar('Escolha um nome novo. Limite de 24 versões.')
      return
    }
    editar({ ...m, variantes: [...m.variantes, ...novos.map((k) => ({ modo: k, etapas: [] }))] })
    escolher(novos[0]!)
    digitar('')
    avisar('')
  }
  function organizar(i: number, subir: boolean) {
    const copia = structuredClone(m)
    function reordenar<T>(lista: T[]) {
      if (subir) {
        const removido = lista.splice(i, 1)
        if (removido.length) lista.splice(i - 1, 0, ...removido)
      } else lista.splice(i, 1)
    }
    const ids = [...chaves]
    reordenar(ids)
    identificar(ids)
    reordenar(copia.etapas)
    for (const a of copia.variantes) {
      while (a.etapas.length < m.etapas.length) a.etapas.push(null)
      reordenar(a.etapas)
    }
    editar(copia)
  }
  return (
    <details className="mcn-missoes">
      <summary>{atual ? `Editar missão · ${atual.nome}` : 'Criar missão'}</summary>
      <fieldset disabled={bloqueado} className="mcn-grupo">
        <label className="mcn-campo">
          Nome da missão
          <input
            className="sz-tool-input"
            value={m.nome}
            maxLength={80}
            onChange={(e) => editar({ ...m, nome: e.target.value })}
          />
        </label>
        <label className="mcn-campo">
          Conquista opcional
          <input
            className="sz-tool-input"
            value={m.premio}
            maxLength={80}
            onChange={(e) => editar({ ...m, premio: e.target.value })}
          />
        </label>
        <label className="mcn-campo">
          Versão
          <select
            className="sz-tool-select"
            value={modo}
            onChange={(e) => escolher(e.target.value)}
          >
            <option value="">Padrão</option>
            {m.variantes.map((a) => (
              <option key={a.modo}>{a.modo}</option>
            ))}
          </select>
        </label>
        <details>
          <summary>Modos e públicos</summary>
          <label className="mcn-campo">
            Novo modo
            <input
              className="sz-tool-input"
              maxLength={48}
              value={nome}
              placeholder="Com pistas"
              onChange={(e) => digitar(e.target.value)}
            />
          </label>
          <button type="button" className={botao} onClick={() => adicionar([nome.trim()])}>
            Adicionar modo
          </button>
          {oficial && (
            <button type="button" className={botao} onClick={() => adicionar(faixas)}>
              Incluir sete faixas
            </button>
          )}
          {v && (
            <button
              type="button"
              className={botao}
              onClick={() => {
                editar({
                  ...m,
                  obrigatoria: m.obrigatoria && m.variantes.length > 1,
                  variantes: m.variantes.filter((x) => x !== v),
                })
                escolher('')
              }}
            >
              Excluir versão
            </button>
          )}
          {m.variantes.length > 0 && (
            <label>
              <input
                type="checkbox"
                checked={m.obrigatoria}
                onChange={(e) => editar({ ...m, obrigatoria: e.target.checked })}
              />{' '}
              Exigir versão explícita no jogo
            </label>
          )}
        </details>
        {versao.etapas.map((etapa, i) => (
          <section className="mcn-grupo" key={chaves[i]}>
            <strong>
              Etapa {i + 1}
              {v && (v.etapas[i] ? ' · Própria' : ' · Herdada')}
            </strong>
            {v && (
              <label>
                <input
                  type="checkbox"
                  checked={!!etapa.omitir}
                  onChange={(e) => mudar(i, { omitir: e.target.checked })}
                />{' '}
                Pular nesta versão
              </label>
            )}
            {!etapa.omitir && (
              <>
                <label className="mcn-campo">
                  Instrução
                  <input
                    className="sz-tool-input"
                    maxLength={140}
                    value={etapa.texto}
                    onChange={(e) => mudar(i, { texto: e.target.value })}
                  />
                </label>
                <label className="mcn-campo">
                  Como concluir
                  <select
                    className="sz-tool-select"
                    value={etapa.todos ? 'todos' : 'um'}
                    onChange={(e) => mudar(i, { todos: e.target.value === 'todos' })}
                  >
                    <option value="um">Qualquer um dos alvos</option>
                    <option value="todos">Todos os alvos</option>
                  </select>
                </label>
                {!alvos.length && <p>Guarde um objetivo no cenário para vinculá-lo.</p>}
                {alvos.map((p) => (
                  <label key={p.id}>
                    <input
                      type="checkbox"
                      checked={etapa.alvos.includes(p.id)}
                      onChange={(e) =>
                        mudar(i, {
                          alvos: e.target.checked
                            ? [...etapa.alvos, p.id]
                            : etapa.alvos.filter((k) => k !== p.id),
                        })
                      }
                    />{' '}
                    {p.nome} · {p.tipo}
                  </label>
                ))}
                {etapa.alvos
                  .filter((k) => !alvos.some((p) => p.id === k))
                  .map((k) => (
                    <button
                      type="button"
                      key={k}
                      className={botao}
                      onClick={() => mudar(i, { alvos: etapa.alvos.filter((x) => x !== k) })}
                    >
                      Remover alvo ausente · {k}
                    </button>
                  ))}
              </>
            )}
            {v?.etapas[i] && (
              <div className="mcn-grupo">
                <small>Campos próprios · escolha o que volta a herdar</small>
                {Object.keys(v.etapas[i]!).map((k) => (
                  <button type="button" className={botao} key={k} onClick={() => herdar(i, k)}>
                    <Undo2 />
                    Herdar{' '}
                    {k === 'omitir'
                      ? 'presença'
                      : k === 'texto'
                        ? 'instrução'
                        : k === 'todos'
                          ? 'condição'
                          : 'alvos'}
                  </button>
                ))}
              </div>
            )}
            {v ? (
              <button type="button" className={botao} onClick={() => mudar(i, null)}>
                <Undo2 />
                Restaurar padrão
              </button>
            ) : (
              <>
                {i > 0 && (
                  <button type="button" className={botao} onClick={() => organizar(i, true)}>
                    Subir etapa
                  </button>
                )}
                {m.etapas.length > 1 && (
                  <button type="button" className={botao} onClick={() => organizar(i, false)}>
                    Excluir etapa em todas
                  </button>
                )}
              </>
            )}
          </section>
        ))}
        {!v && m.etapas.length < 32 && (
          <button
            type="button"
            className={botao}
            onClick={() => {
              identificar([...chaves, crypto.randomUUID()])
              editar({ ...m, etapas: [...m.etapas, nova()] })
            }}
          >
            <Plus />
            Adicionar etapa
          </button>
        )}
        {m.variantes.length > 0 && (
          <details>
            <summary>Comparar vínculos</summary>
            {alvos.map((p) => (
              <p key={p.id}>
                <strong>{p.nome}</strong>{' '}
                {vinculos(m, p.id)
                  .map((a) => `${a.modo || 'Padrão'} · ${a.passo}`)
                  .join(', ') || 'Sem vínculo'}
              </p>
            ))}
          </details>
        )}
        {erro && (
          <p role="alert" className="mcn-recusa">
            {erro}
          </p>
        )}
        <button
          type="button"
          className="sz-tool-pill sz-tool-pill--primary"
          onClick={() => guardar()}
        >
          <Flag />
          Guardar missão
        </button>
        {atual && (
          <button type="button" className={botao} onClick={() => guardar(true)}>
            Remover missão
          </button>
        )}
      </fieldset>
    </details>
  )
}

export function ListaMissoes({
  marcas,
  selecao,
  selecionar,
}: {
  marcas: MarcadorDeCenario[]
  selecao?: string
  selecionar: (id: string) => void
}) {
  return (
    <>
      {marcas.map((p) => {
        const m = missaoDe(p)
        if (!m) return null
        const links = selecao ? vinculos(m, selecao) : []
        return (
          <div key={p.id} className="mcn-grupo">
            <button type="button" className={botao} onClick={() => selecionar(p.id)}>
              <Flag />
              {m.nome} · {m.etapas.length}
            </button>
            {links.length > 0 && (
              <small>
                Usa a seleção em {links.map((a) => `${a.modo || 'Padrão'} · ${a.passo}`).join(', ')}
              </small>
            )}
          </div>
        )
      })}
    </>
  )
}
