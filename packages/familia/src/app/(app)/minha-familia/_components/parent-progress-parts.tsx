'use client'
import { MessageCircle } from 'lucide-react'

export function ConversationCard() {
  return (
    <section
      aria-labelledby="parents-conversation"
      className="flex flex-col gap-2 rounded-2xl bg-(--muted) p-5 text-sm"
    >
      <h2 id="parents-conversation" className="flex items-center gap-2 font-extrabold">
        <MessageCircle className="size-4" aria-hidden="true" /> Para conversar sobre uma criação
      </h2>
      <p>Que ideia você quis colocar neste jogo?</p>
      <p>O que precisou testar ou mudar para funcionar?</p>
      <p>O que gostaria de experimentar na próxima versão?</p>
    </section>
  )
}
