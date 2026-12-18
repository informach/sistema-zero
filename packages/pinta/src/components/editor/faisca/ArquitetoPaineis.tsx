/**
 * Os painéis da barra do Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Arquiteto"): Decisões (o diário e as pendências), Arquivo (referências e créditos com "como
 * informou", a "sugestão do Zappy" e os arquivos), Apoios (os do Inventor e a tritanopia no
 * Conferir) e a lista de atalhos. As Versões são o `PainelVersoes` do Inventor com o "Fazer uma
 * alternativa" nas `acoes`. Cartões por cima da tela, um de cada vez, com Fechar e Esc (o `Painel`
 * do Construtor).
 *
 * O trabalho do Arquiteto mora NO DOCUMENTO (`arquiteto`): cada mudança é UM commit (um desfazer).
 * O texto da criança nunca vai para a voz da plataforma (`fixa: false`).
 */
import {
  ARQUITETO_REFERENCIA_TIPOS,
  ARQUITETO_WORK_LIMITS,
  type ArquitetoReferenciaTipo,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { type JSX, useState } from 'react'
import { COPY } from '../../../core/copy'
import type { PintaHostAdapter } from '../../../core/types'
import {
  type ArquitetoToolInfo,
  comArquiteto,
  limpar,
  novaDecisao,
  novaPendencia,
  novaReferencia,
  novoCriterio,
  pendenciasDoPlano,
  trabalhoDe,
  trocarLado,
} from './arquiteto'
import { ARQUITETO_COPY as C } from './arquitetoCopy'
import { Painel } from './ConstrutorPaineis'
import type { DesenhoComCamadas } from './camadas'
import type { ApoiosDoInventor } from './InventorDesenhar'

type Fala = (texto: string, fixa: boolean) => void
type Commit = (next: DesenhoComCamadas) => boolean

/** Os apoios do Arquiteto: os do Inventor e a tritanopia no Conferir. */
export interface ApoiosDoArquiteto extends ApoiosDoInventor {
  tritanopia: boolean
}

const OUTRO = '__outro__'

/** Os campos de texto da decisão que o "Falar" preenche (o último tocado; de início, "Decidi"). */
type CampoDaDecisao = 'decidi' | 'outro' | 'vi' | 'aindaNao'

// ── Decisões e pendências ───────────────────────────────────────────────────

export function PainelDecisoes({
  asset,
  partesDoPlano,
  agora,
  renderVoiceInput,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: DesenhoComCamadas
  /** As partes do plano (o do documento ou as da missão) que podem virar pendências. */
  partesDoPlano: readonly { name: string }[]
  agora: number
  /**
   * O botão "Falar" do host (o mesmo do Registro do Inventor); ausente, sem o botão. O texto
   * ouvido é da criança: vai para o campo, nunca para a voz da plataforma.
   */
  renderVoiceInput: PintaHostAdapter['renderVoiceInput']
  onCommit: Commit
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const work = trabalhoDe(asset)
  const criterios = work.criterios ?? []
  const decisoes = work.decisoes ?? []
  const pendencias = work.pendencias ?? []
  const [aberto, setAberto] = useState(false)
  const [decidi, setDecidi] = useState('')
  const [criterio, setCriterio] = useState(() => criterios[0]?.id ?? OUTRO)
  const [outro, setOutro] = useState('')
  const [vi, setVi] = useState('')
  const [aindaNao, setAindaNao] = useState('')
  const [pendencia, setPendencia] = useState('')
  const [campo, setCampo] = useState<CampoDaDecisao>('decidi')
  const nomeDoCriterio = (id: string) => criterios.find((item) => item.id === id)?.nome ?? ''

  function gravar(next: ArquitetoWork): boolean {
    return onCommit(comArquiteto(asset, next))
  }

  function guardarDecisao(): void {
    if (decisoes.length >= ARQUITETO_WORK_LIMITS.decisoes) {
      onFala(C.decisoesCheias, true)
      return
    }
    let base: ArquitetoWork = work
    let criterioId = criterio
    // "Outro critério": o critério novo entra como hipótese, no MESMO commit da decisão.
    if (criterio === OUTRO) {
      const novo = limpar(outro) ? novoCriterio(work, outro, null) : null
      if (!novo) {
        onFala(limpar(outro) ? C.criteriosCheios : C.decisaoIncompleta, true)
        return
      }
      base = novo.work
      criterioId = novo.criterio.id
    }
    const next = novaDecisao(
      base,
      { decidi, criterio: criterioId, vi, aberto: aindaNao },
      new Date(agora).toISOString(),
    )
    if (!next) {
      onFala(C.decisaoIncompleta, true)
      return
    }
    if (!gravar(next)) return
    setDecidi('')
    setOutro('')
    setVi('')
    setAindaNao('')
    setCriterio(criterioId)
    setAberto(false)
    onFala(C.decisaoGuardada, true)
  }

  /** O texto ouvido vai para o último campo tocado; a criança confere e guarda. */
  function ouvir(falado: string): void {
    const limpo = falado.trim()
    if (!limpo) return
    const alvo = campo === 'outro' && criterio !== OUTRO ? 'decidi' : campo
    if (alvo === 'outro') setOutro(limpo.slice(0, ARQUITETO_WORK_LIMITS.nome))
    else {
      const texto = limpo.slice(0, ARQUITETO_WORK_LIMITS.texto)
      if (alvo === 'decidi') setDecidi(texto)
      else if (alvo === 'vi') setVi(texto)
      else setAindaNao(texto)
    }
    onFala(COPY.inventor.ouviAssim, true)
  }

  function guardarPendencia(): void {
    if (!limpar(pendencia)) return
    const next = novaPendencia(work, pendencia, 'minima')
    if (!next) {
      onFala(C.pendenciasCheias, true)
      return
    }
    if (!gravar(next)) return
    setPendencia('')
  }

  function trocar(id: string, texto: string, lado: 'minima' | 'depois'): void {
    if (!gravar(trocarLado(work, id))) return
    onFala(C.pendenciaFoi(texto, lado === 'minima' ? 'depois' : 'minima'), false)
  }

  function trazerDoPlano(): void {
    if (!gravar(pendenciasDoPlano(work, partesDoPlano))) return
    onFala(C.planoTrazido, true)
  }

  return (
    <Painel rotulo={C.decisoesTitulo} titulo={C.decisoesTitulo} lado="direita" onFechar={onFechar}>
      <div className="pin-construtor-linha">
        <p className="pin-faisca-rotulo">{C.diario}</p>
        <span className="pin-faisca-espaco" />
        <button
          type="button"
          className="pin-construtor-mini"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          {C.novaDecisao}
        </button>
      </div>
      {aberto ? (
        <div className="pin-arquiteto-form">
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{C.decidi}</span>
            <input
              type="text"
              value={decidi}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={C.decidiDica}
              onFocus={() => setCampo('decidi')}
              onChange={(event) => setDecidi(event.target.value)}
            />
          </label>
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{C.porQualCriterio}</span>
            <select
              className="pin-arquiteto-select"
              value={criterio}
              onChange={(event) => setCriterio(event.target.value)}
            >
              {criterios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
              <option value={OUTRO}>{C.outroCriterio}</option>
            </select>
          </label>
          {criterio === OUTRO ? (
            <label className="pin-construtor-campo pin-arquiteto-campo">
              <span>{C.outroCriterio}</span>
              <input
                type="text"
                value={outro}
                maxLength={ARQUITETO_WORK_LIMITS.nome}
                placeholder={C.outroCriterioDica}
                onFocus={() => setCampo('outro')}
                onChange={(event) => setOutro(event.target.value)}
              />
            </label>
          ) : null}
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{C.oQueEuVi}</span>
            <input
              type="text"
              value={vi}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={C.oQueEuViDica}
              onFocus={() => setCampo('vi')}
              onChange={(event) => setVi(event.target.value)}
            />
          </label>
          <label className="pin-construtor-campo pin-arquiteto-campo">
            <span>{C.aindaNaoSei}</span>
            <input
              type="text"
              value={aindaNao}
              maxLength={ARQUITETO_WORK_LIMITS.texto}
              placeholder={C.aindaNaoSeiDica}
              onFocus={() => setCampo('aindaNao')}
              onChange={(event) => setAindaNao(event.target.value)}
            />
          </label>
          <div className="pin-construtor-linha">
            <button type="button" className="pin-construtor-botao" onClick={guardarDecisao}>
              {C.guardar}
            </button>
            {renderVoiceInput ? renderVoiceInput({ rotulo: C.falarDecisao, onTexto: ouvir }) : null}
          </div>
        </div>
      ) : null}
      {decisoes.length === 0 ? (
        <p className="pin-construtor-dica">{C.semDecisoes}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={C.diario}>
          {decisoes.map((decisao) => (
            <li key={decisao.id} className="pin-arquiteto-decisao">
              <b>{decisao.decidi}</b>
              <span>
                <b>{C.criterioRotulo}</b> {nomeDoCriterio(decisao.criterio)}
              </span>
              <span>
                <b>{C.viRotulo}</b> {decisao.vi || C.aindaNaoConferi}
              </span>
              <span>
                <b>{C.abertoRotulo}</b> {decisao.aberto || C.nadaPorEnquanto}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="pin-faisca-rotulo">{C.pendencias}</p>
      <div className="pin-arquiteto-pendencias">
        {(['minima', 'depois'] as const).map((lado) => (
          <div key={lado} className="pin-arquiteto-pendencias__lado" data-lado={lado}>
            <p className="pin-faisca-rotulo">{lado === 'minima' ? C.minima : C.depois}</p>
            <ul className="pin-inventor-lista" aria-label={lado === 'minima' ? C.minima : C.depois}>
              {pendencias
                .filter((item) => item.lado === lado)
                .map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="pin-arquiteto-pendencia"
                      aria-label={`${lado === 'minima' ? C.mandarDepois : C.trazerEntrega}: ${item.texto}`}
                      onClick={() => trocar(item.id, item.texto, lado)}
                    >
                      {item.texto}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="pin-construtor-dica">{C.pendenciasNota}</p>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.novaPendencia}</span>
          <input
            type="text"
            value={pendencia}
            maxLength={ARQUITETO_WORK_LIMITS.texto}
            placeholder={C.novaPendencia}
            onChange={(event) => setPendencia(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardarPendencia()
            }}
          />
        </label>
        <button
          type="button"
          className="pin-construtor-botao"
          aria-label={C.guardarPendenciaAria}
          onClick={guardarPendencia}
        >
          {C.guardarPendencia}
        </button>
      </div>
      {partesDoPlano.length > 0 ? (
        <button type="button" className="pin-construtor-mini" onClick={trazerDoPlano}>
          {C.trazerDoPlano}
        </button>
      ) : null}
    </Painel>
  )
}

// ── Arquivo: referências, créditos e os arquivos ────────────────────────────

export function PainelArquivoDoArquiteto({
  asset,
  tamanho,
  dimensao,
  ocupado,
  onBaixar,
  onImagem,
  onTrazer,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: DesenhoComCamadas
  tamanho: string
  dimensao: string
  ocupado: boolean
  /** O `.pinta.json`. Sem ele (a aula sem exportar) o botão some. */
  onBaixar?: () => void
  /** O PNG. Sem ele (a aula sem exportar) o botão some. */
  onImagem?: () => void
  /** "Trazer de volta". Sem ele (a aula) some. */
  onTrazer?: (file: File) => void
  onCommit: Commit
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const I = COPY.inventor
  const work = trabalhoDe(asset)
  const referencias = work.referencias ?? []
  const [tipo, setTipo] = useState<ArquitetoReferenciaTipo>('reuso')
  const [nome, setNome] = useState('')
  const [como, setComo] = useState('')

  function guardar(): void {
    if (!limpar(nome)) {
      onFala(C.referenciaSemNome, true)
      return
    }
    const next = novaReferencia(work, nome, tipo, como)
    if (!next) {
      onFala(C.referenciasCheias, true)
      return
    }
    if (!onCommit(comArquiteto(asset, next))) return
    setNome('')
    setComo('')
    onFala(C.referenciaGuardada, true)
  }

  return (
    <Painel rotulo={C.arquivoTitulo} titulo={C.arquivoTitulo} lado="direita" onFechar={onFechar}>
      <p className="pin-faisca-rotulo">{C.referencias}</p>
      {referencias.length === 0 ? (
        <p className="pin-construtor-dica">{C.semReferencias}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={C.referencias}>
          {referencias.map((item) => (
            <li key={item.id} className="pin-arquiteto-referencia">
              <span className="pin-construtor-linha">
                <b>{item.nome}</b>
                <span className="pin-inventor-chip" data-tipo={item.tipo}>
                  {C.tipos[item.tipo]}
                </span>
              </span>
              {item.como ? (
                <span className="pin-construtor-dica">
                  <b>{C.comoInformou}</b> {item.como}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <fieldset className="pin-inventor-segmentos" aria-label={C.tipoDaReferencia}>
        {ARQUITETO_REFERENCIA_TIPOS.map((id) => (
          <button
            key={id}
            type="button"
            className="pin-inventor-segmento"
            aria-pressed={tipo === id}
            onClick={() => setTipo(id)}
          >
            {C.tipos[id]}
          </button>
        ))}
      </fieldset>
      <label className="pin-construtor-campo">
        <span className="sr-only">{C.nomeDaReferencia}</span>
        <input
          type="text"
          value={nome}
          maxLength={ARQUITETO_WORK_LIMITS.nome}
          placeholder={C.nomeDaReferenciaDica}
          onChange={(event) => setNome(event.target.value)}
        />
      </label>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.comoInformou}</span>
          <input
            type="text"
            value={como}
            maxLength={ARQUITETO_WORK_LIMITS.texto}
            placeholder={C.comoDica}
            onChange={(event) => setComo(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardar}>
          {C.guardar}
        </button>
      </div>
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
        <>
          <button
            type="button"
            className="pin-construtor-mini pin-inventor-arquivo"
            disabled={ocupado}
            onClick={onImagem}
          >
            {I.exportarImagem} <span>PNG · {dimensao}</span>
          </button>
          <p className="pin-construtor-dica">{I.imagemNota}</p>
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
    </Painel>
  )
}

// ── Apoios e atalhos ────────────────────────────────────────────────────────

export function PainelApoiosDoArquiteto({
  apoios,
  onTrocar,
  onFechar,
}: {
  apoios: ApoiosDoArquiteto
  onTrocar: (id: keyof ApoiosDoArquiteto) => void
  onFechar: () => void
}): JSX.Element {
  const I = COPY.inventor
  const lista: ReadonlyArray<{ id: keyof ApoiosDoArquiteto; nome: string; nota: string }> = [
    { id: 'numeros', ...I.apoio.numeros },
    { id: 'graus', ...I.apoio.graus },
    { id: 'original', ...I.apoio.original },
    { id: 'atalhos', ...I.apoio.atalhos },
    { id: 'menosMovimento', ...I.apoio.menosMovimento },
    { id: 'tritanopia', ...C.apoioTritanopia },
  ]
  return (
    <Painel rotulo={C.paineis.apoios} titulo={C.paineis.apoios} lado="direita" onFechar={onFechar}>
      {lista.map(({ id, nome, nota }) => (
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
    </Painel>
  )
}

export function PainelAtalhosDoArquiteto({
  ferramentas,
  onFechar,
}: {
  /** As ferramentas do trilho (o Visionário passa as dele: só a letra e o nome contam). */
  ferramentas: ReadonlyArray<Pick<ArquitetoToolInfo, 'tecla' | 'label'>>
  onFechar: () => void
}): JSX.Element {
  const I = COPY.inventor
  const linhas = [
    ...ferramentas.flatMap((tool) => (tool.tecla ? [{ tecla: tool.tecla, nome: tool.label }] : [])),
    ...I.atalhosExtras,
  ]
  return (
    <Painel rotulo={I.atalhosTitulo} titulo={I.atalhosTitulo} lado="direita" onFechar={onFechar}>
      <dl className="pin-inventor-ficha">
        {linhas.map((item) => (
          <div key={`${item.tecla}-${item.nome}`} className="pin-inventor-ficha__linha">
            <dt>
              <kbd className="pin-inventor-tecla">{item.tecla}</kbd>
            </dt>
            <dd>{item.nome}</dd>
          </div>
        ))}
      </dl>
    </Painel>
  )
}
