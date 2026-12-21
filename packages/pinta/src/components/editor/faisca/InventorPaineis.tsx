/**
 * Os painéis da barra do Pinta do Inventor (17/12/2026): Plano, Versões, Registro, Arquivo,
 * Apoios, a lista de atalhos e a escolha da Referência. Cartões por cima da tela, um de cada vez,
 * com Fechar e Esc (o `Painel` do Construtor).
 *
 * O plano, o registro e os créditos moram NO DOCUMENTO (o formato do Inventor): cada mudança é UM
 * commit (um desfazer). Os critérios marcados nas versões comparadas são só da tela. Os textos da
 * criança (partes, hipóteses, créditos, o "por quê") nunca vão para a voz da plataforma.
 */

import {
  INVENTOR_CHECK_IDS,
  INVENTOR_CREDIT_KINDS,
  INVENTOR_WORK_LIMITS,
  type InventorCheckId,
  type InventorCreditKind,
  type InventorPlanPart,
  inventorPartWaitsFor,
} from '@sistemazero/core/creations/inventor-work'
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { type JSX, type ReactNode, useEffect, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { COPY } from '../../../core/copy'
import {
  PINTA_VERSION_WHY_MAX,
  type PintaVectorVersion,
  type VectorFrame,
} from '../../../core/project'
import type { PintaHostAdapter } from '../../../core/types'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { AssetThumb } from '../../gallery/AssetCard'
import { Painel, quadroDoRetrato } from './ConstrutorPaineis'
import type { DesenhoComCamadas } from './camadas'
import { quando } from './construtor'
import type { ApoiosDoInventor } from './InventorDesenhar'
import {
  ajustarAulas,
  avancarParte,
  comTrabalho,
  fecharHipotese,
  INVENTOR_TOOLS,
  type InventorToolInfo,
  novaHipotese,
  novaParte,
  novoCredito,
  proximaDependencia,
  trocarParte,
} from './inventor'

type Fala = (texto: string, fixa: boolean) => void
type Commit = (next: DesenhoComCamadas) => boolean

// ── Plano ───────────────────────────────────────────────────────────────────

export function PainelPlano({
  asset,
  plano,
  doPensa,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: DesenhoComCamadas
  /** O plano de agora (o do documento com as partes da missão do Pensa). */
  plano: readonly InventorPlanPart[]
  doPensa: boolean
  onCommit: Commit
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  const [rascunho, setRascunho] = useState('')
  const [comoConfiro, setComoConfiro] = useState<Record<string, string>>({})
  const feitas = plano.filter((parte) => parte.state === 'feito').length

  function gravar(next: InventorPlanPart[]): boolean {
    return onCommit(comTrabalho(asset, 'plan', next))
  }

  function avancar(parte: InventorPlanPart): void {
    const espera = inventorPartWaitsFor(plano, parte)
    const proxima = avancarParte(parte)
    if (!gravar(trocarParte(plano, parte.id, () => proxima))) return
    const estado = C.estadoDaParte[proxima.state]
    onFala(
      proxima.state === 'fazendo' && espera
        ? C.esperaFala(espera.name)
        : C.parteFala(parte.name, estado),
      false,
    )
  }

  function adicionar(): void {
    const nome = rascunho.trim()
    if (!nome) {
      onFala(C.parteVazia, true)
      return
    }
    if (plano.length >= INVENTOR_WORK_LIMITS.planParts) {
      onFala(C.planoCheio, true)
      return
    }
    if (!gravar([...plano, novaParte(plano, nome)])) return
    setRascunho('')
    onFala(C.parteNova, true)
  }

  function guardarComoConfiro(parte: InventorPlanPart): void {
    const texto = comoConfiro[parte.id]
    if (texto === undefined) return
    const limpo = texto.replace(/\s+/g, ' ').trim().slice(0, INVENTOR_WORK_LIMITS.howToCheck)
    setComoConfiro(({ [parte.id]: _feito, ...resto }) => resto)
    if (limpo === parte.check) return
    gravar(trocarParte(plano, parte.id, (atual) => ({ ...atual, check: limpo })))
  }

  return (
    <Painel
      rotulo={C.plano}
      titulo={C.plano}
      lado="direita"
      onFechar={onFechar}
      selo={<span className="pin-construtor-selo">{C.planoResumo(feitas, plano.length)}</span>}
    >
      <p className="pin-construtor-dica">{doPensa ? C.planoIntroPensa : C.planoIntro}</p>
      <ol className="pin-inventor-lista">
        {plano.map((parte) => {
          const espera = inventorPartWaitsFor(plano, parte)
          const dependencia = plano.find((outra) => outra.id === parte.dependsOn) ?? null
          const estado = C.estadoDaParte[parte.state]
          return (
            <li key={parte.id} className="pin-inventor-parte" data-parte={parte.id}>
              <div className="pin-construtor-linha">
                <b className="pin-inventor-parte__nome">{parte.name}</b>
                <button
                  type="button"
                  className="pin-construtor-mini pin-inventor-estado"
                  data-estado={parte.state}
                  aria-label={C.avancarParte(parte.name, estado)}
                  onClick={() => avancar(parte)}
                >
                  {estado}
                </button>
              </div>
              <button
                type="button"
                className="pin-inventor-depende"
                data-espera={espera ? '' : undefined}
                aria-label={C.trocarDependencia(parte.name)}
                onClick={() =>
                  gravar(
                    trocarParte(plano, parte.id, (atual) => ({
                      ...atual,
                      dependsOn: proximaDependencia(plano, atual),
                    })),
                  )
                }
              >
                {espera
                  ? C.espera(espera.name)
                  : dependencia
                    ? C.dependeDe(dependencia.name)
                    : C.semDependencia}
              </button>
              <label className="pin-construtor-campo pin-inventor-como">
                <span className="pin-inventor-como__rotulo">{C.comoConfiro('')}</span>
                <span className="sr-only">{C.comoConfiroCampo}</span>
                <input
                  type="text"
                  value={comoConfiro[parte.id] ?? parte.check}
                  maxLength={INVENTOR_WORK_LIMITS.howToCheck}
                  onChange={(event) =>
                    setComoConfiro((atual) => ({ ...atual, [parte.id]: event.target.value }))
                  }
                  onBlur={() => guardarComoConfiro(parte)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') guardarComoConfiro(parte)
                  }}
                />
              </label>
              <div className="pin-construtor-linha">
                <span className="pin-inventor-estimativa">
                  {parte.state === 'feito' && parte.took !== null
                    ? C.estimeiLevou(parte.estimate, parte.took)
                    : C.estimei(parte.estimate)}
                </span>
                <button
                  type="button"
                  className="pin-construtor-mini pin-inventor-quadrado"
                  aria-label={parte.state === 'feito' ? C.levouMenos : C.estimarMenos}
                  onClick={() =>
                    gravar(trocarParte(plano, parte.id, (atual) => ajustarAulas(atual, -1)))
                  }
                >
                  −
                </button>
                <button
                  type="button"
                  className="pin-construtor-mini pin-inventor-quadrado"
                  aria-label={parte.state === 'feito' ? C.levouMais : C.estimarMais}
                  onClick={() =>
                    gravar(trocarParte(plano, parte.id, (atual) => ajustarAulas(atual, 1)))
                  }
                >
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.novaParte}</span>
          <input
            type="text"
            value={rascunho}
            maxLength={INVENTOR_WORK_LIMITS.partName}
            placeholder={C.novaParte}
            onChange={(event) => setRascunho(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') adicionar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={adicionar}>
          {C.porNoPlano}
        </button>
      </div>
    </Painel>
  )
}

// ── Versões ─────────────────────────────────────────────────────────────────

type Criterio = keyof typeof COPY.inventor.criterios
const AGORA = 'agora'

export function PainelVersoes({
  versoes,
  agora,
  atual,
  ocupado,
  onGuardar,
  onVoltar,
  onFala,
  onFechar,
  acoes,
}: {
  versoes: readonly PintaVectorVersion[]
  agora: number
  /** O desenho de agora (o "Agora" da comparação). */
  atual: { width: number; height: number; shapes: VectorFrame }
  ocupado: boolean
  onGuardar: (nome: string, porque: string) => boolean
  onVoltar: (id: string) => void
  onFala: Fala
  onFechar: () => void
  /** Arquiteto (17/12/2026): ações a mais no fim do painel ("Fazer uma alternativa"). */
  acoes?: ReactNode
}): JSX.Element {
  const C = COPY.inventor
  const [nome, setNome] = useState('')
  const [porque, setPorque] = useState('')
  const [comparar, setComparar] = useState<string[]>(() => {
    const ultima = versoes.at(-1)
    return ultima ? [ultima.id, AGORA] : [AGORA]
  })
  const [criterios, setCriterios] = useState<Record<string, Partial<Record<Criterio, boolean>>>>({})
  // Uma versão nova entra na comparação ao lado do Agora.
  const ultimaId = versoes.at(-1)?.id ?? null
  const vista = useRef(ultimaId)
  useEffect(() => {
    if (ultimaId === vista.current) return
    vista.current = ultimaId
    if (ultimaId) setComparar([ultimaId, AGORA])
  }, [ultimaId])

  function guardar(): void {
    if (onGuardar(nome, porque)) {
      setNome('')
      setPorque('')
    }
  }

  function alternarComparar(id: string, nomeDaVersao: string): void {
    if (comparar.includes(id)) {
      setComparar(comparar.filter((item) => item !== id))
      return
    }
    setComparar([...comparar, id].slice(-2))
    onFala(C.comparando(nomeDaVersao), false)
  }

  const linhas = [
    ...versoes.map((versao) => ({
      id: versao.id,
      nome: versao.name,
      info: quando(versao.createdAt, agora),
      porque: versao.why ?? null,
      quadro: quadroDoRetrato(versao),
      agora: false,
    })),
    {
      id: AGORA,
      nome: C.versaoAgora,
      info: C.agoraSemGuardar,
      porque: null,
      quadro: atual,
      agora: true,
    },
  ]
  const comparadas = comparar
    .map((id) => linhas.find((linha) => linha.id === id))
    .filter((linha): linha is (typeof linhas)[number] => linha !== undefined)

  return (
    <Painel
      rotulo={C.versoes}
      titulo={C.versoes}
      lado="direita"
      onFechar={onFechar}
      selo={
        <span className="pin-construtor-selo">
          {C.versoesConta(versoes.length, CREATION_VERSION_LIMITS.max)}
        </span>
      }
    >
      <ul className="pin-inventor-lista">
        {linhas.map((linha) => (
          <li key={linha.id} className="pin-inventor-versao" data-versao={linha.id}>
            <span className="pin-inventor-versao__texto">
              <b>{linha.nome}</b>
              <span>{linha.info}</span>
              {linha.porque ? (
                <span className="pin-inventor-versao__porque">{linha.porque}</span>
              ) : null}
            </span>
            <button
              type="button"
              className="pin-construtor-mini"
              aria-pressed={comparar.includes(linha.id)}
              onClick={() => alternarComparar(linha.id, linha.nome)}
            >
              {C.compararVersao}
            </button>
            {linha.agora ? null : (
              <button
                type="button"
                className="pin-construtor-mini"
                disabled={ocupado}
                onClick={() => onVoltar(linha.id)}
              >
                {C.voltarAEsta}
              </button>
            )}
          </li>
        ))}
      </ul>
      {comparadas.length > 0 ? (
        <div className="pin-inventor-lado-a-lado">
          {comparadas.map((linha) => (
            <div key={linha.id} className="pin-inventor-comparada" data-comparada={linha.id}>
              <VectorFrameSvg
                width={linha.quadro.width}
                height={linha.quadro.height}
                shapes={linha.quadro.shapes}
                className="pin-inventor-comparada__svg"
              />
              <b>{linha.nome}</b>
              {(Object.keys(C.criterios) as Criterio[]).map((criterio) => {
                const marcado = criterios[linha.id]?.[criterio] === true
                return (
                  <button
                    key={criterio}
                    type="button"
                    aria-pressed={marcado}
                    className="pin-construtor-mini pin-inventor-criterio"
                    onClick={() =>
                      setCriterios((atual) => ({
                        ...atual,
                        [linha.id]: { ...atual[linha.id], [criterio]: !marcado },
                      }))
                    }
                  >
                    <span className="pin-inventor-caixinha" aria-hidden="true">
                      ✓
                    </span>
                    {C.criterios[criterio]}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      ) : null}
      <p className="pin-construtor-dica">{C.criteriosDica}</p>
      <label className="pin-construtor-campo">
        <span className="sr-only">{C.nomeDaVersao}</span>
        <input
          type="text"
          value={nome}
          maxLength={CREATION_VERSION_LIMITS.nameMax}
          placeholder={C.nomeDaVersao}
          onChange={(event) => setNome(event.target.value)}
        />
      </label>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.porqueAria}</span>
          <input
            type="text"
            value={porque}
            maxLength={PINTA_VERSION_WHY_MAX}
            placeholder={C.porque}
            onChange={(event) => setPorque(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" disabled={ocupado} onClick={guardar}>
          {C.guardarVersao}
        </button>
      </div>
      {acoes}
    </Painel>
  )
}

// ── Registro ────────────────────────────────────────────────────────────────

export function PainelRegistro({
  asset,
  tarefa,
  agora,
  renderVoiceInput,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: DesenhoComCamadas
  tarefa: keyof typeof COPY.inventor.inicios
  agora: number
  /** O botão "Falar" do host (o Falar do Kids); ausente, sem o botão. */
  renderVoiceInput: PintaHostAdapter['renderVoiceInput']
  onCommit: Commit
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  const [texto, setTexto] = useState('')
  const [liga, setLiga] = useState<InventorCheckId | null>(null)
  const registro = asset.testLog ?? []

  function guardar(): void {
    const limpo = texto.trim()
    if (!limpo) {
      onFala(C.hipoteseVazia, true)
      return
    }
    if (registro.length >= INVENTOR_WORK_LIMITS.tests) {
      onFala(C.registroCheio, true)
      return
    }
    if (
      !onCommit(comTrabalho(asset, 'testLog', [...registro, novaHipotese(limpo, liga, Date.now())]))
    )
      return
    setTexto('')
    setLiga(null)
    onFala(C.hipoteseGuardada, true)
  }

  function fechar(id: string, status: 'confirmou' | 'naoConfirmou'): void {
    const next = registro.map((teste) =>
      teste.id === id
        ? fecharHipotese(teste, status, status === 'confirmou' ? C.viuConfirmou : C.viuNao)
        : teste,
    )
    if (onCommit(comTrabalho(asset, 'testLog', next))) onFala(C.registrado, true)
  }

  return (
    <Painel rotulo={C.registroTitulo} titulo={C.registroTitulo} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{C.registroIntro}</p>
      <ul className="pin-inventor-lista">
        {registro.map((teste) => (
          <li key={teste.id} className="pin-inventor-teste" data-estado={teste.status}>
            <div className="pin-construtor-linha">
              <span className="pin-inventor-chip" data-estado={teste.status}>
                {C.estadoDoTeste[teste.status]}
              </span>
              {teste.at > 0 ? (
                <span className="pin-construtor-dica">{quando(teste.at, agora)}</span>
              ) : null}
            </div>
            <p className="pin-inventor-teste__texto">{teste.text}</p>
            {teste.checkId ? (
              <span className="pin-construtor-dica">{C.ligadaA(C.cartao[teste.checkId])}</span>
            ) : null}
            {teste.seen ? <p className="pin-construtor-dica">{C.oQueVi(teste.seen)}</p> : null}
            {teste.status === 'aberta' ? (
              <div className="pin-construtor-linha pin-inventor-quebra">
                <button
                  type="button"
                  className="pin-construtor-mini"
                  onClick={() => fechar(teste.id, 'confirmou')}
                >
                  {C.testeiConfirmou}
                </button>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  onClick={() => fechar(teste.id, 'naoConfirmou')}
                >
                  {C.testeiNao}
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="pin-faisca-rotulo">{C.comecarDeUmaIdeia}</p>
      <div className="pin-inventor-inicios">
        {C.inicios[tarefa].map((inicio) => (
          <button
            key={inicio.texto}
            type="button"
            className="pin-construtor-mini pin-inventor-inicio"
            onClick={() => {
              setTexto(inicio.texto)
              setLiga(inicio.liga)
              onFala(C.podeMudar, true)
            }}
          >
            {inicio.texto}
          </button>
        ))}
      </div>
      <fieldset className="pin-inventor-segmentos" aria-label={C.ligarA}>
        {[null, ...INVENTOR_CHECK_IDS].map((id) => (
          <button
            key={id ?? 'nenhuma'}
            type="button"
            className="pin-inventor-segmento"
            aria-pressed={liga === id}
            onClick={() => setLiga(id)}
          >
            {id ? C.cartao[id] : C.nenhuma}
          </button>
        ))}
      </fieldset>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.novaHipotese}</span>
          <input
            type="text"
            value={texto}
            maxLength={INVENTOR_WORK_LIMITS.testText}
            placeholder={C.acho}
            onChange={(event) => setTexto(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        {renderVoiceInput
          ? renderVoiceInput({
              rotulo: C.falarHipotese,
              onTexto: (falado) => {
                const limpo = falado.trim()
                if (!limpo) return
                setTexto(limpo.slice(0, INVENTOR_WORK_LIMITS.testText))
                onFala(C.ouviAssim, true)
              },
            })
          : null}
        <button type="button" className="pin-construtor-botao" onClick={guardar}>
          {C.guardar}
        </button>
      </div>
    </Painel>
  )
}

// ── Arquivo e créditos ──────────────────────────────────────────────────────

export function PainelArquivo({
  asset,
  apelido,
  tamanho,
  dimensao,
  agora,
  ocupado,
  onBaixar,
  onImagem,
  onTrazer,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: DesenhoComCamadas
  apelido: string | null
  /** O tamanho do `.pinta.json` ("18 KB"). */
  tamanho: string
  /** O tamanho da imagem ("64 × 64"). */
  dimensao: string
  agora: number
  ocupado: boolean
  /** O `.pinta.json`. Sem ele (a aula sem exportar) o botão some. */
  onBaixar?: () => void
  /** O PNG. Sem ele (a aula sem exportar) o botão some. */
  onImagem?: () => void
  /** "Trazer de volta". Sem ele (a aula: trocaria o desenho do bloco) some. */
  onTrazer?: (file: File) => void
  onCommit: Commit
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  const [tipo, setTipo] = useState<InventorCreditKind>('reuso')
  const [texto, setTexto] = useState('')
  const creditos = asset.credits ?? []
  const ficha: Array<[string, string]> = [
    [C.ficha.arquivo, `${asset.name}.pinta.json`],
    [C.ficha.formato, C.formatoValor],
    [C.ficha.tamanho, tamanho],
    [C.ficha.mudou, quando(asset.updatedAt, agora)],
    [C.ficha.autoria, apelido ? C.autoriaValor(apelido) : C.semApelido],
  ]

  function guardar(): void {
    const limpo = texto.trim()
    if (!limpo) {
      onFala(C.creditoVazio(C.dicaDoCredito[tipo]), true)
      return
    }
    if (creditos.length >= INVENTOR_WORK_LIMITS.credits) {
      onFala(C.creditosCheios, true)
      return
    }
    if (!onCommit(comTrabalho(asset, 'credits', [...creditos, novoCredito(tipo, limpo)]))) return
    setTexto('')
    onFala(C.creditoGuardado, true)
  }

  return (
    <Painel rotulo={C.arquivoTitulo} titulo={C.arquivoTitulo} lado="direita" onFechar={onFechar}>
      <dl className="pin-inventor-ficha">
        {ficha.map(([chave, valor]) => (
          <div key={chave} className="pin-inventor-ficha__linha">
            <dt>{chave}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {onBaixar ? (
        <button
          type="button"
          className="pin-construtor-mini pin-inventor-arquivo"
          disabled={ocupado}
          onClick={onBaixar}
        >
          {C.baixarEditavel} <span>.pinta.json · {tamanho}</span>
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
            {C.exportarImagem} <span>PNG · {dimensao}</span>
          </button>
          <p className="pin-construtor-dica">{C.imagemNota}</p>
        </>
      ) : null}
      {onTrazer ? (
        <>
          <label className="pin-construtor-mini pin-inventor-arquivo pin-inventor-trazer">
            {C.trazerDeVolta}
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
          <p className="pin-construtor-dica">{C.trazerNota}</p>
        </>
      ) : null}
      <p className="pin-faisca-rotulo">{C.creditosTitulo}</p>
      {creditos.length === 0 ? (
        <p className="pin-construtor-dica">{C.semCreditos}</p>
      ) : (
        <ul className="pin-inventor-lista">
          {creditos.map((credito) => (
            <li key={credito.id} className="pin-inventor-credito">
              <span className="pin-inventor-chip" data-tipo={credito.kind}>
                {C.tipos[credito.kind]}
              </span>
              <span>{credito.text}</span>
            </li>
          ))}
        </ul>
      )}
      <fieldset className="pin-inventor-segmentos" aria-label={C.tipoDoCredito}>
        {INVENTOR_CREDIT_KINDS.map((id) => (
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
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.creditoCampo}</span>
          <input
            type="text"
            value={texto}
            maxLength={INVENTOR_WORK_LIMITS.creditText}
            placeholder={C.dicaDoCredito[tipo]}
            onChange={(event) => setTexto(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardar}>
          {C.guardar}
        </button>
      </div>
    </Painel>
  )
}

// ── Apoios, atalhos e referência ────────────────────────────────────────────

const APOIOS: ReadonlyArray<{
  id: keyof ApoiosDoInventor
  texto: keyof typeof COPY.inventor.apoio
}> = [
  { id: 'numeros', texto: 'numeros' },
  { id: 'graus', texto: 'graus' },
  { id: 'original', texto: 'original' },
  { id: 'atalhos', texto: 'atalhos' },
  { id: 'menosMovimento', texto: 'menosMovimento' },
]

export function PainelApoios({
  apoios,
  onTrocar,
  onFechar,
}: {
  apoios: ApoiosDoInventor
  onTrocar: (id: keyof ApoiosDoInventor) => void
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  return (
    <Painel rotulo={C.apoios} titulo={C.apoios} lado="direita" onFechar={onFechar}>
      {APOIOS.map(({ id, texto }) => (
        <button
          key={id}
          type="button"
          role="switch"
          aria-checked={apoios[id]}
          className="pin-construtor-apoio"
          onClick={() => onTrocar(id)}
        >
          <span className="pin-construtor-apoio__texto">
            <b>{C.apoio[texto].nome}</b>
            <span>{C.apoio[texto].nota}</span>
          </span>
          <span className="pin-construtor-chave" aria-hidden="true" />
        </button>
      ))}
    </Painel>
  )
}

export function PainelAtalhos({
  onFechar,
  ferramentas = INVENTOR_TOOLS,
}: {
  onFechar: () => void
  /** O trilho de agora (na aula, só o que a professora liberou). */
  ferramentas?: readonly InventorToolInfo[]
}): JSX.Element {
  const C = COPY.inventor
  return (
    <Painel rotulo={C.atalhosTitulo} titulo={C.atalhosTitulo} lado="direita" onFechar={onFechar}>
      <dl className="pin-inventor-ficha">
        {[
          ...ferramentas.map((tool) => ({ tecla: tool.tecla, nome: tool.label })),
          ...C.atalhosExtras,
        ].map((item) => (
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

export function EscolherReferencia({
  opcoes,
  onEscolher,
  onFechar,
}: {
  opcoes: readonly PintaWorkshopAsset[]
  onEscolher: (id: string) => void
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  return (
    <Painel
      rotulo={C.escolherReferencia}
      titulo={C.escolherReferencia}
      lado="direita"
      onFechar={onFechar}
    >
      {opcoes.length === 0 ? (
        <p className="pin-construtor-dica">{C.semReferencia}</p>
      ) : (
        <div className="pin-inventor-referencias">
          {opcoes.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pin-inventor-referencia-opcao"
              aria-label={C.referenciaAria(item.name)}
              onClick={() => onEscolher(item.id)}
            >
              <AssetThumb asset={item} surface="checker" />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </Painel>
  )
}

/** O crédito que a referência mostra: o "reutilizado" dela, senão o primeiro. */
export function creditoDaReferencia(asset: PintaWorkshopAsset): string | null {
  const creditos =
    'credits' in asset && Array.isArray(asset.credits)
      ? (asset.credits as Array<{ kind: string; text: string }>)
      : []
  return (creditos.find((credito) => credito.kind === 'reuso') ?? creditos[0])?.text ?? null
}

export type { Criterio }
