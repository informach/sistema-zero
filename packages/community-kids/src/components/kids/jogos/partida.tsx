import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { FaiscaGameMechanic } from '@sistemazero/core/activity-games'
import type { FaiscaGameChrome } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { AdultoDoJogo } from './adulto-do-jogo'
import { exemploDaRodada } from './demonstracao'
import { FimDoJogoDaTrilha } from './fim'
import { jogoNaTrilha } from './na-trilha'

/** O que a tela de jogo do player precisa saber deste jogo. */
export function partidaDoJogo(
  view: ActivityPlayerView,
  mecanica: FaiscaGameMechanic,
  { voltar, de, sair }: { voltar: { href: string; label: string }; de?: string; sair: () => void },
): FaiscaGameChrome {
  const jogo = jogoNaTrilha(view.activityTitle, mecanica)
  const explorador = jogo.parada?.trail.perfil === 'explorador'
  return {
    faixa: explorador ? 'explorador' : 'faisca',
    placa: jogo.placa,
    desafio: jogo.desafio,
    lugar: jogo.lugar,
    exitLabel: voltar.label,
    onExit: sair,
    exemplo: explorador ? exemploDaRodada : undefined,
    adult: ({ done }) => <AdultoDoJogo content={view.content} mecanica={mecanica} feitas={done} />,
    finish: (_, { busy, playAgain, error }) => (
      <FimDoJogoDaTrilha
        content={view.content}
        mecanica={mecanica}
        libraryId={view.attempt.libraryId}
        de={de}
        voltar={voltar}
        ocupado={busy}
        erro={error}
        onJogarDeNovo={playAgain}
      />
    ),
  }
}
