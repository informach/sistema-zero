/**
 * As partes da tela do Molda do Visionário (18/12/2026, canvas "Pinta e Molda para o Visionário").
 * Só DESENHAM: o estado e as ações moram no `useVisionarioScene` (e, por baixo, no
 * `useArquitetoScene` e no `useInventorScene`). Reusam as partes do Arquiteto (referencial, Prever,
 * relações, cores com nome, ponto de giro, poses, ferramentas, o painel de decisões) e do Inventor
 * (escolhida, montar, pintar, animar, conferir, painel, camada do palco): a mesma oficina, nunca uma
 * cópia. O Testar mora em `VisionarioTestar.tsx` e os painéis em `VisionarioPaineis.tsx`.
 *
 * O texto da pessoa (nomes, testes, critérios, créditos) fica só na tela; o Ouvir lê só as frases
 * fixas da plataforma.
 */
import { VISIONARIO_ESCALAS } from '@sistemazero/core/creations/visionario-work'
import { type JSX, useState } from 'react'
import {
  ARQUITETO_SCENE_COPY,
  VISIONARIO_SCENE_COPY,
  type VisionarioTarefaId,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import type { MoldaPlatformListen } from '../../../appContext'
import { ArquitetoBarTools } from './ArquitetoPaineis'
import {
  ArquitetoCoresComNome,
  ArquitetoFerramentas,
  ArquitetoGuardiaBotao,
  ArquitetoPontoDeGiro,
  ArquitetoPoses,
  ArquitetoPrever,
  ArquitetoReferencial,
} from './ArquitetoSceneParts'
import { FAISCA_ZAPPY_SRC, FaiscaListen } from './FaiscaZappy'
import { type MoldaFaixaPode, useMoldaFaixaPode } from './faixaNaAula'
import {
  InventorAnimar,
  InventorEscolhida,
  InventorMontar,
  InventorPintar,
  InventorStageLayer,
} from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import { type InventorScene, inventorTecla } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioTestar } from './VisionarioTestar'
import { VisionarioChave as Chave, VisionarioRotulo as Rotulo } from './VisionarioUi'
import {
  VISIONARIO_EIXOS,
  VISIONARIO_FATORES,
  VISIONARIO_PROJECOES,
  VISIONARIO_TAREFAS,
  VISIONARIO_VISTAS_CARTAO,
  visionarioMetros,
  visionarioNumero,
} from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY
const arqCopy = ARQUITETO_SCENE_COPY

function Icone({ d }: { d: string }): JSX.Element {
  return (
    <svg
      width={19}
      height={19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

const ICONE = {
  proposta: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z',
  versoes: 'M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  entrega: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',
  apoios: 'M4 6h16M4 12h16M4 18h10',
} as const

/**
 * As tarefas que a aula deixa ver (fora da aula, todas): Pintar só com cor liberada e Animar só com
 * `animate.create`. Trancada SOME.
 */
export function visionarioTarefasDaAula(aula: MoldaFaixaPode): readonly VisionarioTarefaId[] {
  return VISIONARIO_TAREFAS.filter(
    (id) => (id !== 'pintar' || aula.cor) && (id !== 'animar' || aula.pode('animate.create')),
  )
}

/** Os botões da barra: Proposta, Decisões, Versões, Entrega e Apoios (um painel por vez). */
export function VisionarioBarTools({
  vis,
  arq,
  inv,
}: {
  vis: VisionarioScene
  arq: ArquitetoScene
  inv: InventorScene
}): JSX.Element {
  const botao = (id: 'proposta' | 'entrega' | 'apoios') => (
    <button
      key={id}
      type="button"
      className="mld-fx-pill mld-fx-pill--barra"
      aria-expanded={vis.painel === id}
      onClick={() => vis.openPainel(id)}
    >
      <Icone d={ICONE[id]} />
      {copy.barra[id]}
    </button>
  )
  return (
    <>
      {botao('proposta')}
      <ArquitetoBarTools arq={arq} />
      <button
        type="button"
        className="mld-fx-pill mld-fx-pill--barra"
        aria-expanded={inv.painel === 'versoes'}
        onClick={() => inv.openPainel('versoes')}
      >
        <Icone d={ICONE.versoes} />
        {copy.barra.versoes}
      </button>
      {botao('entrega')}
      {botao('apoios')}
    </>
  )
}

/** O alto do palco: as seis tarefas, quanto vale um bloco e a Guardiã ao lado. */
export function VisionarioStageTop({
  vis,
  arq,
}: {
  vis: VisionarioScene
  arq: ArquitetoScene
}): JSX.Element {
  const aula = useMoldaFaixaPode()
  return (
    <div className="mld-inv-topo mld-arq-topo mld-vis-topo">
      <fieldset
        aria-label={copy.tarefas.group}
        className="mld-fx-seg mld-inv-tarefas mld-arq-tarefas"
      >
        {visionarioTarefasDaAula(aula).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={vis.tarefa === id}
            onClick={() => vis.pickTarefa(id)}
          >
            {copy.tarefas[id]}
            {id === 'testar' && arq.quebradas ? (
              <span className="mld-arq-alerta">{arq.quebradas}</span>
            ) : null}
          </button>
        ))}
      </fieldset>
      <span className="mld-fx-olhar__space" />
      <span className="mld-arq-chip mld-vis-bloco">
        {copy.metros.bloco(visionarioMetros(vis.escala))}
      </span>
      <ArquitetoGuardiaBotao arq={arq} />
    </div>
  )
}

/** Por cima do 3D: a camada do Inventor, a Guardiã, o estudo aberto e o cartão das vistas. */
export function VisionarioStageLayer({
  vis,
  arq,
  inv,
  name,
}: {
  vis: VisionarioScene
  arq: ArquitetoScene
  inv: InventorScene
  name: string
}): JSX.Element {
  const conica = vis.cartao === 'conica'
  return (
    <>
      <InventorStageLayer kit={inv} name={name} />
      {arq.guardiaOn && arq.guardia ? (
        <img
          src={arq.guardia.url}
          alt={arqCopy.guardia.alt}
          draggable={false}
          className="mld-arq-guardia"
        />
      ) : null}
      {vis.estudo ? (
        <div role="status" className="mld-vis-estudo">
          <span>{copy.estudo.faixa(copy.apoios.estudos[vis.estudo.id].nome)}</span>
          <button type="button" className="mld-fx-mini" onClick={vis.voltarDoEstudo}>
            {copy.estudo.voltar}
          </button>
        </div>
      ) : null}
      {vis.tarefa === 'vistas' && vis.cartao ? (
        <section
          aria-label={conica ? copy.vistas.distorce : copy.vistas.naoMostra}
          className="mld-arq-esconde"
        >
          <Rotulo>{conica ? copy.vistas.distorce : copy.vistas.naoMostra}</Rotulo>
          {vis.cartao === 'iso' ? (
            <p className="mld-arq-esconde__texto">{copy.vistas.iso}</p>
          ) : null}
          {conica ? (
            <p className="mld-arq-esconde__texto">{copy.vistas.conica}</p>
          ) : (
            arq.naoMostra.map((texto) => (
              <p key={texto} className="mld-arq-esconde__texto">
                {texto}
              </p>
            ))
          )}
        </section>
      ) : null}
    </>
  )
}

/** A coluna da direita: a de cada tarefa. */
export function VisionarioSide({
  vis,
  arq,
  inv,
  document,
}: {
  vis: VisionarioScene
  arq: ArquitetoScene
  inv: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const aula = useMoldaFaixaPode()
  const tarefa = vis.tarefa
  return (
    <aside
      aria-label={copy.coluna[tarefa]}
      className="mld-fx-side mld-inv-side mld-arq-side mld-vis-side"
    >
      {tarefa === 'montar' ? (
        <>
          <InventorEscolhida kit={inv} />
          <ArquitetoReferencial
            arq={arq}
            valores={vis.numeros}
            rotulo={copy.metros.rotulo}
            notaExtra={`${copy.metros.bloco(visionarioMetros(vis.escala))}. ${copy.metros.nota}`}
          />
          <Pivo vis={vis} />
          <Isolar vis={vis} />
          {aula.pecas ? (
            <>
              <Chave
                nome={copy.prever.nome}
                texto={copy.prever.texto}
                on={vis.prever}
                onToggle={vis.togglePrever}
              />
              {vis.prever ? <ArquitetoPrever arq={arq} inv={inv} /> : null}
            </>
          ) : null}
          <ArquitetoFerramentas arq={arq} novas={false} rotulo={copy.ferramentas} />
          <Cotas vis={vis} />
          <InventorMontar kit={inv} document={document} teclas />
        </>
      ) : null}
      {tarefa === 'escala' ? (
        <>
          <Escala vis={vis} />
          <Cotas vis={vis} />
        </>
      ) : null}
      {tarefa === 'vistas' ? <Vistas vis={vis} inv={inv} /> : null}
      {tarefa === 'pintar' ? (
        <>
          <InventorEscolhida kit={inv} />
          <ArquitetoCoresComNome arq={arq} />
          <InventorPintar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'animar' ? (
        <>
          <InventorEscolhida kit={inv} />
          {aula.pode('model.pivot') ? <ArquitetoPontoDeGiro arq={arq} /> : null}
          <Pivo vis={vis} />
          <ArquitetoPoses arq={arq} />
          <InventorAnimar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'testar' ? (
        <VisionarioTestar vis={vis} arq={arq} inv={inv} document={document} />
      ) : null}
    </aside>
  )
}

function Pivo({ vis }: { vis: VisionarioScene }): JSX.Element {
  const p = vis.pivoMetros
  return (
    <section aria-label={copy.pivo.rotulo} className="mld-arq-bloco">
      <Rotulo>{copy.pivo.rotulo}</Rotulo>
      <p className="mld-fx-nota">{p ? copy.pivo.texto(p[0], p[1], p[2]) : copy.pivo.sem}</p>
    </section>
  )
}

function Isolar({ vis }: { vis: VisionarioScene }): JSX.Element {
  return (
    <div className="mld-arq-bloco">
      <button
        type="button"
        className="mld-fx-mini mld-fx-mini--opcao"
        aria-pressed={vis.isolar}
        onClick={vis.toggleIsolar}
      >
        {vis.isolar ? copy.isolar.todas : copy.isolar.ver}
      </button>
      <p className="mld-fx-nota">{copy.isolar.nota}</p>
    </div>
  )
}

/** A ferramenta Cotas (K), nova nesta faixa: medidas em metros desenhadas no modelo. */
function Cotas({ vis }: { vis: VisionarioScene }): JSX.Element {
  const k = copy.cotas
  return (
    <section aria-label={k.rotulo} className="mld-arq-bloco">
      <Rotulo>{k.rotulo}</Rotulo>
      <button
        type="button"
        className="mld-fx-mini mld-arq-ferramenta"
        aria-pressed={vis.cotasOn}
        title={`${k.nome} (${k.tecla})`}
        aria-keyshortcuts={k.tecla}
        onClick={vis.pickCotas}
      >
        {k.nome}
        {vis.cotasUsadas ? null : <span className="mld-arq-selo mld-vis-novo">{k.nova}</span>}
      </button>
      {vis.cotasOn && vis.novidade ? (
        <section aria-label={k.nome} className="mld-arq-novidade mld-vis-novidade">
          <b className="mld-arq-novidade__titulo">{k.nome}</b>
          <p className="mld-fx-nota">
            <b>{k.oQueFaz}: </b>
            {k.faz}
          </p>
          <p className="mld-fx-nota">
            <b>{k.quandoUsar}: </b>
            {k.quando}
          </p>
          <button type="button" className="mld-fx-azul" onClick={vis.fecharNovidade}>
            {k.usar}
          </button>
          {/* Numa cópia do modelo; na aula (e com outro estudo aberto) não aparece. */}
          {vis.podeEstudar ? (
            <button
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={vis.experimentarCotas}
            >
              {k.experimentar}
            </button>
          ) : null}
        </section>
      ) : null}
      {vis.cotasOn ? (
        <div className="mld-fx-grade2">
          {VISIONARIO_EIXOS.map((eixo) => (
            <button
              key={eixo}
              type="button"
              className="mld-fx-mini"
              disabled={!vis.pieceId}
              onClick={() => vis.cotar(eixo)}
            >
              {k.cotar[eixo]}
            </button>
          ))}
        </div>
      ) : null}
      {vis.cotas.length ? (
        <ul className="mld-inv-lista mld-vis-cotas">
          {vis.cotas.map((linha) => {
            const nome = vis.nomeDe(linha.cota.peca)
            return (
              <li key={linha.cota.id} className="mld-vis-cota">
                <span>{k.item(nome, linha.cota.eixo, linha.rotulo)}</span>
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-label={k.tirar(nome, linha.cota.eixo)}
                  onClick={() => vis.tirarCota(linha.cota.id)}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mld-fx-nota">{k.vazio}</p>
      )}
      <p className="mld-fx-nota">{k.nota}</p>
    </section>
  )
}

const FATOR_NOME = copy.escala.fatores

/** Escala do projeto (metros por bloco), medidas pelo uso e escalar o modelo inteiro. */
function Escala({ vis }: { vis: VisionarioScene }): JSX.Element {
  const e = copy.escala
  const aula = useMoldaFaixaPode()
  const m = vis.medidas
  const folga = m?.escolhida ? m.escolhida.altura - m.guardia : null
  return (
    <>
      <section aria-label={e.rotulo} className="mld-arq-bloco">
        <Rotulo>{e.rotulo}</Rotulo>
        <fieldset aria-label={e.metrosPorBloco} className="mld-fx-seg mld-arq-seg3">
          {VISIONARIO_ESCALAS.map((valor) => (
            <button
              key={valor}
              type="button"
              className="mld-fx-pill"
              aria-pressed={vis.escala === valor}
              onClick={() => vis.pickEscala(valor)}
            >
              {visionarioMetros(valor)}
            </button>
          ))}
        </fieldset>
        <p className="mld-fx-nota mld-vis-escala__nota">
          {e.nota[String(vis.escala) as '0.5' | '0.8' | '1']}
        </p>
      </section>
      <section aria-label={e.medidas} className="mld-arq-bloco">
        <Rotulo>{e.medidas}</Rotulo>
        <dl className="mld-inv-ficha mld-vis-medidas">
          <div className="mld-inv-ficha__linha">
            <dt>{e.guardia}</dt>
            <dd>{m ? visionarioMetros(m.guardia) : '·'}</dd>
          </div>
          {m?.escolhida ? (
            <div className="mld-inv-ficha__linha">
              <dt>{e.escolhida}</dt>
              <dd>
                {visionarioMetros(m.escolhida.altura)} × {visionarioMetros(m.escolhida.largura)}
              </dd>
            </div>
          ) : null}
          {m?.modelo ? (
            <div className="mld-inv-ficha__linha">
              <dt>{e.modelo}</dt>
              <dd>
                {visionarioMetros(m.modelo.altura)} × {visionarioMetros(m.modelo.largura)},{' '}
                {e.fundo(visionarioMetros(m.modelo.fundo))}
              </dd>
            </div>
          ) : null}
        </dl>
        {folga !== null ? (
          <p className="mld-arq-escala__frase" data-ok={folga >= -0.005 || undefined}>
            {Math.abs(folga) < 0.005
              ? e.raspando
              : folga > 0
                ? e.folga(visionarioMetros(folga))
                : e.naoPassa(visionarioMetros(-folga))}
          </p>
        ) : null}
      </section>
      <section aria-label={e.escalar} className="mld-arq-bloco">
        <Rotulo>{e.escalar}</Rotulo>
        <fieldset aria-label={e.escalar} className="mld-fx-seg mld-arq-seg3">
          {VISIONARIO_FATORES.map((f) => (
            <button
              key={f}
              type="button"
              className="mld-fx-pill"
              aria-pressed={vis.fator === f}
              onClick={() => vis.pickFator(f)}
            >
              {FATOR_NOME[String(f) as '1' | '1.5' | '2']}
            </button>
          ))}
        </fieldset>
        {vis.crescer ? (
          <table className="mld-vis-crescer">
            <tbody>
              {(
                [
                  ['comprimento', vis.crescer.vezes.comprimento, vis.crescer.comprimento, 'm'],
                  ['area', vis.crescer.vezes.area, vis.crescer.area, 'm²'],
                  ['volume', vis.crescer.vezes.volume, vis.crescer.volume, 'm³'],
                ] as const
              ).map(([id, vezes, valor, unidade]) => (
                <tr key={id} data-crescer={id}>
                  <th scope="row">{e.crescer[id]}</th>
                  <td>{e.vezes(visionarioNumero(vezes))}</td>
                  <td>{visionarioMetros(valor, unidade)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <p className="mld-fx-nota">{vis.fator === 1 ? e.notaUm : e.notaFator}</p>
        {aula.pecas && vis.fator !== 1 ? (
          <button type="button" className="mld-fx-azul" onClick={vis.aplicarFator}>
            {e.aplicar(FATOR_NOME[String(vis.fator) as '1.5' | '2'])}
          </button>
        ) : null}
      </section>
    </>
  )
}

/** Vistas e projeções: o que cada uma mostra e distorce. */
function Vistas({ vis, inv }: { vis: VisionarioScene; inv: InventorScene }): JSX.Element {
  const v = copy.vistas
  return (
    <>
      {inv.vista === 'perspectiva' ? (
        <section aria-label={v.projecao} className="mld-arq-bloco">
          <Rotulo>{v.projecao}</Rotulo>
          <fieldset aria-label={v.projecao} className="mld-fx-seg mld-arq-seg2">
            {VISIONARIO_PROJECOES.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-fx-pill"
                aria-pressed={vis.projecao === id}
                onClick={() => vis.pickProjecao(id)}
              >
                {v.projecoes[id]}
              </button>
            ))}
          </fieldset>
        </section>
      ) : null}
      <section aria-label={v.rotulo} className="mld-arq-bloco">
        <Rotulo>{v.rotulo}</Rotulo>
        <ul className="mld-inv-lista mld-vis-vistas">
          {VISIONARIO_VISTAS_CARTAO.map((id) => (
            <li key={id} className="mld-vis-vista" data-atual={vis.cartao === id || undefined}>
              <b>{v.cartao[id].nome}</b>
              <span>
                <b>{v.mostra}</b> {v.cartao[id].mostra}
              </span>
              <span>
                <b>{v.esconde}</b> {v.cartao[id].esconde}
              </span>
            </li>
          ))}
        </ul>
        <p className="mld-fx-nota">{v.medir}</p>
      </section>
      <Corte vis={vis} />
    </>
  )
}

const EIXOS_DO_CORTE = ['z', 'x', 'y'] as const

/**
 * O Corte (C), novo nesta faixa: um plano que corta o modelo SÓ NA TELA para ver dentro. Frente |
 * Lado | Cima, a régua de onde o corte passa, inverter o lado e tirar. Estado da sessão.
 */
function Corte({ vis }: { vis: VisionarioScene }): JSX.Element {
  const k = copy.corte
  const corte = vis.corte
  const valor = corte ? Math.round(corte.t * 100) : 50
  return (
    <section aria-label={k.rotulo} className="mld-arq-bloco mld-vis-corte">
      <Rotulo>{k.rotulo}</Rotulo>
      <button
        type="button"
        className="mld-fx-mini mld-arq-ferramenta"
        aria-pressed={!!corte}
        title={`${k.nome} (${k.tecla})`}
        aria-keyshortcuts={k.tecla}
        onClick={vis.pickCorte}
      >
        {k.nome}
        {vis.corteUsado ? null : <span className="mld-arq-selo mld-vis-novo">{k.nova}</span>}
      </button>
      {corte && vis.novidadeCorte ? (
        <section aria-label={k.nome} className="mld-arq-novidade mld-vis-novidade">
          <b className="mld-arq-novidade__titulo">{k.nome}</b>
          <p className="mld-fx-nota">
            <b>{k.oQueFaz}: </b>
            {k.faz}
          </p>
          <p className="mld-fx-nota">
            <b>{k.quandoUsar}: </b>
            {k.quando}
          </p>
          <button type="button" className="mld-fx-azul" onClick={vis.fecharNovidadeCorte}>
            {k.usar}
          </button>
        </section>
      ) : null}
      {corte ? (
        <>
          <fieldset aria-label={k.eixos.group} className="mld-fx-seg mld-arq-seg3">
            {EIXOS_DO_CORTE.map((eixo) => (
              <button
                key={eixo}
                type="button"
                className="mld-fx-pill"
                aria-pressed={corte.eixo === eixo}
                onClick={() => vis.pickEixoCorte(eixo)}
              >
                {k.eixos[eixo]}
              </button>
            ))}
          </fieldset>
          <div className="mld-vis-corte__regua">
            <span className="mld-vis-corte__rotulo" aria-hidden="true">
              {k.onde}
              <b className="mld-vis-corte__valor">{k.valor(valor)}</b>
            </span>
            <input
              type="range"
              name="posicao-do-corte"
              min={0}
              max={100}
              step={1}
              value={valor}
              aria-label={k.onde}
              aria-valuetext={k.valor(valor)}
              onChange={(event) => vis.moverCorte(Number(event.currentTarget.value))}
            />
          </div>
          <div className="mld-fx-grade2">
            <button
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              aria-pressed={corte.invertido}
              onClick={vis.inverterCorte}
            >
              {k.inverter}
            </button>
            <button type="button" className="mld-fx-mini" onClick={vis.tirarCorte}>
              {k.tirar}
            </button>
          </div>
        </>
      ) : null}
      <p className="mld-fx-nota">{k.nota}</p>
    </section>
  )
}

/**
 * O rodapé: a linha de estado e o Ouvir (só frases fixas), os atalhos e o "Pedir uma dica". O Zappy
 * só aparece quando a pessoa pede a dica.
 */
export function VisionarioFooter({
  vis,
  inv,
  listen,
}: {
  vis: VisionarioScene
  inv: InventorScene
  listen?: MoldaPlatformListen
}): JSX.Element {
  const [missing, setMissing] = useState(false)
  const dica = copy.dica[vis.tarefa]
  return (
    <footer className="mld-inv-rodape mld-vis-rodape" data-dica={vis.dica || undefined}>
      {vis.dica && !missing ? (
        <img
          src={FAISCA_ZAPPY_SRC}
          alt=""
          width={32}
          height={32}
          className="mld-inv-rodape__zappy"
          onError={() => setMissing(true)}
        />
      ) : null}
      <p role="status" aria-live="polite" className="mld-inv-rodape__dica">
        {vis.dica ? dica : inv.phrase.text}
      </p>
      {/* O texto da pessoa (nomes, testes) fica só na tela: o Ouvir lê a frase fixa da tarefa. */}
      <FaiscaListen
        text={vis.dica ? dica : inv.phrase.own ? copy.frase[vis.tarefa] : inv.phrase.text}
        listen={listen}
      />
      <button
        type="button"
        className="mld-fx-mini mld-vis-pedir"
        aria-pressed={vis.dica}
        onClick={vis.toggleDica}
      >
        {vis.dica ? copy.rodape.fechar : copy.rodape.pedir}
      </button>
      {inv.apoios.atalhos ? (
        <span className="mld-inv-atalhos">
          <span className="mld-inv-tecla">{inventorTecla('tool.move').toUpperCase()}</span>
          {copy.rodape.atalhos.mover}
          <span className="mld-inv-tecla">{inventorTecla('tool.rotate').toUpperCase()}</span>
          {copy.rodape.atalhos.girar}
          <span className="mld-inv-tecla">{inventorTecla('tool.scale').toUpperCase()}</span>
          {copy.rodape.atalhos.tamanho}
          <span className="mld-inv-tecla">1–5</span>
          {copy.rodape.atalhos.vistas}
          <span className="mld-inv-tecla">{copy.cotas.tecla}</span>
          {copy.rodape.atalhos.cotas}
          <span className="mld-inv-tecla">{copy.corte.tecla}</span>
          {copy.rodape.atalhos.corte}
        </span>
      ) : null}
    </footer>
  )
}
