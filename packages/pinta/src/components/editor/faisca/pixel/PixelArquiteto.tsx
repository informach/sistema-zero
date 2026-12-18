/**
 * As partes do ARQUITETO (13–14) no pixel: Conferir em contextos, Decisões, cores com nome e os
 * Apoios da tela (com a tritanopia, decisão de 17/12/2026: deuteranopia e protanopia no palco,
 * tritanopia nos Apoios). Os Estados (animações com nome) moram em `PixelQuadros.tsx`; o Conferir no
 * jogo do Inventor (que o Arquiteto também usa) em `PixelPaineis.tsx`.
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
import { type JSX, useMemo, useState } from 'react'
import { colorNameFor } from '../../../../core/colorName'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import { useEditorStores } from '../../editorContext'
import {
  CONTEXTO_CENARIO,
  CONTRASTE_MINIMO,
  contraste,
  contrasteTexto,
  corNoContexto,
} from '../arquitetoContextos'
import { Painel } from '../ConstrutorPaineis'
import { FaiscaApoios } from '../FaiscaZappy'
import { PixelImagem } from './PixelImagem'
import { comDecisao, corPrincipalDoPixel, nomearCor, nomesDasCores } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

type Fala = (texto: string) => void

/** Os contextos do palco; a tritanopia entra pelos Apoios. */
export function contextosDoPixel(tritanopia: boolean): ArquitetoContexto[] {
  const base: ArquitetoContexto[] = [
    'dia',
    'noite',
    'semcor',
    'deuteranopia',
    'protanopia',
    'silhueta',
  ]
  return tritanopia ? [...base, 'tritanopia'] : base
}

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

export function PainelContextos({
  bitmap,
  colors,
  tritanopia,
  onFala,
  onFechar,
}: {
  bitmap: PintaBitmap | null
  colors: readonly string[]
  tritanopia: boolean
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const lista = contextosDoPixel(tritanopia)
  const [escolhido, setEscolhido] = useState<ArquitetoContexto>('noite')
  const contexto = lista.includes(escolhido) ? escolhido : 'dia'
  const paleta = useMemo(() => paletaNoContexto(colors, contexto), [colors, contexto])
  const fundo = fundoDoContexto(contexto)
  const principal = corPrincipalDoPixel(bitmap, colors)
  const valor = principal ? contraste(corNoContexto(principal, contexto), fundo) : null
  const nome = P.contexto[contexto]
  return (
    <Painel rotulo={P.contextos} titulo={P.contextos} lado="direita" onFechar={onFechar}>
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
      <PixelImagem
        bitmap={bitmap}
        colors={paleta}
        fundo={fundo}
        rotulo={P.contextoAria(nome)}
        className="pin-pixel-previa"
      />
      <p className="pin-construtor-dica" data-pin-contexto-como="">
        {P.contextoComo[contexto]}
      </p>
      <p className="pin-construtor-dica" data-pin-contraste="">
        {valor === null
          ? P.semCorPrincipal
          : P.contrasteNoContexto(contrasteTexto(valor), valor >= CONTRASTE_MINIMO)}
      </p>
    </Painel>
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
