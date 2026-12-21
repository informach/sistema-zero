/**
 * Os painéis da barra do pixel (cartões por cima da tela, um de cada vez, com Fechar e Esc: o
 * `Painel` do Construtor):
 * - **Plano** (Construtor em diante): as partes do desenho, Fazer → Fazendo → Feito, no documento
 *   (`plan`, o mesmo campo do Inventor; as partes da missão do Pensa entram quando a criança mexe).
 * - **Conferir no jogo** (Inventor e Arquiteto): Tamanho, Aparece no fundo e Contato, cada um com
 *   Hipótese, Conferido ou Mudou depois (`inventorCheckState`). A conferência guarda a impressão do
 *   conteúdo (`impressaoDoPixel`); mexer nos pixels depois muda o cartão para "Mudou depois".
 *
 * ⚠️ Só grava com `FAIXA_NO_PIXEL.liga` (`comTrabalhoNoPixel`). Um commit por ação.
 */
import {
  INVENTOR_CHECK_IDS,
  INVENTOR_WORK_LIMITS,
  type InventorCheckId,
  type InventorPlanPart,
  inventorCheckState,
  nextInventorPartState,
} from '@sistemazero/core/creations/inventor-work'
import { type JSX, useEffect, useState } from 'react'
import { COPY } from '../../../../core/copy'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import { usePintaApp } from '../../../appContext'
import { useEditorStores } from '../../editorContext'
import { Painel } from '../ConstrutorPaineis'
import {
  ALTURA_DO_HEROI,
  CEU,
  CONTRASTE_MINIMO,
  contraste,
  contrasteEmTexto,
  type FundoDaFase,
  numeroEmTexto,
  planoDoInventor,
} from '../inventor'
import { PixelImagem } from './PixelImagem'
import {
  caixaDoPixel,
  comTrabalhoNoPixel,
  corPrincipalDoPixel,
  impressaoDoPixel,
  marcarConferenciaNoPixel,
  novaParteDoPixel,
} from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

type Fala = (texto: string) => void

/** O commit do documento de agora (o painel nunca guarda o desenho velho). */
function useCommitDoPixel() {
  const { editor } = useEditorStores()
  return (mudar: (atual: PixelLayeredAsset) => PixelLayeredAsset): boolean => {
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite' && atual.kind !== 'pixel-background') return false
    const next = mudar(atual)
    return next !== atual && editor.getState().commit(next)
  }
}

export function PainelPlanoDoPixel({
  asset,
  onFala,
  onFechar,
}: {
  asset: PixelLayeredAsset
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const { adapter } = usePintaApp()
  const commit = useCommitDoPixel()
  const [rascunho, setRascunho] = useState('')
  const plano = planoDoInventor(asset.plan, adapter.planParts)

  function gravar(next: InventorPlanPart[]): boolean {
    return commit((atual) => comTrabalhoNoPixel(atual, 'plan', next))
  }

  function passar(parte: InventorPlanPart): void {
    const state = nextInventorPartState(parte.state)
    if (gravar(plano.map((item) => (item.id === parte.id ? { ...item, state } : item))))
      onFala(P.falaParteAndou)
  }

  function adicionar(): void {
    const nome = rascunho.trim()
    if (!nome) {
      onFala(P.planoParteVazia)
      return
    }
    if (plano.length >= INVENTOR_WORK_LIMITS.planParts) {
      onFala(P.planoCheio)
      return
    }
    if (!gravar([...plano, novaParteDoPixel(nome)])) return
    setRascunho('')
    onFala(P.falaPlano)
  }

  return (
    <Painel rotulo={P.plano} titulo={P.plano} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{P.planoIntro}</p>
      {plano.length === 0 ? <p className="pin-construtor-dica">{P.planoVazio}</p> : null}
      <ul className="pin-pixel-lista">
        {plano.map((parte) => {
          const estado = COPY.inventor.estadoDaParte[parte.state]
          return (
            <li key={parte.id} className="pin-pixel-item">
              <button
                type="button"
                className="pin-construtor-mini pin-pixel-parte"
                data-estado={parte.state}
                aria-label={P.planoParte(parte.name, estado)}
                onClick={() => passar(parte)}
              >
                <span className="pin-pixel-parte__nome">{parte.name}</span>
                <span className="pin-pixel-chip" data-estado={parte.state}>
                  {estado}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{P.planoNova}</span>
          <input
            type="text"
            value={rascunho}
            placeholder={P.planoNova}
            maxLength={INVENTOR_WORK_LIMITS.partName}
            onChange={(event) => setRascunho(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') adicionar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-mini" onClick={adicionar}>
          {P.planoPor}
        </button>
      </div>
    </Painel>
  )
}

export function PainelConferirDoPixel({
  asset,
  bitmap,
  colors,
  usando = false,
  onUsar,
  onFala,
  onFechar,
}: {
  asset: PixelLayeredAsset
  /** O quadro de agora, com as camadas visíveis achatadas. */
  bitmap: PintaBitmap | null
  colors: readonly string[]
  /** O envio ao Estúdio em andamento. */
  usando?: boolean
  /**
   * "Usar no jogo" (Arquiteto, 18/12/2026): sem ele (na aula, sem `sendToStudio` ou sem
   * `projectRef`) o botão some. Quem confere as três conferências é a casca.
   */
  onUsar?: () => void
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const C = COPY.inventor
  const { editor } = useEditorStores()
  const commit = useCommitDoPixel()
  const [fundo, setFundo] = useState<FundoDaFase>('dia')
  const [impressao, setImpressao] = useState<string | null>(null)
  const noite = fundo === 'noite'

  // A impressão do conteúdo de agora (assíncrona: o SHA-256 do navegador).
  useEffect(() => {
    let vivo = true
    void impressaoDoPixel(asset).then((valor) => {
      if (vivo) setImpressao(valor)
    })
    return () => {
      vivo = false
    }
  }, [asset])

  const caixa = caixaDoPixel(bitmap)
  const largura = bitmap?.width ?? 0
  const altura = bitmap?.height ?? 0

  function texto(id: InventorCheckId): string {
    if (id === 'tamanho') {
      if (!caixa) return C.tamanhoVazio
      if (asset.kind !== 'pixel-sprite') return C.tamanhoCenario(largura, altura)
      return C.tamanhoTexto(
        caixa.height,
        ALTURA_DO_HEROI,
        numeroEmTexto(caixa.height / ALTURA_DO_HEROI, 1),
      )
    }
    if (id === 'visivel') {
      const cor = corPrincipalDoPixel(bitmap, colors)
      const valor = cor ? contraste(cor, CEU[fundo]) : null
      if (valor === null) return C.visivelSemCor
      return C.visivelTexto(contrasteEmTexto(valor), noite, valor >= CONTRASTE_MINIMO)
    }
    if (caixa && caixa.width === largura && caixa.height === altura)
      return C.contatoAjustado(largura, altura)
    return C.contatoTexto(largura, altura, caixa?.width ?? 0, caixa?.height ?? 0)
  }

  async function marcar(id: InventorCheckId, ligar: boolean): Promise<void> {
    const atual = editor.getState().asset
    if (atual.kind !== 'pixel-sprite' && atual.kind !== 'pixel-background') return
    const valor = ligar ? await impressaoDoPixel(atual) : null
    if (ligar && !valor) return
    if (commit((agora) => marcarConferenciaNoPixel(agora, id, valor)) && ligar)
      onFala(P.falaConferido)
  }

  return (
    <Painel rotulo={P.conferir} titulo={P.conferir} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{C.conferirIntro}</p>
      <fieldset className="pin-pixel-segmentos" aria-label={P.fundoDaFase}>
        {(['dia', 'noite'] as const).map((item) => (
          <button
            key={item}
            type="button"
            className="pin-construtor-mini"
            aria-pressed={fundo === item}
            onClick={() => setFundo(item)}
          >
            {item === 'dia' ? P.dia : P.noite}
          </button>
        ))}
      </fieldset>
      <PixelImagem
        bitmap={bitmap}
        colors={colors}
        fundo={CEU[fundo]}
        rotulo={P.previaAria}
        className="pin-pixel-previa"
      />
      {INVENTOR_CHECK_IDS.map((id) => {
        const estado = inventorCheckState(asset.checks, id, impressao)
        const conferido = estado === 'conferido'
        return (
          <section
            key={id}
            className="pin-pixel-cartao"
            data-estado={estado}
            data-conferencia={id}
            aria-label={C.cartao[id]}
          >
            <div className="pin-construtor-linha">
              <b className="pin-pixel-cartao__titulo">{C.cartao[id]}</b>
              <span className="pin-pixel-chip" data-estado={estado}>
                {C.estado[estado]}
              </span>
            </div>
            <p className="pin-construtor-dica">{texto(id)}</p>
            <button
              type="button"
              className="pin-construtor-mini"
              aria-pressed={conferido}
              onClick={() => void marcar(id, !conferido)}
            >
              {conferido ? C.conferidoMarca : estado === 'mudou' ? C.conferirDeNovo : C.conferi}
            </button>
          </section>
        )
      })}
      {onUsar ? (
        <>
          <p className="pin-construtor-dica">{P.usarNota}</p>
          <button
            type="button"
            className="pin-construtor-botao pin-construtor-botao--verde"
            disabled={usando}
            aria-busy={usando}
            onClick={onUsar}
          >
            {C.usarNoJogo}
          </button>
        </>
      ) : null}
    </Painel>
  )
}
