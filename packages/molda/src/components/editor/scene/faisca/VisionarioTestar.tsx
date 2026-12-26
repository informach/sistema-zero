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
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CampoDeLista,
  NomeDoPedaco,
  Pedaco,
  Selo,
} from '@sistemazero/ui/kids'
import { X } from 'lucide-react'
import type { JSX } from 'react'
import { VISIONARIO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { ArquitetoRelacoes } from './ArquitetoSceneParts'
import { InventorConferir } from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioChave as Chave } from './VisionarioUi'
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
      <Ajustes nome={t.group} colunas="linha">
        {vis.abas.map((id) => (
          <Ajuste key={id} escolhido={aba === id} onClick={() => vis.pickAba(id)}>
            {t.abas[id]}
          </Ajuste>
        ))}
      </Ajustes>
      {aba === 'pessoas' ? <Pessoas vis={vis} /> : null}
      {aba === 'custo' ? <Custo vis={vis} inv={inv} /> : null}
      {aba === 'coerencia' ? (
        <>
          <p className="kz-apoio">{t.coerencia.nota}</p>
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
      <Pedaco nome={p.tarefa} escrito={false}>
        <Campo
          rotulo={p.tarefa}
          name="teste-tarefa"
          value={vis.tarefaTexto}
          maxLength={VISIONARIO_WORK_LIMITS.texto}
          placeholder={p.tarefaDica}
          onChange={(event) => vis.setTarefaTexto(event.target.value)}
        />
        <p className="kz-apoio">{p.tarefaNota}</p>
        {vis.induz.length ? (
          <p role="status" className="mld-caixa">
            {p.induz(vis.induz.map((w) => `"${w}"`).join(', '))}
          </p>
        ) : null}
        <Chave nome={p.topou} on={vis.topou} onToggle={() => vis.setTopou(!vis.topou)} />
        <Chave
          nome={p.podeParar}
          on={vis.podeParar}
          onToggle={() => vis.setPodeParar(!vis.podeParar)}
        />
        <p className="kz-apoio">{p.consentimento}</p>
      </Pedaco>
      {pronto ? (
        <form
          aria-label={p.registrar}
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            vis.registrar()
          }}
        >
          <Campo
            rotulo={p.quem}
            name="teste-quem"
            value={vis.quem}
            maxLength={VISIONARIO_WORK_LIMITS.quem}
            placeholder={p.quemDica}
            onChange={(event) => vis.setQuem(event.target.value)}
          />
          <p className="kz-apoio">{p.quemNota}</p>
          <Campo
            rotulo={p.fez}
            name="teste-fez"
            value={vis.fez}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={p.fezDica}
            onChange={(event) => vis.setFez(event.target.value)}
          />
          <Ajustes nome={p.bate} colunas="linha">
            {VISIONARIO_BATE.map((id) => (
              <Ajuste key={id} escolhido={vis.bate === id} onClick={() => vis.setBate(id)}>
                {p.bates[id]}
              </Ajuste>
            ))}
          </Ajustes>
          <Campo
            rotulo={p.barreira}
            name="teste-barreira"
            value={vis.barreira}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={p.barreiraDica}
            onChange={(event) => vis.setBarreira(event.target.value)}
          />
          {vis.proposta.criterios.length ? (
            <CampoDeLista
              rotulo={p.criterio}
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
            </CampoDeLista>
          ) : null}
          <Botao type="submit" papel="projeto">
            {p.registrar}
          </Botao>
        </form>
      ) : null}
      <Pedaco nome={p.registros}>
        {vis.testes.length ? (
          <>
            <p role="status">
              {p.resumo(r.entenderam, r.validos)}
              {r.emParte ? ` ${p.emParte(r.emParte)}` : ''}
              {r.induzidos ? ` ${p.induzidos(r.induzidos)}` : ''}
            </p>
            {r.barreiras.length ? (
              <p className="kz-apoio">{p.barreiras(r.barreiras.join('; '))}</p>
            ) : null}
            <ul className="mld-lista">
              {vis.testes.map((teste) => (
                <li key={teste.id} className="mld-caixa" data-bate={teste.bate}>
                  <div className="kz-linha">
                    <b>{teste.quem}</b>
                    <Selo data-bate={teste.bate}>{p.bates[teste.bate]}</Selo>
                    <Ajuste
                      jeito="so-desenho"
                      desenho={<X aria-hidden />}
                      aria-label={p.tirar(teste.quem)}
                      onClick={() => vis.tirarTeste(teste.id)}
                    />
                  </div>
                  <span>{teste.entendeu}</span>
                  {teste.barreira ? (
                    <span>
                      <b>{p.barreiraRotulo}</b> {teste.barreira}
                    </span>
                  ) : null}
                  {teste.barreira || teste.bate !== 'sim' ? (
                    <Ajuste onClick={() => vis.virarDecisao(teste.id)}>{p.virar}</Ajuste>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="kz-apoio">{p.vazio}</p>
        )}
        <p className="kz-apoio">{p.nota}</p>
      </Pedaco>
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
      <Pedaco nome={c.rotulo}>
        <dl className="mld-ficha">
          {linhas.map((linha) => (
            <div
              key={linha.id}
              data-custo={linha.id}
              data-ok={linha.ok === null ? undefined : linha.ok ? 'sim' : 'nao'}
            >
              <dt>{linha.nome}</dt>
              <dd>
                <b>{linha.valor}</b>
                {linha.nota ? <span className="kz-apoio">{linha.nota}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        <p className="kz-apoio">{c.nota}</p>
        <p className="kz-apoio">{copy.cotas.nota}</p>
      </Pedaco>
      <NomeDoPedaco>{c.noJogo}</NomeDoPedaco>
      <InventorConferir kit={inv} />
    </>
  )
}
