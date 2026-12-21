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
import type { JSX, ReactNode } from 'react'
import { ARQUITETO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { InventorDesenho, InventorPainel } from './InventorSceneParts'
import type { ArquitetoScene } from './useArquitetoScene'
import { ARQUITETO_OUTRO_CRITERIO } from './useArquitetoTrabalho'

const copy = ARQUITETO_SCENE_COPY
const NOTAS: readonly ArquitetoNota[] = ['A', 'E', 'B']

function Rotulo({ children }: { children: ReactNode }): JSX.Element {
  return <p className="mld-inv-rotulo">{children}</p>
}

/** O botão "Decisões" da barra, antes dos do Inventor. */
export function ArquitetoBarTools({ arq }: { arq: ArquitetoScene }): JSX.Element {
  return (
    <button
      type="button"
      className="mld-fx-pill mld-fx-pill--barra"
      aria-expanded={arq.mais.decisoesAberto}
      onClick={arq.mais.abrirDecisoes}
    >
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
        <path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6" />
      </svg>
      {copy.barra.decisoes}
    </button>
  )
}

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
    <InventorPainel
      label={d.titulo}
      title={d.titulo}
      className="mld-arq-painel"
      onClose={m.fecharDecisoes}
    >
      {/* ----- Decisões ----- */}
      <section aria-label={d.diario} className="mld-arq-bloco">
        <div className="mld-fx-linha">
          <Rotulo>{d.diario}</Rotulo>
          <span className="mld-fx-olhar__space" />
          <button
            type="button"
            className="mld-fx-mini"
            aria-expanded={m.formAberto}
            onClick={() => m.setFormAberto(!m.formAberto)}
          >
            {d.nova}
          </button>
        </div>
        {m.formAberto ? (
          <form
            aria-label={d.nova}
            className="mld-arq-nova"
            onSubmit={(event) => {
              event.preventDefault()
              m.guardarDecisao()
            }}
          >
            <label className="mld-arq-campo">
              {d.decidi}
              <input
                name="decisao"
                type="text"
                value={m.decidi}
                maxLength={ARQUITETO_WORK_LIMITS.texto}
                placeholder={d.decidiDica}
                onChange={(event) => m.setDecidi(event.target.value)}
              />
            </label>
            <label className="mld-arq-campo">
              {d.criterio}
              <select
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
              </select>
            </label>
            {m.criterioDaDecisao === ARQUITETO_OUTRO_CRITERIO ? (
              <label className="mld-arq-campo">
                {d.outro}
                <input
                  name="decisao-outro-criterio"
                  type="text"
                  value={m.outroCriterio}
                  maxLength={ARQUITETO_WORK_LIMITS.nome}
                  placeholder={d.outroDica}
                  onChange={(event) => m.setOutroCriterio(event.target.value)}
                />
              </label>
            ) : null}
            <label className="mld-arq-campo">
              {d.vi}
              <input
                name="decisao-evidencia"
                type="text"
                value={m.viDecisao}
                maxLength={ARQUITETO_WORK_LIMITS.texto}
                placeholder={d.viDica}
                onChange={(event) => m.setViDecisao(event.target.value)}
              />
            </label>
            <label className="mld-arq-campo">
              {d.aberto}
              <input
                name="decisao-aberto"
                type="text"
                value={m.ainda}
                maxLength={ARQUITETO_WORK_LIMITS.texto}
                placeholder={d.abertoDica}
                onChange={(event) => m.setAinda(event.target.value)}
              />
            </label>
            <button type="submit" className="mld-fx-azul">
              {d.guardar}
            </button>
          </form>
        ) : null}
        {decisoes.length ? (
          <ul className="mld-inv-lista mld-arq-decisoes">
            {decisoes.map((decisao) => (
              <li key={decisao.id} className="mld-arq-decisao">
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
          <p className="mld-fx-nota">{d.vazio}</p>
        )}
      </section>

      <Alternativas arq={arq} document={document} />

      {/* ----- Pendências ----- */}
      <section aria-label={copy.pendencias.rotulo} className="mld-arq-bloco">
        <Rotulo>{copy.pendencias.rotulo}</Rotulo>
        <div className="mld-arq-pendencias">
          {(['minima', 'depois'] as const).map((lado) => {
            const nome = lado === 'minima' ? copy.pendencias.minima : copy.pendencias.depois
            const lista = pendencias.filter((item) => item.lado === lado)
            return (
              <div key={lado} className="mld-arq-pendencias__lado" data-lado={lado}>
                <Rotulo>{nome}</Rotulo>
                <ul aria-label={nome} className="mld-inv-lista">
                  {lista.map((item) => (
                    <li key={item.id} className="mld-arq-pendencia">
                      <button
                        type="button"
                        className="mld-fx-mini mld-arq-pendencia__texto"
                        aria-label={
                          lado === 'minima'
                            ? copy.pendencias.mandarDepois(item.texto)
                            : copy.pendencias.trazer(item.texto)
                        }
                        onClick={() => m.trocarLado(item.id)}
                      >
                        {item.texto}
                      </button>
                      <button
                        type="button"
                        className="mld-fx-mini"
                        aria-label={copy.pendencias.tirar(item.texto)}
                        onClick={() => m.tirarPendencia(item.id)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                {lista.length ? null : <p className="mld-fx-nota">{copy.pendencias.vazio}</p>}
              </div>
            )
          })}
        </div>
        <p className="mld-fx-nota">{copy.pendencias.nota}</p>
        <form
          aria-label={copy.pendencias.nova}
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            m.guardarPendencia()
          }}
        >
          <label className="mld-arq-campo mld-arq-campo--cresce">
            <span className="sr-only">{copy.pendencias.nova}</span>
            <input
              name="nova-pendencia"
              type="text"
              value={m.pendencia}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={copy.pendencias.nova}
              onChange={(event) => m.setPendencia(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-mini mld-fx-mini--opcao">
            {copy.pendencias.guardar}
          </button>
        </form>
        {arq.planoTemPartes ? (
          <button type="button" className="mld-fx-mini" onClick={m.trazerDoPlano}>
            {copy.pendencias.doPlano}
          </button>
        ) : null}
      </section>
    </InventorPainel>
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
    <section aria-label={a.rotulo} className="mld-arq-bloco">
      <Rotulo>{a.rotulo}</Rotulo>
      <p className="mld-fx-nota">{a.nota}</p>
      {!cmp ? (
        <button type="button" className="mld-fx-azul" onClick={m.guardarA}>
          {a.guardarA}
        </button>
      ) : !aberta ? (
        <>
          <p role="status" className="mld-arq-comparacao__texto">
            {a.escolhida(cmp.escolhida ?? '')}
          </p>
          <button
            type="button"
            className="mld-fx-mini mld-fx-mini--opcao"
            onClick={m.compararOutraVez}
          >
            {a.outra}
          </button>
        </>
      ) : (
        <>
          <div className="mld-arq-lado-a-lado">
            <figure className="mld-arq-alternativa">
              {m.versaoA ? (
                <InventorDesenho
                  document={{ ...document, ...m.versaoA.snapshot }}
                  vista="frente"
                  label={a.desenho('A')}
                />
              ) : (
                <p className="mld-fx-nota">{a.sumiu}</p>
              )}
              <figcaption>{a.ladoA}</figcaption>
            </figure>
            <figure className="mld-arq-alternativa">
              <InventorDesenho document={document} vista="frente" label={a.desenho('B')} />
              <figcaption>{a.ladoB}</figcaption>
            </figure>
          </div>
          {criterios.length ? (
            <ul className="mld-inv-lista mld-arq-votos">
              {criterios.map((criterio) => (
                <li key={criterio.id} className="mld-arq-voto">
                  <span className="mld-arq-voto__nome">{criterio.nome}</span>
                  <fieldset aria-label={a.voto(criterio.nome)} className="mld-fx-seg mld-arq-seg3">
                    {NOTAS.map((nota) => (
                      <button
                        key={nota}
                        type="button"
                        className="mld-fx-pill"
                        aria-pressed={cmp.notas[criterio.id] === nota}
                        onClick={() => m.votar(criterio.id, nota)}
                      >
                        {a.notas[nota]}
                      </button>
                    ))}
                  </fieldset>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mld-fx-nota">{a.semCriterios}</p>
          )}
          <p className="mld-fx-nota">{a.placar(m.placar.a, m.placar.b, m.placar.e)}</p>
          <div className="mld-fx-grade2">
            {(['A', 'B'] as const).map((letra) => (
              <button
                key={letra}
                type="button"
                className={m.placar.vencedora === letra ? 'mld-fx-azul' : 'mld-fx-mini'}
                onClick={() => m.ficarCom(letra)}
              >
                {a.ficarCom[letra]}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
