'use client'

import { useRouter } from 'next/navigation'
import { type MouseEvent, type ReactNode, useState } from 'react'
import { type CursoFeito, FestaDoCurso, JanelaDaConquista } from './festas'

export interface DepoisDaAula {
  /** Os slugs das conquistas que a aula destravou (Explorador e Construtor). */
  conquistas: readonly string[]
  /** Só na última aula do curso. */
  curso: CursoFeito | null
}

/**
 * Entre o "Continuar" do fim da aula e o próximo lugar: uma conquista de cada vez e, na última aula,
 * a festa do curso. Ligue `seguir` ao link e mostre `festas` junto da tela.
 */
export function useFestasDepoisDaAula(
  depois: DepoisDaAula | null,
  onFechar: () => void,
): { seguir: (evento: MouseEvent<HTMLAnchorElement>) => void; festas: ReactNode } {
  const router = useRouter()
  const [destino, setDestino] = useState<string | null>(null)
  const [vez, setVez] = useState(0)
  const conquistas = depois?.conquistas ?? []
  const curso = depois?.curso ?? null

  const seguir = (evento: MouseEvent<HTMLAnchorElement>) => {
    if (!conquistas.length && !curso) return onFechar()
    evento.preventDefault()
    setDestino(evento.currentTarget.getAttribute('href'))
  }
  if (destino === null) return { seguir, festas: null }

  const conquista = conquistas[vez]
  if (conquista)
    return {
      seguir,
      festas: (
        <JanelaDaConquista
          key={conquista}
          slug={conquista}
          onFechar={() => {
            if (vez + 1 < conquistas.length || curso) return setVez(vez + 1)
            router.push(destino)
            onFechar()
          }}
        />
      ),
    }
  return { seguir, festas: curso ? <FestaDoCurso curso={curso} onFechar={onFechar} /> : null }
}
