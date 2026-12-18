/**
 * O Testar do Molda do Visionário (18/12/2026): Pessoas (a tarefa, o consentimento só na tela, os
 * registros com rótulo e sem nome, o resumo e "Virar decisão"), Custo (triângulos, peso do .glb pelo
 * Conferir do Inventor, a meta escrita na Proposta) e Coerência (as Relações do Arquiteto). Só
 * desenha: estado e ações no `useVisionarioScene`.
 */
import {
  VISIONARIO_BATE,
  VISIONARIO_WORK_LIMITS,
} from '@sistemazero/core/creations/visionario-work'
import type { JSX } from 'react'
import { VISIONARIO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { ArquitetoRelacoes } from './ArquitetoSceneParts'
import { InventorConferir } from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioChave as Chave, VisionarioRotulo as Rotulo } from './VisionarioUi'
import { visionarioMetros } from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY

/** Testar: Pessoas (na aula, só quando a parte pede), Custo e Coerência. */
export function VisionarioTestar({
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
  const t = copy.testar
  const aba = vis.abas.includes(vis.aba) ? vis.aba : (vis.abas[0] ?? 'custo')
  return (
    <>
      <fieldset aria-label={t.group} className="mld-fx-seg mld-arq-seg3">
        {vis.abas.map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={aba === id}
            onClick={() => vis.pickAba(id)}
          >
            {t.abas[id]}
          </button>
        ))}
      </fieldset>
      {aba === 'pessoas' ? <Pessoas vis={vis} /> : null}
      {aba === 'custo' ? <Custo vis={vis} inv={inv} /> : null}
      {aba === 'coerencia' ? (
        <>
          <p className="mld-fx-nota">{t.coerencia.nota}</p>
          <ArquitetoRelacoes arq={arq} document={document} />
        </>
      ) : null}
    </>
  )
}

function Pessoas({ vis }: { vis: VisionarioScene }): JSX.Element {
  const p = copy.testar.pessoas
  const pronto = vis.topou && vis.podeParar
  const r = vis.resumo
  return (
    <>
      <section aria-label={p.tarefa} className="mld-arq-bloco">
        <label className="mld-arq-campo">
          {p.tarefa}
          <input
            name="teste-tarefa"
            type="text"
            value={vis.tarefaTexto}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={p.tarefaDica}
            onChange={(event) => vis.setTarefaTexto(event.target.value)}
          />
        </label>
        <p className="mld-fx-nota">{p.tarefaNota}</p>
        {vis.induz.length ? (
          <p role="status" className="mld-vis-aviso">
            {p.induz(vis.induz.map((w) => `"${w}"`).join(', '))}
          </p>
        ) : null}
        <Chave nome={p.topou} on={vis.topou} onToggle={() => vis.setTopou(!vis.topou)} />
        <Chave
          nome={p.podeParar}
          on={vis.podeParar}
          onToggle={() => vis.setPodeParar(!vis.podeParar)}
        />
        <p className="mld-fx-nota">{p.consentimento}</p>
      </section>
      {pronto ? (
        <form
          aria-label={p.registrar}
          className="mld-arq-nova"
          onSubmit={(event) => {
            event.preventDefault()
            vis.registrar()
          }}
        >
          <label className="mld-arq-campo">
            {p.quem}
            <input
              name="teste-quem"
              type="text"
              value={vis.quem}
              maxLength={VISIONARIO_WORK_LIMITS.quem}
              placeholder={p.quemDica}
              onChange={(event) => vis.setQuem(event.target.value)}
            />
          </label>
          <p className="mld-fx-nota">{p.quemNota}</p>
          <label className="mld-arq-campo">
            {p.fez}
            <input
              name="teste-fez"
              type="text"
              value={vis.fez}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={p.fezDica}
              onChange={(event) => vis.setFez(event.target.value)}
            />
          </label>
          <fieldset aria-label={p.bate} className="mld-fx-seg mld-arq-seg3">
            {VISIONARIO_BATE.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-fx-pill"
                aria-pressed={vis.bate === id}
                onClick={() => vis.setBate(id)}
              >
                {p.bates[id]}
              </button>
            ))}
          </fieldset>
          <label className="mld-arq-campo">
            {p.barreira}
            <input
              name="teste-barreira"
              type="text"
              value={vis.barreira}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={p.barreiraDica}
              onChange={(event) => vis.setBarreira(event.target.value)}
            />
          </label>
          {vis.proposta.criterios.length ? (
            <label className="mld-arq-campo">
              {p.criterio}
              <select
                name="teste-criterio"
                value={vis.criterio}
                onChange={(event) => vis.setCriterio(event.target.value)}
              >
                <option value="">{p.semCriterio}</option>
                {vis.proposta.criterios.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <button type="submit" className="mld-fx-azul">
            {p.registrar}
          </button>
        </form>
      ) : null}
      <section aria-label={p.registros} className="mld-arq-bloco">
        <Rotulo>{p.registros}</Rotulo>
        {vis.testes.length ? (
          <>
            <p role="status" className="mld-vis-resumo">
              {p.resumo(r.entenderam, r.validos)}
              {r.emParte ? ` ${p.emParte(r.emParte)}` : ''}
              {r.induzidos ? ` ${p.induzidos(r.induzidos)}` : ''}
            </p>
            {r.barreiras.length ? (
              <p className="mld-fx-nota">{p.barreiras(r.barreiras.join('; '))}</p>
            ) : null}
            <ul className="mld-inv-lista mld-vis-testes">
              {vis.testes.map((teste) => (
                <li key={teste.id} className="mld-vis-teste" data-bate={teste.bate}>
                  <div className="mld-fx-linha">
                    <b>{teste.quem}</b>
                    <span className="mld-arq-chip" data-bate={teste.bate}>
                      {p.bates[teste.bate]}
                    </span>
                    <button
                      type="button"
                      className="mld-fx-mini"
                      aria-label={p.tirar(teste.quem)}
                      onClick={() => vis.tirarTeste(teste.id)}
                    >
                      ×
                    </button>
                  </div>
                  <span>{teste.entendeu}</span>
                  {teste.barreira ? (
                    <span>
                      <b>{p.barreiraRotulo}</b> {teste.barreira}
                    </span>
                  ) : null}
                  {teste.barreira || teste.bate !== 'sim' ? (
                    <button
                      type="button"
                      className="mld-fx-mini mld-fx-mini--opcao"
                      onClick={() => vis.virarDecisao(teste.id)}
                    >
                      {p.virar}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mld-fx-nota">{p.vazio}</p>
        )}
        <p className="mld-fx-nota">{p.nota}</p>
      </section>
    </>
  )
}

function Custo({ vis, inv }: { vis: VisionarioScene; inv: InventorScene }): JSX.Element {
  const c = copy.testar.custo
  const custo = vis.custo
  const metaTri = vis.metas.triangulos
  const metaKb = vis.metas.kb
  const peso = inv.peso
  const pesoTexto =
    peso.status === 'ok'
      ? peso.cabe
        ? `${peso.kb} KB`
        : c.grande
      : peso.status === 'falhou'
        ? c.falhou
        : c.medindo
  const situacao = (ok: boolean) => (ok ? c.naMeta : c.passou)
  const triOk = metaTri !== null && custo ? custo.triangulos <= metaTri : null
  const kbOk = metaKb !== null && peso.status === 'ok' ? peso.cabe && peso.kb <= metaKb : null
  const linhas: Array<{
    id: string
    nome: string
    valor: string
    nota: string
    ok: boolean | null
  }> = [
    {
      id: 'triangulos',
      nome: c.triangulos,
      valor: custo ? String(custo.triangulos) : '·',
      nota:
        metaTri === null
          ? c.semMeta
          : `${c.meta(String(metaTri))}${triOk === null ? '' : `, ${situacao(triOk)}`}`,
      ok: triOk,
    },
    {
      id: 'peso',
      nome: c.peso,
      valor: pesoTexto,
      nota:
        metaKb === null
          ? c.semMeta
          : `${c.meta(`${metaKb} KB`)}${kbOk === null ? '' : `, ${situacao(kbOk)}`}`,
      ok: kbOk,
    },
    { id: 'pecas', nome: c.pecas, valor: custo ? String(custo.pecas) : '·', nota: '', ok: null },
    {
      id: 'escala',
      nome: c.escala,
      valor: copy.metros.bloco(visionarioMetros(vis.escala)),
      nota: c.escalaNota,
      ok: null,
    },
  ]
  return (
    <>
      <section aria-label={c.rotulo} className="mld-arq-bloco">
        <Rotulo>{c.rotulo}</Rotulo>
        <dl className="mld-vis-custo">
          {linhas.map((linha) => (
            <div
              key={linha.id}
              className="mld-vis-custo__linha"
              data-custo={linha.id}
              data-ok={linha.ok === null ? undefined : linha.ok ? 'sim' : 'nao'}
            >
              <dt>{linha.nome}</dt>
              <dd>
                <b>{linha.valor}</b>
                {linha.nota ? <span className="mld-fx-sub">{linha.nota}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mld-fx-nota">{c.nota}</p>
        <p className="mld-fx-nota">{copy.cotas.nota}</p>
      </section>
      <Rotulo>{c.noJogo}</Rotulo>
      <InventorConferir kit={inv} />
    </>
  )
}
