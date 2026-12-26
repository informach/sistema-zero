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
import type { PaineisDaBarra } from '@sistemazero/ui/kids'
import {
  Ajuste,
  Ajustes,
  Botao,
  LadoDaFerramenta,
  NomeDoPedaco,
  Pedaco,
  Selo,
} from '@sistemazero/ui/kids'
import { RodapeDaFerramenta } from '@sistemazero/ui/kids/galeria'
import { Eye, Ruler, Scissors, X } from 'lucide-react'
import type { JSX } from 'react'
import {
  ARQUITETO_SCENE_COPY,
  VISIONARIO_SCENE_COPY,
  type VisionarioTarefaId,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { paineisDoArquiteto } from './ArquitetoPaineis'
import {
  ArquitetoCoresComNome,
  ArquitetoFerramentas,
  ArquitetoGuardiaBotao,
  ArquitetoPontoDeGiro,
  ArquitetoPoses,
  ArquitetoPrever,
  ArquitetoReferencial,
} from './ArquitetoSceneParts'
import { type MoldaFaixaPode, useMoldaFaixaPode } from './faixaNaAula'
import {
  InventorAnimar,
  InventorEscolhida,
  InventorMontar,
  InventorPintar,
  InventorStageLayer,
  teclasDoInventor,
} from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioTestar } from './VisionarioTestar'
import { VisionarioChave as Chave } from './VisionarioUi'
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

/**
 * As tarefas que a aula deixa ver (fora da aula, todas): Pintar só com cor liberada e Animar só com
 * `animate.create`. Trancada SOME.
 */
export function visionarioTarefasDaAula(aula: MoldaFaixaPode): readonly VisionarioTarefaId[] {
  return VISIONARIO_TAREFAS.filter(
    (id) => (id !== 'pintar' || aula.cor) && (id !== 'animar' || aula.pode('animate.create')),
  )
}

/** Os botões da barra: a Proposta e a Entrega são desta faixa. */
export const paineisDoVisionario = (
  vis: VisionarioScene,
  arq: ArquitetoScene,
  inv: InventorScene,
): PaineisDaBarra => ({
  ids: ['proposta', 'decisoes', 'versoes', 'entrega', 'apoios'],
  aberto: vis.painel ?? paineisDoArquiteto(arq, inv).aberto,
  trocar: (id) =>
    id === 'proposta' || id === 'entrega' || id === 'apoios'
      ? vis.openPainel(id)
      : paineisDoArquiteto(arq, inv).trocar(id),
})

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
    <div className="mld-alto">
      <Ajustes nome={copy.tarefas.group} juntos>
        {visionarioTarefasDaAula(aula).map((id) => (
          <Ajuste key={id} escolhido={vis.tarefa === id} onClick={() => vis.pickTarefa(id)}>
            {copy.tarefas[id]}
            {id === 'testar' && arq.quebradas ? (
              <span className="mld-conta">{arq.quebradas}</span>
            ) : null}
          </Ajuste>
        ))}
      </Ajustes>
      <span className="mld-cresce" />
      <Selo>{copy.metros.bloco(visionarioMetros(vis.escala))}</Selo>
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
          className="mld-guardia"
        />
      ) : null}
      {vis.estudo ? (
        <div role="status" className="mld-estudo">
          <span>{copy.estudo.faixa(copy.apoios.estudos[vis.estudo.id].nome)}</span>
          <Ajuste onClick={vis.voltarDoEstudo}>{copy.estudo.voltar}</Ajuste>
        </div>
      ) : null}
      {vis.tarefa === 'vistas' && vis.cartao ? (
        <section
          aria-label={conica ? copy.vistas.distorce : copy.vistas.naoMostra}
          className="mld-aviso-da-vista"
        >
          <NomeDoPedaco>{conica ? copy.vistas.distorce : copy.vistas.naoMostra}</NomeDoPedaco>
          {vis.cartao === 'iso' ? <p className="kz-apoio">{copy.vistas.iso}</p> : null}
          {conica ? (
            <p className="kz-apoio">{copy.vistas.conica}</p>
          ) : (
            arq.naoMostra.map((texto) => (
              <p key={texto} className="kz-apoio">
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
    <LadoDaFerramenta rotulo={copy.coluna[tarefa]}>
      {tarefa === 'montar' ? (
        <>
          <InventorEscolhida kit={inv} document={document} />
          <ArquitetoReferencial
            arq={arq}
            valores={vis.numeros}
            rotulo={copy.metros.rotulo}
            notaExtra={`${copy.metros.bloco(visionarioMetros(vis.escala))}. ${copy.metros.nota}`}
          />
          <Pedaco nome={copy.pivo.rotulo} abre>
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
          </Pedaco>
          <ArquitetoFerramentas arq={arq} novas={false} rotulo={copy.ferramentas} />
          <Cotas vis={vis} abre />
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
          <InventorEscolhida kit={inv} document={document} />
          <ArquitetoCoresComNome arq={arq} />
          <InventorPintar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'animar' ? (
        <>
          <InventorEscolhida kit={inv} document={document} />
          {aula.pode('model.pivot') ? <ArquitetoPontoDeGiro arq={arq} /> : null}
          <Pedaco nome={copy.pivo.rotulo}>
            <Pivo vis={vis} />
          </Pedaco>
          <ArquitetoPoses arq={arq} />
          <InventorAnimar kit={inv} document={document} />
        </>
      ) : null}
      {tarefa === 'testar' ? (
        <VisionarioTestar vis={vis} arq={arq} inv={inv} document={document} />
      ) : null}
    </LadoDaFerramenta>
  )
}

function Pivo({ vis }: { vis: VisionarioScene }): JSX.Element {
  const p = vis.pivoMetros
  return <p className="kz-apoio">{p ? copy.pivo.texto(p[0], p[1], p[2]) : copy.pivo.sem}</p>
}

function Isolar({ vis }: { vis: VisionarioScene }): JSX.Element {
  return (
    <>
      <Ajuste escolhido={vis.isolar} desenho={<Eye aria-hidden />} onClick={vis.toggleIsolar}>
        {vis.isolar ? copy.isolar.todas : copy.isolar.ver}
      </Ajuste>
      <p className="kz-apoio">{copy.isolar.nota}</p>
    </>
  )
}

/** A ferramenta Cotas (K), nova nesta faixa: medidas em metros desenhadas no modelo. */
function Cotas({ vis, abre = false }: { vis: VisionarioScene; abre?: boolean }): JSX.Element {
  const k = copy.cotas
  return (
    <Pedaco
      nome={k.rotulo}
      abre={abre}
      aberto
      chamado={vis.cotasOn ? 'cotas' : null}
      selo={abre && !vis.cotasUsadas ? <Selo tipo="feito">{k.nova}</Selo> : null}
    >
      <Ajuste
        escolhido={vis.cotasOn}
        desenho={<Ruler aria-hidden />}
        title={`${k.nome} (${k.tecla})`}
        aria-keyshortcuts={k.tecla}
        onClick={vis.pickCotas}
      >
        {k.nome}
      </Ajuste>
      {vis.cotasOn && vis.novidade ? (
        <section aria-label={k.nome} className="mld-caixa">
          <b className="kz-nome">{k.nome}</b>
          <p className="kz-apoio">
            <b>{k.oQueFaz}: </b>
            {k.faz}
          </p>
          <p className="kz-apoio">
            <b>{k.quandoUsar}: </b>
            {k.quando}
          </p>
          <Botao papel="projeto" onClick={vis.fecharNovidade}>
            {k.usar}
          </Botao>
          {/* Numa cópia do modelo; na aula (e com outro estudo aberto) não aparece. */}
          {vis.podeEstudar ? (
            <Ajuste onClick={vis.experimentarCotas}>{k.experimentar}</Ajuste>
          ) : null}
        </section>
      ) : null}
      {vis.cotasOn ? (
        <Ajustes colunas={2}>
          {VISIONARIO_EIXOS.map((eixo) => (
            <Ajuste key={eixo} disabled={!vis.pieceId} onClick={() => vis.cotar(eixo)}>
              {k.cotar[eixo]}
            </Ajuste>
          ))}
        </Ajustes>
      ) : null}
      {vis.cotas.length ? (
        <ul className="mld-lista">
          {vis.cotas.map((linha) => {
            const nome = vis.nomeDe(linha.cota.peca)
            return (
              <li key={linha.cota.id} className="mld-item">
                <span>{k.item(nome, linha.cota.eixo, linha.rotulo)}</span>
                <Ajuste
                  jeito="so-desenho"
                  desenho={<X aria-hidden />}
                  aria-label={k.tirar(nome, linha.cota.eixo)}
                  onClick={() => vis.tirarCota(linha.cota.id)}
                />
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="kz-apoio">{k.vazio}</p>
      )}
      <p className="kz-apoio">{k.nota}</p>
    </Pedaco>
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
      <Pedaco nome={e.rotulo}>
        <Ajustes nome={e.metrosPorBloco} colunas="linha">
          {VISIONARIO_ESCALAS.map((valor) => (
            <Ajuste
              key={valor}
              escolhido={vis.escala === valor}
              onClick={() => vis.pickEscala(valor)}
            >
              {visionarioMetros(valor)}
            </Ajuste>
          ))}
        </Ajustes>
        <p className="kz-apoio">{e.nota[String(vis.escala) as '0.5' | '0.8' | '1']}</p>
      </Pedaco>
      <Pedaco nome={e.medidas}>
        <dl className="mld-ficha">
          <div>
            <dt>{e.guardia}</dt>
            <dd>{m ? visionarioMetros(m.guardia) : '·'}</dd>
          </div>
          {m?.escolhida ? (
            <div>
              <dt>{e.escolhida}</dt>
              <dd>
                {visionarioMetros(m.escolhida.altura)} × {visionarioMetros(m.escolhida.largura)}
              </dd>
            </div>
          ) : null}
          {m?.modelo ? (
            <div>
              <dt>{e.modelo}</dt>
              <dd>
                {visionarioMetros(m.modelo.altura)} × {visionarioMetros(m.modelo.largura)},{' '}
                {e.fundo(visionarioMetros(m.modelo.fundo))}
              </dd>
            </div>
          ) : null}
        </dl>
        {folga !== null ? (
          <p className="kz-apoio" data-ok={folga >= -0.005 || undefined}>
            {Math.abs(folga) < 0.005
              ? e.raspando
              : folga > 0
                ? e.folga(visionarioMetros(folga))
                : e.naoPassa(visionarioMetros(-folga))}
          </p>
        ) : null}
      </Pedaco>
      <Pedaco nome={e.escalar}>
        <Ajustes nome={e.escalar} colunas="linha">
          {VISIONARIO_FATORES.map((f) => (
            <Ajuste key={f} escolhido={vis.fator === f} onClick={() => vis.pickFator(f)}>
              {FATOR_NOME[String(f) as '1' | '1.5' | '2']}
            </Ajuste>
          ))}
        </Ajustes>
        {vis.crescer ? (
          <table className="kz-nome">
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
        <p className="kz-apoio">{vis.fator === 1 ? e.notaUm : e.notaFator}</p>
        {aula.pecas && vis.fator !== 1 ? (
          <Botao papel="projeto" onClick={vis.aplicarFator}>
            {e.aplicar(FATOR_NOME[String(vis.fator) as '1.5' | '2'])}
          </Botao>
        ) : null}
      </Pedaco>
    </>
  )
}

/** Vistas e projeções: o que cada uma mostra e distorce. */
function Vistas({ vis, inv }: { vis: VisionarioScene; inv: InventorScene }): JSX.Element {
  const v = copy.vistas
  return (
    <>
      {inv.vista === 'perspectiva' ? (
        <Pedaco nome={v.projecao}>
          <Ajustes nome={v.projecao} colunas="linha">
            {VISIONARIO_PROJECOES.map((id) => (
              <Ajuste key={id} escolhido={vis.projecao === id} onClick={() => vis.pickProjecao(id)}>
                {v.projecoes[id]}
              </Ajuste>
            ))}
          </Ajustes>
        </Pedaco>
      ) : null}
      <Pedaco nome={v.rotulo}>
        <ul className="mld-lista">
          {VISIONARIO_VISTAS_CARTAO.map((id) => (
            <li key={id} className="mld-caixa" data-atual={vis.cartao === id || undefined}>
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
        <p className="kz-apoio">{v.medir}</p>
      </Pedaco>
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
    <Pedaco nome={k.rotulo}>
      <Ajuste
        desenho={<Scissors aria-hidden />}
        escolhido={!!corte}
        title={`${k.nome} (${k.tecla})`}
        aria-keyshortcuts={k.tecla}
        onClick={vis.pickCorte}
      >
        {k.nome}
        {vis.corteUsado ? null : <Selo tipo="feito">{k.nova}</Selo>}
      </Ajuste>
      {corte && vis.novidadeCorte ? (
        <section aria-label={k.nome} className="mld-caixa">
          <b className="kz-nome">{k.nome}</b>
          <p className="kz-apoio">
            <b>{k.oQueFaz}: </b>
            {k.faz}
          </p>
          <p className="kz-apoio">
            <b>{k.quandoUsar}: </b>
            {k.quando}
          </p>
          <Botao papel="projeto" onClick={vis.fecharNovidadeCorte}>
            {k.usar}
          </Botao>
        </section>
      ) : null}
      {corte ? (
        <>
          <Ajustes nome={k.eixos.group} colunas="linha">
            {EIXOS_DO_CORTE.map((eixo) => (
              <Ajuste
                key={eixo}
                escolhido={corte.eixo === eixo}
                onClick={() => vis.pickEixoCorte(eixo)}
              >
                {k.eixos[eixo]}
              </Ajuste>
            ))}
          </Ajustes>
          <div className="mld-corte">
            <span className="kz-apoio" aria-hidden="true">
              {k.onde}
              <b>{k.valor(valor)}</b>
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
          <Ajustes colunas={2}>
            <Ajuste escolhido={corte.invertido} onClick={vis.inverterCorte}>
              {k.inverter}
            </Ajuste>
            <Ajuste onClick={vis.tirarCorte}>{k.tirar}</Ajuste>
          </Ajustes>
        </>
      ) : null}
      <p className="kz-apoio">{k.nota}</p>
    </Pedaco>
  )
}

/** O Zappy só aparece quando a pessoa pede a dica. */
export function VisionarioFooter({
  vis,
  inv,
}: {
  vis: VisionarioScene
  inv: InventorScene
}): JSX.Element {
  const dica = copy.dica[vis.tarefa]
  return (
    <RodapeDaFerramenta
      dica={vis.dica ? dica : inv.phrase.text}
      // O texto da pessoa (nomes, testes) fica só na tela: o Ouvir lê a frase fixa da tarefa.
      ouvir={vis.dica ? dica : inv.phrase.own ? copy.frase[vis.tarefa] : inv.phrase.text}
      zappy={vis.dica}
      pedirDica={{ aberta: vis.dica, onClick: vis.toggleDica }}
      teclas={
        inv.apoios.atalhos
          ? [
              ...teclasDoInventor(),
              [copy.cotas.tecla, copy.rodape.atalhos.cotas],
              [copy.corte.tecla, copy.rodape.atalhos.corte],
            ]
          : []
      }
    />
  )
}
