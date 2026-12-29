import { speak } from '../../core/deviceSpeech'

/** A pergunta com as escolhas, do jeito que é dita. */
export const perguntaDeOnde = (comOutroJogo: boolean) =>
  `Onde vai ser o seu jogo? No palco${comOutroJogo ? ', Na mesa 3D ou Outro jogo?' : ' ou Na mesa 3D?'}`

/**
 * Fala a pergunta DENTRO do toque que abre a janela. No iOS (e em alguns Androids) a primeira fala só
 * sai de um gesto; dita aqui, ela libera a voz da página, e a janela, que chega sob demanda, não
 * precisa esperar. Módulo leve: a lista de projetos o importa.
 */
export const perguntarOnde = (comOutroJogo: boolean) =>
  speak(perguntaDeOnde(comOutroJogo), { fixa: true })
