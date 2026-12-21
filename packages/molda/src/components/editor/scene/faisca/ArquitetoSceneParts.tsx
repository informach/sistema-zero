/**
 * As partes da tela do Molda do Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda para o
 * Arquiteto"). Só DESENHAM: o estado e as ações moram no `useArquitetoScene` (e no
 * `useInventorScene`, que segue dono da escolha, das vistas e do Montar/Pintar/Animar/Conferir).
 * Reusam as partes do Inventor (`InventorMontar`, `InventorPintar`, `InventorAnimar`,
 * `InventorConferir`, `InventorStageLayer`): a mesma oficina, nunca uma cópia.
 *
 * Os nomes que a criança deu (peças, cores) ficam só na tela; o Zappy lê só as frases fixas.
 */
import {
  ARQUITETO_RELACAO_TIPOS,
  ARQUITETO_VISTAS,
  ARQUITETO_WORK_LIMITS,
} from '@sistemazero/core/creations/arquiteto-work'
import type { JSX, ReactNode } from 'react'
import {
  ARQUITETO_SCENE_COPY,
  type ArquitetoTarefaId,
  INVENTOR_SCENE_COPY,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import {
  ARQUITETO_FERRAMENTAS,
  ARQUITETO_FINALIDADES,
  ARQUITETO_LADOS,
  ARQUITETO_POSES_MAX,
  ARQUITETO_POSES_MIN,
  ARQUITETO_POSES_SEGUNDOS,
  ARQUITETO_REFERENCIAIS,
  type ArquitetoEixo,
  type ArquitetoFerramentaId,
  type ArquitetoLetra,
  type ArquitetoVista,
  arquitetoNumero,
} from './arquitetoScene'
import { useMoldaFaixaPode } from './faixaNaAula'
import {
  InventorAnimar,
  InventorConferir,
  InventorEscolhida,
  InventorMontar,
  InventorPintar,
  InventorStageLayer,
} from './InventorSceneParts'
import { type ArquitetoScene, arquitetoTarefasDaAula } from './useArquitetoScene'
import type { InventorScene } from './useInventorScene'

const copy = ARQUITETO_SCENE_COPY

function Rotulo({ children }: { children: ReactNode }): JSX.Element {
  return <p className="mld-inv-rotulo">{children}</p>
}

/** O alto do palco: as seis tarefas, o referencial em uso e a Guardiã ao lado. */
export function ArquitetoStageTop({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const aula = useMoldaFaixaPode()
  return (
    <div className="mld-inv-topo mld-arq-topo">
      <fieldset
        aria-label={copy.tarefas.group}
        className="mld-fx-seg mld-inv-tarefas mld-arq-tarefas"
      >
        {arquitetoTarefasDaAula(aula).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={arq.tarefa === id}
            onClick={() => arq.pickTarefa(id)}
          >
            {copy.tarefas[id]}
            {id === 'relacoes' && arq.quebradas ? (
              <span className="mld-arq-alerta">{arq.quebradas}</span>
            ) : null}
          </button>
        ))}
      </fieldset>
      <span className="mld-fx-olhar__space" />
      <span className="mld-arq-chip" data-ref={arq.ref}>
        {copy.referencial.chip[arq.ref]}
      </span>
      <ArquitetoGuardiaBotao arq={arq} />
    </div>
  )
}

/** O botão "Guardiã ao lado" com a lista dos desenhos do Pinta (o Visionário também usa). */
export function ArquitetoGuardiaBotao({ arq }: { arq: ArquitetoScene }): JSX.Element {
  return (
    <span className="mld-inv-esboco">
      <button
        type="button"
        className="mld-fx-mini"
        aria-pressed={arq.guardiaOn}
        onClick={arq.toggleGuardia}
      >
        {copy.guardia.botao}
      </button>
      {arq.guardiaLista ? (
        <section aria-label={copy.guardia.titulo} className="mld-inv-esboco__lista">
          {arq.guardiaLista.length ? (
            arq.guardiaLista.map((item) => (
              <button
                key={item.id}
                type="button"
                className="mld-fx-mini mld-fx-mini--opcao"
                onClick={() => arq.chooseGuardia(item.id)}
              >
                {item.name}
              </button>
            ))
          ) : (
            <span className="mld-fx-nota">{copy.guardia.semDesenho}</span>
          )}
          <button type="button" className="mld-fx-mini" onClick={arq.closeGuardiaLista}>
            {INVENTOR_SCENE_COPY.panels.close}
          </button>
        </section>
      ) : null}
    </span>
  )
}

/** A camada do palco: a do Inventor, o cartão "o que esta vista não mostra" e a Guardiã. */
export function ArquitetoStageLayer({
  arq,
  inv,
  name,
}: {
  arq: ArquitetoScene
  inv: InventorScene
  name: string
}): JSX.Element {
  return (
    <>
      <InventorStageLayer kit={inv} name={name} />
      {arq.guardiaOn && arq.guardia ? (
        <img
          src={arq.guardia.url}
          alt={copy.guardia.alt}
          draggable={false}
          className="mld-arq-guardia"
        />
      ) : null}
      {arq.tarefa !== 'conferir' ? (
        <section aria-label={copy.vistas.rotulo} className="mld-arq-esconde">
          <Rotulo>{copy.vistas.rotulo}</Rotulo>
          {arq.naoMostra.map((texto) => (
            <p key={texto} className="mld-arq-esconde__texto">
              {texto}
            </p>
          ))}
        </section>
      ) : null}
    </>
  )
}

/** A coluna da direita: a coluna de cada tarefa. */
export function ArquitetoSide({
  arq,
  inv,
  document,
}: {
  arq: ArquitetoScene
  inv: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const aula = useMoldaFaixaPode()
  const tarefa: ArquitetoTarefaId = arq.tarefa
  return (
    <aside aria-label={copy.coluna[tarefa]} className="mld-fx-side mld-inv-side mld-arq-side">
      {tarefa === 'montar' ? (
        <>
          <InventorEscolhida kit={inv} />
          <Referencial arq={arq} />
          <Escala arq={arq} />
          <FerramentasNovas arq={arq} />
          <InventorMontar kit={inv} document={document} teclas />
        </>
      ) : null}
      {tarefa === 'prever' ? <Prever arq={arq} inv={inv} /> : null}
      {tarefa === 'relacoes' ? <Relacoes arq={arq} document={document} /> : null}
      {tarefa === 'pintar' ? (
        <>
          <InventorEscolhida kit={inv} />
          <CoresComNome arq={arq} />
          <InventorPintar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'animar' ? (
        <>
          <InventorEscolhida kit={inv} />
          {aula.pode('model.pivot') ? <PontoDeGiro arq={arq} /> : null}
          <Poses arq={arq} />
          <InventorAnimar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'conferir' ? (
        <>
          <Criterios arq={arq} />
          <InventorConferir kit={inv} />
        </>
      ) : null}
    </aside>
  )
}

function Referencial({
  arq,
  valores,
  rotulo,
  notaExtra,
}: {
  arq: ArquitetoScene
  /** O Visionário (18/12/2026) mostra os números em metros (padrão: os blocos do Arquiteto). */
  valores?: readonly string[] | null
  rotulo?: string
  notaExtra?: string
}): JSX.Element {
  // Na aula, mover só com `model.pieces` liberado (trancado SOME).
  const aula = useMoldaFaixaPode()
  const r = copy.referencial
  const nomes =
    arq.ref === 'vista' ? copy.numeros.vista : (['X', 'Y', 'Z', copy.numeros.giro] as const)
  const numeros = valores === undefined ? arq.numeros.valores : valores
  const nota =
    arq.ref === 'mundo'
      ? copy.numeros.notaMundo
      : arq.ref === 'peca'
        ? copy.numeros.notaPeca
        : copy.numeros.notaVista
  const mover = arq.ref === 'vista' ? 'mundo' : arq.ref
  return (
    <div className="mld-arq-bloco">
      <Rotulo>{r.rotulo}</Rotulo>
      <fieldset aria-label={r.rotulo} className="mld-fx-seg mld-arq-seg3">
        {ARQUITETO_REFERENCIAIS.map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={arq.ref === id}
            onClick={() => arq.pickRef(id)}
          >
            {r.nome[id]}
          </button>
        ))}
      </fieldset>
      <p className="mld-fx-nota">{r.explica[arq.ref]}</p>
      <Rotulo>{rotulo ?? copy.numeros.rotulo}</Rotulo>
      <dl className="mld-arq-numeros">
        {nomes.map((nome, i) => (
          <div key={nome} className="mld-arq-numero" data-eixo={i}>
            <dt>{nome}</dt>
            <dd>{numeros?.[i] ?? '·'}</dd>
          </div>
        ))}
      </dl>
      <p className="mld-fx-nota">{nota}</p>
      {notaExtra ? <p className="mld-fx-nota">{notaExtra}</p> : null}
      {arq.pieceId && aula.pecas ? (
        <>
          <Rotulo>
            {copy.mover.rotulo(mover === 'peca' ? 'X e Z da peça' : 'X e Z do mundo')}
          </Rotulo>
          <div className="mld-fx-grade2">
            {(['X', 'Z'] as const).flatMap((eixo) =>
              ([-1, 1] as const).map((sinal) => (
                <button
                  key={`${eixo}${sinal}`}
                  type="button"
                  className="mld-fx-mini"
                  onClick={() => arq.moverNoReferencial(eixo, sinal)}
                >
                  {copy.mover.eixo(eixo, mover, sinal)}
                </button>
              )),
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}

/** Um mapa de cima pequeno: onde a peça está (ponto) e onde a previsão diz que ela para. */
function MiniMapa({
  agora,
  alvo,
}: {
  agora: { min: readonly number[]; max: readonly number[] }
  alvo: { min: readonly number[]; max: readonly number[] }
}): JSX.Element {
  const xs = [agora.min[0]!, agora.max[0]!, alvo.min[0]!, alvo.max[0]!]
  const zs = [agora.min[2]!, agora.max[2]!, alvo.min[2]!, alvo.max[2]!]
  const pad = 1
  const x0 = Math.min(...xs) - pad
  const z0 = Math.min(...zs) - pad
  const w = Math.max(...xs) + pad - x0
  const h = Math.max(...zs) + pad - z0
  const cx = (agora.min[0]! + agora.max[0]!) / 2
  const cz = (agora.min[2]! + agora.max[2]!) / 2
  return (
    <svg
      width="96"
      height="80"
      viewBox={`${x0} ${z0} ${w} ${h}`}
      aria-hidden="true"
      className="mld-arq-mapa"
    >
      <rect x={x0} y={z0} width={w} height={h} fill="#C4D5EA" />
      <rect
        x={alvo.min[0]}
        y={alvo.min[2]}
        width={alvo.max[0]! - alvo.min[0]!}
        height={alvo.max[2]! - alvo.min[2]!}
        fill="#CF3F36"
      />
      <circle cx={cx} cy={cz} r={Math.max(w, h) / 22} fill="#46536E" />
    </svg>
  )
}

function Prever({ arq, inv }: { arq: ArquitetoScene; inv: InventorScene }): JSX.Element {
  const p = copy.prever
  if (!arq.pieceId)
    return (
      <div className="mld-arq-bloco">
        <Rotulo>{copy.coluna.prever}</Rotulo>
        <p className="mld-fx-nota">{copy.semPeca}</p>
        <Registro arq={arq} />
      </div>
    )
  const passos = [
    { id: 'girar', texto: p.girar, ref: false },
    { id: 'mover', texto: p.moverEm(arq.refPasso), ref: true },
  ]
  const ordem = arq.ordem === 'girar' ? passos : [passos[1]!, passos[0]!]
  const pode = !!arq.previsao && !arq.aplicado
  return (
    <div className="mld-arq-bloco">
      <Rotulo>{p.rotulo(inv.quemNome)}</Rotulo>
      <p className="mld-fx-nota">{p.explica}</p>
      <ol className="mld-arq-passos">
        {ordem.map((passo, i) => (
          <li key={passo.id} className="mld-arq-passo">
            <span className="mld-arq-passo__n" aria-hidden="true">
              {i + 1}
            </span>
            <span className="mld-arq-passo__texto">{passo.texto}</span>
            {passo.ref ? (
              <button type="button" className="mld-fx-mini" onClick={arq.trocarRefPasso}>
                {p.refBotao[arq.refPasso]}
              </button>
            ) : null}
          </li>
        ))}
      </ol>
      <button type="button" className="mld-fx-mini mld-fx-mini--opcao" onClick={arq.trocarOrdem}>
        {p.trocarOrdem}
      </button>
      <Rotulo>{p.previsao}</Rotulo>
      <fieldset aria-label={p.opcoesRotulo} className="mld-arq-opcoes">
        {(['A', 'B', 'C'] as const).map((letra: ArquitetoLetra) => (
          <button
            key={letra}
            type="button"
            className="mld-arq-opcao"
            aria-label={p.opcao(letra)}
            aria-pressed={arq.previsao === letra}
            onClick={() => arq.marcarPrevisao(letra)}
          >
            {arq.prever ? (
              <MiniMapa agora={arq.prever.agora} alvo={arq.prever.opcoes[letra]} />
            ) : null}
            <span className="mld-arq-opcao__letra">{letra}</span>
          </button>
        ))}
      </fieldset>
      <p className="mld-fx-nota">{p.opcoesNota}</p>
      <button
        type="button"
        className={pode ? 'mld-fx-azul mld-arq-aplicar' : 'mld-fx-mini mld-arq-aplicar'}
        aria-disabled={!pode && !arq.aplicado ? true : undefined}
        onClick={arq.aplicar}
      >
        {arq.aplicado ? p.desfazer : arq.previsao ? p.aplicar : p.marqueAntes}
      </button>
      {arq.aplicado ? (
        <div className="mld-arq-comparacao" data-bateu={arq.aplicado.bateu || undefined}>
          <p role="status" className="mld-arq-comparacao__texto">
            {arq.aplicado.bateu
              ? p.bateu(arq.aplicado.previu, arq.aplicado.deu)
              : p.outra(arq.aplicado.previu, arq.aplicado.deu)}
          </p>
          <p className="mld-fx-nota">{arq.aplicado.porque}</p>
        </div>
      ) : null}
      <Registro arq={arq} />
    </div>
  )
}

function Registro({ arq }: { arq: ArquitetoScene }): JSX.Element {
  return (
    <section aria-label={copy.prever.registro} className="mld-arq-registro">
      <Rotulo>{copy.prever.registro}</Rotulo>
      {arq.previsoes.length ? (
        arq.previsoes.map((item) => (
          <p
            key={item.id}
            className="mld-arq-registro__item"
            data-acertou={item.acertou || undefined}
          >
            {item.texto}
          </p>
        ))
      ) : (
        <p className="mld-fx-nota">{copy.prever.semRegistro}</p>
      )}
    </section>
  )
}

function Relacoes({
  arq,
  document,
}: {
  arq: ArquitetoScene
  document: MoldaSceneDocument
}): JSX.Element {
  const r = copy.relacoes
  // Na aula, o conserto (que move uma peça) só com `model.pieces` liberado.
  const aula = useMoldaFaixaPode()
  const pecas = document.nodes.filter((node) => node.kind === 'mesh')
  const nova = arq.novaRelacao
  return (
    <div className="mld-arq-bloco">
      <Rotulo>{r.rotulo}</Rotulo>
      <p className="mld-fx-nota">{r.explica}</p>
      <p className="mld-fx-nota">{copy.relacoesShift.nota}</p>
      {arq.relacoes.length ? null : <p className="mld-fx-nota">{r.vazio}</p>}
      <ul className="mld-arq-relacoes">
        {arq.relacoes.map((item) => (
          <li key={item.relacao.id} className="mld-arq-relacao" data-ok={item.ok || undefined}>
            <div className="mld-arq-relacao__topo">
              <span className="mld-arq-relacao__icone" aria-hidden="true">
                {item.ok ? '✓' : '!'}
              </span>
              <span className="mld-arq-relacao__nome">{item.nome}</span>
              <span className="mld-arq-chip">{r.tipos[item.relacao.tipo]}</span>
              <span className="sr-only">{item.ok ? r.ok : r.quebrada}</span>
            </div>
            <p className="mld-fx-nota">{item.nota}</p>
            <div className="mld-arq-relacao__acoes">
              {item.conserto && aula.pecas ? (
                <button
                  type="button"
                  className="mld-fx-mini"
                  onClick={() => arq.consertar(item.relacao.id)}
                >
                  {item.conserto.texto}
                </button>
              ) : null}
              <button
                type="button"
                className="mld-fx-mini"
                aria-label={r.tirar(item.nome)}
                onClick={() => arq.tirarRelacao(item.relacao.id)}
              >
                ×
              </button>
            </div>
          </li>
        ))}
      </ul>
      {nova ? (
        <form
          aria-label={r.novaRotulo}
          className="mld-arq-nova"
          onSubmit={(event) => {
            event.preventDefault()
            arq.guardarRelacao()
          }}
        >
          <label className="mld-arq-campo">
            {r.primeira}
            <select
              name="relacao-origem"
              value={nova.a}
              onChange={(event) => arq.setNovaRelacao({ ...nova, a: event.target.value })}
            >
              {pecas.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mld-arq-campo">
            {r.tipo}
            <select
              name="relacao-tipo"
              value={nova.tipo}
              onChange={(event) =>
                arq.setNovaRelacao({
                  ...nova,
                  tipo: event.target.value as (typeof ARQUITETO_RELACAO_TIPOS)[number],
                })
              }
            >
              {ARQUITETO_RELACAO_TIPOS.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {r.tipos[tipo]}
                </option>
              ))}
            </select>
          </label>
          <label className="mld-arq-campo">
            {r.segunda}
            <select
              name="relacao-destino"
              value={nova.b}
              onChange={(event) => arq.setNovaRelacao({ ...nova, b: event.target.value })}
            >
              {pecas.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.name}
                </option>
              ))}
            </select>
          </label>
          <p className="mld-fx-nota">{copy.relacoesShift.segunda}</p>
          <div className="mld-fx-grade2">
            <button type="submit" className="mld-fx-azul">
              {r.guardar}
            </button>
            <button type="button" className="mld-fx-mini" onClick={arq.cancelarRelacao}>
              {r.cancelar}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="mld-fx-mini mld-fx-mini--opcao"
          onClick={arq.abrirNovaRelacao}
        >
          {r.nova}
        </button>
      )}
    </div>
  )
}

function CoresComNome({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const c = copy.pintar
  return (
    <div className="mld-arq-bloco">
      <Rotulo>{c.cores}</Rotulo>
      {arq.cores.length ? (
        <div className="mld-arq-cores">
          {arq.cores.map((cor) => (
            <div key={cor.id} className="mld-arq-cor">
              <button
                type="button"
                className="mld-arq-cor__usar"
                onClick={() => arq.pintarCor(cor)}
              >
                <span className="mld-arq-cor__amostra" style={{ background: cor.cor }} />
                {cor.nome}
              </button>
              <input
                name={`cor-${cor.id}`}
                type="color"
                aria-label={c.trocar(cor.nome)}
                defaultValue={cor.cor}
                key={cor.cor}
                className="mld-arq-cor__trocar"
                onBlur={(event) => arq.trocarCor(cor.id, event.currentTarget.value)}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="mld-fx-nota">{c.semCores}</p>
      )}
      <p className="mld-fx-nota">{c.nota}</p>
      <form
        className="mld-arq-nova-cor"
        onSubmit={(event) => {
          event.preventDefault()
          arq.guardarCor()
        }}
      >
        <label className="mld-arq-campo">
          {c.novaNome}
          <input
            name="nome-cor"
            type="text"
            value={arq.corNome}
            maxLength={60}
            onChange={(event) => arq.setCorNome(event.target.value)}
          />
        </label>
        <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
          {c.nova}
        </button>
      </form>
    </div>
  )
}

function PontoDeGiro({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const a = copy.animar
  return (
    <div className="mld-arq-bloco">
      <Rotulo>{a.pivo}</Rotulo>
      <fieldset aria-label={a.pivo} className="mld-fx-seg mld-arq-seg2">
        {(['meio', 'canto'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={arq.pivo === id}
            disabled={!arq.pieceId}
            onClick={() => arq.pickPivo(id)}
          >
            {a.pivos[id]}
          </button>
        ))}
      </fieldset>
      {arq.pivo ? <p className="mld-fx-nota">{a.pivoNota[arq.pivo]}</p> : null}
    </div>
  )
}

// ================================================================================================
// Rodada 2 (18/12/2026): escala pela finalidade, ferramentas novas, poses e critérios por vista.
// ================================================================================================

const EIXOS = ['X', 'Y', 'Z'] as const

/** Escala pela finalidade: a medida da escolha (ou do modelo) ao lado da Guardiã de 2 blocos. */
function Escala({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const e = copy.escala
  const m = arq.mais
  const medida = m.escala
  return (
    <section aria-label={e.rotulo} className="mld-arq-bloco mld-arq-escala">
      <Rotulo>{e.rotulo}</Rotulo>
      <fieldset aria-label={e.finalidade} className="mld-fx-seg mld-arq-seg4">
        {ARQUITETO_FINALIDADES.map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={m.finalidade === id}
            onClick={() => m.setFinalidade(id)}
          >
            {e.nomes[id]}
          </button>
        ))}
      </fieldset>
      {medida ? (
        <>
          <p className="mld-fx-nota">
            {e.medida[m.finalidade](
              e.blocos(arquitetoNumero(medida.altura)),
              e.blocos(arquitetoNumero(medida.largura)),
              medida.proporcao,
            )}
          </p>
          <p className="mld-arq-escala__frase" data-ok={medida.ok || undefined}>
            {medida.frase}
          </p>
          {m.escalaDoModelo ? <p className="mld-fx-nota">{e.oModelo}</p> : null}
        </>
      ) : (
        <p className="mld-fx-nota">{e.vazio}</p>
      )}
      <p className="mld-fx-nota">{e.nota}</p>
    </section>
  )
}

/** As ferramentas novas da prancha: Pivô, Puxar, Malha e Unir. Trancada na aula SOME. */
function FerramentasNovas({
  arq,
  novas = true,
  rotulo,
}: {
  arq: ArquitetoScene
  /** O Visionário (18/12/2026): as do Arquiteto já não são novas (sem selo nem carta). */
  novas?: boolean
  rotulo?: string
}): JSX.Element | null {
  const aula = useMoldaFaixaPode()
  const f = copy.ferramentas
  const m = arq.mais
  const liberada = (id: ArquitetoFerramentaId) =>
    id === 'pivo'
      ? aula.pode('model.pivot')
      : id === 'unir'
        ? aula.pecas
        : aula.pode('model.components')
  const lista = ARQUITETO_FERRAMENTAS.filter(liberada)
  if (!lista.length) return null
  const atual = m.ferramenta && liberada(m.ferramenta) ? m.ferramenta : null
  return (
    <section aria-label={rotulo ?? f.rotulo} className="mld-arq-bloco">
      <Rotulo>{rotulo ?? f.rotulo}</Rotulo>
      <fieldset aria-label={rotulo ?? f.rotulo} className="mld-arq-ferramentas">
        {lista.map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-mini mld-arq-ferramenta"
            aria-pressed={atual === id}
            title={`${f.nomes[id]} (${f.teclas[id]})`}
            onClick={() => m.pickFerramenta(id)}
          >
            {f.nomes[id]}
            {!novas || m.usadas.has(id) ? null : <span className="mld-arq-selo">{f.nova}</span>}
          </button>
        ))}
      </fieldset>
      {novas && atual && m.novidade === atual ? (
        <section aria-label={f.info[atual].titulo} className="mld-arq-novidade">
          <b className="mld-arq-novidade__titulo">{f.info[atual].titulo}</b>
          <p className="mld-fx-nota">
            <b>{f.oQueFaz}: </b>
            {f.info[atual].faz}
          </p>
          <p className="mld-fx-nota">
            <b>{f.quandoUsar}: </b>
            {f.info[atual].quando}
          </p>
          <button type="button" className="mld-fx-azul" onClick={m.fecharNovidade}>
            {f.usar}
          </button>
        </section>
      ) : null}
      {atual === 'pivo' ? (
        <>
          <Rotulo>{f.pivoNumeros}</Rotulo>
          <dl className="mld-arq-numeros">
            {EIXOS.map((nome, i) => (
              <div key={nome} className="mld-arq-numero" data-eixo={i}>
                <dt>{nome}</dt>
                <dd>{m.pivo ? arquitetoNumero(m.pivo[i]!) : '·'}</dd>
              </div>
            ))}
          </dl>
          <Rotulo>{f.pivoMover}</Rotulo>
          <div className="mld-fx-grade2">
            {EIXOS.flatMap((nome, i) =>
              ([-1, 1] as const).map((sinal) => (
                <button
                  key={`${nome}${sinal}`}
                  type="button"
                  className="mld-fx-mini"
                  disabled={!arq.pieceId}
                  onClick={() => m.moverPivo(i as ArquitetoEixo, sinal)}
                >
                  {f.pivoEixo(nome, sinal)}
                </button>
              )),
            )}
          </div>
          <button
            type="button"
            className="mld-fx-mini mld-fx-mini--opcao"
            disabled={!arq.pieceId}
            onClick={m.pivoNoMeio}
          >
            {f.pivoNoMeio}
          </button>
        </>
      ) : null}
      {atual === 'puxar' || atual === 'malha' ? (
        <>
          <Rotulo>{f.lado}</Rotulo>
          <fieldset aria-label={f.lado} className="mld-fx-seg mld-arq-lados">
            {ARQUITETO_LADOS.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-fx-pill"
                aria-pressed={m.lado === id}
                onClick={() => m.setLado(id)}
              >
                {f.lados[id]}
              </button>
            ))}
          </fieldset>
          {atual === 'puxar' ? (
            <button type="button" className="mld-fx-azul" disabled={!arq.pieceId} onClick={m.puxar}>
              {f.puxar}
            </button>
          ) : (
            <>
              <Rotulo>{f.malhaMover}</Rotulo>
              <div className="mld-fx-grade2">
                {EIXOS.flatMap((nome, i) =>
                  ([-1, 1] as const).map((sinal) => (
                    <button
                      key={`${nome}${sinal}`}
                      type="button"
                      className="mld-fx-mini"
                      disabled={!arq.pieceId}
                      onClick={() => m.mexerFace(i as ArquitetoEixo, sinal)}
                    >
                      {f.malhaEixo(nome, sinal)}
                    </button>
                  )),
                )}
              </div>
            </>
          )}
        </>
      ) : null}
      {atual === 'unir' ? (
        <>
          <p className="mld-fx-nota">{f.unirNota}</p>
          <button
            type="button"
            className="mld-fx-azul"
            aria-disabled={m.pecasEscolhidas < 2 || undefined}
            onClick={m.unir}
          >
            {f.unir}
          </button>
        </>
      ) : null}
    </section>
  )
}

/** Animar com 2 a 4 poses da peça escolhida (o clipe do documento). */
function Poses({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const p = copy.poses
  const m = arq.mais
  const lista = m.poses?.poses ?? null
  return (
    <section aria-label={p.rotulo} className="mld-arq-bloco">
      <Rotulo>{p.rotulo}</Rotulo>
      {!arq.pieceId ? (
        <p className="mld-fx-nota">{p.semPeca}</p>
      ) : !lista ? (
        <button type="button" className="mld-fx-mini mld-fx-mini--opcao" onClick={m.criarPoses}>
          {p.criar}
        </button>
      ) : (
        <>
          <ol className="mld-arq-poses">
            {lista.map((pose, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a pose É a posição dela na volta
                key={`${i}-${pose.nome}`}
                className="mld-arq-pose"
                data-escolhida={m.poseIdx === i || undefined}
              >
                <button
                  type="button"
                  className="mld-fx-mini mld-arq-pose__ver"
                  aria-pressed={m.poseIdx === i}
                  aria-label={p.mostrar(i + 1)}
                  onClick={() => m.escolherPose(i)}
                >
                  {i + 1}
                </button>
                <input
                  name={`pose-${i}`}
                  type="text"
                  aria-label={p.nome(i + 1)}
                  defaultValue={pose.nome}
                  key={pose.nome}
                  maxLength={20}
                  className="mld-arq-pose__nome"
                  onBlur={(event) => m.renomearPose(i, event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                  }}
                />
                <span className="mld-arq-chip">
                  {p.giro(pose.giro)} · {p.altura(arquitetoNumero(pose.altura))}
                </span>
                {lista.length > ARQUITETO_POSES_MIN ? (
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-label={p.tirar(i + 1)}
                    onClick={() => m.tirarPose(i)}
                  >
                    ×
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
          <div className="mld-fx-grade2">
            <button
              type="button"
              className="mld-fx-mini"
              onClick={() => m.mudarPose({ giro: -45 })}
            >
              {p.girarMenos}
            </button>
            <button type="button" className="mld-fx-mini" onClick={() => m.mudarPose({ giro: 45 })}>
              {p.girarMais}
            </button>
            <button
              type="button"
              className="mld-fx-mini"
              onClick={() => m.mudarPose({ altura: -0.5 })}
            >
              {p.descer}
            </button>
            <button
              type="button"
              className="mld-fx-mini"
              onClick={() => m.mudarPose({ altura: 0.5 })}
            >
              {p.subir}
            </button>
          </div>
          {lista.length < ARQUITETO_POSES_MAX ? (
            <button type="button" className="mld-fx-mini mld-fx-mini--opcao" onClick={m.maisPose}>
              {p.mais}
            </button>
          ) : null}
          <Rotulo>{p.segundos}</Rotulo>
          <fieldset aria-label={p.segundos} className="mld-fx-seg mld-arq-seg4">
            {ARQUITETO_POSES_SEGUNDOS.map((n) => (
              <button
                key={n}
                type="button"
                className="mld-fx-pill"
                aria-pressed={m.poses?.segundos === n}
                aria-label={p.seg(n)}
                onClick={() => m.segundosDasPoses(n)}
              >
                {n}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            className="mld-fx-azul"
            aria-pressed={m.tocandoPoses}
            onClick={m.tocarPoses}
          >
            {m.tocandoPoses ? p.parar : arq.mais.menosMovimento ? p.umPasso : p.tocar}
          </button>
          <button type="button" className="mld-fx-mini" onClick={m.tirarPoses}>
            {p.tirarTodas}
          </button>
        </>
      )}
      <p className="mld-fx-nota">{p.nota}</p>
    </section>
  )
}

const VISTA_VAZIA = ''

/** Os critérios com a vista em que se conferem (Hipótese, Conferido, Mudou depois, Não passou). */
function Criterios({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const k = copy.criterios
  const m = arq.mais
  const novo = m.novoCriterio
  return (
    <section aria-label={k.rotulo} className="mld-arq-bloco">
      <Rotulo>{k.rotulo}</Rotulo>
      <p className="mld-fx-nota">{k.nota}</p>
      {m.criteriosMudaram ? (
        <p role="status" className="mld-arq-mudaram">
          {k.mudaram(m.criteriosMudaram)}
        </p>
      ) : null}
      {m.criterios.length ? null : <p className="mld-fx-nota">{k.vazio}</p>}
      {m.criterios.map(({ criterio, estado, vista, aberta }) => (
        <section
          key={criterio.id}
          aria-label={criterio.nome}
          className="mld-inv-cartao mld-arq-criterio"
          data-estado={estado}
        >
          <div className="mld-fx-linha">
            <b className="mld-inv-cartao__titulo">{criterio.nome}</b>
            <span className="mld-inv-chip" data-estado={estado}>
              {k.estados[estado]}
            </span>
            <button
              type="button"
              className="mld-fx-mini"
              aria-label={k.tirar(criterio.nome)}
              onClick={() => m.tirarCriterio(criterio.id)}
            >
              ×
            </button>
          </div>
          <p className="mld-fx-nota">{k.aparece(vista ? k.vistas[vista] : k.semVista)}</p>
          {criterio.evidencia ? (
            <p className="mld-inv-cartao__texto">{k.evidencia(criterio.evidencia)}</p>
          ) : null}
          {aberta ? (
            <>
              <label className="mld-arq-campo">
                {k.vi}
                <input
                  name={`evidencia-${criterio.id}`}
                  type="text"
                  value={m.evidencias[criterio.id] ?? criterio.evidencia}
                  maxLength={ARQUITETO_WORK_LIMITS.texto}
                  placeholder={k.viDica}
                  onChange={(event) => m.setEvidencia(criterio.id, event.target.value)}
                />
              </label>
              <div className="mld-fx-grade2">
                <button
                  type="button"
                  className="mld-fx-mini mld-inv-conferi"
                  aria-pressed={estado === 'conferido'}
                  onClick={() => m.marcarCriterio(criterio.id, true)}
                >
                  {k.passou}
                </button>
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-pressed={estado === 'naoPassou'}
                  onClick={() => m.marcarCriterio(criterio.id, false)}
                >
                  {k.naoPassou}
                </button>
              </div>
            </>
          ) : vista ? (
            <button
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={() => m.abrirVista(vista)}
            >
              {k.abrir[vista]}
            </button>
          ) : null}
        </section>
      ))}
      {novo ? (
        <form
          aria-label={k.novo}
          className="mld-arq-nova"
          onSubmit={(event) => {
            event.preventDefault()
            m.guardarCriterio()
          }}
        >
          <label className="mld-arq-campo">
            {k.nome}
            <input
              name="criterio-nome"
              type="text"
              value={novo.nome}
              maxLength={ARQUITETO_WORK_LIMITS.nome}
              placeholder={k.nomeDica}
              onChange={(event) => m.setNovoCriterio({ ...novo, nome: event.target.value })}
            />
          </label>
          <label className="mld-arq-campo">
            {k.vista}
            <select
              name="criterio-vista"
              value={novo.vista}
              onChange={(event) =>
                m.setNovoCriterio({
                  ...novo,
                  vista: event.target.value as ArquitetoVista | typeof VISTA_VAZIA,
                })
              }
            >
              {ARQUITETO_VISTAS.map((id) => (
                <option key={id} value={id}>
                  {k.vistas[id]}
                </option>
              ))}
              <option value={VISTA_VAZIA}>{k.semVista}</option>
            </select>
          </label>
          <div className="mld-fx-grade2">
            <button type="submit" className="mld-fx-azul">
              {k.guardar}
            </button>
            <button type="button" className="mld-fx-mini" onClick={() => m.setNovoCriterio(null)}>
              {copy.relacoes.cancelar}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="mld-fx-mini mld-fx-mini--opcao"
          onClick={() => m.setNovoCriterio({ nome: '', vista: m.vistaAberta ?? 'frente' })}
        >
          {k.novo}
        </button>
      )}
    </section>
  )
}

// As partes que o Visionário (18/12/2026) reusa na coluna dele (a mesma oficina, nunca uma cópia).
export {
  CoresComNome as ArquitetoCoresComNome,
  FerramentasNovas as ArquitetoFerramentas,
  PontoDeGiro as ArquitetoPontoDeGiro,
  Poses as ArquitetoPoses,
  Prever as ArquitetoPrever,
  Referencial as ArquitetoReferencial,
  Relacoes as ArquitetoRelacoes,
  Rotulo as ArquitetoRotulo,
}
