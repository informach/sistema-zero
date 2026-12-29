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
import type { CorDeFuncao } from '@sistemazero/ui/kids'
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CampoDeLista,
  Instrumento,
  LadoDaFerramenta,
  NomeDoPedaco,
  Pedaco,
  Selo,
} from '@sistemazero/ui/kids'
import { ArrowUpFromLine, Combine, Crosshair, Grid3x3, type LucideIcon, X } from 'lucide-react'
import type { JSX } from 'react'
import {
  ARQUITETO_SCENE_COPY,
  type ArquitetoTarefaId,
  INVENTOR_SCENE_COPY,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { SeloDoEstado } from '../SeloDoEstado'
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

/** O alto do palco: as seis tarefas, o referencial em uso e a Guardiã ao lado. */
export function ArquitetoStageTop({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const aula = useMoldaFaixaPode()
  return (
    <div className="mld-alto">
      <Ajustes nome={copy.tarefas.group} juntos>
        {arquitetoTarefasDaAula(aula).map((id) => (
          <Ajuste key={id} escolhido={arq.tarefa === id} onClick={() => arq.pickTarefa(id)}>
            {copy.tarefas[id]}
            {id === 'relacoes' && arq.quebradas ? (
              <span className="mld-conta">{arq.quebradas}</span>
            ) : null}
          </Ajuste>
        ))}
      </Ajustes>
      <span className="mld-cresce" />
      <Selo>{copy.referencial.chip[arq.ref]}</Selo>
      <ArquitetoGuardiaBotao arq={arq} />
    </div>
  )
}

/** O botão "Guardiã ao lado" com a lista dos desenhos do Pinta (o Visionário também usa). */
export function ArquitetoGuardiaBotao({ arq }: { arq: ArquitetoScene }): JSX.Element {
  return (
    <span className="mld-abre">
      <Ajuste escolhido={arq.guardiaOn} onClick={arq.toggleGuardia}>
        {copy.guardia.botao}
      </Ajuste>
      {arq.guardiaLista ? (
        <section aria-label={copy.guardia.titulo} className="mld-abre__lista">
          {arq.guardiaLista.length ? (
            arq.guardiaLista.map((item) => (
              <Ajuste key={item.id} onClick={() => arq.chooseGuardia(item.id)}>
                {item.name}
              </Ajuste>
            ))
          ) : (
            <span className="kz-apoio">{copy.guardia.semDesenho}</span>
          )}
          <Ajuste onClick={arq.closeGuardiaLista}>{INVENTOR_SCENE_COPY.panels.close}</Ajuste>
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
          className="mld-guardia"
        />
      ) : null}
      {arq.tarefa !== 'conferir' ? (
        <section aria-label={copy.vistas.rotulo} className="mld-aviso-da-vista">
          <NomeDoPedaco>{copy.vistas.rotulo}</NomeDoPedaco>
          {arq.naoMostra.map((texto) => (
            <p key={texto} className="kz-apoio">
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
    <LadoDaFerramenta rotulo={copy.coluna[tarefa]}>
      {tarefa === 'montar' ? (
        <>
          <InventorEscolhida kit={inv} document={document} />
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
          <InventorEscolhida kit={inv} document={document} />
          <CoresComNome arq={arq} />
          <InventorPintar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'animar' ? (
        <>
          <InventorEscolhida kit={inv} document={document} />
          {aula.pode('model.pivot') ? <PontoDeGiro arq={arq} /> : null}
          <Poses arq={arq} />
          <InventorAnimar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'conferir' ? (
        <>
          <Criterios arq={arq} />
          <InventorConferir kit={inv} abre />
        </>
      ) : null}
    </LadoDaFerramenta>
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
    <Pedaco nome={r.rotulo} abre aberto>
      <Ajustes nome={r.rotulo} colunas="linha">
        {ARQUITETO_REFERENCIAIS.map((id) => (
          <Ajuste key={id} escolhido={arq.ref === id} onClick={() => arq.pickRef(id)}>
            {r.nome[id]}
          </Ajuste>
        ))}
      </Ajustes>
      <p className="kz-apoio">{r.explica[arq.ref]}</p>
      <NomeDoPedaco>{rotulo ?? copy.numeros.rotulo}</NomeDoPedaco>
      <dl className="mld-numeros">
        {nomes.map((nome, i) => (
          <div key={nome} data-eixo={i}>
            <dt>{nome}</dt>
            <dd>{numeros?.[i] ?? '·'}</dd>
          </div>
        ))}
      </dl>
      <p className="kz-apoio">{nota}</p>
      {notaExtra ? <p className="kz-apoio">{notaExtra}</p> : null}
      {arq.pieceId && aula.pecas ? (
        <>
          <NomeDoPedaco>
            {copy.mover.rotulo(mover === 'peca' ? 'X e Z da peça' : 'X e Z do mundo')}
          </NomeDoPedaco>
          <Ajustes colunas={2}>
            {(['X', 'Z'] as const).flatMap((eixo) =>
              ([-1, 1] as const).map((sinal) => (
                <Ajuste key={`${eixo}${sinal}`} onClick={() => arq.moverNoReferencial(eixo, sinal)}>
                  {copy.mover.eixo(eixo, mover, sinal)}
                </Ajuste>
              )),
            )}
          </Ajustes>
        </>
      ) : null}
    </Pedaco>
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
    <svg width="96" height="80" viewBox={`${x0} ${z0} ${w} ${h}`} aria-hidden="true">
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
      <Pedaco nome={copy.coluna.prever}>
        <p className="kz-apoio">{copy.semPeca}</p>
        <Registro arq={arq} />
      </Pedaco>
    )
  const passos = [
    { id: 'girar', texto: p.girar, ref: false },
    { id: 'mover', texto: p.moverEm(arq.refPasso), ref: true },
  ]
  const ordem = arq.ordem === 'girar' ? passos : [passos[1]!, passos[0]!]
  const pode = !!arq.previsao && !arq.aplicado
  return (
    <Pedaco nome={p.rotulo(inv.quemNome)}>
      <p className="kz-apoio">{p.explica}</p>
      <ol className="mld-lista">
        {ordem.map((passo, i) => (
          <li key={passo.id} className="mld-item">
            <span className="mld-numero" aria-hidden="true">
              {i + 1}
            </span>
            <span className="mld-cresce">{passo.texto}</span>
            {passo.ref ? (
              <Ajuste onClick={arq.trocarRefPasso}>{p.refBotao[arq.refPasso]}</Ajuste>
            ) : null}
          </li>
        ))}
      </ol>
      <Ajuste onClick={arq.trocarOrdem}>{p.trocarOrdem}</Ajuste>
      <NomeDoPedaco>{p.previsao}</NomeDoPedaco>
      <Ajustes nome={p.opcoesRotulo} colunas={3}>
        {(['A', 'B', 'C'] as const).map((letra: ArquitetoLetra) => (
          <Ajuste
            key={letra}
            jeito="embaixo"
            className="mld-previsao"
            escolhido={arq.previsao === letra}
            aria-label={p.opcao(letra)}
            onClick={() => arq.marcarPrevisao(letra)}
          >
            {arq.prever ? (
              <MiniMapa agora={arq.prever.agora} alvo={arq.prever.opcoes[letra]} />
            ) : null}
            {letra}
          </Ajuste>
        ))}
      </Ajustes>
      <p className="kz-apoio">{p.opcoesNota}</p>
      <Botao
        papel={pode ? 'projeto' : 'outro'}
        cheio
        aria-disabled={!pode && !arq.aplicado ? true : undefined}
        onClick={arq.aplicar}
      >
        {arq.aplicado ? p.desfazer : arq.previsao ? p.aplicar : p.marqueAntes}
      </Botao>
      {arq.aplicado ? (
        <div className="mld-caixa" data-bateu={arq.aplicado.bateu || undefined}>
          <p role="status" className="kz-apoio">
            {arq.aplicado.bateu
              ? p.bateu(arq.aplicado.previu, arq.aplicado.deu)
              : p.outra(arq.aplicado.previu, arq.aplicado.deu)}
          </p>
          <p className="kz-apoio">{arq.aplicado.porque}</p>
        </div>
      ) : null}
      <Registro arq={arq} />
    </Pedaco>
  )
}

function Registro({ arq }: { arq: ArquitetoScene }): JSX.Element {
  return (
    <section aria-label={copy.prever.registro} className="kz-pedaco">
      <NomeDoPedaco>{copy.prever.registro}</NomeDoPedaco>
      {arq.previsoes.length ? (
        arq.previsoes.map((item) => (
          <p key={item.id} className="kz-apoio" data-acertou={item.acertou || undefined}>
            {item.texto}
          </p>
        ))
      ) : (
        <p className="kz-apoio">{copy.prever.semRegistro}</p>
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
    <Pedaco nome={r.rotulo}>
      <p className="kz-apoio">{r.explica}</p>
      <p className="kz-apoio">{copy.relacoesShift.nota}</p>
      {arq.relacoes.length ? null : <p className="kz-apoio">{r.vazio}</p>}
      <ul className="mld-lista">
        {arq.relacoes.map((item) => (
          <li key={item.relacao.id} className="mld-caixa" data-ok={item.ok || undefined}>
            <div className="mld-item">
              <span className="mld-cresce">{item.nome}</span>
              <SeloDoEstado estado={item.ok ? 'passou' : 'mudou'}>
                {item.ok ? r.ok : r.quebrada}
              </SeloDoEstado>
            </div>
            <p className="kz-apoio">
              {r.tipos[item.relacao.tipo]}. {item.nota}
            </p>
            <div className="mld-item">
              {item.conserto && aula.pecas ? (
                <Ajuste onClick={() => arq.consertar(item.relacao.id)}>
                  {item.conserto.texto}
                </Ajuste>
              ) : null}
              <Ajuste
                jeito="so-desenho"
                desenho={<X aria-hidden />}
                aria-label={r.tirar(item.nome)}
                onClick={() => arq.tirarRelacao(item.relacao.id)}
              />
            </div>
          </li>
        ))}
      </ul>
      {nova ? (
        <form
          aria-label={r.novaRotulo}
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            arq.guardarRelacao()
          }}
        >
          <CampoDeLista
            rotulo={r.primeira}
            name="relacao-origem"
            value={nova.a}
            onChange={(event) => arq.setNovaRelacao({ ...nova, a: event.target.value })}
          >
            {pecas.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name}
              </option>
            ))}
          </CampoDeLista>
          <Ajustes nome={r.tipo} escrito colunas={2}>
            {ARQUITETO_RELACAO_TIPOS.map((tipo) => (
              <Ajuste
                key={tipo}
                nome={r.tipos[tipo]}
                escolhido={nova.tipo === tipo}
                onClick={() => arq.setNovaRelacao({ ...nova, tipo })}
              />
            ))}
          </Ajustes>
          <CampoDeLista
            rotulo={r.segunda}
            name="relacao-destino"
            value={nova.b}
            onChange={(event) => arq.setNovaRelacao({ ...nova, b: event.target.value })}
          >
            {pecas.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name}
              </option>
            ))}
          </CampoDeLista>
          <p className="kz-apoio">{copy.relacoesShift.segunda}</p>
          <Ajustes colunas={2}>
            <Botao type="submit" papel="projeto">
              {r.guardar}
            </Botao>
            <Ajuste onClick={arq.cancelarRelacao}>{r.cancelar}</Ajuste>
          </Ajustes>
        </form>
      ) : (
        <Ajuste onClick={arq.abrirNovaRelacao}>{r.nova}</Ajuste>
      )}
    </Pedaco>
  )
}

function CoresComNome({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const c = copy.pintar
  return (
    <Pedaco nome={c.cores}>
      {arq.cores.length ? (
        <div className="mld-lista">
          {arq.cores.map((cor) => (
            <div key={cor.id} className="mld-item">
              <Ajuste
                className="mld-cor-com-nome"
                desenho={<span className="mld-parte__cor" style={{ background: cor.cor }} />}
                onClick={() => arq.pintarCor(cor)}
              >
                {cor.nome}
              </Ajuste>
              <input
                name={`cor-${cor.id}`}
                type="color"
                aria-label={c.trocar(cor.nome)}
                defaultValue={cor.cor}
                key={cor.cor}
                className="mld-trocar-cor"
                onBlur={(event) => arq.trocarCor(cor.id, event.currentTarget.value)}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="kz-apoio">{c.semCores}</p>
      )}
      <p className="kz-apoio">{c.nota}</p>
      <form
        className="mld-caixa"
        onSubmit={(event) => {
          event.preventDefault()
          arq.guardarCor()
        }}
      >
        <Campo
          rotulo={c.novaNome}
          name="nome-cor"
          value={arq.corNome}
          maxLength={60}
          onChange={(event) => arq.setCorNome(event.target.value)}
        />
        <Ajuste type="submit">{c.nova}</Ajuste>
      </form>
    </Pedaco>
  )
}

function PontoDeGiro({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const a = copy.animar
  return (
    <Pedaco nome={a.pivo}>
      <Ajustes nome={a.pivo} colunas="linha">
        {(['meio', 'canto'] as const).map((id) => (
          <Ajuste
            key={id}
            escolhido={arq.pivo === id}
            disabled={!arq.pieceId}
            onClick={() => arq.pickPivo(id)}
          >
            {a.pivos[id]}
          </Ajuste>
        ))}
      </Ajustes>
      {arq.pivo ? <p className="kz-apoio">{a.pivoNota[arq.pivo]}</p> : null}
    </Pedaco>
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
    <Pedaco nome={e.rotulo} abre>
      <Ajustes nome={e.finalidade} colunas="linha">
        {ARQUITETO_FINALIDADES.map((id) => (
          <Ajuste key={id} escolhido={m.finalidade === id} onClick={() => m.setFinalidade(id)}>
            {e.nomes[id]}
          </Ajuste>
        ))}
      </Ajustes>
      {medida ? (
        <>
          <p className="kz-apoio">
            {e.medida[m.finalidade](
              e.blocos(arquitetoNumero(medida.altura)),
              e.blocos(arquitetoNumero(medida.largura)),
              medida.proporcao,
            )}
          </p>
          <p className="kz-apoio" data-ok={medida.ok || undefined}>
            {medida.frase}
          </p>
          {m.escalaDoModelo ? <p className="kz-apoio">{e.oModelo}</p> : null}
        </>
      ) : (
        <p className="kz-apoio">{e.vazio}</p>
      )}
      <p className="kz-apoio">{e.nota}</p>
    </Pedaco>
  )
}

const FERRAMENTA = {
  pivo: { cor: 'vermelho', desenho: Crosshair },
  puxar: { cor: 'azul', desenho: ArrowUpFromLine },
  malha: { cor: 'roxo', desenho: Grid3x3 },
  unir: { cor: 'teal', desenho: Combine },
} as const satisfies Record<ArquitetoFerramentaId, { cor: CorDeFuncao; desenho: LucideIcon }>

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
    <Pedaco nome={rotulo ?? f.rotulo} abre aberto={novas} chamado={atual}>
      <Ajustes nome={rotulo ?? f.rotulo} colunas={4}>
        {lista.map((id) => {
          const Desenho = FERRAMENTA[id].desenho
          return (
            <Instrumento
              key={id}
              nome={f.nomes[id]}
              cor={FERRAMENTA[id].cor}
              desenho={<Desenho size={22} aria-hidden />}
              escolhido={atual === id}
              tecla={f.teclas[id]}
              novo={novas && !m.usadas.has(id) && f.nova}
              title={`${f.nomes[id]} (${f.teclas[id]})`}
              onClick={() => m.pickFerramenta(id)}
            />
          )
        })}
      </Ajustes>
      {novas && atual && m.novidade === atual ? (
        <section aria-label={f.info[atual].titulo} className="mld-caixa">
          <b className="kz-nome">{f.info[atual].titulo}</b>
          <p className="kz-apoio">
            <b>{f.oQueFaz}: </b>
            {f.info[atual].faz}
          </p>
          <p className="kz-apoio">
            <b>{f.quandoUsar}: </b>
            {f.info[atual].quando}
          </p>
          <Botao papel="projeto" onClick={m.fecharNovidade}>
            {f.usar}
          </Botao>
        </section>
      ) : null}
      {atual === 'pivo' ? (
        <>
          <NomeDoPedaco>{f.pivoNumeros}</NomeDoPedaco>
          <dl className="mld-numeros">
            {EIXOS.map((nome, i) => (
              <div key={nome} data-eixo={i}>
                <dt>{nome}</dt>
                <dd>{m.pivo ? arquitetoNumero(m.pivo[i]!) : '·'}</dd>
              </div>
            ))}
          </dl>
          <NomeDoPedaco>{f.pivoMover}</NomeDoPedaco>
          <Ajustes colunas={2}>
            {EIXOS.flatMap((nome, i) =>
              ([-1, 1] as const).map((sinal) => (
                <Ajuste
                  key={`${nome}${sinal}`}
                  disabled={!arq.pieceId}
                  onClick={() => m.moverPivo(i as ArquitetoEixo, sinal)}
                >
                  {f.pivoEixo(nome, sinal)}
                </Ajuste>
              )),
            )}
          </Ajustes>
          <Ajuste disabled={!arq.pieceId} onClick={m.pivoNoMeio}>
            {f.pivoNoMeio}
          </Ajuste>
        </>
      ) : null}
      {atual === 'puxar' || atual === 'malha' ? (
        <>
          <NomeDoPedaco>{f.lado}</NomeDoPedaco>
          <Ajustes nome={f.lado} colunas="linha">
            {ARQUITETO_LADOS.map((id) => (
              <Ajuste key={id} escolhido={m.lado === id} onClick={() => m.setLado(id)}>
                {f.lados[id]}
              </Ajuste>
            ))}
          </Ajustes>
          {atual === 'puxar' ? (
            <Botao papel="projeto" disabled={!arq.pieceId} onClick={m.puxar}>
              {f.puxar}
            </Botao>
          ) : (
            <>
              <NomeDoPedaco>{f.malhaMover}</NomeDoPedaco>
              <Ajustes colunas={2}>
                {EIXOS.flatMap((nome, i) =>
                  ([-1, 1] as const).map((sinal) => (
                    <Ajuste
                      key={`${nome}${sinal}`}
                      disabled={!arq.pieceId}
                      onClick={() => m.mexerFace(i as ArquitetoEixo, sinal)}
                    >
                      {f.malhaEixo(nome, sinal)}
                    </Ajuste>
                  )),
                )}
              </Ajustes>
            </>
          )}
        </>
      ) : null}
      {atual === 'unir' ? (
        <>
          <p className="kz-apoio">{f.unirNota}</p>
          <Botao
            papel="projeto"
            aria-disabled={m.pecasEscolhidas < 2 || undefined}
            onClick={m.unir}
          >
            {f.unir}
          </Botao>
        </>
      ) : null}
    </Pedaco>
  )
}

/** Animar com 2 a 4 poses da peça escolhida (o clipe do documento). */
function Poses({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const p = copy.poses
  const m = arq.mais
  const lista = m.poses?.poses ?? null
  return (
    <Pedaco nome={p.rotulo}>
      {!arq.pieceId ? (
        <p className="kz-apoio">{p.semPeca}</p>
      ) : !lista ? (
        <Ajuste onClick={m.criarPoses}>{p.criar}</Ajuste>
      ) : (
        <>
          <ol className="mld-lista">
            {lista.map((pose, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a pose É a posição dela na volta
                key={`${i}-${pose.nome}`}
                className="mld-item"
                data-escolhida={m.poseIdx === i || undefined}
              >
                <Ajuste
                  escolhido={m.poseIdx === i}
                  aria-label={p.mostrar(i + 1)}
                  onClick={() => m.escolherPose(i)}
                >
                  {i + 1}
                </Ajuste>
                <input
                  name={`pose-${i}`}
                  type="text"
                  aria-label={p.nome(i + 1)}
                  defaultValue={pose.nome}
                  key={pose.nome}
                  maxLength={20}
                  className="kz-campo__caixa mld-cresce"
                  onBlur={(event) => m.renomearPose(i, event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                  }}
                />
                <Selo>
                  {p.giro(pose.giro)} · {p.altura(arquitetoNumero(pose.altura))}
                </Selo>
                {lista.length > ARQUITETO_POSES_MIN ? (
                  <Ajuste
                    jeito="so-desenho"
                    desenho={<X aria-hidden />}
                    aria-label={p.tirar(i + 1)}
                    onClick={() => m.tirarPose(i)}
                  />
                ) : null}
              </li>
            ))}
          </ol>
          <Ajustes colunas={2}>
            <Ajuste onClick={() => m.mudarPose({ giro: -45 })}>{p.girarMenos}</Ajuste>
            <Ajuste onClick={() => m.mudarPose({ giro: 45 })}>{p.girarMais}</Ajuste>
            <Ajuste onClick={() => m.mudarPose({ altura: -0.5 })}>{p.descer}</Ajuste>
            <Ajuste onClick={() => m.mudarPose({ altura: 0.5 })}>{p.subir}</Ajuste>
          </Ajustes>
          {lista.length < ARQUITETO_POSES_MAX ? (
            <Ajuste onClick={m.maisPose}>{p.mais}</Ajuste>
          ) : null}
          <NomeDoPedaco>{p.segundos}</NomeDoPedaco>
          <Ajustes nome={p.segundos} colunas="linha">
            {ARQUITETO_POSES_SEGUNDOS.map((n) => (
              <Ajuste
                key={n}
                escolhido={m.poses?.segundos === n}
                aria-label={p.seg(n)}
                onClick={() => m.segundosDasPoses(n)}
              >
                {n}
              </Ajuste>
            ))}
          </Ajustes>
          <Botao papel="projeto" aria-pressed={m.tocandoPoses} onClick={m.tocarPoses}>
            {m.tocandoPoses ? p.parar : arq.mais.menosMovimento ? p.umPasso : p.tocar}
          </Botao>
          <Ajuste onClick={m.tirarPoses}>{p.tirarTodas}</Ajuste>
        </>
      )}
      <p className="kz-apoio">{p.nota}</p>
    </Pedaco>
  )
}

const VISTA_VAZIA = ''

/** Os critérios com a vista em que se conferem (Hipótese, Conferido, Mudou depois, Não passou). */
function Criterios({ arq }: { arq: ArquitetoScene }): JSX.Element {
  const k = copy.criterios
  const m = arq.mais
  const novo = m.novoCriterio
  return (
    <Pedaco nome={k.rotulo}>
      <p className="kz-apoio">{k.nota}</p>
      {m.criteriosMudaram ? (
        <p role="status" className="kz-apoio">
          {k.mudaram(m.criteriosMudaram)}
        </p>
      ) : null}
      {m.criterios.length ? null : <p className="kz-apoio">{k.vazio}</p>}
      {m.criterios.map(({ criterio, estado, vista, aberta }) => (
        <section
          key={criterio.id}
          aria-label={criterio.nome}
          className="mld-caixa"
          data-estado={estado}
        >
          <div className="kz-linha">
            <b className="mld-cresce">{criterio.nome}</b>
            <SeloDoEstado estado={estado}>{k.estados[estado]}</SeloDoEstado>
            <Ajuste
              jeito="so-desenho"
              desenho={<X aria-hidden />}
              aria-label={k.tirar(criterio.nome)}
              onClick={() => m.tirarCriterio(criterio.id)}
            />
          </div>
          <p className="kz-apoio">{k.aparece(vista ? k.vistas[vista] : k.semVista)}</p>
          {criterio.evidencia ? (
            <p className="kz-apoio">{k.evidencia(criterio.evidencia)}</p>
          ) : null}
          {aberta ? (
            <>
              <Campo
                rotulo={k.vi}
                name={`evidencia-${criterio.id}`}
                value={m.evidencias[criterio.id] ?? criterio.evidencia}
                maxLength={ARQUITETO_WORK_LIMITS.texto}
                placeholder={k.viDica}
                onChange={(event) => m.setEvidencia(criterio.id, event.target.value)}
              />
              <Ajustes colunas={2}>
                <Ajuste
                  escolhido={estado === 'conferido'}
                  onClick={() => m.marcarCriterio(criterio.id, true)}
                >
                  {k.passou}
                </Ajuste>
                <Ajuste
                  escolhido={estado === 'naoPassou'}
                  onClick={() => m.marcarCriterio(criterio.id, false)}
                >
                  {k.naoPassou}
                </Ajuste>
              </Ajustes>
            </>
          ) : vista ? (
            <Ajuste onClick={() => m.abrirVista(vista)}>{k.abrir[vista]}</Ajuste>
          ) : null}
        </section>
      ))}
      {novo ? (
        <form
          aria-label={k.novo}
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            m.guardarCriterio()
          }}
        >
          <Campo
            rotulo={k.nome}
            name="criterio-nome"
            value={novo.nome}
            maxLength={ARQUITETO_WORK_LIMITS.nome}
            placeholder={k.nomeDica}
            onChange={(event) => m.setNovoCriterio({ ...novo, nome: event.target.value })}
          />
          <CampoDeLista
            rotulo={k.vista}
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
          </CampoDeLista>
          <Ajustes colunas={2}>
            <Botao type="submit" papel="projeto">
              {k.guardar}
            </Botao>
            <Ajuste onClick={() => m.setNovoCriterio(null)}>{copy.relacoes.cancelar}</Ajuste>
          </Ajustes>
        </form>
      ) : (
        <Ajuste onClick={() => m.setNovoCriterio({ nome: '', vista: m.vistaAberta ?? 'frente' })}>
          {k.novo}
        </Ajuste>
      )}
    </Pedaco>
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
}
