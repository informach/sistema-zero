import { type RefObject, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  arrumacaoAoVivo,
  CENA_ARRUMAR,
  mesmaArrumacao,
  readCenaArrumado,
} from '../../official-extensions/cena-viva/arrumacaoAoVivo'

/** O palco vivo responde no mesmo instante; sem resposta, a prévia recarrega como antes. */
const RESPOSTA_MAX_MS = 700

/**
 * Cena Viva: arrumar o palco não recarrega a prévia (`cena-viva/arrumacaoAoVivo.ts`).
 *
 * `documentJs` é o código que manda no documento: enquanto só a arrumação muda, ele fica igual (o
 * documento não é refeito). `codigoDoDocumento` diz o código que entra num documento refeito por
 * OUTRO motivo (uma imagem nova, o Rodar): sempre com a arrumação de agora.
 *
 * Com `montagem` (o Estúdio do Explorador), mudar só os programas também não refaz o documento: os
 * personagens ficam onde pararam e o programa novo entra no Rodar (`identidade` nova).
 */
export function useCenaSemRecarga(input: {
  ligado: boolean
  identidade: string
  /** O código de agora, a cada edição. */
  agora: string
  /** O mesmo código depois da espera da prévia. */
  assentado: string
  parado: RefObject<boolean>
  montagem: boolean
  iframeRef: RefObject<HTMLIFrameElement | null>
  recarregar: () => void
}) {
  const { ligado, identidade, agora, assentado, parado, montagem, iframeRef } = input
  // O que o iframe mostra agora: o código do documento carregado e o da última arrumação mandada.
  const aberto = useRef<{
    documento: string
    js: string
    modelosDe: string
    mostra: string
  } | null>(null)
  const base = useRef({ identidade, js: assentado })
  const documentJs = useMemo(() => {
    const anterior = base.current
    const mesmo =
      ligado &&
      anterior.identidade === identidade &&
      anterior.js !== assentado &&
      (arrumacaoAoVivo(anterior.js, assentado) !== null ||
        (montagem && mesmaArrumacao(aberto.current?.mostra ?? anterior.js, assentado)))
    const js = mesmo ? anterior.js : assentado
    base.current = { identidade, js }
    return js
  }, [ligado, identidade, assentado, montagem])

  const agoraRef = useRef(agora)
  agoraRef.current = agora
  const assentadoRef = useRef(assentado)
  assentadoRef.current = assentado
  const montados = useRef<{ documento: string; js: string; modelosDe: string }[]>([])
  const codigoDoDocumento = useCallback(
    (js: string): string => {
      if (!ligado) return js
      const candidatos = parado.current
        ? [agoraRef.current, assentadoRef.current]
        : [assentadoRef.current]
      return candidatos.find((codigo) => arrumacaoAoVivo(js, codigo) !== null) ?? js
    },
    [ligado, parado],
  )
  /** `modelosDe`: o código que escolheu os modelos 3D do documento (o `documentJs`). */
  const montou = useCallback((documento: string, js: string, modelosDe: string) => {
    montados.current = [
      { documento, js, modelosDe },
      ...montados.current.filter((m) => m.documento !== documento),
    ].slice(0, 4)
  }, [])

  const pedido = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const recarregar = useRef(input.recarregar)
  recarregar.current = input.recarregar
  const soltar = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])
  useEffect(() => soltar, [soltar])

  /** Chamado a cada mudança com o documento que o iframe terminou de carregar (ou `null`). */
  const arrumar = useCallback(
    (carregado: string | null) => {
      if (!ligado || carregado === null) {
        aberto.current = null
        soltar()
        return
      }
      if (aberto.current?.documento !== carregado) {
        const montado = montados.current.find((m) => m.documento === carregado)
        aberto.current = montado ? { ...montado, mostra: montado.js } : null
        soltar()
      }
      const palco = aberto.current
      if (!palco) return
      const alvo =
        parado.current && arrumacaoAoVivo(palco.js, agora, palco.modelosDe) ? agora : assentado
      if (alvo === palco.mostra) return
      const mudanca = arrumacaoAoVivo(palco.js, alvo, palco.modelosDe)
      if (!mudanca) return
      palco.mostra = alvo
      const id = ++pedido.current
      iframeRef.current?.contentWindow?.postMessage(
        { type: CENA_ARRUMAR, id, ...mudanca, parado: parado.current },
        '*',
      )
      soltar()
      timer.current = setTimeout(() => recarregar.current(), RESPOSTA_MAX_MS)
    },
    [agora, assentado, ligado, soltar, iframeRef, parado],
  )

  const receber = useCallback(
    (data: unknown): boolean => {
      const id = readCenaArrumado(data)
      if (id === null) return false
      if (id === pedido.current) soltar()
      return true
    },
    [soltar],
  )

  /** A edição de agora entra no palco aberto, sem documento novo? */
  const soArrumacao = (): boolean => {
    const palco = aberto.current
    return ligado && palco !== null && arrumacaoAoVivo(palco.js, agora, palco.modelosDe) !== null
  }

  /** O programa do documento já não é este: só um documento novo roda o de agora. */
  const envelheceu = useCallback(
    (codigo: string): boolean =>
      ligado && codigo !== base.current.js && arrumacaoAoVivo(base.current.js, codigo) === null,
    [ligado],
  )

  return { envelheceu, documentJs, codigoDoDocumento, montou, arrumar, receber, soArrumacao }
}
