import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { NOME_DO_NIVEL } from '../bibliotecas/dados'
import { lerComoDados, lerRecurso } from '../bibliotecas/quadro/recursos'
import { arquivosDaTela, pacotesDaTela } from './arquivos'
import { faixaDeComputacao, type Nivel, nivelDoMapa } from './catalogo'
import { textosDoJogo } from './falas'
import { jogoPublico, molduraPublica } from './recursos-publicos'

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

export { ROSTOS } from './recursos-publicos'

// Como nos mapas de Matemática, o pai lê os recursos locais. O iframe mantém
// origem opaca e recebe somente os dados dos jogos e uma porta privada.
async function recursos(signal: AbortSignal, nivel: Nivel) {
  const resource = (path: string) => lerRecurso(path, signal)
  const faixa = faixaDeComputacao(nivel)
  const { pasta } = arquivosDaTela(nivel)
  const text = async (caminho: string) => (await resource(caminho)).text()
  const url = (path: string) => lerComoDados(path, signal)
  const pacotes = pacotesDaTela(nivel)
  // Em desenvolvimento, ler as artes e o código em edição sem precisar refazer o build.
  const [comum, jogo, estudo, missao] = await Promise.all([
    process.env.NODE_ENV === 'production'
      ? resource(pacotes.moldura).then((r) => r.json() as ReturnType<typeof molduraPublica>)
      : molduraPublica(nivel, signal, url, text),
    process.env.NODE_ENV === 'production'
      ? resource(pacotes.jogo).then((r) => r.json() as ReturnType<typeof jogoPublico>)
      : jogoPublico(nivel, url, text),
    nivel === 'arquiteto-intermediario'
      ? Promise.all([import('./estudio'), url(pasta + 'chamada.mp4')]).then(([m, video]) =>
          m.prepararEstudio(video),
        )
      : undefined,
    nivel === 'inventor-intermediario'
      ? Promise.all([import('./pacote'), text(pasta + 'mapa.svg')]).then(([m, svg]) =>
          m.prepararMissao(svg),
        )
      : undefined,
  ])
  if (comum.faixa !== faixa || jogo.nivel !== nivel) throw new Error('Arquivos de outro mapa.')
  const { baloo, nunito, moldura, fala, tela, palco } = comum
  const { style, extra, images, roteiro, icons, rodadas, ilhas, jogos } = jogo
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
