import {
  type DocumentoDeCenario,
  indiceDaOrganizacao,
  type ModeloDoCenario,
  missaoDe,
} from '@sistemazero/molda-cenarios-core/v2'
import type {
  ComandoDoTeste,
  ConfiguracaoDoTeste,
  EntradaDoTeste,
  EstadoDoTeste,
  ModoDoTeste,
} from '@sistemazero/molda-cenarios-motor'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Footprints,
  Pause,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react'
import { type JSX, useEffect, useState, useSyncExternalStore } from 'react'
import { Dialogo } from '../pecas'
import { MapaDeJogo } from './MapaDeJogo'

const MODOS = [
  ['terceira', 'Terceira pessoa'],
  ['primeira', 'Primeira pessoa'],
  ['voo', 'Voo livre'],
] as const
export function PrepararTeste({
  documento,
  ocupado,
  erro,
  iniciar,
  fechar,
  modeloDaBiblioteca,
  escolherNaBiblioteca,
}: {
  documento: DocumentoDeCenario
  ocupado: boolean
  erro: string | null
  iniciar(config: ConfiguracaoDoTeste): void
  fechar(): void
  modeloDaBiblioteca?: ModeloDoCenario | null
  escolherNaBiblioteca(): void
}): JSX.Element {
  const [modo, setModo] = useState<ModoDoTeste>('terceira'),
    [modeloId, setModeloId] = useState(modeloDaBiblioteca?.id ?? ''),
    [altura, setAltura] = useState(1.16),
    [nativa, setNativa] = useState(true),
    [giro, setGiro] = useState(0),
    [inicio, setInicio] = useState('principal')
  const indice = indiceDaOrganizacao(documento),
    inicios = documento.marcadores.filter(
      (m) => m.configuracao?.tipo === 'inicio' && !indice.flags.get(m.id)?.oculto,
    )
  const [versao, escolher] = useState(''),
    [progresso, retomar] = useState(''),
    [falha, avisar] = useState('')
  const missoes = documento.marcadores.flatMap((p) => {
    const m = missaoDe(p)
    return m && !indice.flags.get(p.id)?.oculto ? [m] : []
  })
  const modos = [...new Set(missoes.flatMap((m) => m.variantes.map((x) => x.modo)))]
  const modelos =
    modeloDaBiblioteca && !documento.modelos.some((m) => m.id === modeloDaBiblioteca.id)
      ? [modeloDaBiblioteca, ...documento.modelos]
      : documento.modelos
  const modelo = modelos.find((m) => m.id === modeloId)
  return (
    <Dialogo titulo="Testar o cenário" aoFechar={fechar}>
      <p>Escolha onde começar a exploração. O teste não muda sua montagem.</p>
      <fieldset disabled={ocupado} className="mcn-teste-preparar">
        {missoes.length > 0 && (
          <>
            {modos.length > 0 && (
              <label className="mcn-campo">
                Versão das missões
                <select value={versao} onChange={(e) => escolher(e.target.value)}>
                  <option value="">Padrão</option>
                  {modos.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="mcn-campo">
              Retomar ensaio (opcional)
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  retomar('')
                  avisar('')
                  if (!f) return
                  try {
                    if (f.size > 16000000) throw Error()
                    const txt = await f.text()
                    const dados = JSON.parse(txt)
                    if (dados.cenario !== documento.id || dados.v !== 1) throw Error()
                    retomar(txt)
                    escolher(dados.modo ?? '')
                  } catch {
                    avisar('Escolha um progresso válido deste cenário.')
                  }
                }}
              />
            </label>
            {falha && <p role="alert">{falha}</p>}
          </>
        )}
        <label className="mcn-campo">
          Lugar de entrada
          <select value={inicio} onChange={(e) => setInicio(e.target.value)}>
            <option value="principal">Início principal (ou centro da vista)</option>
            <option value="centro">Centro da vista</option>
            {inicios.map((m) => (
              <option key={m.id} value={`marco/${m.id}`}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="mcn-campo">
          <span>Como explorar</span>
          <select
            aria-label="Como explorar"
            value={modo}
            onChange={(e) => setModo(e.target.value as ModoDoTeste)}
          >
            {MODOS.map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className="mcn-campo">
          <span>Personagem</span>
          <select
            aria-label="Personagem"
            value={modeloId}
            onChange={(e) => {
              setModeloId(e.target.value)
              setNativa(true)
            }}
          >
            <option value="">Boneco de referência</option>
            {modelos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome ?? m.id}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="sz-tool-pill" onClick={escolherNaBiblioteca}>
          Escolher personagem da biblioteca
        </button>
        {modelo ? (
          <label className="mcn-opcao">
            <input type="checkbox" checked={nativa} onChange={(e) => setNativa(e.target.checked)} />
            Manter tamanho nativo do modelo
          </label>
        ) : null}
        {!modelo || !nativa ? (
          <label className="mcn-campo">
            <span>Altura em metros</span>
            <input
              aria-label="Altura em metros"
              type="number"
              min={0.3}
              max={10}
              step={0.01}
              value={altura}
              onChange={(e) => setAltura(e.target.valueAsNumber)}
            />
          </label>
        ) : (
          <p>
            O corpo e a câmera vão acompanhar a altura real do modelo. Os clipes disponíveis poderão
            ser escolhidos no teste.
          </p>
        )}
        {modelo ? (
          <label className="mcn-campo">
            <span>Frente do modelo</span>
            <select
              aria-label="Frente do modelo"
              value={giro}
              onChange={(e) => setGiro(Number(e.target.value))}
            >
              {[0, 90, 180, 270].map((g) => (
                <option key={g} value={g}>
                  {g}°
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          className="sz-tool-pill sz-tool-pill--primary"
          disabled={
            (!modelo || !nativa) && (!Number.isFinite(altura) || altura < 0.3 || altura > 10)
          }
          onClick={() =>
            iniciar({
              missoes: { modo: versao, ...(progresso ? { progresso } : {}) },
              modo,
              ...(inicio === 'centro'
                ? { marcadorDeInicio: null }
                : inicio.startsWith('marco/')
                  ? { marcadorDeInicio: inicio.slice(6) }
                  : {}),
              ...(modelo ? { modelo, giroDoModelo: (giro * Math.PI) / 180 } : {}),
              ...(!modelo || !nativa ? { altura } : {}),
            })
          }
        >
          <Play aria-hidden="true" />
          {ocupado ? 'Preparando…' : 'Entrar no cenário'}
        </button>
      </fieldset>
      {erro ? <p role="alert">{erro}</p> : null}
      <button type="button" className="sz-tool-pill" onClick={fechar}>
        {ocupado ? 'Cancelar preparação' : 'Continuar editando'}
      </button>
    </Dialogo>
  )
}

function Pressionar({
  nome,
  children,
  aoApertar,
  aoSoltar,
}: {
  nome: string
  children: JSX.Element
  aoApertar(): void
  aoSoltar(): void
}) {
  return (
    <button
      type="button"
      className="sz-tool-icon-btn mcn-teste-pressionar"
      aria-label={nome}
      title={nome}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        aoApertar()
      }}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
      onLostPointerCapture={aoSoltar}
      onKeyDown={(e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault()
          aoApertar()
        }
      }}
      onKeyUp={(e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault()
          aoSoltar()
        }
      }}
    >
      {children}
    </button>
  )
}

const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

/**
 * O estado do teste chega do palco a cada 100 ms. Guardado aqui, fora do estado da oficina, só o
 * painel do teste redesenha: no estado da oficina, a tela inteira (painéis, gaveta) redesenhava
 * dez vezes por segundo e, num aparelho modesto, travava a caminhada.
 */
export interface LojaDoTeste {
  ler(): EstadoDoTeste | null
  assinar(aviso: () => void): () => void
  definir(estado: EstadoDoTeste | null): void
}
export function criarLojaDoTeste(): LojaDoTeste {
  let atual: EstadoDoTeste | null = null
  const avisos = new Set<() => void>()
  return {
    ler: () => atual,
    assinar(aviso) {
      avisos.add(aviso)
      return () => {
        avisos.delete(aviso)
      }
    },
    definir(estado) {
      if (estado === atual) return
      atual = estado
      for (const aviso of avisos) aviso()
    },
  }
}
export function ControlesDoTesteAoVivo({
  loja,
  ...resto
}: { loja: LojaDoTeste } & Omit<Parameters<typeof ControlesTeste>[0], 'estado'>) {
  const estado = useSyncExternalStore(loja.assinar, loja.ler, loja.ler)
  return estado ? <ControlesTeste estado={estado} {...resto} /> : null
}

export function ControlesTeste({
  estado,
  comandar,
  entrada,
  fechar,
}: {
  estado: EstadoDoTeste
  comandar(c: ComandoDoTeste): void
  entrada(e: Partial<EntradaDoTeste>): void
  fechar(): void
}) {
  const [correr, setCorrer] = useState(false),
    [verClipes, setVerClipes] = useState(false),
    [clipes, setClipes] = useState<NonNullable<ConfiguracaoDoTeste['clipes']>>({})
  useEffect(() => {
    if (estado.pausado) setCorrer(false)
  }, [estado.pausado])
  const [medir, alternar] = useState(false)
  const a = estado.atividades
  const p = estado.percurso
  return (
    <section className="mcn-teste-controles" aria-label="Exploração do cenário">
      <div className="mcn-teste-barra mld-float">
        <label>
          Vista
          <select
            aria-label="Modo de exploração"
            value={estado.modo}
            onChange={(e) => comandar({ modo: e.target.value as ModoDoTeste })}
          >
            {MODOS.map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <span>Altura: {numero(estado.altura)} m</span>
        {estado.nadando ? <span>Nadando</span> : null}
        <button
          type="button"
          className="sz-tool-pill"
          disabled={estado.caiu}
          onClick={() => comandar({ pausado: !estado.pausado })}
        >
          {estado.pausado ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          {estado.pausado ? 'Continuar' : 'Pausar'}
        </button>
        <button
          type="button"
          className="sz-tool-icon-btn"
          aria-label="Retornar ao início do teste"
          title="Retornar ao início do teste"
          onClick={() => comandar({ retomarInicio: true })}
        >
          <RotateCcw aria-hidden="true" />
        </button>
        <button type="button" className="sz-tool-pill" onClick={fechar}>
          <X aria-hidden="true" />
          Editar
        </button>
      </div>
      <div className="mcn-teste-medida mld-float">
        {a && (
          <button type="button" className="sz-tool-pill" onClick={() => alternar(!medir)}>
            {medir ? 'Ver objetivos' : 'Medir percurso'}
          </button>
        )}
        {a && !medir ? (
          <>
            {a.missoes?.map((m) => (
              <section key={m.id} className="mcn-grupo">
                <strong>
                  {m.nome} · {m.modo || 'Padrão'}
                </strong>
                <progress max={m.total} value={m.passo} aria-label={m.nome} />
                <span>
                  {m.passo === m.total
                    ? `✓ ${m.premio || 'Missão concluída'}`
                    : `${m.passo + 1} de ${m.total} · ${m.texto}`}
                </span>
                {m.pendentes.length > 1 && (
                  <small>
                    {m.todos ? 'Todos' : 'Uma alternativa'} ·{' '}
                    {a.pontos
                      .filter((p) => m.pendentes.includes(p.id))
                      .map((p) => p.nome)
                      .join(', ')}
                  </small>
                )}
              </section>
            ))}
            <strong>{a.area || 'Objetivos'}</strong>
            <MapaDeJogo pontos={a.pontos} eu={estado.posicao} />
            <div role="status">
              {estado.modo === 'voo'
                ? 'Volte a caminhar para interagir.'
                : a.aviso || 'Aproxime-se de um objetivo.'}
            </div>
            {a.acao && (
              <button
                type="button"
                className="sz-tool-pill sz-tool-pill--primary"
                disabled={estado.pausado || estado.caiu}
                onClick={() => comandar({ usar: true })}
              >
                {a.acao} · F
              </button>
            )}
            <button
              type="button"
              className="sz-tool-pill"
              onClick={() => comandar({ reiniciarDesafios: true })}
            >
              Reiniciar desafios
            </button>
            {a.progresso && (
              <button
                className="sz-tool-pill"
                type="button"
                onClick={() => {
                  const link = document.createElement('a')
                  link.href = URL.createObjectURL(
                    new Blob([a.progresso], { type: 'application/json' }),
                  )
                  link.download = 'ensaio-molda.json'
                  link.click()
                  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
                }}
              >
                Salvar progresso
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Footprints aria-hidden="true" />
              <strong>Percurso</strong>
              <span>
                {p.estado === 'medindo'
                  ? 'Medindo'
                  : p.estado === 'concluido'
                    ? 'Concluído'
                    : 'Pronto para medir'}
              </span>
            </div>
            <dl>
              <div>
                <dt>Direta</dt>
                <dd>{numero(p.direta)} m</dd>
              </div>
              <div>
                <dt>Caminhada</dt>
                <dd>{numero(p.caminhada)} m</dd>
              </div>
              <div>
                <dt>Tempo ativo</dt>
                <dd>{numero(p.segundos)} s</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                className="sz-tool-pill"
                disabled={estado.modo === 'voo' || estado.pausado || estado.caiu}
                onClick={() =>
                  comandar({ percurso: p.estado === 'medindo' ? 'finalizar' : 'iniciar' })
                }
              >
                {p.estado === 'medindo' ? (
                  <Square aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
                {p.estado === 'medindo' ? 'Finalizar' : 'Medir caminhada'}
              </button>
              <button
                type="button"
                className="sz-tool-pill"
                onClick={() => comandar({ percurso: 'zerar' })}
              >
                Zerar
              </button>
            </div>
            <small>Conta só a caminhada no chão. Pausas, voo, nado e retornos ficam de fora.</small>
            {p.inicio && p.fim ? (
              <details>
                <summary>Pontos do percurso</summary>
                <p>
                  Início: {numero(p.inicio.x)}; {numero(p.inicio.y)}; {numero(p.inicio.z)} m
                </p>
                <p>
                  Fim: {numero(p.fim.x)}; {numero(p.fim.y)}; {numero(p.fim.z)} m
                </p>
              </details>
            ) : null}
          </>
        )}
      </div>
      {estado.pausado || estado.caiu ? (
        <div className="mcn-teste-pausa mld-float" role="status">
          <strong>{estado.caiu ? 'Você saiu da área do cenário' : 'Teste pausado'}</strong>
          <p>
            {estado.caiu
              ? 'Retorne ao início para continuar.'
              : 'Continue quando quiser. Sua montagem está preservada.'}
          </p>
        </div>
      ) : null}
      <details className="mcn-teste-ajuda mld-float">
        <summary>Como explorar</summary>
        <p>
          WASD ou setas para andar; Shift para correr; Espaço para pular. Arraste a vista para
          olhar. No voo, E sobe e Q desce. Esc pausa.
        </p>
        <p>No toque, use os botões e arraste a vista com a outra mão.</p>
        {estado.clipes.length ? (
          <>
            <button type="button" className="sz-tool-pill" onClick={() => setVerClipes(!verClipes)}>
              Animações do personagem
            </button>
            {verClipes ? (
              <div className="mcn-teste-clipes">
                {(
                  [
                    ['parado', 'Parado'],
                    ['andando', 'Andando'],
                    ['correndo', 'Correndo'],
                    ['saltando', 'No ar'],
                    ['nadando', 'Na água'],
                  ] as const
                ).map(([id, nome]) => (
                  <label key={id}>
                    {nome}
                    <select
                      aria-label={nome}
                      value={clipes[id] ?? ''}
                      onChange={(e) => {
                        const proxima = { ...clipes, [id]: e.target.value }
                        setClipes(proxima)
                        comandar({ clipes: proxima })
                      }}
                    >
                      <option value="">Sem clipe</option>
                      {estado.clipes.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p>Este personagem não tem clipes no arquivo.</p>
        )}
      </details>
      <fieldset className="mcn-teste-toque" aria-label="Controles de movimento">
        <div className="mcn-teste-direcoes">
          <Pressionar
            nome="Andar para frente"
            aoApertar={() => entrada({ frente: 1 })}
            aoSoltar={() => entrada({ frente: 0 })}
          >
            <ArrowUp />
          </Pressionar>
          <div className="flex gap-1">
            <Pressionar
              nome="Andar para esquerda"
              aoApertar={() => entrada({ lado: -1 })}
              aoSoltar={() => entrada({ lado: 0 })}
            >
              <ArrowLeft />
            </Pressionar>
            <Pressionar
              nome="Andar para trás"
              aoApertar={() => entrada({ frente: -1 })}
              aoSoltar={() => entrada({ frente: 0 })}
            >
              <ArrowDown />
            </Pressionar>
            <Pressionar
              nome="Andar para direita"
              aoApertar={() => entrada({ lado: 1 })}
              aoSoltar={() => entrada({ lado: 0 })}
            >
              <ArrowRight />
            </Pressionar>
          </div>
        </div>
        <div className="flex items-end gap-1">
          <button
            type="button"
            className="sz-tool-pill"
            aria-pressed={correr}
            onClick={() => {
              setCorrer(!correr)
              entrada({ correr: !correr })
            }}
          >
            Correr
          </button>
          {estado.modo === 'voo' ? (
            <>
              <Pressionar
                nome="Subir no voo"
                aoApertar={() => entrada({ vertical: 1 })}
                aoSoltar={() => entrada({ vertical: 0 })}
              >
                <ArrowUp />
              </Pressionar>
              <Pressionar
                nome="Descer no voo"
                aoApertar={() => entrada({ vertical: -1 })}
                aoSoltar={() => entrada({ vertical: 0 })}
              >
                <ArrowDown />
              </Pressionar>
            </>
          ) : (
            <Pressionar
              nome="Pular"
              aoApertar={() => entrada({ saltar: true })}
              aoSoltar={() => entrada({ saltar: false })}
            >
              <ArrowUp />
            </Pressionar>
          )}
        </div>
      </fieldset>
    </section>
  )
}
