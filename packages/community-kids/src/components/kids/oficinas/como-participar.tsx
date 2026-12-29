'use client'

import { Escolhas } from '@sistemazero/member-shell/components/kids'
import { Camera, type LucideIcon, MessageCircle, Mic } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Parte } from '../moldura/parte'

const JEITOS = [
  {
    id: 'camera',
    texto: 'Com câmera',
    frase: 'Quem está na oficina vê você.',
    icone: Camera,
    cor: 'azul',
  },
  {
    id: 'sem-camera',
    texto: 'Sem câmera',
    frase: 'Você ouve, fala e usa a conversa.',
    icone: Mic,
    cor: 'verde',
  },
  {
    id: 'chat',
    texto: 'Só pela conversa',
    frase: 'Microfone e câmera ficam desligados.',
    icone: MessageCircle,
    cor: 'laranja',
  },
] as const satisfies readonly { id: string; icone: LucideIcon; [resto: string]: unknown }[]
type Jeito = (typeof JEITOS)[number]['id']

const OPCOES = JEITOS.map(({ icone, cor, ...opcao }) => ({ ...opcao, figura: { icone, cor } }))

/**
 * "Como você quer participar?", só no Inventor. A escolha fica neste aparelho e serve de lembrete: a
 * sala começa com a câmera e o microfone desligados, e quem liga é a pessoa.
 */
export function ComoParticipar({ viewerId }: { viewerId: string | null }) {
  const chave = viewerId ? `sz:oficina:jeito:${viewerId}` : null
  const [jeito, setJeito] = useState<Jeito | null>(null)
  useEffect(() => {
    if (!chave) return
    try {
      const salvo = window.localStorage.getItem(chave)
      setJeito(JEITOS.find(({ id }) => id === salvo)?.id ?? null)
    } catch {
      setJeito(null)
    }
  }, [chave])
  function escolher(novo: Jeito) {
    setJeito(novo)
    if (!chave) return
    try {
      window.localStorage.setItem(chave, novo)
    } catch {
      // Sem espaço no aparelho: a escolha vale nesta tela.
    }
  }
  return (
    <Parte id="como-participar" titulo="Como você quer participar?">
      <Escolhas
        rotulo="Seu jeito de participar"
        opcoes={OPCOES}
        escolhidas={jeito ? [jeito] : []}
        onEscolher={escolher}
        emLinha
        className="kz-participacao"
      />
      <p className="kz-apoio m-0">
        A sala começa com a câmera e o microfone desligados. Durante a oficina, Pedir ajuda chama só
        quem está conduzindo.
      </p>
    </Parte>
  )
}
