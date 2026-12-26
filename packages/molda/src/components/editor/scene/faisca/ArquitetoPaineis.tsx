/**
 * O painel "Decisões e pendências" do Molda do Arquiteto (18/12/2026, prancha 4 do canvas "Pinta e
 * Molda para o Arquiteto"): o diário (decidi, critério, o que vi, ainda não sei), as Alternativas
 * (a versão A guardada × o modelo de agora, votos A | Empate | B por critério, "Ficar com") e as
 * Pendências (entrega mínima | depois). Só DESENHA: estado e ações no `useArquitetoTrabalho`
 * (`arq.mais`). Usa o `Painel` e o `Desenho` do Inventor (um painel por vez, Fechar e Esc).
 *
 * O texto da criança fica só na tela; o Zappy lê só as frases fixas.
 */

import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoNota,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CampoDeLista,
  NomeDoPedaco,
  type PaineisDaBarra,
  PainelDaFerramenta,
  Pedaco,
} from '@sistemazero/ui/kids'
import { X } from 'lucide-react'
import type { JSX } from 'react'
import { ARQUITETO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { InventorDesenho, paineisDoInventor } from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import { ARQUITETO_OUTRO_CRITERIO } from './useArquitetoTrabalho'
import type { InventorScene } from './useInventorScene'

const copy = ARQUITETO_SCENE_COPY
const NOTAS: readonly ArquitetoNota[] = ['A', 'E', 'B']

/** Os botões da barra: as Decisões e os painéis do Inventor. */
export const paineisDoArquiteto = (arq: ArquitetoScene, inv: InventorScene): PaineisDaBarra => ({
  ids: ['decisoes', 'plano', 'versoes', 'registro', 'arquivo', 'apoios'],
  aberto: arq.mais.decisoesAberto ? 'decisoes' : inv.painel,
  trocar: (id) =>
    id === 'decisoes' ? arq.mais.abrirDecisoes() : paineisDoInventor(inv).trocar(id),
})

export function ArquitetoDecisoes({
  arq,
  document,
}: {
  arq: ArquitetoScene
  document: MoldaSceneDocument
}): JSX.Element | null {
  const m = arq.mais
  if (!m.decisoesAberto) return null
  const d = copy.decisoes
  const work = document.arquiteto
  const criterios = work?.criterios ?? []
  const decisoes = work?.decisoes ?? []
  const pendencias = work?.pendencias ?? []
  const nomeDoCriterio = (id: string) => criterios.find((item) => item.id === id)?.nome ?? ''
  return (
    <PainelDaFerramenta titulo={d.titulo} onFechar={m.fecharDecisoes}>
      {/* ----- Decisões ----- */}
      <Pedaco nome={d.diario} escrito={false}>
        <div className="kz-linha">
          <NomeDoPedaco>{d.diario}</NomeDoPedaco>
          <span className="mld-cresce" />
          <Ajuste aria-expanded={m.formAberto} onClick={() => m.setFormAberto(!m.formAberto)}>
            {d.nova}
          </Ajuste>
        </div>
        {m.formAberto ? (
          <form
            aria-label={d.nova}
            className="mld-caixa"
            onSubmit={(event) => {
              event.preventDefault()
              m.guardarDecisao()
            }}
          >
            <Campo
              rotulo={d.decidi}
              name="decisao"
              value={m.decidi}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={d.decidiDica}
              onChange={(event) => m.setDecidi(event.target.value)}
            />
            <CampoDeLista
              rotulo={d.criterio}
              name="decisao-criterio"
              value={m.criterioDaDecisao}
              onChange={(event) => m.setCriterioDaDecisao(event.target.value)}
            >
              <option value="">{d.semCriterio}</option>
              {criterios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
              <option value={ARQUITETO_OUTRO_CRITERIO}>{d.outro}</option>
            </CampoDeLista>
            {m.criterioDaDecisao === ARQUITETO_OUTRO_CRITERIO ? (
              <Campo
                rotulo={d.outro}
                name="decisao-outro-criterio"
                value={m.outroCriterio}
                maxLength={ARQUITETO_WORK_LIMITS.nome}
                placeholder={d.outroDica}
                onChange={(event) => m.setOutroCriterio(event.target.value)}
              />
            ) : null}
            <Campo
              rotulo={d.vi}
              name="decisao-evidencia"
              value={m.viDecisao}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={d.viDica}
              onChange={(event) => m.setViDecisao(event.target.value)}
            />
            <Campo
              rotulo={d.aberto}
              name="decisao-aberto"
              value={m.ainda}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={d.abertoDica}
              onChange={(event) => m.setAinda(event.target.value)}
            />
            <Botao type="submit" papel="projeto">
              {d.guardar}
            </Botao>
          </form>
        ) : null}
        {decisoes.length ? (
          <ul className="mld-lista">
            {decisoes.map((decisao) => (
              <li key={decisao.id} className="mld-caixa">
                <b>{decisao.decidi}</b>
                <span>
                  <b>{d.criterioRotulo}</b>{' '}
                  {nomeDoCriterio(decisao.criterio) || d.semCriterio.toLowerCase()}
                </span>
                <span>
                  <b>{d.viRotulo}</b> {decisao.vi || d.aindaNaoConferi}
                </span>
                <span>
                  <b>{d.abertoRotulo}</b> {decisao.aberto || d.nadaPorEnquanto}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="kz-apoio">{d.vazio}</p>
        )}
      </Pedaco>

      <Alternativas arq={arq} document={document} />

      {/* ----- Pendências ----- */}
      <Pedaco nome={copy.pendencias.rotulo}>
        <div className="mld-dupla">
          {(['minima', 'depois'] as const).map((lado) => {
            const nome = lado === 'minima' ? copy.pendencias.minima : copy.pendencias.depois
            const lista = pendencias.filter((item) => item.lado === lado)
            return (
              <div key={lado} className="kz-pedaco" data-lado={lado}>
                <NomeDoPedaco>{nome}</NomeDoPedaco>
                <ul aria-label={nome} className="mld-lista">
                  {lista.map((item) => (
                    <li key={item.id} className="mld-item">
                      <Ajuste
                        className="mld-cresce"
                        aria-label={
                          lado === 'minima'
                            ? copy.pendencias.mandarDepois(item.texto)
                            : copy.pendencias.trazer(item.texto)
                        }
                        onClick={() => m.trocarLado(item.id)}
                      >
                        {item.texto}
                      </Ajuste>
                      <Ajuste
                        jeito="so-desenho"
                        desenho={<X aria-hidden />}
                        aria-label={copy.pendencias.tirar(item.texto)}
                        onClick={() => m.tirarPendencia(item.id)}
                      />
                    </li>
                  ))}
                </ul>
                {lista.length ? null : <p className="kz-apoio">{copy.pendencias.vazio}</p>}
              </div>
            )
          })}
        </div>
        <p className="kz-apoio">{copy.pendencias.nota}</p>
        <form
          aria-label={copy.pendencias.nova}
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            m.guardarPendencia()
          }}
        >
          <Campo
            rotulo={copy.pendencias.nova}
            className="mld-cresce"
            name="nova-pendencia"
            value={m.pendencia}
            maxLength={ARQUITETO_WORK_LIMITS.texto}
            placeholder={copy.pendencias.nova}
            onChange={(event) => m.setPendencia(event.target.value)}
          />
          <Ajuste type="submit">{copy.pendencias.guardar}</Ajuste>
        </form>
        {arq.planoTemPartes ? (
          <Ajuste onClick={m.trazerDoPlano}>{copy.pendencias.doPlano}</Ajuste>
        ) : null}
      </Pedaco>
    </PainelDaFerramenta>
  )
}

/** Alternativas: a versão A guardada × o modelo de agora (B), com os critérios do Pinta. */
function Alternativas({
  arq,
  document,
}: {
  arq: ArquitetoScene
  document: MoldaSceneDocument
}): JSX.Element {
  const a = copy.alternativas
  const m = arq.mais
  const cmp = m.comparacao
  const criterios = document.arquiteto?.criterios ?? []
  const aberta = cmp && cmp.escolhida === null
  return (
    <Pedaco nome={a.rotulo}>
      <p className="kz-apoio">{a.nota}</p>
      {!cmp ? (
        <Botao papel="projeto" onClick={m.guardarA}>
          {a.guardarA}
        </Botao>
      ) : !aberta ? (
        <>
          <p role="status" className="kz-apoio">
            {a.escolhida(cmp.escolhida ?? '')}
          </p>
          <Ajuste onClick={m.compararOutraVez}>{a.outra}</Ajuste>
        </>
      ) : (
        <>
          <div className="mld-dupla">
            <figure className="mld-figura">
              {m.versaoA ? (
                <InventorDesenho
                  document={{ ...document, ...m.versaoA.snapshot }}
                  vista="frente"
                  label={a.desenho('A')}
                />
              ) : (
                <p className="kz-apoio">{a.sumiu}</p>
              )}
              <figcaption>{a.ladoA}</figcaption>
            </figure>
            <figure className="mld-figura">
              <InventorDesenho document={document} vista="frente" label={a.desenho('B')} />
              <figcaption>{a.ladoB}</figcaption>
            </figure>
          </div>
          {criterios.length ? (
            <ul className="mld-lista">
              {criterios.map((criterio) => (
                <li key={criterio.id} className="mld-item">
                  <span className="mld-cresce">{criterio.nome}</span>
                  <Ajustes nome={a.voto(criterio.nome)} colunas="linha">
                    {NOTAS.map((nota) => (
                      <Ajuste
                        key={nota}
                        escolhido={cmp.notas[criterio.id] === nota}
                        onClick={() => m.votar(criterio.id, nota)}
                      >
                        {a.notas[nota]}
                      </Ajuste>
                    ))}
                  </Ajustes>
                </li>
              ))}
            </ul>
          ) : (
            <p className="kz-apoio">{a.semCriterios}</p>
          )}
          <p className="kz-apoio">{a.placar(m.placar.a, m.placar.b, m.placar.e)}</p>
          <Ajustes colunas={2}>
            {(['A', 'B'] as const).map((letra) => (
              <Ajuste
                key={letra}
                escolhido={m.placar.vencedora === letra}
                onClick={() => m.ficarCom(letra)}
              >
                {a.ficarCom[letra]}
              </Ajuste>
            ))}
          </Ajustes>
        </>
      )}
    </Pedaco>
  )
}
