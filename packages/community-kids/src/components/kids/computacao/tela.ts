import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { NOME_DO_NIVEL } from '../bibliotecas/dados'
import { documentoDoJogo, imagensDaMoldura } from '../bibliotecas/quadro/documento'
import { faixaDeComputacao, type Nivel, nivelDoMapa } from './catalogo'
import { textosDoJogo } from './falas'

/** O nome que a criança lê neste mapa, com a matéria e a ordem ("Computação · 1 de 3"). */
export function nomeDaBiblioteca(nivel: Nivel): LibraryLearnerPresentation {
  const slug = `computacao-${nivel.includes('-') ? nivel : `faisca-${nivel}`}`
  const nome = libraryLearnerName(slug)
  if (!nome) throw new Error(`Biblioteca sem nome para a criança: ${slug}`)
  return nome
}

/**
 * O roteiro com o título e a etiqueta que a criança lê: os da biblioteca, os mesmos da lista e da
 * trilha. Os dois campos são só do mapa: um roteiro que use o nome para outra coisa a perderia
 * calado (em 25/12/2026, os nomes das figuras da Faísca viraram "undefined" assim).
 */
export function roteiroDaTela<T extends object>(roteiro: T, nivel: Nivel) {
  for (const campo of ['title', 'label'] as const) {
    const valor = (roteiro as Partial<Record<typeof campo, unknown>>)[campo]
    if (valor !== undefined && typeof valor !== 'string')
      throw new Error(
        `O roteiro de ${nivel} usa "${campo}", que é o texto do mapa, para outra coisa.`,
      )
  }
  const { title, label } = nomeDaBiblioteca(nivel)
  return { ...roteiro, title, label }
}

/**
 * Retratos de quem aparece nos jogos, na idade da faixa (`/ilustra/cenas/rosto-<arquivo>.webp`).
 * O jogo lê pelo primeiro nome do arquivo: `images.debinha`.
 */
export const ROSTOS: Partial<Record<Nivel, readonly string[]>> = {
  'construtor-avancado': ['debinha', 'dede'],
  'inventor-basico': ['debinha-inventor', 'dede-inventor', 'julio'],
  'inventor-intermediario': ['debinha-inventor', 'dede-inventor', 'helena', 'julio'],
  'arquiteto-basico': ['debinha-arquiteto', 'dede-arquiteto', 'julio'],
  'visionario-intermediario': ['debinha-visionario', 'dede-visionario', 'helena'],
}

// Como nos mapas de Matemática, o pai lê os recursos locais. O iframe mantém
// origem opaca e recebe somente os dados dos jogos e uma porta privada.
export async function carregarTela(signal: AbortSignal, nivel: Nivel = 'basico') {
  async function resource(path: string) {
    const response = await fetch(path, { signal })
    if (!response.ok || response.redirected) throw Error('Recurso da biblioteca indisponível.')
    return response
  }
  const path = '/computacao-faisca/'
  const ilhasDoFaisca = !nivel.includes('-')
  // Os níveis com atividades descritas no roteiro (`telas`).
  const comRodadas = /^(inventor-|arquiteto-(?!basico)|visionario-intermediario|realizador-)/.test(
    nivel,
  )
  const pastas: Record<Nivel, string> = {
    'realizador-basico': '/computacao-realizador/basico/',
    'realizador-intermediario': '/computacao-realizador/intermediario/',
    'realizador-avancado': '/computacao-realizador/avancado/',

    'visionario-avancado': '/computacao-visionario/avancado/',
    'visionario-intermediario': '/computacao-visionario/intermediario/',
    'visionario-basico': '/computacao-visionario/basico/',
    'arquiteto-avancado': '/computacao-arquiteto/avancado/',
    'arquiteto-intermediario': '/computacao-arquiteto/intermediario/',
    'arquiteto-basico': '/computacao-arquiteto/basico/',
    'inventor-intermediario': '/computacao-inventor/intermediario/',
    'inventor-avancado': '/computacao-inventor/avancado/',
    'inventor-basico': '/computacao-inventor/basico/',
    basico: path,
    intermediario: path + 'intermediario/',
    avancado: path + 'avancado/',
    'explorador-basico': '/computacao-explorador/',
    'explorador-intermediario': '/computacao-explorador/intermediario/',
    'explorador-avancado': '/computacao-explorador/avancado/',
    'construtor-basico': '/computacao-construtor/',
    'construtor-avancado': '/computacao-construtor/avancado/',
    'construtor-intermediario': '/computacao-construtor/intermediario/',
  }
  const pasta = pastas[nivel]
  const text = async (name: string) => {
    const comum = nivel.startsWith('realizador-') && name !== 'roteiro.json'
    return (await resource((comum ? '/computacao-realizador/' : pasta) + name)).text()
  }
  async function url(path: string) {
    const blob = await (await resource(path)).blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  }
  const [
    style,
    extra,
    baloo,
    nunito,
    images,
    roteiro,
    icons,
    fala,
    tela,
    palco,
    rodadas,
    ilhas,
    jogos,
    estudo,
  ] = await Promise.all([
    // O que os níveis da mesma faixa têm em comum.
    nivel.startsWith('explorador-')
      ? resource(pastas['explorador-basico'] + 'pecas.css').then((r) => r.text())
      : nivel.startsWith('construtor-')
        ? resource(pastas['construtor-basico'] + 'pecas.css').then((r) => r.text())
        : !ilhasDoFaisca
          ? ''
          : resource(path + 'pecas.css').then((r) => r.text()),
    text('style.css'),
    url(path + 'Baloo2.woff2'),
    url(path + 'Nunito.woff2'),
    Promise.all(
      [
        ...['happy', 'speaking', 'thinking', 'celebrating'].map((name): [string, string] => [
          name,
          '/zappy/' + name + '.webp',
        ]),
        // Quem aparece desenhado no jogo, sem o círculo dos retratos.
        ...(ilhasDoFaisca
          ? ['debinha', 'dede']
          : nivel === 'explorador-avancado'
            ? ['debinha', 'dede']
            : []
        ).map((nome): [string, string] => [nome, '/ilustra/' + nome + '-flat-busto.webp']),
        ...(ilhasDoFaisca
          ? [
              ['debinhaInteira', '/ilustra/debinha-flat.webp'] satisfies [string, string],
              ['dedeInteiro', '/ilustra/dede-flat.webp'] satisfies [string, string],
              // `helena` é o rosto que a moldura põe na janela do adulto.
              ['helenaBusto', '/ilustra/helena-flat-busto.webp'] satisfies [string, string],
            ]
          : []),
        ...(ROSTOS[nivel] ?? []).map((arquivo): [string, string] => [
          arquivo.split('-')[0] ?? arquivo,
          '/ilustra/cenas/rosto-' + arquivo + '.webp',
        ]),
      ].map(async ([name, arquivo]) => [name, await url(arquivo)]),
    ),
    text('roteiro.json'),
    text('icons.json'),
    resource('/computacao-comum/fala.js').then((r) => r.text()),
    resource('/computacao-comum/tela.js').then((r) => r.text()),
    resource('/computacao-comum/palco.css').then((r) => r.text()),
    !comRodadas ? '' : resource('/computacao-comum/rodadas.js').then((r) => r.text()),
    !ilhasDoFaisca ? '' : resource(path + 'ilhas.js').then((r) => r.text()),
    text(!ilhasDoFaisca ? 'jogos.js?v=fala' : 'jogos.js?v=ilhas-fala'),
    nivel === 'arquiteto-intermediario'
      ? Promise.all([import('./estudio'), url(pasta + 'chamada.mp4')]).then(([m, video]) =>
          m.prepararEstudio(video),
        )
      : undefined,
  ])
  // Somente textos do roteiro editorial e do próprio jogo podem ir à rota de voz.
  const falas = new Set([
    'Vamos!',
    'Continuar o jogo',
    'Jogar de novo',
    'Próxima parada',
    'O jogo mudou. Vamos refazer esta rodada?',
    'Não consegui guardar a estrela. Vamos tentar de novo?',
    ...textosDoJogo(fala, tela, rodadas, ilhas, jogos),
  ])
  const missao =
    nivel === 'inventor-intermediario'
      ? (await import('./pacote')).prepararMissao(await text('mapa.svg'))
      : undefined
  const roteiroDoMapa = roteiroDaTela(
    JSON.parse(roteiro, (_, value) => {
      if (typeof value === 'string') falas.add(value)
      return value
    }),
    nivel,
  )
  falas.add(roteiroDoMapa.title)
  const faixa = faixaDeComputacao(nivel)
  const moldura = await imagensDaMoldura(faixa, signal)
  const config = JSON.stringify({
    estudo: estudo?.dados,
    arquivo: missao?.dados,
    images: { ...Object.fromEntries(images), helena: moldura.helena },
    cena: moldura.cena,
    idade: AGE_BAND_DEFINITIONS[faixa].ageLabel,
    onde: {
      materia: 'computacao',
      faixa: AGE_BAND_DEFINITIONS[faixa].defaultName,
      nivel: NOME_DO_NIVEL[nivelDoMapa(nivel)],
    },
    roteiro: roteiroDoMapa,
    icons: JSON.parse(icons),
  }).replaceAll('<', '\\u003c')
  return {
    falas,
    pacote: missao?.pacote,
    material: estudo?.material,
    html: documentoDoJogo({
      faixa,
      letras: { baloo, nunito },
      css: `${palco}\n@layer nivel {\n${[style, extra].join('\n')}\n}`,
      corpo: '<main></main><dialog></dialog>',
      codigo: `window.addEventListener('message',event=>{
if(event.source!==parent||!event.ports[0])return
const port=event.ports[0],initial=event.data
const {images,cena,idade,onde,roteiro,icons,arquivo,estudo}=${config}
${fala}
${tela}
${rodadas}
${ilhas}
${jogos}
},{once:true})`,
    }),
  }
}
