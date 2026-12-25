import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export const levelNames = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  inventor: 'Básico',
  'realizador-basico': 'Básico',
  'realizador-intermediario': 'Intermediário',
  'realizador-avancado': 'Avançado',
  'visionario-basico': 'Básico',
  'visionario-intermediario': 'Intermediário',
  'visionario-avancado': 'Avançado',
  'arquiteto-basico': 'Básico',
  'arquiteto-intermediario': 'Intermediário',
  'arquiteto-avancado': 'Avançado',
  'inventor-intermediario': 'Intermediário',
  'inventor-avancado': 'Avançado',
  avancado: 'Avançado',
} as const
/**
 * Os níveis que já têm o seu `exemplos.js` (um exemplo por jogo, em três passos). Só neles aparece o
 * botão "Ver exemplo": nível novo entra aqui junto com o arquivo.
 */
export const exampleLevels: readonly (keyof typeof levelNames)[] = [
  'basico',
  'intermediario',
  'avancado',
  'inventor',
  'inventor-intermediario',
  'inventor-avancado',
  'arquiteto-basico',
  'arquiteto-intermediario',
  'arquiteto-avancado',
  'visionario-basico',
  'visionario-intermediario',
  'visionario-avancado',
]
/** O maior mapa: as 48 missões de Educação financeira do Arquiteto em diante. */
const MAIOR_MAPA = 48
/**
 * O jogo pedido pelo endereço da biblioteca (`?jogo=NN`, o "Treinar: jogo NN" da correção do
 * simulado): de 1 a 48; qualquer outra coisa é nada, e o mapa abre como sempre. Número que o nível
 * não tem também não abre jogo nenhum (quem confere é o próprio mapa).
 */
export function jogoPedido(valor: string | string[] | null | undefined): number | null {
  const texto = Array.isArray(valor) ? valor[0] : valor
  if (!texto || !/^\d{1,2}$/.test(texto)) return null
  const jogo = Number(texto)
  return jogo >= 1 && jogo <= MAIOR_MAPA ? jogo : null
}
export function mathBand(level: keyof typeof levelNames) {
  if (level.startsWith('realizador-')) return 'Realizador'
  if (level.startsWith('visionario-')) return 'Visionário'
  if (level.startsWith('arquiteto-')) return 'Arquiteto'
  return level.startsWith('inventor') ? 'Inventor' : 'Construtor'
}
/** O nome que a criança lê neste mapa, com a matéria e a ordem ("Matemática · 1 de 3"). */
export function mathLibraryName(level: keyof typeof levelNames): LibraryLearnerPresentation {
  const slug = `matematica-${semAcento(mathBand(level))}-${semAcento(levelNames[level])}`
  const nome = libraryLearnerName(slug)
  if (!nome) throw new Error(`Biblioteca sem nome para a criança: ${slug}`)
  return nome
}
// Intermediário e Avançado do Visionário compartilham o desenho da oficina.
// Mantemos o endereço do Intermediário para os navegadores que já carregaram o mapa.
export function mathDrawingLevel(level: keyof typeof levelNames) {
  return level === 'visionario-avancado' ? 'visionario-intermediario' : level
}
// O sandbox tem origem opaca. O documento pai carrega os recursos locais para
// respeitar Cross-Origin-Resource-Policy: same-site sem liberar allow-same-origin.
export async function gameDocument(signal: AbortSignal, level: keyof typeof levelNames = 'basico') {
  async function get(path: string) {
    const response = await fetch(path, { signal })
    if (!response.ok || response.redirected) throw new Error('Recurso indisponível.')
    return response
  }
  async function asset(name: string) {
    return (await get('/mat-construtor/' + name)).text()
  }
  async function mascot(name: string) {
    const file = await (await get('/zappy/' + name + '.webp')).blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }
  const band = mathBand(level)
  const theme = level.startsWith('visionario-') ? 'visionario' : band.toLowerCase()
  const prefix = level === 'basico' ? '' : level + '/'
  const drawingLevel = mathDrawingLevel(level)
  const common = drawingLevel === level ? prefix : drawingLevel + '/'
  // Os três mapas do Realizador compartilham a tela base. Cada oficina tem seu próprio desenho.
  const sharedStyle = band === 'Realizador' ? 'realizador-basico/' : common
  const [
    html,
    css,
    inventorCss,
    sharedCss,
    panelsCss,
    extra,
    map,
    draw,
    play,
    examples,
    comum,
    images,
  ] = await Promise.all([
    asset('tela.html'),
    asset('tela.css'),
    band !== 'Construtor' ? asset('inventor/tela.css') : '',
    sharedStyle !== prefix ? asset(sharedStyle + 'tela.css') : '',
    level === 'realizador-avancado' ? asset('realizador-intermediario/tela.css') : '',
    prefix && level !== 'inventor' ? asset(prefix + 'tela.css') : '',
    asset(prefix + 'mapa.js'),
    asset(common + 'desenhos.js'),
    asset(prefix + 'jogos.js'),
    exampleLevels.includes(level) ? asset(prefix + 'exemplos.js') : '',
    asset('comum.js'),
    band === 'Realizador' ? [] : Promise.all(['thinking', 'speaking', 'celebrating'].map(mascot)),
  ])
  const biblioteca = mathLibraryName(level)
  const code = [
    `const pics=${JSON.stringify(images)},biblioteca=${JSON.stringify(biblioteca)};`,
    map,
    draw,
    play,
    examples,
    comum,
  ].join('\n;\n')
  return html
    .replaceAll('<!-- NOME -->', biblioteca.title)
    .replaceAll('Para o adulto', band === 'Visionário' ? 'Revisar o plano' : 'Para o adulto')
    .replace('data-band="construtor"', `data-band="${theme}"`)
    .replace(
      '<!-- ESTILOS -->',
      () => `<style>${css}${inventorCss}${sharedCss}${panelsCss}${extra}</style>`,
    )
    .replace('<!-- JOGOS -->', () => `<script>${code}</script>`)
}
