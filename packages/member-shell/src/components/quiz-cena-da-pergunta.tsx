'use client'

import { CENA_VIVA_PREDICTION_SCENE } from '@sistemazero/core/learning'
import type { ComponentType } from 'react'
import type { QuizQuestion } from '../lib/types'
import { ArmaQuizScene } from './quiz-arma-scene'
import { CabanaQuizScene } from './quiz-cabana-scene'
import { CenaVivaQuizScene } from './quiz-cena-viva-scene'
import { ChefaoQuizScene } from './quiz-chefao-scene'
import { EscudoQuizScene } from './quiz-escudo-scene'
import { GardenQuizScene } from './quiz-garden-scene'
import { InimigoQuizScene } from './quiz-inimigo-scene'
import { IslandQuizScene } from './quiz-island-scene'
import { JeitoQuizScene } from './quiz-jeito-scene'
import { LighthouseQuizScene } from './quiz-lighthouse-scene'
import { MoedasQuizScene } from './quiz-moedas-scene'
import { PonteQuizScene } from './quiz-ponte-scene'
import { SimbolosQuizScene } from './quiz-simbolos-scene'
import { TriploQuizScene } from './quiz-triplo-scene'

/** A família da cena é o começo do nome dela: `escudo-renova` é do `escudo-`. */
const CENAS: Record<
  string,
  ComponentType<{ scene: string; result: boolean; onAnimating: (animando: boolean) => void }>
> = {
  simbolos: SimbolosQuizScene,
  ponte: PonteQuizScene,
  cabana: CabanaQuizScene,
  moedas: MoedasQuizScene,
  escudo: EscudoQuizScene,
  triplo: TriploQuizScene,
  inimigo: InimigoQuizScene,
  chefao: ChefaoQuizScene,
  arma: ArmaQuizScene,
  jeito: JeitoQuizScene,
  island: IslandQuizScene,
  lighthouse: LighthouseQuizScene,
}

const LEGENDA_DO_JARDIM: Record<string, string> = {
  'garden-touch': 'As pedras vão receber o toque. Os outros esconderijos também estão visíveis.',
  'garden-count': 'Um personagem já foi encontrado. A sequência será: jardim vazio → flores.',
  'garden-repeat': 'O arbusto já ficou invisível, e o coelho está à vista.',
}

export const ehCenaViva = (pergunta: QuizQuestion) =>
  pergunta.predictionScene === CENA_VIVA_PREDICTION_SCENE

/** O que se lê em volta da cena, antes e depois de conferir. */
export function textosDaCena(
  pergunta: QuizQuestion,
  conferida: boolean,
  /** A Cena Viva só diz "Depois" quando tem a figura em movimento para mostrar. */
  rodou: boolean,
): { titulo: string; legenda: string } {
  const { predictionScene: cena } = pergunta
  if (!cena)
    return {
      titulo: 'Pense no seu jogo',
      legenda: conferida
        ? 'Leia a explicação antes de continuar.'
        : 'Observe a situação antes de escolher a resposta.',
    }
  if (ehCenaViva(pergunta))
    return {
      titulo: rodou ? 'Depois de rodar' : 'Antes de rodar',
      legenda: conferida
        ? 'Compare a sua previsão com o que acontece.'
        : 'Olhe o palco parado. O que vai acontecer quando rodar?',
    }
  return {
    titulo: conferida ? 'Resultado da experiência' : 'Antes do teste',
    legenda: conferida
      ? 'Observe o resultado antes de continuar.'
      : (LEGENDA_DO_JARDIM[cena] ?? 'Observe a situação antes de escolher a resposta.'),
  }
}

/** A cena da pergunta de previsão: parada antes de conferir e com o resultado depois. */
export function CenaDaPergunta({
  pergunta,
  conferida,
  depois,
  onSemFigura,
  onAnimating,
}: {
  pergunta: QuizQuestion
  conferida: boolean
  /** Só na Cena Viva: a figura da resposta certa, em movimento. */
  depois: { src: string; alt: string } | null
  onSemFigura: () => void
  onAnimating: (animando: boolean) => void
}) {
  const { predictionScene: cena } = pergunta
  if (!cena)
    return (
      <p className="p-5 text-base">
        Leia a pergunta e escolha uma resposta. Depois, veja a explicação.
      </p>
    )
  if (ehCenaViva(pergunta))
    return (
      <CenaVivaQuizScene
        stage={pergunta.predictionStage}
        result={conferida}
        depois={depois}
        onSemFigura={onSemFigura}
      />
    )
  const Cena = CENAS[cena.slice(0, cena.indexOf('-'))]
  if (Cena) return <Cena scene={cena} result={conferida} onAnimating={onAnimating} />
  return (
    <>
      <GardenQuizScene
        scene={cena as 'garden-touch' | 'garden-count' | 'garden-repeat'}
        result={conferida}
      />
      {conferida && cena === 'garden-count' ? (
        <ol className="sz-garden-sequence">
          <li>
            <span>1</span>
            <p>
              Jardim vazio<strong>Achados continua em 1.</strong>
            </p>
          </li>
          <li>
            <span>2</span>
            <p>
              Novo personagem nas flores<strong>1 + 1 → Achados passa para 2.</strong>
            </p>
          </li>
        </ol>
      ) : null}
    </>
  )
}
