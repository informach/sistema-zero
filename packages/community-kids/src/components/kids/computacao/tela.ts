import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { NOME_DO_NIVEL } from '../bibliotecas/dados'
import { imagensDaMoldura, LETRAS, lerComoDados, lerRecurso } from '../bibliotecas/quadro/recursos'
import { arquivosDaTela } from './arquivos'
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
async function recursos(signal: AbortSignal, nivel: Nivel) {
  const resource = (path: string) => lerRecurso(path, signal)
  const faixa = faixaDeComputacao(nivel)
  const ilhasDoFaisca = !nivel.includes('-')
  // Os níveis com atividades descritas no roteiro (`telas`).
  const comRodadas = /^(inventor-|arquiteto-(?!basico)|visionario-intermediario|realizador-)/.test(
    nivel,
  )
  const { pasta, pecas, arquivos } = arquivosDaTela(nivel)
  const text = async (caminho: string) => (await resource(caminho)).text()
  const url = (path: string) => lerComoDados(path, signal)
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
    moldura,
    missao,
  ] = await Promise.all([
    pecas ? text(pecas) : '',
    text(arquivos.estilo),
    url(LETRAS.baloo),
    url(LETRAS.nunito),
    Promise.all(
      [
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
        // O rosto da Helena já vem de imagensDaMoldura em toda faixa. O busto da Faísca é outra arte.
        ...(ROSTOS[nivel] ?? [])
          .filter((arquivo) => arquivo !== 'helena')
          .map((arquivo): [string, string] => [
            arquivo.split('-')[0] ?? arquivo,
            '/ilustra/cenas/rosto-' + arquivo + '.webp',
          ]),
      ].map(async ([name, arquivo]) => [name, await url(arquivo)]),
    ),
    text(arquivos.roteiro),
    text(arquivos.icones),
    resource('/computacao-comum/fala.js').then((r) => r.text()),
    resource('/computacao-comum/tela.js').then((r) => r.text()),
    resource('/computacao-comum/palco.css').then((r) => r.text()),
    !comRodadas ? '' : resource('/computacao-comum/rodadas.js').then((r) => r.text()),
    !ilhasDoFaisca ? '' : resource('/computacao-faisca/ilhas.js').then((r) => r.text()),
    text(arquivos.jogos),
    nivel === 'arquiteto-intermediario'
      ? Promise.all([import('./estudio'), url(pasta + 'chamada.mp4')]).then(([m, video]) =>
          m.prepararEstudio(video),
        )
      : undefined,
    imagensDaMoldura(faixa, signal),
    nivel === 'inventor-intermediario'
      ? Promise.all([import('./pacote'), text(pasta + 'mapa.svg')]).then(([m, svg]) =>
          m.prepararMissao(svg),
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
  const roteiroDoMapa = roteiroDaTela(
    JSON.parse(roteiro, (_, value) => {
      if (typeof value === 'string') falas.add(value)
      return value
    }),
    nivel,
  )
  falas.add(roteiroDoMapa.title)
  const config = JSON.stringify({
    estudo: estudo?.dados,
    arquivo: missao?.dados,
    images: { ...moldura.zappy, ...Object.fromEntries(images), helena: moldura.helena },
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
  // As opções de acessibilidade e as cores vêm da página atual, só ao abrir o quadro.
  // O componente do mapa já traz o código da moldura. A antecipação de
  // recursos continua leve para a trilha e para as outras matérias.
  return (documentoDoJogo: typeof import('../bibliotecas/quadro/documento').documentoDoJogo) => ({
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
  })
}

// Apenas recursos públicos da etapa escolhida. A conta, a licença e o progresso nunca entram aqui.
type Reserva = {
  nivel: Nivel
  leitura: ReturnType<typeof recursos>
  saida: AbortController
  prazo?: ReturnType<typeof setTimeout>
}
let reserva: Reserva | undefined

function descartar(atual: Reserva) {
  if (atual === reserva) reserva = undefined
  clearTimeout(atual.prazo)
  atual.saida.abort()
}

function reservar(nivel: Nivel): Reserva {
  if (reserva?.nivel === nivel) return reserva
  // Só cancelar outra etapa se o quadro dela ainda não tiver assumido a leitura.
  if (reserva?.prazo) descartar(reserva)
  const saida = new AbortController()
  const atual: Reserva = { nivel, saida, leitura: recursos(saida.signal, nivel) }
  reserva = atual
  atual.prazo = setTimeout(() => descartar(atual), 8000)
  void atual.leitura.catch(() => descartar(atual))
  return atual
}

export function anteciparTela(nivel: Nivel) {
  reservar(nivel)
}

export async function carregarTela(signal: AbortSignal, nivel: Nivel = 'basico') {
  signal.throwIfAborted()
  const atual = reservar(nivel)
  clearTimeout(atual.prazo)
  atual.prazo = undefined
  // A importação adiantada também pode terminar depois da montagem. Enquanto o quadro estiver
  // ativo, ela encontra a mesma leitura. Sair libera os arquivos e permite repetir após falha.
  signal.addEventListener('abort', () => descartar(atual), { once: true })
  const montar = await atual.leitura
  signal.throwIfAborted()
  return montar
}
