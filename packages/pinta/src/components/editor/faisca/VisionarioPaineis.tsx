/**
 * Os painéis do topo do Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Visionário"): Proposta (objetivo, público, critérios, primeira versão e fora dela, marcos com
 * renegociar e a nota das estimativas), Entrega (a ficha: para quem, como usar, créditos com licença
 * e "como entrou e o que mudei", limites conhecidos e os arquivos) e Apoios (Começar por aqui,
 * Aprofundar, "O que eu quero aprender", "Pedir orientação à equipe" e as chaves). Decisões e
 * Versões são as do Arquiteto. Cartões por cima da tela, um de cada vez, com Fechar e Esc (o
 * `Painel` do Construtor).
 *
 * O trabalho mora NO DOCUMENTO (`visionario` e `arquiteto`): cada mudança é UM commit. O texto da
 * pessoa nunca vai para a voz da plataforma (`fixa: false`).
 */
import {
  ARQUITETO_REFERENCIA_TIPOS,
  ARQUITETO_WORK_LIMITS,
  type ArquitetoReferenciaTipo,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  folgaDasEstimativas,
  VISIONARIO_LICENCA_ROTULOS,
  VISIONARIO_LICENCAS,
  VISIONARIO_WORK_LIMITS,
} from '@sistemazero/core/creations/visionario-work'
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { type JSX, type ReactNode, useState } from 'react'
import { COPY } from '../../../core/copy'
import type { PintaHostChromeAskHelp } from '../../../core/types'
import { isPlainClick } from '../../hostChrome'
import type { ApoiosDoArquiteto } from './ArquitetoPaineis'
import { comArquiteto, limpar, novaReferencia, trabalhoDe } from './arquiteto'
import { ARQUITETO_COPY as A } from './arquitetoCopy'
import { Painel } from './ConstrutorPaineis'
import {
  ajustarReal,
  avancarMarco,
  comLicenca,
  comMudei,
  comObjetivoEPublico,
  type DocumentoDaFaixa,
  idDaParte,
  limitesDoQueRegistrei,
  novoAprender,
  novoCriterioNaProposta,
  novoItemDaVersao,
  novoLimite,
  novoMarco,
  propostaDe,
  renegociarMarco,
  tirarLimite,
  trabalhoDoVisionario,
  trocarItemDeLado,
} from './visionario'
import { VISIONARIO_COPY as V } from './visionarioCopy'

type Fala = (texto: string, fixa: boolean) => void

/** Os apoios do Visionário: os do Arquiteto, o Zappy só quando pedir e o Ouvir. */
export interface ApoiosDoVisionario extends ApoiosDoArquiteto {
  zappySoQuandoPedir: boolean
  ouvir: boolean
}

/** Um link do host (o "Como fazer", o "Pedir orientação"): o clique simples navega pelo host. */
function LinkDoHost({ link, className }: { link: PintaHostChromeAskHelp; className: string }) {
  return (
    <a
      className={className}
      href={link.href}
      onClick={(event) => {
        if (!link.onNavigate || !isPlainClick(event)) return
        event.preventDefault()
        link.onNavigate()
      }}
    >
      {link.label}
    </a>
  )
}

// ── Proposta ────────────────────────────────────────────────────────────────

export function PainelProposta<A extends DocumentoDaFaixa>({
  asset,
  daAula,
  onCommit,
  onFala,
  onFechar,
}: {
  /** O documento (vetor ou pixel): só os campos `arquiteto` e `visionario`. */
  asset: A
  /**
   * Na aula, a Proposta da parte (objetivo, público e critérios só para ler, nunca gravados). Fora
   * da aula, `undefined`: a pessoa escreve o objetivo e o público dela.
   */
  daAula: LessonBriefView | undefined
  onCommit: (next: A) => boolean
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const work = trabalhoDoVisionario(asset)
  const proposta = propostaDe(work)
  const marcos = work.marcos ?? []
  const testes = work.testes ?? []
  const [objetivo, setObjetivo] = useState(proposta.objetivo)
  const [publico, setPublico] = useState(proposta.publico)
  const [criterio, setCriterio] = useState('')
  const [item, setItem] = useState('')
  const [marco, setMarco] = useState('')
  const [estimativa, setEstimativa] = useState(1)
  const [renegociando, setRenegociando] = useState<string | null>(null)
  const [novaEstimativa, setNovaEstimativa] = useState(1)
  const [recado, setRecado] = useState('')
  const folga = folgaDasEstimativas(marcos)
  // Na aula, os critérios da parte aparecem no bloco da aula (só para ler); aqui, os da pessoa.
  const meus = daAula
    ? proposta.criterios.filter((item) => item.origem !== 'parte')
    : proposta.criterios

  function guardarObjetivo(): void {
    if (!onCommit(comObjetivoEPublico(asset, objetivo, publico))) return
    onFala(V.propostaGuardada, true)
  }

  function guardarCriterio(): void {
    if (!limpar(criterio)) {
      onFala(V.criterioSemNome, true)
      return
    }
    const next = novoCriterioNaProposta(asset, criterio)
    if (!next) {
      onFala(V.criteriosCheios, true)
      return
    }
    if (!onCommit(next)) return
    setCriterio('')
    onFala(V.criterioNaProposta, true)
  }

  function guardarItem(): void {
    if (!limpar(item)) return
    const next = novoItemDaVersao(asset, item)
    if (!next) {
      onFala(V.itensCheios, true)
      return
    }
    if (onCommit(next)) setItem('')
  }

  function trocarItem(id: string, texto: string, naPrimeira: boolean): void {
    if (!onCommit(trocarItemDeLado(asset, id))) return
    onFala(naPrimeira ? V.itemSaiu(texto) : V.itemEntrou(texto), false)
  }

  function guardarMarco(): void {
    if (!limpar(marco)) {
      onFala(V.marcoSemNome, true)
      return
    }
    const next = novoMarco(asset, marco, estimativa)
    if (!next) {
      onFala(V.marcosCheios, true)
      return
    }
    if (!onCommit(next)) return
    setMarco('')
    setEstimativa(1)
    onFala(V.marcoGuardado, true)
  }

  function guardarRenegociacao(id: string): void {
    const next = renegociarMarco(asset, id, novaEstimativa, recado)
    if (!next) {
      onFala(V.renegociacaoSemRecado, true)
      return
    }
    if (!onCommit(next)) return
    setRenegociando(null)
    setRecado('')
    onFala(V.renegociado, true)
  }

  /** "Pessoas: 2 de 2" para o critério que os testes respondem. */
  function ondeDoCriterio(id: string): string | null {
    const validos = testes.filter((teste) => teste.criterio === id && teste.pergunta !== 'induz')
    if (!validos.length) return null
    return V.onde.pessoas(validos.filter((teste) => teste.bate === 'sim').length, validos.length)
  }

  return (
    <Painel rotulo={V.propostaTitulo} titulo={V.propostaTitulo} lado="direita" onFechar={onFechar}>
      {daAula ? (
        <div className="pin-visionario-da-aula">
          <p className="pin-faisca-rotulo">{V.daParte}</p>
          <dl className="pin-inventor-ficha">
            <div className="pin-inventor-ficha__linha">
              <dt>{V.objetivo}</dt>
              <dd>{daAula.objetivo}</dd>
            </div>
            {daAula.publico ? (
              <div className="pin-inventor-ficha__linha">
                <dt>{V.publico}</dt>
                <dd>{daAula.publico}</dd>
              </div>
            ) : null}
          </dl>
          {daAula.criterios.length ? (
            <ul className="pin-inventor-lista" aria-label={V.daParte}>
              {daAula.criterios.map((nome, i) => {
                const onde = ondeDoCriterio(idDaParte(i))
                return (
                  <li key={nome} className="pin-visionario-criterio" data-origem="parte">
                    <b>{nome}</b>
                    <span className="pin-inventor-chip">{V.origem.parte}</span>
                    {onde ? <span className="pin-construtor-dica">{onde}</span> : null}
                  </li>
                )
              })}
            </ul>
          ) : null}
          <p className="pin-construtor-dica">{V.daParteNota}</p>
        </div>
      ) : (
        <div className="pin-arquiteto-form">
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{V.objetivo}</span>
            <input
              type="text"
              value={objetivo}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={V.objetivoDica}
              onChange={(event) => setObjetivo(event.target.value)}
            />
          </label>
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{V.publico}</span>
            <input
              type="text"
              value={publico}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={V.publicoDica}
              onChange={(event) => setPublico(event.target.value)}
            />
          </label>
          <button type="button" className="pin-construtor-botao" onClick={guardarObjetivo}>
            {V.guardarProposta}
          </button>
        </div>
      )}
      <p className="pin-faisca-rotulo">{V.criterios}</p>
      {meus.length === 0 ? (
        <p className="pin-construtor-dica">{V.semCriteriosNaProposta}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={V.criterios}>
          {meus.map((item) => {
            const onde = ondeDoCriterio(item.id)
            return (
              <li key={item.id} className="pin-visionario-criterio" data-origem={item.origem}>
                <b>{item.nome}</b>
                <span className="pin-inventor-chip">{V.origem[item.origem]}</span>
                {onde ? <span className="pin-construtor-dica">{onde}</span> : null}
              </li>
            )
          })}
        </ul>
      )}
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.novoCriterio}</span>
          <input
            type="text"
            value={criterio}
            maxLength={ARQUITETO_WORK_LIMITS.nome}
            placeholder={V.novoCriterioDica}
            onChange={(event) => setCriterio(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardarCriterio()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardarCriterio}>
          {V.guardarCriterio}
        </button>
      </div>
      <div className="pin-arquiteto-pendencias">
        {(['primeira', 'fora'] as const).map((lado) => (
          <div
            key={lado}
            className="pin-arquiteto-pendencias__lado"
            data-lado={lado === 'primeira' ? 'minima' : 'depois'}
          >
            <p className="pin-faisca-rotulo">{lado === 'primeira' ? V.primeira : V.fora}</p>
            <ul
              className="pin-inventor-lista"
              aria-label={lado === 'primeira' ? V.primeira : V.fora}
            >
              {proposta[lado].map((entrada) => (
                <li key={entrada.id}>
                  <button
                    type="button"
                    className="pin-arquiteto-pendencia"
                    aria-label={`${lado === 'primeira' ? V.tirarDaVersao : V.trazerParaVersao}: ${entrada.texto}`}
                    onClick={() => trocarItem(entrada.id, entrada.texto, lado === 'primeira')}
                  >
                    {entrada.texto}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.novoItem}</span>
          <input
            type="text"
            value={item}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={V.novoItemDica}
            onChange={(event) => setItem(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardarItem()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardarItem}>
          {V.guardarItem}
        </button>
      </div>
      <p className="pin-faisca-rotulo">{V.marcos}</p>
      {marcos.length === 0 ? (
        <p className="pin-construtor-dica">{V.semMarcos}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={V.marcos}>
          {marcos.map((m) => (
            <li key={m.id} className="pin-visionario-marco" data-estado={m.estado}>
              <span className="pin-construtor-linha">
                <b>{m.nome}</b>
                <span
                  className="pin-inventor-chip"
                  data-estado={
                    m.estado === 'feito'
                      ? 'conferido'
                      : m.estado === 'fazendo'
                        ? 'hipotese'
                        : undefined
                  }
                >
                  {V.marcoEstado[m.estado]}
                </span>
              </span>
              <span className="pin-construtor-dica">
                {V.marcoConta(m.estimativa, m.real, m.estado)}
              </span>
              {m.recado ? (
                <span className="pin-construtor-dica">
                  <b>{V.recadoRotulo}</b> {m.recado}
                </span>
              ) : null}
              <span className="pin-construtor-linha pin-inventor-quebra">
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-label={`${V.avancarMarco(m.estado)}: ${m.nome}`}
                  onClick={() => {
                    const next = avancarMarco(asset, m.id)
                    if (onCommit(next)) {
                      const depois = trabalhoDoVisionario(next).marcos?.find((x) => x.id === m.id)
                      if (depois) onFala(V.marcoAvancou(m.nome, depois.estado), false)
                    }
                  }}
                >
                  {V.avancarMarco(m.estado)}
                </button>
                {m.estado === 'feito' ? (
                  <>
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={`${V.levouMenos}: ${m.nome}`}
                      onClick={() => onCommit(ajustarReal(asset, m.id, -1))}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={`${V.levouMais}: ${m.nome}`}
                      onClick={() => onCommit(ajustarReal(asset, m.id, 1))}
                    >
                      +
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="pin-construtor-mini"
                    aria-expanded={renegociando === m.id}
                    aria-label={`${V.renegociar}: ${m.nome}`}
                    onClick={() => {
                      setRenegociando(renegociando === m.id ? null : m.id)
                      setNovaEstimativa(Math.min(20, m.estimativa + 1))
                      setRecado('')
                    }}
                  >
                    {V.renegociar}
                  </button>
                )}
              </span>
              {renegociando === m.id ? (
                <div className="pin-arquiteto-form">
                  <p className="pin-construtor-dica">{V.renegociarNota}</p>
                  <label className="pin-construtor-campo pin-arquiteto-campo">
                    <span>{V.novaEstimativa}</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={novaEstimativa}
                      onChange={(event) => setNovaEstimativa(Number(event.target.value) || 1)}
                    />
                  </label>
                  <label className="pin-construtor-campo pin-arquiteto-campo">
                    <span>{V.recado}</span>
                    <input
                      type="text"
                      value={recado}
                      maxLength={VISIONARIO_WORK_LIMITS.texto}
                      placeholder={V.recadoDica}
                      onChange={(event) => setRecado(event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="pin-construtor-botao"
                    onClick={() => guardarRenegociacao(m.id)}
                  >
                    {V.guardarRenegociacao}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="pin-construtor-dica pin-visionario-estimativas" role="status">
        {V.estimativas(folga)}
      </p>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.nomeDoMarco}</span>
          <input
            type="text"
            value={marco}
            maxLength={VISIONARIO_WORK_LIMITS.nome}
            placeholder={V.nomeDoMarcoDica}
            onChange={(event) => setMarco(event.target.value)}
          />
        </label>
        <label className="pin-construtor-campo pin-visionario-numero">
          <span className="sr-only">{V.estimativa}</span>
          <input
            type="number"
            min={1}
            max={20}
            value={estimativa}
            onChange={(event) => setEstimativa(Number(event.target.value) || 1)}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardarMarco}>
          {V.guardarMarco}
        </button>
      </div>
    </Painel>
  )
}

// ── Entrega ─────────────────────────────────────────────────────────────────

export function PainelEntrega<A extends DocumentoDaFaixa>({
  asset,
  publico,
  comoUsar,
  tamanho,
  dimensao,
  ocupado,
  onBaixar,
  onImagem,
  onTrazer,
  usar,
  onCommit,
  onFala,
  onFechar,
}: {
  /** O documento (vetor ou pixel): só os campos `arquiteto` e `visionario`. */
  asset: A
  /** O público (o da Proposta, ou o da parte na aula). */
  publico: string
  comoUsar: string
  tamanho: string
  dimensao: string
  ocupado: boolean
  /** O `.pinta.json`. Ausente (a aula sem exportar), o botão some. */
  onBaixar?: () => void
  /** O PNG. Ausente (a aula sem exportar), o botão some. */
  onImagem?: () => void
  /** "Trazer de volta". Ausente na aula. */
  onTrazer?: (file: File) => void
  /** "Usar no jogo" (o do Arquiteto). Ausente na aula. */
  usar?: { liberado: boolean; usando: boolean; onUsar: () => void }
  onCommit: (next: A) => boolean
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const I = COPY.inventor
  const visionario = trabalhoDoVisionario(asset)
  const referencias = trabalhoDe(asset).referencias ?? []
  const limites = visionario.limites ?? []
  const [mudei, setMudei] = useState<Record<string, string>>({})
  const [tipo, setTipo] = useState<ArquitetoReferenciaTipo>('reuso')
  const [nome, setNome] = useState('')
  const [como, setComo] = useState('')
  const [limite, setLimite] = useState('')

  function guardarCredito(): void {
    if (!limpar(nome)) {
      onFala(V.creditoSemNome, true)
      return
    }
    const work = trabalhoDe(asset)
    const next = novaReferencia(work, nome, tipo, '')
    if (!next) {
      onFala(V.creditosCheios, true)
      return
    }
    const nova = next.referencias?.at(-1)
    let desenho = comArquiteto(asset, next)
    // "Como entrou e o que mudei" no MESMO commit do crédito.
    if (nova && limpar(como)) desenho = comMudei(desenho, nova.id, como)
    if (!onCommit(desenho)) return
    setNome('')
    setComo('')
    onFala(V.creditoGuardado, true)
  }

  function guardarLimite(): void {
    if (!limpar(limite)) return
    const next = novoLimite(asset, limite)
    if (!next) {
      onFala(V.limitesCheios, true)
      return
    }
    if (!onCommit(next)) return
    setLimite('')
    onFala(V.limiteGuardado, true)
  }

  function trazerLimites(): void {
    const next = limitesDoQueRegistrei(asset)
    if (!next) {
      onFala(V.nadaATrazer, true)
      return
    }
    if (onCommit(next)) onFala(V.limitesTrazidos, true)
  }

  return (
    <Painel rotulo={V.entregaTitulo} titulo={V.entregaTitulo} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{V.fichaNota}</p>
      <dl className="pin-inventor-ficha">
        <div className="pin-inventor-ficha__linha">
          <dt>{V.paraQuem}</dt>
          <dd>{publico || V.semPublico}</dd>
        </div>
        <div className="pin-inventor-ficha__linha">
          <dt>{V.comoUsar}</dt>
          <dd>{comoUsar}</dd>
        </div>
      </dl>
      <p className="pin-faisca-rotulo">{V.creditos}</p>
      {referencias.length === 0 ? (
        <p className="pin-construtor-dica">{V.semCreditos}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={V.creditos}>
          {referencias.map((ref) => {
            const licenca = visionario.licencas?.[ref.id] ?? null
            const guardado = visionario.mudei?.[ref.id] ?? ''
            const rascunho = mudei[ref.id] ?? guardado
            return (
              <li key={ref.id} className="pin-arquiteto-referencia pin-visionario-credito">
                <span className="pin-construtor-linha">
                  <b>{ref.nome}</b>
                  <span className="pin-inventor-chip" data-tipo={ref.tipo}>
                    {V.tipos[ref.tipo]}
                  </span>
                </span>
                {ref.como ? (
                  <span className="pin-construtor-dica">
                    <b>{A.comoInformou}</b> {ref.como}
                  </span>
                ) : null}
                <fieldset
                  className="pin-inventor-segmentos"
                  aria-label={`${V.licenca}: ${ref.nome}`}
                >
                  {VISIONARIO_LICENCAS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="pin-inventor-segmento"
                      aria-pressed={licenca === id}
                      onClick={() => {
                        if (onCommit(comLicenca(asset, ref.id, id)))
                          onFala(V.licencaFala(ref.nome, VISIONARIO_LICENCA_ROTULOS[id]), false)
                      }}
                    >
                      {VISIONARIO_LICENCA_ROTULOS[id]}
                    </button>
                  ))}
                </fieldset>
                <div className="pin-construtor-linha">
                  <label className="pin-construtor-campo">
                    <span className="sr-only">{`${V.comoEntrou}: ${ref.nome}`}</span>
                    <input
                      type="text"
                      value={rascunho}
                      maxLength={VISIONARIO_WORK_LIMITS.texto}
                      placeholder={V.comoEntrou}
                      onChange={(event) =>
                        setMudei((atual) => ({ ...atual, [ref.id]: event.target.value }))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="pin-construtor-mini"
                    aria-label={`${V.guardarComo}: ${ref.nome}`}
                    disabled={rascunho.trim() === guardado}
                    onClick={() => {
                      if (onCommit(comMudei(asset, ref.id, rascunho))) onFala(V.comoGuardado, true)
                    }}
                  >
                    {V.guardarComo}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="pin-faisca-rotulo">{V.novoCredito}</p>
      <fieldset className="pin-inventor-segmentos" aria-label={V.tipoDoCredito}>
        {ARQUITETO_REFERENCIA_TIPOS.map((id) => (
          <button
            key={id}
            type="button"
            className="pin-inventor-segmento"
            aria-pressed={tipo === id}
            onClick={() => setTipo(id)}
          >
            {V.tipos[id]}
          </button>
        ))}
      </fieldset>
      <label className="pin-construtor-campo">
        <span className="sr-only">{V.nomeDoCredito}</span>
        <input
          type="text"
          value={nome}
          maxLength={ARQUITETO_WORK_LIMITS.nome}
          placeholder={V.nomeDoCreditoDica}
          onChange={(event) => setNome(event.target.value)}
        />
      </label>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.comoEntrou}</span>
          <input
            type="text"
            value={como}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={V.comoEntrouDica}
            onChange={(event) => setComo(event.target.value)}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardarCredito}>
          {A.guardar}
        </button>
      </div>
      <p className="pin-faisca-rotulo">{V.limites}</p>
      {limites.length === 0 ? (
        <p className="pin-construtor-dica">{V.semLimites}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={V.limites}>
          {limites.map((item) => (
            <li key={item.id} className="pin-construtor-linha pin-visionario-limite">
              <span>{item.texto}</span>
              <span className="pin-faisca-espaco" />
              <button
                type="button"
                className="pin-construtor-mini"
                aria-label={`${V.tirarLimite}: ${item.texto}`}
                onClick={() => onCommit(tirarLimite(asset, item.id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.novoLimite}</span>
          <input
            type="text"
            value={limite}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={V.novoLimiteDica}
            onChange={(event) => setLimite(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardarLimite()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardarLimite}>
          {V.guardarLimite}
        </button>
      </div>
      <button type="button" className="pin-construtor-mini" onClick={trazerLimites}>
        {V.trazerLimites}
      </button>
      <div className="pin-visionario-arquivos">
        {onBaixar ? (
          <button
            type="button"
            className="pin-construtor-mini pin-inventor-arquivo"
            disabled={ocupado}
            onClick={onBaixar}
          >
            {I.baixarEditavel} <span>.pinta.json · {tamanho}</span>
          </button>
        ) : null}
        {onImagem ? (
          <button
            type="button"
            className="pin-construtor-mini pin-inventor-arquivo"
            disabled={ocupado}
            onClick={onImagem}
          >
            {I.exportarImagem} <span>PNG · {dimensao}</span>
          </button>
        ) : null}
        {usar ? (
          <>
            <p className="pin-construtor-dica">{A.usarNota}</p>
            <button
              type="button"
              className="pin-construtor-botao pin-construtor-botao--verde pin-inventor-usar"
              aria-disabled={!usar.liberado || usar.usando}
              aria-busy={usar.usando}
              onClick={usar.onUsar}
            >
              {A.usarNoJogo}
            </button>
          </>
        ) : null}
        {onTrazer ? (
          <>
            <label className="pin-construtor-mini pin-inventor-arquivo pin-inventor-trazer">
              {I.trazerDeVolta}
              <input
                type="file"
                accept=".json,.pinta.json,.zip,application/json,application/zip"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) onTrazer(file)
                  event.target.value = ''
                }}
              />
            </label>
            <p className="pin-construtor-dica">{I.trazerNota}</p>
          </>
        ) : null}
      </div>
      <p className="pin-construtor-dica pin-visionario-mural">{V.muralNota}</p>
    </Painel>
  )
}

// ── Apoios ──────────────────────────────────────────────────────────────────

export function PainelApoiosDoVisionario<A extends DocumentoDaFaixa>({
  asset,
  apoios,
  askHelp,
  askGuidance,
  onEstudo,
  onDesafio,
  onTrocar,
  onCommit,
  onFala,
  onFechar,
  chaves: soEstas,
  children,
}: {
  /** O documento (vetor ou pixel): só os campos `arquiteto` e `visionario`. */
  asset: A
  apoios: ApoiosDoVisionario
  /** O "Como fazer" do host (ausente, o link some). */
  askHelp: PintaHostChromeAskHelp | null
  /** "Pedir orientação à equipe" (ausente, o pedido some). */
  askGuidance: PintaHostChromeAskHelp | null
  /** Abre um estudo numa cópia. Ausente na aula (sem estudo): "Começar por aqui" some. */
  onEstudo?: (nome: string) => void
  /** Um desafio do Aprofundar vira critério novo na Proposta. */
  onDesafio: (nome: string) => void
  onTrocar: (id: keyof ApoiosDoVisionario) => void
  onCommit: (next: A) => boolean
  onFala: Fala
  onFechar: () => void
  /** Só estas chaves (o pixel não tem números, graus nem original). Ausente = todas. */
  chaves?: readonly (keyof ApoiosDoVisionario)[]
  /** Chaves a mais da tela, depois das de sempre (o papel de seda do pixel). */
  children?: ReactNode
}): JSX.Element {
  const I = COPY.inventor
  const aprender = trabalhoDoVisionario(asset).aprender ?? []
  const [texto, setTexto] = useState('')
  const todas: ReadonlyArray<{ id: keyof ApoiosDoVisionario; nome: string; nota: string }> = [
    { id: 'zappySoQuandoPedir', ...V.apoio.zappySoQuandoPedir },
    { id: 'ouvir', ...V.apoio.ouvir },
    { id: 'numeros', ...I.apoio.numeros },
    { id: 'graus', ...I.apoio.graus },
    { id: 'original', ...I.apoio.original },
    { id: 'atalhos', ...I.apoio.atalhos },
    { id: 'menosMovimento', ...I.apoio.menosMovimento },
    { id: 'tritanopia', ...A.apoioTritanopia },
  ]
  const chaves = soEstas ? todas.filter((item) => soEstas.includes(item.id)) : todas

  function anotar(): void {
    if (!limpar(texto)) return
    const next = novoAprender(asset, texto)
    if (!next) {
      onFala(aprender.length >= VISIONARIO_WORK_LIMITS.aprender ? V.aprenderCheio : V.anotado, true)
      return
    }
    if (!onCommit(next)) return
    setTexto('')
    onFala(V.anotado, true)
  }

  return (
    <Painel rotulo={V.apoiosTitulo} titulo={V.apoiosTitulo} lado="direita" onFechar={onFechar}>
      {onEstudo ? (
        <>
          <p className="pin-faisca-rotulo">{V.comecar}</p>
          <p className="pin-construtor-dica">{V.comecarNota}</p>
          <ul className="pin-inventor-lista" aria-label={V.comecar}>
            {V.estudos.map((estudo) => (
              <li key={estudo.nome}>
                <button
                  type="button"
                  className="pin-arquiteto-pendencia pin-visionario-estudo-botao"
                  onClick={() => onEstudo(estudo.nome)}
                >
                  <b>{estudo.nome}</b>
                  <span>{estudo.faz}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="pin-faisca-rotulo">{V.aprofundar}</p>
      <p className="pin-construtor-dica">{V.aprofundarNota}</p>
      <div className="pin-arquiteto-pilulas">
        {V.desafios.map((nome) => (
          <button
            key={nome}
            type="button"
            className="pin-arquiteto-pilula"
            onClick={() => onDesafio(nome)}
          >
            {nome}
          </button>
        ))}
      </div>
      <p className="pin-faisca-rotulo">{V.aprender}</p>
      {aprender.length === 0 ? (
        <p className="pin-construtor-dica">{V.semAprender}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={V.aprender}>
          {aprender.map((item) => (
            <li key={item.id} className="pin-construtor-linha pin-visionario-aprender">
              <span>{item.texto}</span>
              <span className="pin-faisca-espaco" />
              {askHelp ? <LinkDoHost link={askHelp} className="pin-construtor-mini" /> : null}
            </li>
          ))}
        </ul>
      )}
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{V.aprender}</span>
          <input
            type="text"
            value={texto}
            maxLength={VISIONARIO_WORK_LIMITS.texto}
            placeholder={V.aprenderDica}
            onChange={(event) => setTexto(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') anotar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={anotar}>
          {V.anotar}
        </button>
      </div>
      {askGuidance ? (
        <div className="pin-inventor-bloco">
          <LinkDoHost
            link={askGuidance}
            className="pin-construtor-botao pin-visionario-orientacao"
          />
          <p className="pin-construtor-dica">{V.orientacaoNota}</p>
        </div>
      ) : null}
      <p className="pin-faisca-rotulo">{V.comoATelaTrabalha}</p>
      {chaves.map(({ id, nome, nota }) => (
        <button
          key={id}
          type="button"
          role="switch"
          aria-checked={apoios[id]}
          className="pin-construtor-apoio"
          onClick={() => onTrocar(id)}
        >
          <span className="pin-construtor-apoio__texto">
            <b>{nome}</b>
            <span>{nota}</span>
          </span>
          <span className="pin-construtor-chave" aria-hidden="true" />
        </button>
      ))}
      {children}
    </Painel>
  )
}
