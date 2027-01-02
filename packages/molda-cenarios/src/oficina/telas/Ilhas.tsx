import { Button } from '@sistemazero/molda/ui'
import { montarVista, RecursosDaPrancha } from '@sistemazero/molda-cenarios-motor/prancha'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { abrirBase, livre, type Mudancas } from '../ilhas'
import { Dialogo } from '../pecas'
import type { CenariosHost } from '../portas'
import { PublicarIlhas } from './PublicarIlhas'

type Base = Awaited<ReturnType<typeof abrirBase>>
export default function Ilhas({
  host,
  espaco,
  fechar,
}: {
  host: CenariosHost
  espaco: string
  fechar: () => void
}) {
  const [base, abrir] = useState<Base>()
  const [erro, avisar] = useState('')

  useEffect(() => {
    if (base) return
    let viva = true
    abrirBase(host, espaco).then(
      (b) => {
        if (viva) abrir(b)
      },
      (e) => {
        if (viva) avisar(e.message)
      },
    )
    return () => {
      viva = false
    }
  }, [host, espaco, base])
  return (
    <Dialogo titulo="Arquipélago · Composição" className="mcn-dialogo-ilhas" aoFechar={fechar}>
      {erro ? (
        <p role="alert">{erro}</p>
      ) : base ? (
        <Editor
          base={base}
          atualizar={() => {
            abrir(undefined)
          }}
        />
      ) : (
        <p role="status">Conferindo as ilhas…</p>
      )}
    </Dialogo>
  )
}
function Editor({ base, atualizar }: { base: Base; atualizar: () => void }) {
  const { d, digest, salvo } = base
  const [indice, ir] = useState(3)
  const [f, trocar] = useState(0)
  const [fase, faseAtual] = useState('festa')
  const [verVolumes, volumes] = useState(false)
  const [andar, caminhar] = useState(false)
  const [antes, comparar] = useState(false)
  const [id, selecionar] = useState('')
  const [mudancas, mover] = useState<Mudancas>(salvo)
  const [texto, dizer] = useState('')
  const [ocupado, aguardar] = useState(false)
  const [erro, avisar] = useState('')
  const recursos = useMemo(() => new RecursosDaPrancha(), [])
  useLayoutEffect(() => () => recursos.liberar(), [recursos])
  const canvas = useRef<HTMLCanvasElement>(null)
  const atualizarVista = useRef<Awaited<ReturnType<typeof montarVista>> | null>(null)
  const a = d.areas[indice]!,
    perfil = d.perfis[f]!
  const territorio = base.atlas?.ilha(a.ilha)
  const passear = andar && territorio?.ensaio
  const saidas = base.atlas?.saidas(a.id) ?? []
  const missoes = useMemo(
    () =>
      (fase === 'inicio'
        ? perfil.missoes
        : fase === 'brotos'
          ? perfil.brotos
          : perfil.festa
      ).filter((m) => m.ilha === a.ilha && m.ponto === a.ponto),
    [a, perfil, fase],
  )
  const recanto = a.id === 'f17'
  const proximas = useMemo(() => {
    const indice = new Map<string, typeof d.pecas>()
    return (area: typeof a) => {
      let lista = indice.get(area.id)
      if (!lista) {
        lista = d.pecas.filter(
          (p) => Math.max(Math.abs(p.matriz[12]! - area.x), Math.abs(p.matriz[14]! - area.z)) < 25,
        )
        indice.set(area.id, lista)
      }
      return lista
    }
  }, [d])
  const livres = useMemo(() => {
    const porArea = new Map<string, typeof d.pecas>()
    for (const p of d.pecas) {
      if (!livre(p)) continue
      const lista = porArea.get(p.area) ?? []
      lista.push(p)
      porArea.set(p.area, lista)
    }
    return porArea
  }, [d])
  const opcoes = livres.get(a.id) ?? []
  const atual = opcoes.find((p) => p.id === id) ?? opcoes[0]
  const delta = (atual && mudancas[atual.id]) || { x: 0, z: 0 }
  const selecao = atual?.id
  const alvos = useMemo(() => {
    const pontos = missoes.map((m) => m.alvo ?? a)
    if (recanto)
      pontos.push(
        d.mirante.encontro,
        ...perfil.tarefa.luzes.map((k) => d.mirante.ganchos[k]!),
        ...perfil.tarefa.vistas.map((k) => d.mirante.vistasDoRecanto[k]!),
      )
    return pontos
  }, [missoes, recanto, perfil, d, a])
  const [pronto, mostrar] = useState(false)
  const pintura = useRef({ movimentos: antes ? {} : mudancas, selecao, alvos })
  // As limpezas de layout removem a vista anterior antes de aplicar o novo estado.
  // Uma troca já preparada não precisa desmontar e remontar os controles.
  useLayoutEffect(() => {
    const movimentos = antes ? {} : mudancas
    pintura.current = { movimentos, selecao, alvos }
    atualizarVista.current?.(movimentos, selecao, alvos)
  }, [antes, mudancas, selecao, alvos])
  useLayoutEffect(() => {
    const ctrl = new AbortController()
    avisar('')
    const perto = (x: number, z: number) => Math.max(Math.abs(x - a.x), Math.abs(z - a.z)) < 25
    void montarVista(
      canvas.current!,
      {
        centro: a,
        teste: passear
          ? { modelo: 'capi', volumes: d.volumes.filter((v) => perto(v[0]!, v[1]!)) }
          : undefined,
        caminhos: d.caminhos.filter((c) => c.ilha === a.ilha),
        alturas: d.terreno[indice]!,
        arte: d.arte,
        pecas: proximas(a).filter((p) => !p.fase || p.fase.split(',').includes(fase)),
        volumes: verVolumes
          ? d.volumes.filter((v) => (!v[8] || fase === 'festa') && perto(v[0]!, v[1]!))
          : [],
        pontos: [],
      },
      ctrl.signal,
      recursos,
      `${indice}-${fase}`,
      () => mostrar(false),
    )
      .then((fn) => {
        if (!ctrl.signal.aborted) {
          atualizarVista.current = fn
          const estado = pintura.current
          fn(estado.movimentos, estado.selecao, estado.alvos)
          mostrar(true)
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          mostrar(false)
          avisar('Não foi possível abrir a vista 3D. Confira o WebGL.')
        }
      })
    return () => {
      atualizarVista.current = null
      ctrl.abort()
    }
  }, [a, d, indice, fase, verVolumes, passear, recursos, proximas])
  async function guardar() {
    aguardar(true)
    dizer('Guardando…')
    try {
      await base.guardar(mudancas)
      atualizar()
    } catch (e) {
      dizer('Não foi possível guardar. ' + (e instanceof Error ? e.message : 'Confira a conexão.'))
      aguardar(false)
    }
  }
  const areas = useMemo(
    () =>
      d.areas.map((v, i) => (
        <option key={v.id} value={i}>
          {base.atlas?.ilha(v.ilha).nome ?? ['Faísca', 'Bosque'][v.ilha]} · {v.nome}
        </option>
      )),
    [base, d],
  )
  const faixas = useMemo(
    () =>
      d.perfis.map((v, i) => (
        <option key={v.faixa} value={i}>
          {v.faixa}
        </option>
      )),
    [d],
  )
  const decoracoes = useMemo(
    () =>
      opcoes.map((p) => (
        <option value={p.id} key={p.id}>
          {`${p.modelo.replace('cenario_', '')} · ${p.id}`}
        </option>
      )),
    [opcoes],
  )
  const diferencas = Object.values(mudancas).filter((m) => m.x || m.z).length
  return (
    <div className="grid gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <select
          className="sz-tool-select"
          aria-label="Área"
          value={indice}
          onChange={(e) => {
            ir(+e.target.value)
            selecionar('')
          }}
        >
          {areas}
        </select>
        <select
          className="sz-tool-select"
          aria-label="Faixa"
          value={f}
          onChange={(e) => trocar(+e.target.value)}
        >
          {faixas}
        </select>
        <select
          className="sz-tool-select"
          aria-label="Momento da jornada"
          value={fase}
          onChange={(e) => faseAtual(e.target.value)}
        >
          <option value="inicio">Início</option>
          <option value="brotos">Brotos</option>
          <option value="festa">Colheita e festa</option>
        </select>
        <label>
          <input type="checkbox" checked={verVolumes} onChange={(e) => volumes(e.target.checked)} />{' '}
          Colisores
        </label>
        <label>
          <input type="checkbox" checked={antes} onChange={(e) => comparar(e.target.checked)} /> Ver
          original
        </label>
      </div>
      <div className="mcn-ilhas">
        <div>
          <canvas
            tabIndex={passear ? 0 : undefined}
            aria-label="Composição 3D da área"
            ref={canvas}
          />
          <p role="status">
            {erro ||
              (pronto
                ? 'Arraste para girar. Os indicadores amarelos mostram os objetivos e encontros.'
                : 'Montando a área…')}
          </p>
          <p className="text-mld-muted">
            Recorte de 50 m · terreno e peças importadas. Estruturas geradas pelo jogo, personagens
            e animações ficam protegidos e podem não aparecer.
          </p>
        </div>
        <div className="grid content-start gap-3">
          <h3 className="font-bold">
            {a.nome} · {a.x}, {a.z} m
          </h3>
          {territorio?.ensaio && (
            <article>
              <strong>Ilha de ensaio</strong>
              <p>Explore as ligações de ida e volta. Esta área fica fora da publicação.</p>
            </article>
          )}
          {territorio?.ensaio && (
            <>
              <Button onClick={() => caminhar(!andar)}>
                {andar ? 'Voltar à vista aérea' : 'Andar com a Capi'}
              </Button>
              {andar && <p>Clique na vista e use as setas ou WASD. Arraste para olhar ao redor.</p>}
            </>
          )}
          {saidas.length > 0 && (
            <fieldset className="grid gap-2">
              <legend>Testar ligações</legend>
              {saidas.map(({ area, meio }) => (
                <Button
                  variant="ghost"
                  key={area.id}
                  onClick={() => {
                    ir(d.areas.findIndex((v) => v.id === area.id))
                    selecionar('')
                  }}
                >
                  {area.nome} · {meio}
                </Button>
              ))}
            </fieldset>
          )}
          {atual ? (
            <fieldset className="grid gap-2" disabled={antes || ocupado || !pronto}>
              <legend>Decoração · até 2 m da origem</legend>
              <select
                className="sz-tool-select"
                aria-label="Peça"
                value={atual.id}
                onChange={(e) => selecionar(e.target.value)}
              >
                {decoracoes}
              </select>
              {(['x', 'z'] as const).map((k) => (
                <label key={k} className="flex items-center gap-2">
                  {k.toUpperCase()}{' '}
                  <input
                    type="range"
                    min="-2"
                    max="2"
                    step=".25"
                    value={delta[k]}
                    onChange={(e) => {
                      const novo = { ...delta, [k]: +e.target.value }
                      if (Math.hypot(novo.x, novo.z) <= 2) mover({ ...mudancas, [atual.id]: novo })
                    }}
                  />{' '}
                  {delta[k].toFixed(2)} m
                </label>
              ))}
              <Button
                variant="ghost"
                onClick={() => mover({ ...mudancas, [atual.id]: { x: 0, z: 0 } })}
              >
                Posição original
              </Button>
            </fieldset>
          ) : (
            <p>Área protegida · somente leitura</p>
          )}
          {recanto && (
            <article>
              <strong>Lia · conversa a {d.mirante.alcanceDaConversa} m</strong>
              <p>{perfil.tarefa.pedido}</p>
              <p>{perfil.tarefa.pista}</p>
            </article>
          )}
          {a.id === 'b10' && (
            <article>
              <strong>Convites da Capi</strong>
              <p>{perfil.convite}</p>
            </article>
          )}
          {a.id === 'f03' && (
            <article>
              <strong>Três canteiros</strong>
              <p>Plantar, regar e colher para a cesta. Confira também o Piquenique no Bosque.</p>
            </article>
          )}
          {missoes.map((m) => (
            <article key={m.id}>
              <strong>{m.titulo}</strong>
              <p>
                {m.texto} {m.dica}
              </p>
              <small>
                {m.bloqueio} {m.acao ?? m.id} {m.alvo && ' · ' + m.alvo.x + ', ' + m.alvo.z + ' m'}
              </small>
            </article>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span title={digest}>
          Base {digest.slice(0, 10)} · R{base.revisao} · {diferencas}{' '}
          {diferencas === 1 ? 'alteração' : 'alterações'}
        </span>
        <Button variant="ghost" disabled={ocupado} onClick={() => mover(salvo)}>
          Descartar mudanças
        </Button>
        <Button
          disabled={ocupado || antes || !pronto || mudancas === salvo}
          onClick={() => void guardar()}
        >
          Guardar rascunho
        </Button>
        <span role="status">{texto}</span>
      </div>
      {base.publicacao &&
        !territorio?.ensaio &&
        pronto &&
        mudancas === salvo &&
        !ocupado &&
        !antes && <PublicarIlhas servico={base.publicacao} revisao={base.revisao} />}
    </div>
  )
}
