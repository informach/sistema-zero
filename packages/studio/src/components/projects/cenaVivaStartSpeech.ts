import { speak } from '../../core/deviceSpeech'

/**
 * Os textos da nova criação da Cena Viva (C7b-a) e a pergunta falada. Módulo leve (só a voz do
 * aparelho): a lista de projetos o importa para falar a pergunta DENTRO do toque que abre a janela.
 *
 * ⚠️ Voz no iOS (e em alguns Androids): o Safari recusa a primeira fala que não sai de um gesto. A
 * pergunta é falada no clique de "Novo projeto" (`ProjectList`), não num efeito da janela (que roda
 * depois do toque e da carga sob demanda); isso libera a voz da página, e as falas seguintes (o
 * aviso de falha, que chega depois de esperar a rede) podem sair. Mesmo assim, todo texto falado
 * também tem o "Ouvir" com toque, que fala dentro do gesto e sempre funciona.
 */
export const CENA_VIVA_START_QUESTION = 'Onde vai ser o seu jogo?'

export const CENA_VIVA_START_CHOICES = [
  {
    palco: '2d',
    title: 'No palco',
    speech: 'No palco. O seu jogo acontece numa cena, como um desenho.',
    hint: 'O jogo acontece numa cena, como um desenho.',
  },
  {
    palco: '3d',
    title: 'Na mesa 3D',
    speech: 'Na mesa 3D. Os personagens ficam em pé numa mesa, como brinquedos.',
    hint: 'Os personagens ficam em pé numa mesa, como brinquedos.',
  },
] as const

export const CENA_VIVA_START_OTHER = {
  title: 'Outro jogo',
  speech: 'Outro jogo. Um jogo com os outros blocos que você já ganhou.',
  hint: 'Escolha entre os outros começos disponíveis para os blocos que você já ganhou.',
} as const

/** As duas falhas, com a frase de cada uma (dita e escrita). */
export const CENA_VIVA_START_FAILURE = {
  refused: 'Este jogo ainda não está liberado para você. Chame um adulto para ajudar.',
  unavailable: 'Não deu para criar o jogo agora. Confira a internet e tente de novo.',
} as const

/** A pergunta com as escolhas, do jeito que é dita. */
export function cenaVivaStartQuestionSpeech(otherGames: boolean): string {
  const titles: string[] = CENA_VIVA_START_CHOICES.map((choice) => choice.title)
  if (otherGames) titles.push(CENA_VIVA_START_OTHER.title)
  return `${CENA_VIVA_START_QUESTION} ${titles.slice(0, -1).join(', ')} ou ${titles.at(-1)}?`
}

/** Fala a pergunta: chamar DENTRO do toque que abre a janela (ver o aviso do iOS acima). */
export function speakCenaVivaStartQuestion(otherGames: boolean): void {
  speak(cenaVivaStartQuestionSpeech(otherGames), { fixa: true })
}
