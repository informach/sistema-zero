import type { PreviewFrameSource } from '../../../state/previewDocumentFactory'

/**
 * Abre o jogo da tela no quadro, antes de ele entrar na página: o texto do documento (`srcdoc`)
 * ou, no jogo da partida do Pro montado pelo compilador do servidor, o endereço do artefato. O
 * nome do quadro (os dados da participação do Pro) vai antes da navegação: é ele que o carregador
 * do build lê na primeira linha.
 */
export function loadGameIntoFrame(
  frame: HTMLIFrameElement,
  document: string,
  source?: PreviewFrameSource,
): void {
  if (source) frame.name = source.name
  if (source?.src) {
    frame.referrerPolicy = 'no-referrer'
    frame.src = source.src
  } else frame.srcdoc = document
}
