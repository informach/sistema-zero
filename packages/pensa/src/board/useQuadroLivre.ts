import {
  type PensaBoardDocument,
  type PensaBoardNode,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { useCallback, useEffect, useRef, useState } from 'react'
import { noQuadro } from './geometria'
import {
  doRegistro,
  igualAoRegistro,
  mudancaDoRascunho,
  NAO_SERVE,
  type Rascunho,
} from './rascunho'
import type { usePensaBoard } from './usePensaBoard'

export type PainelDoQuadro = 'ideia' | 'ligar' | 'grupo' | 'zappy' | 'versoes' | 'encontrar'

/**
 * O trabalho no quadro livre: a ideia escolhida, o painel aberto e o que muda no documento.
 *
 * O texto do painel é um rascunho até ir para o quadro: ele vai em "Guardar a ideia" e sempre que o
 * painel fecha. Cada mudança entra numa fila, porque o quadro não aceita nada enquanto guarda (menos
 * de um segundo, depois de cada mudança): assim nenhum toque da criança se perde.
 */
export function useQuadroLivre(
  estado: ReturnType<typeof usePensaBoard>,
  doc: PensaBoardDocument,
  /** A plataforma está fazendo algo com o quadro (o Zappy pensa, a tela está saindo). */
  ocupado: boolean,
) {
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [nova, setNova] = useState<string | null>(null)
  const [aberto, setAberto] = useState<PainelDoQuadro | null>(null)
  const [rascunho, setRascunho] = useState<Rascunho | null>(null)
  const [naoServe, setNaoServe] = useState<string | null>(null)
  const [fila, setFila] = useState<readonly (() => void)[]>([])
  const parada = estado.blocked || ocupado
  /** Não é só a espera de guardar: a sessão só olha, houve conflito ou a gravação falhou. */
  const travado = parada && !estado.busy

  const fechar = useCallback(() => setAberto(null), [])
  const node = doc.nodes.find(({ id }) => id === escolhida) ?? null

  const mudar = (nodes: PensaBoardNode[], links = doc.links) =>
    estado.change({ ...doc, nodes, links })
  const mudarRegistro = (id: string, mudanca: Partial<PensaBoardNode>) =>
    mudar(doc.nodes.map((item) => (item.id === id ? { ...item, ...mudanca } : item)))

  /** `false` = o que está escrito não serve, e a ideia abre de novo para acertar. */
  function guardarRascunho(): boolean {
    const dela = doc.nodes.find(({ id }) => id === rascunho?.id)
    const mudanca = rascunho && dela && mudancaDoRascunho(rascunho, dela)
    if (rascunho && dela && !(mudanca && mudarRegistro(dela.id, mudanca))) {
      if (!mudanca) setNaoServe(NAO_SERVE)
      setEscolhida(dela.id)
      setAberto('ideia')
      return false
    }
    setRascunho(null)
    return true
  }

  // Cada passo espera o quadro aceitar, com o documento de agora: um por vez, na ordem dos toques.
  const daVez = useRef(guardarRascunho)
  daVez.current = guardarRascunho
  const temRascunho = rascunho !== null
  useEffect(() => {
    if (parada || (aberto === 'ideia' && !fila.length)) return
    if (temRascunho) {
      if (!daVez.current()) setFila([])
      return
    }
    const [primeiro, ...depois] = fila
    if (!primeiro) return
    setFila(depois)
    primeiro()
  }, [parada, aberto, temRascunho, fila])

  function porNoQuadro(registro: PensaBoardNode, escrever: boolean) {
    if (!mudar([...doc.nodes, registro])) return
    setEscolhida(registro.id)
    setNova(escrever ? registro.id : null)
    setAberto('ideia')
  }
  const passos = {
    criar(kind: 'text' | 'group' | 'image', image: string | null = null) {
      const lugar = doc.nodes.length
      porNoQuadro(
        {
          ...pensaBoardNode(kind, 60 + (lugar % 5) * 260, 60 + Math.floor(lugar / 5) * 180),
          image,
          text: kind === 'group' ? 'Meu grupo' : '',
        },
        true,
      )
    },
    tracar(points: { x: number; y: number }[]) {
      mudar([...doc.nodes, { ...pensaBoardNode('drawing', 0, 0), strokes: [points] }])
    },
    /** O grupo leva as ideias dele. */
    mover(id: string, dx: number, dy: number) {
      const dela = doc.nodes.find((item) => item.id === id)
      if (!dela) return
      const chega = noQuadro(dela.x + dx, dela.y + dy)
      mudar(
        doc.nodes.map((item) =>
          item.id === id || item.groupId === id
            ? { ...item, ...noQuadro(item.x + chega.x - dela.x, item.y + chega.y - dela.y) }
            : item,
        ),
      )
    },
    copiar(dela: PensaBoardNode) {
      porNoQuadro(
        {
          ...structuredClone(dela),
          id: crypto.randomUUID(),
          ...noQuadro(dela.x + 40, dela.y + 40),
          groupId: null,
        },
        false,
      )
    },
    tirar(id: string) {
      const foi = mudar(
        doc.nodes
          .filter((item) => item.id !== id)
          .map((item) => (item.groupId === id ? { ...item, groupId: null } : item)),
        doc.links.filter((link) => link.from !== id && link.to !== id),
      )
      if (!foi) return
      setEscolhida(null)
      fechar()
    },
    mudarRegistro(id: string, mudanca: Partial<PensaBoardNode>) {
      mudarRegistro(id, mudanca)
    },
    ligar(from: string, to: string, label: string) {
      mudar(doc.nodes, [...doc.links, { id: crypto.randomUUID(), from, to, label }])
    },
    desligar(id: string) {
      mudar(
        doc.nodes,
        doc.links.filter((link) => link.id !== id),
      )
    },
    /** A sugestão do Zappy, ao lado da ideia que ele leu. */
    guardarPossibilidade(dela: PensaBoardNode, text: string) {
      const { x, y } = noQuadro(dela.x + 260, dela.y)
      porNoQuadro({ ...pensaBoardNode('text', x, y), text, role: 'alternative' }, false)
    },
    voltarA(documento: PensaBoardDocument) {
      if (!estado.change(documento)) return
      setEscolhida(null)
      fechar()
    },
  }
  type Passos = typeof passos
  const agora = useRef(passos)
  agora.current = passos
  /** Faz quando o quadro puder, na ordem em que a criança pediu. */
  const fazer = <P extends keyof Passos>(passo: P, ...pedido: Parameters<Passos[P]>) =>
    setFila((antes) => [
      ...antes,
      () => (agora.current[passo] as (...pedido: unknown[]) => void)(...pedido),
    ])

  /** Escolher outra ideia ou sair não mexe no quadro, mas não pode perder o que está escrito. */
  const semPerder = (ir: () => void) => {
    if (!temRascunho) return ir()
    // Sem poder guardar, a ideia aberta fica onde está.
    if (travado) return
    fechar()
    setFila((antes) => [...antes, ir])
  }

  const escrever = (dela: PensaBoardNode, mudanca: (antes: Rascunho) => Partial<Rascunho>) => {
    setNaoServe(null)
    setRascunho((antes) => {
      const escrito = antes?.id === dela.id ? antes : doRegistro(dela)
      const depois = { ...escrito, ...mudanca(escrito) }
      return igualAoRegistro(depois, dela) ? null : depois
    })
  }

  return {
    node,
    nova,
    aberto,
    abrir: setAberto,
    fechar,
    largar: () => setEscolhida(null),
    rascunho: rascunho?.id === node?.id ? rascunho : null,
    porGuardar: temRascunho,
    naoServe,
    escrever,
    /** Guardando agora, o texto vai assim que der: fechar o painel já basta. */
    guardar: () => {
      if (parada || guardarRascunho()) fechar()
    },
    escolher: (id: string) =>
      semPerder(() => {
        setNova(null)
        setEscolhida(id)
        setAberto('ideia')
      }),
    semPerder,
    fazer,
    travado,
  }
}
