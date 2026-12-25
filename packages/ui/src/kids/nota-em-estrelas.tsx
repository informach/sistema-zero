import { Star } from 'lucide-react'
import { BotaoDeDesenho } from './quadrado'

const TODAS = [1, 2, 3, 4, 5]

/** Dá uma nota de uma a cinco estrelas. Quem chama diz, embaixo, o que a nota quer dizer. */
export function NotaEmEstrelas({
  nota,
  onEscolher,
  palavras,
  rotulo = 'De uma a cinco estrelas',
  desligada = false,
}: {
  /** 0: ainda sem nota. */
  nota: number
  onEscolher: (nota: number) => void
  /** O que cada nota quer dizer, da menor para a maior: o leitor de tela diz junto. */
  palavras?: readonly string[]
  rotulo?: string
  desligada?: boolean
}) {
  return (
    <fieldset aria-label={rotulo} className="kz-nota-em-estrelas">
      {TODAS.map((i) => {
        const palavra = palavras?.[i - 1]
        return (
          <BotaoDeDesenho
            key={i}
            icone={Star}
            rotulo={`${i} ${i > 1 ? 'estrelas' : 'estrela'}${palavra ? `: ${palavra}` : ''}`}
            aria-pressed={i === Math.round(nota)}
            data-cheia={i <= nota || undefined}
            disabled={desligada}
            onClick={() => onEscolher(i)}
          />
        )
      })}
    </fieldset>
  )
}
