'use client'

import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { BotaoDeDesenho, Escolhas, Foto } from '@sistemazero/member-shell/components/kids'
import { Gamepad2, X } from 'lucide-react'
import type { HubMyThreadView } from '@/lib/types'

/** Um jogo de quem escreve, que vai junto da mensagem: escolher entre os do Mural e tirar. */
export function JogoJunto({
  jogos,
  escolhido,
  onEscolher,
}: {
  /** `null` = ainda buscando. */
  jogos: HubMyThreadView[] | null
  escolhido: string | null
  onEscolher: (playId: string | null) => void
}) {
  if (jogos === null) return <EsqueletoDeLinhas frase="Buscando os seus jogos" quantas={1} />
  const jogo = jogos.find((item) => item.playId === escolhido)
  if (jogo)
    return (
      <div className="flex w-full items-center gap-3 rounded-(--fx-raio) bg-(--sz-ground-alt) p-3">
        <Foto src={jogo.coverImageUrl} icone={Gamepad2} className="w-24 flex-none" />
        <b className="kz-nome min-w-0 flex-1 text-start">{jogo.title}</b>
        <BotaoDeDesenho
          menor
          icone={X}
          rotulo={`Tirar ${jogo.title}`}
          onClick={() => onEscolher(null)}
        />
      </div>
    )
  if (jogos.length === 0)
    return (
      <p
        role="status"
        className="m-0 w-full rounded-(--fx-raio) bg-(--sz-ground-alt) p-3 font-extrabold"
      >
        Você ainda não tem um jogo no Mural.
      </p>
    )
  return (
    <Escolhas
      rotulo="Escolha um jogo seu"
      className="w-full grid-cols-2 sm:grid-cols-3"
      opcoes={jogos.flatMap(({ title, coverImageUrl, playId }) =>
        playId
          ? [
              {
                id: playId,
                texto: title,
                foto: <Foto src={coverImageUrl} icone={Gamepad2} className="w-full" />,
              },
            ]
          : [],
      )}
      escolhidas={[]}
      onEscolher={onEscolher}
    />
  )
}
