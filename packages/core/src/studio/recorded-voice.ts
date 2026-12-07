/**
 * Proteção do menor (decisão de 07/12/2026): a voz que a criança grava no Estúdio (as falas da Cena
 * Viva) nunca fica pública. Um projeto com fala gravada não vai ao Mural, ao link de jogar, ao remix
 * nem ao mural da escola, e não vira modelo, exemplo de aula nem desafio do jogo; o servidor de cada
 * caminho recusa com o código daqui. Entregar à professora da turma e guardar na galeria da aula
 * continuam valendo: não são públicos.
 *
 * Fala gravada é o som que o gravador do Estúdio marcou (`capture: 'microphone'`). Só a marca conta:
 * um som enviado do computador com o nome `fala-1.mp3` é um som qualquer (revisão de 07/12/2026; o
 * gravador só apareceu numa tela junto com a marca, então não existe gravação sem ela fora do
 * desenvolvimento). Renomear a fala leva a marca junto. Tirar as falas gravadas libera a publicação.
 *
 * Função pura, sem dependências: serve ao servidor de cada caminho e ao editor.
 */

/** O código da recusa nas respostas dos servidores. */
export const STUDIO_RECORDED_VOICE = 'STUDIO_RECORDED_VOICE'

/** A frase para quem publica (a criança e a família), nas telas e nas recusas de publicar. */
export const STUDIO_RECORDED_VOICE_REFUSAL =
  'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.'

/** A frase para quem só vê o jogo (o visitante do link, o colega, a professora no mural). */
export const STUDIO_RECORDED_VOICE_VIEWER_REFUSAL = 'Este jogo não pode ser aberto aqui.'

/** A frase para a equipe (modelo e exemplos da aula, desafios do jogo). */
export const STUDIO_RECORDED_VOICE_TEAM_REFUSAL =
  'Este projeto tem uma fala gravada no microfone do Estúdio. Tire as falas gravadas antes de usá-lo como modelo, exemplo ou desafio.'

/** A marca que o gravador do Estúdio põe no som que veio do microfone. */
export const STUDIO_RECORDED_VOICE_CAPTURE = 'microphone'

/**
 * `true` quando algum som (`kind: 'audio'`) do projeto tem a marca do microfone. Vale para projetos
 * JavaScript, Python e Pro (todos guardam os materiais em `assets`). Formato inválido conta como
 * "não tem": a validação do documento continua com o esquema de cada caminho.
 */
export function studioProjectHasRecordedVoice(project: unknown): boolean {
  if (!project || typeof project !== 'object') return false
  const assets = (project as { assets?: unknown }).assets
  if (!Array.isArray(assets)) return false
  return assets.some(
    (asset) =>
      !!asset &&
      typeof asset === 'object' &&
      (asset as { kind?: unknown }).kind === 'audio' &&
      (asset as { capture?: unknown }).capture === STUDIO_RECORDED_VOICE_CAPTURE,
  )
}
