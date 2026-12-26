import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { NivelDoMapa } from '../../bibliotecas/mapas'
import {
  documentoDoJogo,
  imagensDaMoldura,
  LETRAS,
  lerComoDados,
  lerTexto,
  lerTodos,
} from '../../bibliotecas/quadro/documento'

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
/** A faixa e o nível deste mapa, com os nomes do design system. */
export const faixaDaMatematica = (level: keyof typeof levelNames) =>
  semAcento(mathBand(level)) as AgeBand
export const nivelDaMatematica = (level: keyof typeof levelNames) =>
  semAcento(levelNames[level]) as NivelDoMapa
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
/**
 * O documento de um dos 15 mapas. A barra, a fala, o pé e as janelas são as peças do design system
 * (`moldura`); o que cada nível desenha fica no palco. Ver `bibliotecas/quadro/documento.ts`.
 */
export async function gameDocument(signal: AbortSignal, level: keyof typeof levelNames = 'basico') {
  const arquivo = (nome: string) => lerTexto(`/mat-construtor/${nome}`, signal)
  const faixa = faixaDaMatematica(level)
  const pasta = level === 'basico' ? '' : `${level}/`
  const nivelDoDesenho = mathDrawingLevel(level)
  const desenho = nivelDoDesenho === level ? pasta : `${nivelDoDesenho}/`
  // Os três mapas do Realizador compartilham a folha base. Cada oficina tem seu próprio desenho.
  const estiloComum = faixa === 'realizador' ? 'realizador-basico/' : desenho
  const [corpo, estilos, codigos, imagens, letras] = await Promise.all([
    arquivo('tela.html'),
    Promise.all([
      arquivo('tela.css'),
      faixa === 'construtor' ? '' : arquivo('inventor/tela.css'),
      estiloComum === pasta ? '' : arquivo(`${estiloComum}tela.css`),
      level === 'realizador-avancado' ? arquivo('realizador-intermediario/tela.css') : '',
      pasta && level !== 'inventor' ? arquivo(`${pasta}tela.css`) : '',
      arquivo('palco.css'),
    ]),
    Promise.all([
      arquivo(`${pasta}mapa.js`),
      arquivo(`${desenho}desenhos.js`),
      arquivo(`${pasta}jogos.js`),
      exampleLevels.includes(level) ? arquivo(`${pasta}exemplos.js`) : '',
      arquivo('tela.js'),
      arquivo('comum.js'),
    ]),
    imagensDaMoldura(faixa, signal),
    lerTodos(LETRAS, lerComoDados, signal),
  ])
  const onde = { materia: 'matematica', faixa: mathBand(level), nivel: levelNames[level] }
  const inicio = `moldura.imagens=${JSON.stringify(imagens)};moldura.onde=${JSON.stringify(onde)};
const biblioteca=${JSON.stringify(mathLibraryName(level))};`
  return documentoDoJogo({
    faixa,
    letras,
    css: estilos.join('\n'),
    corpo,
    codigo: [inicio, ...codigos].join('\n;\n'),
  })
}
