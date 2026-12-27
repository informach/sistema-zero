import { Botao, Janela } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Download } from 'lucide-react'

export type DesenhoTrazido = { name: string; thumb: string | null; pixel: boolean }

/** Só para um desenho que já entrou. Importações em lote conservam o resumo por item. */
export function DesenhoNoJogo({
  desenho,
  personagem = false,
  continuar,
  trazerOutro,
}: {
  desenho: DesenhoTrazido
  personagem?: boolean
  continuar: () => void
  trazerOutro: () => void
}) {
  const titulo = `${desenho.name} entrou no jogo!`
  const frase = personagem ? 'Ele está em Personagens.' : 'O desenho está em Materiais do jogo.'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      ouvir={<Dizer daCrianca frases={[titulo, frase]} />}
      figuraEhZappy={false}
      figura={
        desenho.thumb ? (
          <span className="kz-janela__foto">
            <img
              src={desenho.thumb}
              alt=""
              style={desenho.pixel ? { imageRendering: 'pixelated' } : undefined}
            />
          </span>
        ) : null
      }
      onFechar={continuar}
      acoes={
        <>
          <Botao papel="seguir" onClick={continuar}>
            Continuar
          </Botao>
          <Botao papel="outro" icone={Download} onClick={trazerOutro}>
            Trazer outro
          </Botao>
        </>
      }
    />
  )
}
