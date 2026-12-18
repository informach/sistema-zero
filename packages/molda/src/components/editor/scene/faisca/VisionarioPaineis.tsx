/**
 * Os painéis do Molda do Visionário (18/12/2026): Proposta (a da parte da aula só para ler, os
 * critérios da pessoa, primeira versão e fora dela), Entrega (a ficha com "1 bloco = X m", os créditos
 * com licença e "como entrou e o que mudei", os limites conhecidos, os downloads e Usar no jogo) e
 * Apoios (Começar por aqui = estudos numa cópia, Aprofundar, as chaves). Decisões é o painel do
 * Arquiteto; Versões, o do Inventor. Um painel por vez (Fechar e Esc). Só desenha.
 */
import {
  VISIONARIO_LICENCA_ROTULOS,
  VISIONARIO_LICENCAS,
  VISIONARIO_WORK_LIMITS,
  type VisionarioLicenca,
} from '@sistemazero/core/creations/visionario-work'
import type { JSX, ReactNode } from 'react'
import {
  INVENTOR_SCENE_COPY,
  VISIONARIO_SCENE_COPY,
  type VisionarioEstudoId,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { useMoldaFaixaPode } from './faixaNaAula'
import { InventorPainel } from './InventorSceneParts'
import { INVENTOR_APOIOS } from './inventorScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioChave as Chave, VisionarioRotulo as Rotulo } from './VisionarioUi'
import { visionarioMetros } from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY

export function VisionarioPaineis({
  vis,
  inv,
  document,
  platformSupports,
}: {
  vis: VisionarioScene
  inv: InventorScene
  document: MoldaSceneDocument
  platformSupports?: ReactNode
}): JSX.Element | null {
  if (vis.painel === 'proposta') return <Proposta vis={vis} />
  if (vis.painel === 'entrega') return <Entrega vis={vis} inv={inv} document={document} />
  if (vis.painel === 'apoios')
    return <Apoios vis={vis} inv={inv} platformSupports={platformSupports} />
  return null
}

function Proposta({ vis }: { vis: VisionarioScene }): JSX.Element {
  const p = copy.proposta
  const proposta = vis.proposta
  const testesDe = (id: string) => vis.testes.filter((t) => t.criterio === id).length
  return (
    <InventorPainel
      label={p.titulo}
      title={p.titulo}
      className="mld-vis-painel"
      onClose={vis.closePainel}
    >
      <p className="mld-fx-nota">{vis.daParte ? p.daParte : p.nota}</p>
      {vis.daParte ? (
        <dl className="mld-inv-ficha">
          <div className="mld-inv-ficha__linha">
            <dt>{p.objetivo}</dt>
            <dd>{proposta.objetivo}</dd>
          </div>
          <div className="mld-inv-ficha__linha">
            <dt>{p.publico}</dt>
            <dd>{proposta.publico}</dd>
          </div>
        </dl>
      ) : (
        <>
          <label className="mld-arq-campo">
            {p.objetivo}
            <input
              name="proposta-objetivo"
              type="text"
              defaultValue={proposta.objetivo}
              key={`o-${proposta.objetivo}`}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={p.objetivoDica}
              onBlur={(event) => vis.salvarCampo('objetivo', event.currentTarget.value)}
            />
          </label>
          <label className="mld-arq-campo">
            {p.publico}
            <input
              name="proposta-publico"
              type="text"
              defaultValue={proposta.publico}
              key={`p-${proposta.publico}`}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={p.publicoDica}
              onBlur={(event) => vis.salvarCampo('publico', event.currentTarget.value)}
            />
          </label>
        </>
      )}
      <section aria-label={p.criterios} className="mld-arq-bloco">
        <Rotulo>{p.criterios}</Rotulo>
        {proposta.criterios.length ? (
          <ul className="mld-inv-lista mld-vis-criterios">
            {proposta.criterios.map((c) => (
              <li key={c.id} className="mld-vis-criterio" data-origem={c.origem}>
                <span>{c.nome}</span>
                <span className="mld-arq-chip">{p.origem[c.origem]}</span>
                {testesDe(c.id) ? (
                  <span className="mld-fx-sub">{p.testes(testesDe(c.id))}</span>
                ) : null}
                {c.origem === 'meu' ? (
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-label={p.tirar(c.nome)}
                    onClick={() => vis.tirarCriterio(c.id)}
                  >
                    ×
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mld-fx-nota">{p.semCriterios}</p>
        )}
        <form
          aria-label={p.novoCriterio}
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addCriterio()
          }}
        >
          <label className="mld-arq-campo mld-arq-campo--cresce">
            <span className="sr-only">{p.novoCriterio}</span>
            <input
              name="proposta-criterio"
              type="text"
              value={vis.novoCriterio}
              maxLength={VISIONARIO_WORK_LIMITS.nome}
              placeholder={p.novoDica}
              onChange={(event) => vis.setNovoCriterio(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
            {p.guardarCriterio}
          </button>
        </form>
      </section>
      <div className="mld-arq-pendencias">
        {(['primeira', 'fora'] as const).map((lado) => (
          <div key={lado} className="mld-arq-pendencias__lado" data-lado={lado}>
            <Rotulo>{p[lado]}</Rotulo>
            <ul aria-label={p[lado]} className="mld-inv-lista">
              {proposta[lado].map((item) => (
                <li key={item.id} className="mld-arq-pendencia">
                  <button
                    type="button"
                    className="mld-fx-mini mld-arq-pendencia__texto"
                    aria-label={p.trocar(item.texto)}
                    onClick={() => vis.trocarItem(item.id)}
                  >
                    {item.texto}
                  </button>
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-label={p.tirar(item.texto)}
                    onClick={() => vis.tirarItem(item.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            {proposta[lado].length ? null : <p className="mld-fx-nota">{p.vazioLista}</p>}
          </div>
        ))}
      </div>
      <label className="mld-arq-campo">
        <span className="sr-only">{p.novoItem}</span>
        <input
          name="proposta-item"
          type="text"
          value={vis.novoItem}
          maxLength={VISIONARIO_WORK_LIMITS.texto}
          placeholder={p.novoItem}
          onChange={(event) => vis.setNovoItem(event.target.value)}
        />
      </label>
      <div className="mld-fx-grade2">
        <button type="button" className="mld-fx-mini" onClick={() => vis.addItem('primeira')}>
          {p.porNaPrimeira}
        </button>
        <button type="button" className="mld-fx-mini" onClick={() => vis.addItem('fora')}>
          {p.porFora}
        </button>
      </div>
    </InventorPainel>
  )
}

const TIPOS_DE_CREDITO = ['mim', 'reuso', 'ajuda', 'zappy'] as const

function Entrega({
  vis,
  inv,
  document,
}: {
  vis: VisionarioScene
  inv: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const e = copy.entrega
  const aula = useMoldaFaixaPode()
  const ficha: Array<[string, string]> = [
    [e.nome, document.name],
    [e.paraQuem, vis.proposta.publico || e.semPublico],
    [e.comoUsar, e.uso(visionarioMetros(vis.escala), vis.custo?.triangulos ?? 0)],
  ]
  const limites = document.visionario?.limites ?? []
  const mudei = document.visionario?.mudei ?? {}
  return (
    <InventorPainel
      label={e.titulo}
      title={e.titulo}
      className="mld-vis-painel"
      onClose={vis.closePainel}
    >
      <Rotulo>{e.ficha}</Rotulo>
      <dl className="mld-inv-ficha">
        {ficha.map(([k, v]) => (
          <div key={k} className="mld-inv-ficha__linha">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <section aria-label={e.creditos} className="mld-arq-bloco">
        <Rotulo>{e.creditos}</Rotulo>
        {vis.referencias.length ? (
          <ul className="mld-inv-lista mld-vis-creditos">
            {vis.referencias.map((ref) => (
              <li key={ref.id} className="mld-vis-credito">
                <div className="mld-fx-linha">
                  <b>{ref.nome}</b>
                  <span className="mld-inv-chip" data-tipo={ref.tipo}>
                    {e.tipos[ref.tipo]}
                  </span>
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-label={e.tirarCredito(ref.nome)}
                    onClick={() => vis.tirarCredito(ref.id)}
                  >
                    ×
                  </button>
                </div>
                <label className="mld-arq-campo">
                  {e.licenca}
                  <select
                    name={`licenca-${ref.id}`}
                    aria-label={e.licencaDe(ref.nome)}
                    value={vis.licencaDe(ref.id, ref.tipo)}
                    onChange={(event) =>
                      vis.mudarLicenca(ref.id, event.target.value as VisionarioLicenca)
                    }
                  >
                    {VISIONARIO_LICENCAS.map((l) => (
                      <option key={l} value={l}>
                        {VISIONARIO_LICENCA_ROTULOS[l]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mld-arq-campo">
                  {e.mudei}
                  <input
                    name={`mudei-${ref.id}`}
                    type="text"
                    aria-label={e.mudeiDe(ref.nome)}
                    defaultValue={mudei[ref.id] ?? ''}
                    key={mudei[ref.id] ?? ''}
                    maxLength={VISIONARIO_WORK_LIMITS.texto}
                    placeholder={e.mudeiDica}
                    onBlur={(event) => vis.salvarMudei(ref.id, event.currentTarget.value)}
                  />
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mld-fx-nota">{e.semCreditos}</p>
        )}
        <form
          aria-label={e.novo}
          className="mld-arq-nova"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addCredito()
          }}
        >
          <label className="mld-arq-campo">
            {e.novoNome}
            <input
              name="credito-nome"
              type="text"
              value={vis.credNome}
              maxLength={VISIONARIO_WORK_LIMITS.nome}
              placeholder={e.novoNomeDica}
              onChange={(event) => vis.setCredNome(event.target.value)}
            />
          </label>
          <fieldset aria-label={e.novoTipo} className="mld-fx-seg mld-arq-seg4">
            {TIPOS_DE_CREDITO.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-fx-pill"
                aria-pressed={vis.credTipo === id}
                onClick={() => vis.setCredTipo(id)}
              >
                {e.tipos[id]}
              </button>
            ))}
          </fieldset>
          <label className="mld-arq-campo">
            {e.mudei}
            <input
              name="credito-como"
              type="text"
              value={vis.credComo}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={e.mudeiDica}
              onChange={(event) => vis.setCredComo(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-azul">
            {e.guardarCredito}
          </button>
        </form>
      </section>
      <section aria-label={e.limites} className="mld-arq-bloco">
        <Rotulo>{e.limites}</Rotulo>
        {limites.length ? (
          <ul className="mld-inv-lista">
            {limites.map((item) => (
              <li key={item.id} className="mld-arq-pendencia">
                <span className="mld-arq-pendencia__texto">{item.texto}</span>
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-label={e.tirarLimite(item.texto)}
                  onClick={() => vis.tirarLimite(item.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mld-fx-nota">{e.limitesVazio}</p>
        )}
        <form
          aria-label={e.novoLimite}
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addLimite()
          }}
        >
          <label className="mld-arq-campo mld-arq-campo--cresce">
            <span className="sr-only">{e.novoLimite}</span>
            <input
              name="novo-limite"
              type="text"
              value={vis.novoLimite}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={e.novoLimiteDica}
              onChange={(event) => vis.setNovoLimite(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
            {e.guardarLimite}
          </button>
        </form>
      </section>
      <div className="mld-inv-coluna">
        {aula.arquivos ? (
          <>
            <button
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={inv.baixarEditavel}
            >
              {e.baixar}
            </button>
            <button
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={inv.baixarGlb}
            >
              {e.glb}
            </button>
          </>
        ) : null}
        {aula.naAula ? null : (
          <button
            type="button"
            className="mld-inv-usar"
            aria-busy={inv.usando}
            onClick={inv.usarNoJogo}
          >
            {e.usar}
          </button>
        )}
        <span className="mld-fx-sub">{e.mural}</span>
      </div>
    </InventorPainel>
  )
}

const ESTUDOS: readonly VisionarioEstudoId[] = ['mover', 'vistas', 'escala', 'pivo']

function Apoios({
  vis,
  inv,
  platformSupports,
}: {
  vis: VisionarioScene
  inv: InventorScene
  platformSupports?: ReactNode
}): JSX.Element {
  const a = copy.apoios
  const aula = useMoldaFaixaPode()
  const ap = INVENTOR_SCENE_COPY.panels.apoios
  return (
    <InventorPainel
      label={a.titulo}
      title={a.titulo}
      className="mld-vis-painel"
      onClose={vis.closePainel}
    >
      {/* Na aula não há estudo (o bloco é um documento só). */}
      {aula.naAula ? null : (
        <section aria-label={a.comecar} className="mld-arq-bloco">
          <Rotulo>{a.comecar}</Rotulo>
          <p className="mld-fx-nota">{a.comecarNota}</p>
          <div className="mld-vis-estudos">
            {ESTUDOS.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-fx-mini mld-fx-mini--opcao mld-vis-estudo__botao"
                onClick={() => vis.abrirEstudo(id)}
              >
                <b>{a.estudos[id].nome}</b>
                <span className="mld-fx-sub">{a.estudos[id].faz}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <section aria-label={a.aprofundar} className="mld-arq-bloco">
        <Rotulo>{a.aprofundar}</Rotulo>
        <p className="mld-fx-nota">{a.aprofundarNota}</p>
        {a.desafios.map((texto) => (
          <button
            key={texto}
            type="button"
            className="mld-fx-mini mld-fx-mini--opcao"
            onClick={() => vis.desafio(texto)}
          >
            {texto}
          </button>
        ))}
      </section>
      <section aria-label={a.chaves} className="mld-arq-bloco">
        <Rotulo>{a.chaves}</Rotulo>
        {INVENTOR_APOIOS.map((id) => (
          <Chave
            key={id}
            nome={ap.itens[id][0]}
            texto={ap.itens[id][1]}
            on={inv.apoios[id]}
            onToggle={() => inv.toggleApoio(id)}
          />
        ))}
        <p className="mld-fx-nota">{a.chavesNota}</p>
      </section>
      {platformSupports ? (
        <div className="mld-fx-carta2__plataforma">
          <span className="mld-fx-nota">{a.plataforma}</span>
          {platformSupports}
        </div>
      ) : null}
    </InventorPainel>
  )
}
