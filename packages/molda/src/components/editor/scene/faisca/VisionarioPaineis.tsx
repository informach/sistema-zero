import { Minus, Plus, X } from 'lucide-react'
import { InventorUsarNoJogo } from './InventorSceneParts'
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
import { ApoiosDaFerramenta } from '@sistemazero/ui/creator-presentation-controls'
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CampoDeLista,
  NomeDoPedaco,
  PainelDaFerramenta,
  Pedaco,
  Selo,
} from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import {
  INVENTOR_SCENE_COPY,
  VISIONARIO_SCENE_COPY,
  type VisionarioEstudoId,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { isPlainClick, useMoldaHostChrome } from '../../../hostChrome'
import { SeloDoEstado } from '../SeloDoEstado'
import { useMoldaFaixaPode } from './faixaNaAula'
import { INVENTOR_APOIOS } from './inventorScene'
import type { InventorScene } from './useInventorScene'
import type { VisionarioScene } from './useVisionarioScene'
import { visionarioMetros } from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY
const MARCO_CHIP = { afazer: undefined, fazendo: 'hipotese', feito: 'conferido' } as const

export function VisionarioPaineis({
  vis,
  inv,
  document,
}: {
  vis: VisionarioScene
  inv: InventorScene
  document: MoldaSceneDocument
}): JSX.Element | null {
  if (vis.painel === 'proposta') return <Proposta vis={vis} />
  if (vis.painel === 'entrega') return <Entrega vis={vis} inv={inv} document={document} />
  if (vis.painel === 'apoios') return <Apoios vis={vis} inv={inv} />
  return null
}

function Proposta({ vis }: { vis: VisionarioScene }): JSX.Element {
  const p = copy.proposta
  const proposta = vis.proposta
  const testesDe = (id: string) => vis.testes.filter((t) => t.criterio === id).length
  return (
    <PainelDaFerramenta titulo={p.titulo} onFechar={vis.closePainel}>
      <p className="kz-apoio">{vis.daParte ? p.daParte : p.nota}</p>
      {vis.daParte ? (
        <dl className="mld-ficha">
          <div>
            <dt>{p.objetivo}</dt>
            <dd>{proposta.objetivo}</dd>
          </div>
          <div>
            <dt>{p.publico}</dt>
            <dd>{proposta.publico}</dd>
          </div>
        </dl>
      ) : (
        <>
          <Campo
            rotulo={p.objetivo}
            name="proposta-objetivo"
            defaultValue={proposta.objetivo}
            key={`o-${proposta.objetivo}`}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={p.objetivoDica}
            onBlur={(event) => vis.salvarCampo('objetivo', event.currentTarget.value)}
          />
          <Campo
            rotulo={p.publico}
            name="proposta-publico"
            defaultValue={proposta.publico}
            key={`p-${proposta.publico}`}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={p.publicoDica}
            onBlur={(event) => vis.salvarCampo('publico', event.currentTarget.value)}
          />
        </>
      )}
      <Pedaco nome={p.criterios}>
        {proposta.criterios.length ? (
          <ul className="mld-lista">
            {proposta.criterios.map((c) => (
              <li key={c.id} className="mld-item" data-origem={c.origem}>
                <span>{c.nome}</span>
                <Selo>{p.origem[c.origem]}</Selo>
                {testesDe(c.id) ? (
                  <span className="kz-apoio">{p.testes(testesDe(c.id))}</span>
                ) : null}
                {c.origem === 'meu' ? (
                  <Ajuste
                    jeito="so-desenho"
                    desenho={<X aria-hidden />}
                    aria-label={p.tirar(c.nome)}
                    onClick={() => vis.tirarCriterio(c.id)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="kz-apoio">{p.semCriterios}</p>
        )}
        <form
          aria-label={p.novoCriterio}
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addCriterio()
          }}
        >
          <Campo
            rotulo={p.novoCriterio}
            className="mld-cresce"
            name="proposta-criterio"
            value={vis.novoCriterio}
            maxLength={VISIONARIO_WORK_LIMITS.nome}
            placeholder={p.novoDica}
            onChange={(event) => vis.setNovoCriterio(event.target.value)}
          />
          <Ajuste type="submit">{p.guardarCriterio}</Ajuste>
        </form>
      </Pedaco>
      <div className="mld-dupla">
        {(['primeira', 'fora'] as const).map((lado) => (
          <div key={lado} className="kz-pedaco" data-lado={lado}>
            <NomeDoPedaco>{p[lado]}</NomeDoPedaco>
            <ul aria-label={p[lado]} className="mld-lista">
              {proposta[lado].map((item) => (
                <li key={item.id} className="mld-item">
                  <Ajuste
                    className="mld-cresce"
                    aria-label={p.trocar(item.texto)}
                    onClick={() => vis.trocarItem(item.id)}
                  >
                    {item.texto}
                  </Ajuste>
                  <Ajuste
                    jeito="so-desenho"
                    desenho={<X aria-hidden />}
                    aria-label={p.tirar(item.texto)}
                    onClick={() => vis.tirarItem(item.id)}
                  />
                </li>
              ))}
            </ul>
            {proposta[lado].length ? null : <p className="kz-apoio">{p.vazioLista}</p>}
          </div>
        ))}
      </div>
      <Campo
        rotulo={p.novoItem}
        name="proposta-item"
        value={vis.novoItem}
        maxLength={VISIONARIO_WORK_LIMITS.texto}
        placeholder={p.novoItem}
        onChange={(event) => vis.setNovoItem(event.target.value)}
      />
      <Ajustes colunas={2}>
        <Ajuste onClick={() => vis.addItem('primeira')}>{p.porNaPrimeira}</Ajuste>
        <Ajuste onClick={() => vis.addItem('fora')}>{p.porFora}</Ajuste>
      </Ajustes>
      <Marcos vis={vis} />
    </PainelDaFerramenta>
  )
}

/** Os marcos da Proposta: cada ação é um passo de desfazer; o nome é da pessoa (só na tela). */
function Marcos({ vis }: { vis: VisionarioScene }): JSX.Element {
  const m = copy.marcos
  return (
    <Pedaco nome={m.titulo}>
      {vis.marcos.length ? (
        <ul className="mld-lista">
          {vis.marcos.map((marco) => (
            <li key={marco.id} className="mld-caixa" data-estado={marco.estado}>
              <div className="kz-linha">
                <b>{marco.nome}</b>
                <SeloDoEstado estado={MARCO_CHIP[marco.estado]}>
                  {m.estado[marco.estado]}
                </SeloDoEstado>
              </div>
              <span className="kz-apoio">
                {m.conta(marco.estimativa, marco.real, marco.estado)}
              </span>
              {marco.recado ? (
                <span className="kz-apoio">
                  <b>{m.recadoRotulo}</b> {marco.recado}
                </span>
              ) : null}
              <div className="kz-linha">
                <Ajuste
                  aria-label={m.de(m.avancar(marco.estado), marco.nome)}
                  onClick={() => vis.avancarMarco(marco.id)}
                >
                  {m.avancar(marco.estado)}
                </Ajuste>
                {marco.estado === 'feito' ? (
                  <>
                    <Ajuste
                      jeito="so-desenho"
                      desenho={<Minus aria-hidden />}
                      aria-label={m.de(m.levouMenos, marco.nome)}
                      onClick={() => vis.ajustarReal(marco.id, -1)}
                    />
                    <Ajuste
                      jeito="so-desenho"
                      desenho={<Plus aria-hidden />}
                      aria-label={m.de(m.levouMais, marco.nome)}
                      onClick={() => vis.ajustarReal(marco.id, 1)}
                    />
                  </>
                ) : (
                  <Ajuste
                    aria-expanded={vis.renegociando === marco.id}
                    aria-label={m.de(m.renegociar, marco.nome)}
                    onClick={() => vis.abrirRenegociar(marco.id)}
                  >
                    {m.renegociar}
                  </Ajuste>
                )}
              </div>
              {vis.renegociando === marco.id ? (
                <form
                  aria-label={m.de(m.renegociar, marco.nome)}
                  className="mld-caixa"
                  onSubmit={(event) => {
                    event.preventDefault()
                    vis.guardarRenegociacao(marco.id)
                  }}
                >
                  <p className="kz-apoio">{m.renegociarNota}</p>
                  <Campo
                    rotulo={m.novaEstimativa}
                    className="mld-campo-curto"
                    name="marco-nova-estimativa"
                    type="number"
                    min={1}
                    max={20}
                    value={vis.novaEstimativa}
                    onChange={(event) => vis.setNovaEstimativa(Number(event.target.value) || 1)}
                  />
                  <Campo
                    rotulo={m.recado}
                    name="marco-recado"
                    value={vis.recado}
                    maxLength={VISIONARIO_WORK_LIMITS.texto}
                    placeholder={m.recadoDica}
                    onChange={(event) => vis.setRecado(event.target.value)}
                  />
                  <Botao type="submit" papel="projeto">
                    {m.guardarRenegociacao}
                  </Botao>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="kz-apoio">{m.vazio}</p>
      )}
      <p className="kz-apoio" role="status">
        {m.estimativas(vis.folga)}
      </p>
      <form
        aria-label={m.novo}
        className="kz-linha"
        onSubmit={(event) => {
          event.preventDefault()
          vis.addMarco()
        }}
      >
        <Campo
          rotulo={m.nome}
          className="mld-cresce"
          name="marco-nome"
          value={vis.marcoNome}
          maxLength={VISIONARIO_WORK_LIMITS.nome}
          placeholder={m.nomeDica}
          onChange={(event) => vis.setMarcoNome(event.target.value)}
        />
        <Campo
          rotulo={m.estimativa}
          className="mld-campo-curto"
          name="marco-estimativa"
          type="number"
          min={1}
          max={20}
          value={vis.marcoEstimativa}
          onChange={(event) => vis.setMarcoEstimativa(Number(event.target.value) || 1)}
        />
        <Ajuste type="submit">{m.guardar}</Ajuste>
      </form>
    </Pedaco>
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
    <PainelDaFerramenta titulo={e.titulo} onFechar={vis.closePainel}>
      <NomeDoPedaco>{e.ficha}</NomeDoPedaco>
      <dl className="mld-ficha">
        {ficha.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Pedaco nome={e.creditos}>
        {vis.referencias.length ? (
          <ul className="mld-lista">
            {vis.referencias.map((ref) => (
              <li key={ref.id} className="mld-caixa">
                <div className="kz-linha">
                  <b>{ref.nome}</b>
                  <SeloDoEstado estado={ref.tipo}>{e.tipos[ref.tipo]}</SeloDoEstado>
                  <Ajuste
                    jeito="so-desenho"
                    desenho={<X aria-hidden />}
                    aria-label={e.tirarCredito(ref.nome)}
                    onClick={() => vis.tirarCredito(ref.id)}
                  />
                </div>
                <CampoDeLista
                  rotulo={e.licenca}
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
                </CampoDeLista>
                <Campo
                  rotulo={e.mudei}
                  name={`mudei-${ref.id}`}
                  aria-label={e.mudeiDe(ref.nome)}
                  defaultValue={mudei[ref.id] ?? ''}
                  key={mudei[ref.id] ?? ''}
                  maxLength={VISIONARIO_WORK_LIMITS.texto}
                  placeholder={e.mudeiDica}
                  onBlur={(event) => vis.salvarMudei(ref.id, event.currentTarget.value)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="kz-apoio">{e.semCreditos}</p>
        )}
        <form
          aria-label={e.novo}
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addCredito()
          }}
        >
          <Campo
            rotulo={e.novoNome}
            name="credito-nome"
            value={vis.credNome}
            maxLength={VISIONARIO_WORK_LIMITS.nome}
            placeholder={e.novoNomeDica}
            onChange={(event) => vis.setCredNome(event.target.value)}
          />
          <Ajustes nome={e.novoTipo} colunas="linha">
            {TIPOS_DE_CREDITO.map((id) => (
              <Ajuste key={id} escolhido={vis.credTipo === id} onClick={() => vis.setCredTipo(id)}>
                {e.tipos[id]}
              </Ajuste>
            ))}
          </Ajustes>
          <Campo
            rotulo={e.mudei}
            name="credito-como"
            value={vis.credComo}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={e.mudeiDica}
            onChange={(event) => vis.setCredComo(event.target.value)}
          />
          <Botao type="submit" papel="projeto">
            {e.guardarCredito}
          </Botao>
        </form>
      </Pedaco>
      <Pedaco nome={e.limites}>
        {limites.length ? (
          <ul className="mld-lista">
            {limites.map((item) => (
              <li key={item.id} className="mld-item">
                <span className="mld-cresce">{item.texto}</span>
                <Ajuste
                  jeito="so-desenho"
                  desenho={<X aria-hidden />}
                  aria-label={e.tirarLimite(item.texto)}
                  onClick={() => vis.tirarLimite(item.id)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="kz-apoio">{e.limitesVazio}</p>
        )}
        <form
          aria-label={e.novoLimite}
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addLimite()
          }}
        >
          <Campo
            rotulo={e.novoLimite}
            className="mld-cresce"
            name="novo-limite"
            value={vis.novoLimite}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={e.novoLimiteDica}
            onChange={(event) => vis.setNovoLimite(event.target.value)}
          />
          <Ajuste type="submit">{e.guardarLimite}</Ajuste>
        </form>
      </Pedaco>
      <div className="kz-pedaco">
        {aula.arquivos ? (
          <>
            <Ajuste onClick={inv.baixarEditavel}>{e.baixar}</Ajuste>
            <Ajuste onClick={inv.baixarGlb}>{e.glb}</Ajuste>
          </>
        ) : null}
        {aula.naAula ? null : <InventorUsarNoJogo kit={inv} nome={e.usar} />}
        <span className="kz-apoio">{e.mural}</span>
      </div>
    </PainelDaFerramenta>
  )
}

const ESTUDOS: readonly VisionarioEstudoId[] = ['mover', 'vistas', 'escala', 'pivo']

function Apoios({ vis, inv }: { vis: VisionarioScene; inv: InventorScene }): JSX.Element {
  const a = copy.apoios
  const aula = useMoldaFaixaPode()
  const ap = INVENTOR_SCENE_COPY.panels.apoios
  // O "Como fazer" do host (a página de ajuda); sem host, o link some.
  const askHelp = useMoldaHostChrome()?.askHelp ?? null
  return (
    <PainelDaFerramenta titulo={a.titulo} onFechar={vis.closePainel}>
      {/* Na aula não há estudo (o bloco é um documento só). */}
      {aula.naAula ? null : (
        <Pedaco nome={a.comecar}>
          <p className="kz-apoio">{a.comecarNota}</p>
          <div className="mld-lista">
            {ESTUDOS.map((id) => (
              <Ajuste key={id} className="mld-estudo__botao" onClick={() => vis.abrirEstudo(id)}>
                <b>{a.estudos[id].nome}</b>
                <span className="kz-apoio">{a.estudos[id].faz}</span>
              </Ajuste>
            ))}
          </div>
        </Pedaco>
      )}
      <Pedaco nome={a.aprofundar}>
        <p className="kz-apoio">{a.aprofundarNota}</p>
        {a.desafios.map((texto) => (
          <Ajuste key={texto} onClick={() => vis.desafio(texto)}>
            {texto}
          </Ajuste>
        ))}
      </Pedaco>
      <Pedaco nome={a.aprender}>
        {vis.aprender.length ? (
          <ul className="mld-lista">
            {vis.aprender.map((item) => (
              <li key={item.id} className="mld-item">
                <span className="mld-cresce">{item.texto}</span>
                {askHelp ? (
                  <a
                    className="kz-ajuste"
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
                <Ajuste
                  jeito="so-desenho"
                  desenho={<X aria-hidden />}
                  aria-label={a.tirarAprender(item.texto)}
                  onClick={() => vis.tirarAprender(item.id)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="kz-apoio">{a.aprenderVazio}</p>
        )}
        <form
          aria-label={a.aprender}
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            vis.addAprender()
          }}
        >
          <Campo
            rotulo={a.aprender}
            className="mld-cresce"
            name="aprender"
            value={vis.aprenderTexto}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={a.aprenderDica}
            onChange={(event) => vis.setAprenderTexto(event.target.value)}
          />
          <Ajuste type="submit">{a.anotar}</Ajuste>
        </form>
      </Pedaco>
      <Pedaco nome={a.chaves}>
        <ApoiosDaFerramenta
          apoios={INVENTOR_APOIOS.map((id) => ({
            id,
            nome: ap.itens[id][0],
            frase: ap.itens[id][1],
            ligado: inv.apoios[id],
            trocar: () => inv.toggleApoio(id),
          }))}
        />
        <p className="kz-apoio">{a.chavesNota}</p>
      </Pedaco>
    </PainelDaFerramenta>
  )
}
