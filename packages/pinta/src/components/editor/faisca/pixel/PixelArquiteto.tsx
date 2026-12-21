/**
 * As partes do ARQUITETO (13–14) no pixel: Conferir em contextos (com os critérios desde
 * 18/12/2026), Decisões, cores com nome e os Apoios da tela (com a tritanopia, decisão de
 * 17/12/2026: deuteranopia e protanopia no palco, tritanopia nos Apoios). Os Estados (animações com
 * nome) moram em `PixelQuadros.tsx`; o Conferir no jogo do Inventor (que o Arquiteto também usa) em
 * `PixelPaineis.tsx`; Comparar e Arquivo em `PixelComparar.tsx`; as contas em `contasDoArquiteto.ts`.
 *
 * As contas dos contextos são as de `faisca/arquitetoContextos.ts` (as mesmas do vetor). A simulação
 * de daltonismo é aproximada: a tela diz "pode ver", nunca "vê".
 *
 * ⚠️ O trabalho do Arquiteto (`arquiteto` no documento de pixel) só grava com `FAIXA_NO_PIXEL.liga`
 * (`comTrabalhoNoPixel`). Os textos são da criança: nunca vão à voz da plataforma.
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoContexto,
} from '@sistemazero/core/creations/arquiteto-work'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { colorNameFor } from '../../../../core/colorName'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import { useEditorStores } from '../../editorContext'
import { estadoDoCriterio, marcarCriterio, novoCriterio, trabalhoDe } from '../arquiteto'
import { CONTEXTO_CENARIO, corNoContexto } from '../arquitetoContextos'
import { ARQUITETO_COPY as C } from '../arquitetoCopy'
import { Painel } from '../ConstrutorPaineis'
import { FaiscaApoios } from '../FaiscaZappy'
import { novoCriterioNaProposta } from '../visionario'
import { VISIONARIO_COPY as V } from '../visionarioCopy'
import {
  type ContextoDoPixel,
  conferirCriterioNoPixel,
  contextosDoPixel,
  ehContextoDoPixel,
  lerContextoDoPixel,
} from './contasDoArquiteto'
import { PixelImagem } from './PixelImagem'
import { comArquiteto, comDecisao, impressaoDoPixel, nomearCor, nomesDasCores } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

type Fala = (texto: string) => void

/** O céu atrás do desenho em cada contexto (a silhueta fica no céu do dia, que não escurece). */
export function fundoDoContexto(contexto: ArquitetoContexto): string {
  if (contexto === 'noite') return CONTEXTO_CENARIO.noite.ceu
  if (contexto === 'silhueta') return CONTEXTO_CENARIO.dia.ceu
  return corNoContexto(CONTEXTO_CENARIO.dia.ceu, contexto)
}

/** A paleta do desenho como o contexto a mostra (o vazio continua vazio). */
export function paletaNoContexto(colors: readonly string[], contexto: ArquitetoContexto): string[] {
  return colors.map((hex) => (hex ? corNoContexto(hex, contexto) : hex))
}

/** A impressão do conteúdo de agora (assíncrona: o SHA-256 do navegador). */
function useImpressao(asset: PixelLayeredAsset): string | null {
  const [impressao, setImpressao] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void impressaoDoPixel(asset).then((valor) => {
      if (vivo) setImpressao(valor)
    })
    return () => {
      vivo = false
    }
  }, [asset])
  return impressao
}

/**
 * Os contextos do Arquiteto no pixel (dia, noite, ícone 32, sem cor, deuteranopia, protanopia,
 * silhueta, de longe; tritanopia pelos Apoios), com o selo e a nota de cada um (`lerContextoDoPixel`)
 * e os critérios: Hipótese, Conferido, Mudou depois e Não passou. O contexto do critério precisa
 * estar LIGADO (o escolhido aqui) para conferir; a conferência guarda a `impressaoDoPixel`.
 */
export function PainelContextos({
  onFechar,
  ...corpo
}: CorpoDosContextosProps & { onFechar: () => void }): JSX.Element {
  return (
    <Painel rotulo={P.contextos} titulo={P.contextos} lado="direita" onFechar={onFechar}>
      <CorpoDosContextos {...corpo} />
    </Painel>
  )
}

interface CorpoDosContextosProps {
  asset: PixelLayeredAsset
  bitmap: PintaBitmap | null
  colors: readonly string[]
  tritanopia: boolean
  onFala: Fala
  /**
   * Visionário (18/12/2026): o critério novo entra também na Proposta (o MESMO id no `arquiteto` e
   * na Proposta, `novoCriterioNaProposta`), como no vetor dele. Ausente = o critério do Arquiteto.
   */
  naProposta?: boolean
}

/**
 * O miolo dos Contextos (sem o cartão): o painel do Arquiteto e a aba Contextos do Testar do
 * Visionário no pixel.
 */
export function CorpoDosContextos({
  asset,
  bitmap,
  colors,
  tritanopia,
  onFala,
  naProposta = false,
}: CorpoDosContextosProps): JSX.Element {
  const lista = contextosDoPixel(tritanopia)
  const [escolhido, setEscolhido] = useState<ContextoDoPixel>('noite')
  const contexto: ContextoDoPixel = lista.includes(escolhido) ? escolhido : 'dia'
  const paleta = useMemo(() => paletaNoContexto(colors, contexto), [colors, contexto])
  const fundo = fundoDoContexto(contexto)
  const leitura = lerContextoDoPixel(contexto, bitmap, colors)
  const nome = P.contexto[contexto]
  return (
    <>
      <p className="pin-construtor-dica">{P.contextosIntro}</p>
      <fieldset className="pin-pixel-segmentos" aria-label={P.contextoEscolhido}>
        {lista.map((item) => (
          <button
            key={item}
            type="button"
            className="pin-construtor-mini"
            aria-pressed={contexto === item}
            data-contexto={item}
            onClick={() => {
              setEscolhido(item)
              onFala(P.falaContexto)
            }}
          >
            {P.contexto[item]}
          </button>
        ))}
      </fieldset>
      <div
        className="pin-pixel-palco-contexto"
        data-contexto={contexto}
        style={{ background: fundo }}
      >
        <PixelImagem
          bitmap={bitmap}
          colors={paleta}
          fundo={fundo}
          rotulo={P.contextoAria(nome)}
          className={`pin-pixel-previa pin-pixel-previa--${contexto}`}
        />
      </div>
      <p className="pin-construtor-dica" data-pin-contexto-como="">
        {P.contextoComo[contexto]}
      </p>
      <p className="pin-construtor-dica pin-pixel-leitura" data-pin-contraste="">
        <span className="pin-pixel-chip" data-selo={leitura.selo}>
          {C.selo[leitura.selo]}
        </span>{' '}
        {leitura.nota}
      </p>
      <CriteriosDoPixel
        asset={asset}
        bitmap={bitmap}
        colors={colors}
        ligado={contexto}
        lista={lista}
        naProposta={naProposta}
        onFala={onFala}
      />
    </>
  )
}

/** "Meus critérios": a lista com os estados, conferir/não passou e o critério novo. */
function CriteriosDoPixel({
  asset,
  bitmap,
  colors,
  ligado,
  lista,
  naProposta,
  onFala,
}: {
  asset: PixelLayeredAsset
  bitmap: PintaBitmap | null
  colors: readonly string[]
  /** O contexto escolhido no painel (o único ligado no pixel). */
  ligado: ContextoDoPixel
  /** Os contextos que a tela mostra (para o critério novo). */
  lista: readonly ContextoDoPixel[]
  /** O critério novo também na Proposta (Visionário). */
  naProposta: boolean
  onFala: Fala
}): JSX.Element {
  const commit = useCommitDoPixel()
  const { editor } = useEditorStores()
  const impressao = useImpressao(asset)
  const [nome, setNome] = useState('')
  const [contextoNovo, setContextoNovo] = useState<ContextoDoPixel | ''>('')
  const criterios = trabalhoDe(asset).criterios ?? []

  function criar(texto: string, contexto: ContextoDoPixel | null): void {
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite' && atual.kind !== 'pixel-background') return
    if (naProposta) {
      // Visionário: um critério só, no `arquiteto` e na Proposta, num commit.
      const next = novoCriterioNaProposta(atual, texto, contexto)
      if (!next) {
        onFala(texto.trim() ? V.criteriosCheios : V.criterioSemNome)
        return
      }
      if (!commit(() => next)) return
      setNome('')
      setContextoNovo('')
      onFala(V.criterioNaProposta)
      return
    }
    const novo = novoCriterio(trabalhoDe(atual), texto, contexto)
    if (!novo) {
      onFala(texto.trim() ? C.criteriosCheios : C.criterioSemNome)
      return
    }
    if (!commit((agora) => comArquiteto(agora, { criterios: novo.work.criterios }))) return
    setNome('')
    setContextoNovo('')
    onFala(C.criterioGuardado)
  }

  async function marcar(criterioId: string, pedido: boolean | null): Promise<void> {
    const antes = editor.getState().asset
    if (antes.kind !== 'pixel-sprite' && antes.kind !== 'pixel-background') return
    const criterio = trabalhoDe(antes).criterios?.find((item) => item.id === criterioId)
    if (!criterio) return
    const resultado = conferirCriterioNoPixel(criterio, bitmap, colors, [ligado], pedido)
    if (resultado.tipo === 'ligar') {
      const alvo = ehContextoDoPixel(resultado.contexto) ? P.contexto[resultado.contexto] : ''
      onFala(C.ligueOContexto(alvo))
      return
    }
    if (resultado.tipo === 'nada') {
      onFala(P.semCorPrincipal)
      return
    }
    const valor = await impressaoDoPixel(antes)
    if (!valor) {
      onFala(C.semImpressao)
      return
    }
    const ok = commit((atual) =>
      comArquiteto(atual, {
        criterios: marcarCriterio(
          trabalhoDe(atual),
          criterioId,
          resultado.passou,
          resultado.evidencia,
          valor,
        ).criterios,
      }),
    )
    // O nome do critério é da criança: a fala (que o Ouvir lê) não o leva.
    if (ok) onFala(resultado.passou ? P.falaCriterioPassou : P.falaCriterioNaoPassou)
  }

  const usadas = new Set(criterios.map((item) => item.nome.toLowerCase()))
  const sugestoes = C.sugestao.filter(
    (item) =>
      !usadas.has(item.nome.toLowerCase()) && (lista as readonly string[]).includes(item.contexto),
  )

  return (
    <section className="pin-pixel-secao" aria-label={C.meusCriterios}>
      <p className="pin-faisca-rotulo">{C.meusCriterios}</p>
      <p className="pin-construtor-dica">{P.criteriosIntro}</p>
      {criterios.length === 0 ? <p className="pin-construtor-dica">{C.semMeusCriterios}</p> : null}
      <ul className="pin-pixel-lista">
        {criterios.map((criterio) => {
          const estado = estadoDoCriterio(criterio, impressao)
          // As vistas do Molda não existem no pixel: o nome vem do vetor, e o critério é de olhar.
          const contexto = ehContextoDoPixel(criterio.contexto)
            ? P.contexto[criterio.contexto]
            : criterio.contexto
              ? C.contexto[criterio.contexto]
              : C.semContexto
          return (
            <li
              key={criterio.id}
              className="pin-pixel-cartao"
              data-estado={estado}
              data-criterio={criterio.id}
            >
              <div className="pin-construtor-linha">
                <b className="pin-pixel-cartao__titulo">{criterio.nome}</b>
                <span className="pin-pixel-chip" data-estado={estado}>
                  {C.criterioEstado[estado]}
                </span>
              </div>
              <span className="pin-construtor-dica">{P.contextoDoCriterio(contexto)}</span>
              <span className="pin-construtor-dica">
                {C.evidencia} {criterio.evidencia || C.aindaNaoOlhei}
              </span>
              <div className="pin-construtor-linha">
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-label={`${estado === 'mudou' ? C.conferirDeNovoBotao : C.marcarConferido}: ${criterio.nome}`}
                  onClick={() => void marcar(criterio.id, null)}
                >
                  {estado === 'mudou' ? C.conferirDeNovoBotao : C.marcarConferido}
                </button>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-label={`${C.naoPassouBotao}: ${criterio.nome}`}
                  onClick={() => void marcar(criterio.id, false)}
                >
                  {C.naoPassouBotao}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {sugestoes.length > 0 && criterios.length < ARQUITETO_WORK_LIMITS.criterios ? (
        <fieldset className="pin-pixel-segmentos" aria-label={C.sugestoes}>
          {sugestoes.map((item) => (
            <button
              key={item.nome}
              type="button"
              className="pin-construtor-mini"
              onClick={() => criar(item.nome, item.contexto as ContextoDoPixel)}
            >
              {item.nome}
            </button>
          ))}
        </fieldset>
      ) : null}
      <label className="pin-pixel-campo">
        <span className="pin-faisca-rotulo">{C.nomeDoCriterio}</span>
        <input
          type="text"
          value={nome}
          placeholder={C.nomeDoCriterioDica}
          maxLength={ARQUITETO_WORK_LIMITS.nome}
          onChange={(event) => setNome(event.target.value)}
        />
      </label>
      <label className="pin-pixel-campo">
        <span className="pin-faisca-rotulo">{C.contextoDoCriterio}</span>
        <select
          value={contextoNovo}
          onChange={(event) => setContextoNovo(event.target.value as ContextoDoPixel | '')}
        >
          <option value="">{C.semContexto}</option>
          {lista.map((item) => (
            <option key={item} value={item}>
              {P.contexto[item]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="pin-construtor-botao"
        onClick={() => criar(nome, contextoNovo || null)}
      >
        {C.guardarCriterio}
      </button>
    </section>
  )
}

/** O commit do documento de agora. */
function useCommitDoPixel() {
  const { editor } = useEditorStores()
  return (mudar: (atual: PixelLayeredAsset) => PixelLayeredAsset | null): boolean => {
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite' && atual.kind !== 'pixel-background') return false
    const next = mudar(atual)
    return next !== null && next !== atual && editor.getState().commit(next)
  }
}

export function PainelDecisoes({
  asset,
  onFala,
  onFechar,
}: {
  asset: PixelLayeredAsset
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const commit = useCommitDoPixel()
  const [decidi, setDecidi] = useState('')
  const [vi, setVi] = useState('')
  const [aberto, setAberto] = useState('')
  const decisoes = asset.arquiteto?.decisoes ?? []

  function guardar(): void {
    if (!decidi.trim()) {
      onFala(P.decisaoVazia)
      return
    }
    if (decisoes.length >= ARQUITETO_WORK_LIMITS.decisoes) {
      onFala(P.decisoesCheias)
      return
    }
    if (!commit((atual) => comDecisao(atual, { decidi, vi, aberto }, Date.now()))) return
    setDecidi('')
    setVi('')
    setAberto('')
    onFala(P.falaDecisao)
  }

  const campo = (rotulo: string, valor: string, mudar: (texto: string) => void) => (
    <label className="pin-pixel-campo">
      <span className="pin-faisca-rotulo">{rotulo}</span>
      <input
        type="text"
        value={valor}
        maxLength={ARQUITETO_WORK_LIMITS.texto}
        onChange={(event) => mudar(event.target.value)}
      />
    </label>
  )

  return (
    <Painel rotulo={P.decisoes} titulo={P.decisoes} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{P.decisoesIntro}</p>
      {decisoes.length === 0 ? <p className="pin-construtor-dica">{P.decisoesVazio}</p> : null}
      <ul className="pin-pixel-lista">
        {decisoes.map((item) => (
          <li key={item.id} className="pin-pixel-decisao">
            <b>{item.decidi}</b>
            {item.vi ? (
              <span>
                {P.vi}: {item.vi}
              </span>
            ) : null}
            {item.aberto ? (
              <span>
                {P.aberto}: {item.aberto}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {campo(P.decidi, decidi, setDecidi)}
      {campo(P.vi, vi, setVi)}
      {campo(P.aberto, aberto, setAberto)}
      <button type="button" className="pin-construtor-botao" onClick={guardar}>
        {P.guardarDecisao}
      </button>
    </Painel>
  )
}

/**
 * O nome da cor escolhida (Arquiteto: "cores com nome"). O nome vale para a cor no projeto todo e
 * aparece no rótulo da cor na grade. Nome vazio tira o nome.
 */
export function CorComNome({
  asset,
  hex,
  onFala,
}: {
  asset: PixelLayeredAsset
  /** A cor escolhida agora (`#rrggbb`), ou `null` (o transparente). */
  hex: string | null
  onFala: Fala
}): JSX.Element | null {
  const commit = useCommitDoPixel()
  const nomes = nomesDasCores(asset)
  const atual = hex ? (nomes.get(hex.toLowerCase()) ?? '') : ''
  const [rascunho, setRascunho] = useState<{ hex: string; texto: string } | null>(null)
  if (!hex) return null
  const texto = rascunho?.hex === hex ? rascunho.texto : atual

  function guardar(): void {
    if (!hex) return
    const cor = hex
    const cheio =
      !nomes.has(cor.toLowerCase()) &&
      texto.trim() !== '' &&
      (asset.arquiteto?.cores?.length ?? 0) >= ARQUITETO_WORK_LIMITS.cores
    if (cheio) {
      onFala(P.coresCheias)
      return
    }
    setRascunho(null)
    if (commit((agora) => nomearCor(agora, cor, texto))) onFala(P.falaNomeDaCor)
  }

  return (
    <section className="pin-pixel-secao" aria-label={P.coresComNome}>
      <p className="pin-faisca-rotulo">{P.coresComNome}</p>
      <div className="pin-construtor-linha">
        <span className="pin-pixel-amostra" style={{ background: hex }} aria-hidden="true" />
        <label className="pin-construtor-campo">
          <span className="sr-only">{P.nomeDaCor}</span>
          <input
            type="text"
            value={texto}
            placeholder={colorNameFor(hex)}
            maxLength={ARQUITETO_WORK_LIMITS.nome}
            onChange={(event) => setRascunho({ hex, texto: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
      </div>
      <button type="button" className="pin-construtor-mini" onClick={guardar}>
        {P.guardarNome}
      </button>
    </section>
  )
}

/** Os Apoios do Arquiteto: os da plataforma e as chaves da tela (tritanopia, papel de seda). */
export function PainelApoiosDoArquiteto({
  tritanopia,
  seda,
  onTritanopia,
  onSeda,
  onFechar,
}: {
  tritanopia: boolean
  /** O papel de seda (só no personagem); `null` sem quadros. */
  seda: boolean | null
  onTritanopia: () => void
  onSeda: () => void
  onFechar: () => void
}): JSX.Element {
  const chaves = [
    { id: 'tritanopia', ligado: tritanopia, texto: P.apoioTritanopia, trocar: onTritanopia },
    ...(seda === null ? [] : [{ id: 'seda', ligado: seda, texto: P.apoioSeda, trocar: onSeda }]),
  ]
  return (
    <Painel rotulo={P.apoios} titulo={P.apoios} lado="direita" onFechar={onFechar}>
      <FaiscaApoios />
      {chaves.map((chave) => (
        <button
          key={chave.id}
          type="button"
          role="switch"
          aria-checked={chave.ligado}
          className="pin-construtor-apoio"
          onClick={chave.trocar}
        >
          <span className="pin-construtor-apoio__texto">
            <b>{chave.texto.nome}</b>
            <span>{chave.texto.texto}</span>
          </span>
          <span className="pin-construtor-chave" aria-hidden="true" />
        </button>
      ))}
    </Painel>
  )
}
