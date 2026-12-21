/**
 * Os painéis do Molda do Visionário (18/12/2026): Proposta (a da parte da aula só para ler, os
 * critérios da pessoa, primeira versão e fora dela, os marcos com Começar/Terminar, o real ±1,
 * Renegociar com recado e a nota das estimativas), Entrega (a ficha com "1 bloco = X m", os créditos
 * com licença e "como entrou e o que mudei", os limites conhecidos, os downloads e Usar no jogo) e
 * Apoios (Começar por aqui = estudos numa cópia, Aprofundar, "O que eu quero aprender" com o "Como
 * fazer" do host, as chaves). Decisões é o painel do Arquiteto; Versões, o do Inventor. Um painel
 * por vez (Fechar e Esc). Só desenha.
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
import { isPlainClick, useMoldaHostChrome } from '../../../hostChrome'
import { useMoldaFaixaPode } from './faixaNaAula'
import { InventorPainel } from './InventorSceneParts'
import { INVENTOR_APOIOS } from './inventorScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { VisionarioChave as Chave, VisionarioRotulo as Rotulo } from './VisionarioUi'
import { visionarioMetros } from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY
const MARCO_CHIP = { afazer: undefined, fazendo: 'hipotese', feito: 'conferido' } as const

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
      <Marcos vis={vis} />
    </InventorPainel>
  )
}

/** Os marcos da Proposta: cada ação é um passo de desfazer; o nome é da pessoa (só na tela). */
function Marcos({ vis }: { vis: VisionarioScene }): JSX.Element {
  const m = copy.marcos
  return (
    <section aria-label={m.titulo} className="mld-arq-bloco">
      <Rotulo>{m.titulo}</Rotulo>
      {vis.marcos.length ? (
        <ul className="mld-inv-lista mld-vis-marcos">
          {vis.marcos.map((marco) => (
            <li key={marco.id} className="mld-vis-marco" data-estado={marco.estado}>
              <div className="mld-fx-linha">
                <b>{marco.nome}</b>
                <span className="mld-inv-chip" data-estado={MARCO_CHIP[marco.estado]}>
                  {m.estado[marco.estado]}
                </span>
              </div>
              <span className="mld-fx-sub">
                {m.conta(marco.estimativa, marco.real, marco.estado)}
              </span>
              {marco.recado ? (
                <span className="mld-fx-sub">
                  <b>{m.recadoRotulo}</b> {marco.recado}
                </span>
              ) : null}
              <div className="mld-fx-linha">
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-label={m.de(m.avancar(marco.estado), marco.nome)}
                  onClick={() => vis.avancarMarco(marco.id)}
                >
                  {m.avancar(marco.estado)}
                </button>
                {marco.estado === 'feito' ? (
                  <>
                    <button
                      type="button"
                      className="mld-fx-mini"
                      aria-label={m.de(m.levouMenos, marco.nome)}
                      onClick={() => vis.ajustarReal(marco.id, -1)}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className="mld-fx-mini"
                      aria-label={m.de(m.levouMais, marco.nome)}
                      onClick={() => vis.ajustarReal(marco.id, 1)}
                    >
                      +
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-expanded={vis.renegociando === marco.id}
                    aria-label={m.de(m.renegociar, marco.nome)}
                    onClick={() => vis.abrirRenegociar(marco.id)}
                  >
                    {m.renegociar}
                  </button>
                )}
              </div>
              {vis.renegociando === marco.id ? (
                <form
                  aria-label={m.de(m.renegociar, marco.nome)}
                  className="mld-arq-nova"
                  onSubmit={(event) => {
                    event.preventDefault()
                    vis.guardarRenegociacao(marco.id)
                  }}
                >
                  <p className="mld-fx-nota">{m.renegociarNota}</p>
                  <label className="mld-arq-campo mld-vis-numero">
                    {m.novaEstimativa}
                    <input
                      name="marco-nova-estimativa"
                      type="number"
                      min={1}
                      max={20}
                      value={vis.novaEstimativa}
                      onChange={(event) => vis.setNovaEstimativa(Number(event.target.value) || 1)}
                    />
                  </label>
                  <label className="mld-arq-campo">
                    {m.recado}
                    <input
                      name="marco-recado"
                      type="text"
                      value={vis.recado}
                      maxLength={VISIONARIO_WORK_LIMITS.texto}
                      placeholder={m.recadoDica}
                      onChange={(event) => vis.setRecado(event.target.value)}
                    />
                  </label>
                  <button type="submit" className="mld-fx-azul">
                    {m.guardarRenegociacao}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mld-fx-nota">{m.vazio}</p>
      )}
      <p className="mld-fx-nota" role="status">
        {m.estimativas(vis.folga)}
      </p>
      <form
        aria-label={m.novo}
        className="mld-fx-linha"
        onSubmit={(event) => {
          event.preventDefault()
          vis.addMarco()
        }}
      >
        <label className="mld-arq-campo mld-arq-campo--cresce">
          <span className="sr-only">{m.nome}</span>
          <input
            name="marco-nome"
            type="text"
            value={vis.marcoNome}
            maxLength={VISIONARIO_WORK_LIMITS.nome}
            placeholder={m.nomeDica}
            onChange={(event) => vis.setMarcoNome(event.target.value)}
          />
        </label>
        <label className="mld-arq-campo mld-vis-numero">
          <span className="sr-only">{m.estimativa}</span>
          <input
            name="marco-estimativa"
            type="number"
            min={1}
            max={20}
            value={vis.marcoEstimativa}
            onChange={(event) => vis.setMarcoEstimativa(Number(event.target.value) || 1)}
          />
        </label>
        <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
          {m.guardar}
        </button>
      </form>
    </section>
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
  // O "Como fazer" do host (a página de ajuda); sem host, o link some.
  const askHelp = useMoldaHostChrome()?.askHelp ?? null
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
      <section aria-label={a.aprender} className="mld-arq-bloco">
        <Rotulo>{a.aprender}</Rotulo>
        {vis.aprender.length ? (
          <ul className="mld-inv-lista">
            {vis.aprender.map((item) => (
              <li key={item.id} className="mld-arq-pendencia">
                <span className="mld-arq-pendencia__texto">{item.texto}</span>
                {askHelp ? (
                  <a
                    className="mld-fx-mini mld-vis-link"
                    href={askHelp.href}
                    onClick={(event) => {
                      if (!askHelp.onNavigate || !isPlainClick(event)) return
                      event.preventDefault()
                      askHelp.onNavigate()
                    }}
                  >
                    {askHelp.label}
                  </a>
                ) : null}
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-label={a.tirarAprender(item.texto)}
                  onClick={() => vis.tirarAprender(item.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mld-fx-nota">{a.aprenderVazio}</p>
        )}
        <form
          aria-label={a.aprender}
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addAprender()
          }}
        >
          <label className="mld-arq-campo mld-arq-campo--cresce">
            <span className="sr-only">{a.aprender}</span>
            <input
              name="aprender"
              type="text"
              value={vis.aprenderTexto}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={a.aprenderDica}
              onChange={(event) => vis.setAprenderTexto(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
            {a.anotar}
          </button>
        </form>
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
