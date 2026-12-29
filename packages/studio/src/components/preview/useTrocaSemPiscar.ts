import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isTrocaPintou, readTrocaFoto, TROCA_FOTO } from '../../preview/trocaSemPiscar'

/** Quanto a troca espera por uma foto que ainda não chegou (um Rodar sem edição antes). */
const ESPERA_MAX_MS = 250
/** Uma foto mais velha que isto não representa mais o jogo. */
const FOTO_VALE_MS = 1500
/** Sem resposta neste tempo, o jogo não vai mandar a foto e o próximo pedido pode sair. */
const PEDIDO_VALE_MS = 2000
/** A foto nunca fica mais que isto sobre o jogo, mesmo que o documento novo não avise nada. */
const COBERTA_MAX_MS = 4000

/**
 * A foto do jogo que sai cobre o iframe até o jogo novo pintar (ver `preview/trocaSemPiscar.ts`).
 * `adiantar()` pede a foto assim que a criança muda algo: a prévia já espera a edição assentar, e a
 * foto chega nesse intervalo. Com o jogo parado à espera do Rodar (`semPrazo`, a montagem do
 * Explorador), ela não envelhece: o Rodar não espera foto nenhuma. `segurar(novo)` diz, durante o render, se o documento novo ainda
 * espera a foto do atual.
 */
export function useTrocaSemPiscar(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  identidade: string | null,
) {
  const [resolvido, setResolvido] = useState<string | null>(null)
  const [foto, setFoto] = useState<{ imagem: HTMLImageElement; identidade: string | null } | null>(
    null,
  )
  const pedido = useRef<{
    id: number
    em: number
    identidade: string | null
    semPrazo: boolean
  } | null>(null)
  const numero = useRef(0)
  const guardada = useRef<{
    imagem: HTMLImageElement
    valeAte: number
    identidade: string | null
  } | null>(null)
  /** O documento que o último render segurou, e o que já tem relógio correndo. */
  const segurado = useRef<string | null>(null)
  const relogio = useRef<{ documento: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const identidadeRef = useRef(identidade)
  // O iframe pode ser reutilizado entre projetos. Descartar inclusive a decodificação
  // em andamento antes de aceitar respostas do novo projeto.
  useLayoutEffect(() => {
    if (identidadeRef.current === identidade) return
    identidadeRef.current = identidade
    pedido.current = null
    guardada.current = null
    if (relogio.current) clearTimeout(relogio.current.timer)
    relogio.current = null
    setFoto(null)
    setResolvido(null)
  }, [identidade])

  const pedir = useCallback(
    (semPrazo = false) => {
      const agora = Date.now()
      if (pedido.current && agora - pedido.current.em < PEDIDO_VALE_MS) return
      const id = ++numero.current
      pedido.current = { id, em: agora, identidade: identidadeRef.current, semPrazo }
      iframeRef.current?.contentWindow?.postMessage({ type: TROCA_FOTO, id }, '*')
    },
    [iframeRef],
  )

  const liberar = useCallback((documento: string) => {
    if (relogio.current) clearTimeout(relogio.current.timer)
    relogio.current = null
    const pronta = guardada.current
    guardada.current = null
    if (pronta && pronta.identidade === identidadeRef.current && Date.now() < pronta.valeAte)
      setFoto(pronta)
    setResolvido(documento)
  }, [])

  const segurar = (novo: string, podeFotografar: boolean): boolean => {
    const espera = podeFotografar && novo !== resolvido
    segurado.current = espera ? novo : null
    return espera
  }

  // Sem dependências de propósito: quem decide se há troca é o render (`segurar`).
  useLayoutEffect(() => {
    const documento = segurado.current
    if (documento === null) {
      if (relogio.current) clearTimeout(relogio.current.timer)
      relogio.current = null
      return
    }
    if (relogio.current?.documento === documento) return
    if (guardada.current && Date.now() < guardada.current.valeAte) {
      liberar(documento)
      return
    }
    if (relogio.current) clearTimeout(relogio.current.timer)
    relogio.current = { documento, timer: setTimeout(() => liberar(documento), ESPERA_MAX_MS) }
    pedir()
  })
  useEffect(
    () => () => {
      if (relogio.current) clearTimeout(relogio.current.timer)
      relogio.current = null
    },
    [],
  )

  /** `true` quando a mensagem do iframe era desta ponte. */
  const receber = useCallback(
    (data: unknown): boolean => {
      if (isTrocaPintou(data)) {
        setFoto(null)
        return true
      }
      const recebida = readTrocaFoto(data)
      if (!recebida) return false
      const atual = pedido.current
      if (!atual || atual.id !== recebida.id) return true
      const chegou = (imagem: HTMLImageElement | null) => {
        if (pedido.current?.id !== atual.id) return
        pedido.current = null
        if (imagem)
          guardada.current = {
            imagem,
            valeAte: atual.semPrazo ? Number.POSITIVE_INFINITY : Date.now() + FOTO_VALE_MS,
            identidade: atual.identidade,
          }
        if (relogio.current) liberar(relogio.current.documento)
      }
      if (!recebida.svg) chegou(null)
      else {
        const imagem = new Image()
        imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(recebida.svg)}`
        imagem.decode().then(
          () => chegou(imagem),
          () => chegou(null),
        )
      }
      return true
    },
    [liberar],
  )

  useEffect(() => {
    if (!foto) return
    const timer = setTimeout(() => setFoto(null), COBERTA_MAX_MS)
    return () => clearTimeout(timer)
  }, [foto])

  /** Desenha a foto já decodificada por cima do iframe, no mesmo quadro em que ela monta. */
  const pintar = useCallback(
    (tela: HTMLCanvasElement | null) => {
      const quadro = iframeRef.current
      if (!tela || !quadro || !foto) return
      const escala = window.devicePixelRatio || 1
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = quadro
      tela.width = Math.round(offsetWidth * escala)
      tela.height = Math.round(offsetHeight * escala)
      Object.assign(tela.style, {
        left: `${offsetLeft}px`,
        top: `${offsetTop}px`,
        width: `${offsetWidth}px`,
        height: `${offsetHeight}px`,
      })
      tela.getContext('2d')?.drawImage(foto.imagem, 0, 0, tela.width, tela.height)
    },
    [foto, iframeRef],
  )

  return {
    segurar,
    receber,
    pintar,
    adiantar: pedir,
    coberta: foto !== null && foto.identidade === identidade,
  }
}
