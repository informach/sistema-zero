/**
 * Proteção do menor (decisão de 07/12/2026): a voz que a criança grava no Estúdio (as falas da Cena
 * Viva) nunca fica pública. Um projeto com fala gravada não vai ao Mural, ao link de jogar, ao remix
 * nem ao mural da escola; o servidor de cada caminho recusa com a frase e o código daqui. Entregar
 * à professora da turma e guardar na galeria da aula continuam valendo: não são públicos.
 *
 * Fala gravada é um som do projeto que o gravador do Estúdio marcou (`capture: 'microphone'`) ou
 * que tem o nome que o gravador dá (`fala-<n>`). O nome cobre os projetos gravados antes da marca e
 * a marca cobre a fala que a criança renomeou. Tirar as falas gravadas libera a publicação.
 *
 * Função pura, sem dependências: serve ao servidor de cada caminho e ao editor.
 */

/** O código da recusa nas respostas dos servidores. */
export const STUDIO_RECORDED_VOICE = 'STUDIO_RECORDED_VOICE'

/** A frase da recusa, a mesma em todos os caminhos e nas telas que avisam antes. */
export const STUDIO_RECORDED_VOICE_REFUSAL =
  'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.'

/** A marca que o gravador do Estúdio põe no som que veio do microfone. */
export const STUDIO_RECORDED_VOICE_CAPTURE = 'microphone'

/** O nome que o gravador dá a cada fala (`fala-1`, `fala-2`…). */
export const STUDIO_RECORDED_VOICE_NAME = /^fala-\d{1,3}$/i

/**
 * `true` quando algum som (`kind: 'audio'`) do projeto tem a marca do microfone ou o nome de fala
 * gravada. Vale para projetos JavaScript, Python e Pro (todos guardam os materiais em `assets`).
 * Formato inválido conta como "não tem": a validação do documento continua com o esquema de cada
 * caminho.
 */
export function studioProjectHasRecordedVoice(project: unknown): boolean {
  if (!project || typeof project !== 'object') return false
  const assets = (project as { assets?: unknown }).assets
  if (!Array.isArray(assets)) return false
  return assets.some((asset) => {
    if (!asset || typeof asset !== 'object') return false
    const { kind, capture, name } = asset as { kind?: unknown; capture?: unknown; name?: unknown }
    if (kind !== 'audio') return false
    return (
      capture === STUDIO_RECORDED_VOICE_CAPTURE ||
      (typeof name === 'string' && STUDIO_RECORDED_VOICE_NAME.test(name.trim()))
    )
  })
}
