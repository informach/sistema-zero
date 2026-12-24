import { cenaReadyArt } from '@sistemazero/core/cena-art'
import { CENA_ICONS, CENA_SIGNAL_ICONS, type CenaIcon } from '@sistemazero/core/cena-art/icons'

/**
 * ⭐ As figuras do quiz de previsão da trilha "Criação de Jogos · Explorador" (23/12/2026). Pedido
 * dela: "nessa idade, se tiver quiz, tem que ser bem ilustrado". Cada pergunta tem:
 * - o PROGRAMA desenhado, com os blocos nas cores das gavetas do Estúdio (vai no enunciado);
 * - uma figura do palco em cada RESPOSTA (o cartão do Explorador, `figuraDaAlternativa`);
 * - a mesma figura da resposta certa EM MOVIMENTO (`-roda-v1`), que aparece depois de responder.
 *
 * Tudo sai da arte pronta da Cena Viva (`@sistemazero/core/cena-art`): a criança vê no quiz o mesmo
 * personagem e o mesmo bloco do jogo dela. O gerador dos cursos
 * (`docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva.ts`) lê os nomes e os textos daqui.
 *
 * ⚠️ Endereço com cache de um ano: figura mudada depois de publicada ganha `-v2`.
 */

/** Um bloco desenhado: a figura, a palavra e a gaveta que dá a cor. */
interface BlocoDesenhado {
  figura: CenaIcon | 'sinal-coracao'
  palavra: string
  gaveta: keyof typeof CORES
  /** A escolha ao lado da palavra: uma seta, um número ou outra figura. */
  escolhas?: readonly (CenaIcon | 'sinal-coracao' | number)[]
  dentro?: readonly BlocoDesenhado[]
}
interface ProgramaDesenhado {
  /** O personagem do programa. */
  quem: string
  blocos: readonly BlocoDesenhado[]
}
interface AtorNoPalco {
  quem: string
  coluna: number
  linha: number
  /** Por onde ele passou (casas, desde a primeira). A última é onde ele está. */
  caminho?: readonly (readonly [number, number])[]
  /** O que ele faz na resposta. */
  acao?: 'pula' | 'som' | 'parado'
}
interface PalcoDesenhado {
  cenario: string
  atores: readonly AtorNoPalco[]
  estrelas?: number
  /** O placar antes de rodar (a figura em movimento parte dele). */
  estrelasAntes?: number
  escuro?: true
}

/** As cores das gavetas do Estúdio (`CENA_DRAWERS`; o teste confere). */
export const CORES = {
  quando: '#e0960a',
  mover: '#2f6fe0',
  jeito: '#7b4fd6',
  som: '#c93d78',
  repetir: '#e0701a',
  cena: '#15935a',
} as const

export interface PerguntaDesenhada {
  id: string
  programa: { fala: string; pilhas: readonly ProgramaDesenhado[] }
  respostas: readonly { id: string; texto: string; palco: PalcoDesenhado }[]
  certa: string
}

const L = 960
const A = 540
const CASA_L = L / 6
const CASA_A = A / 4
const FIGURA = 1.62

const miolo = (svg: string) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
const arte = (quem: string) => {
  const achada = cenaReadyArt(`pronta:${quem}`)
  if (!achada) throw new Error(`Arte pronta da Cena Viva inexistente: ${quem}`)
  return achada
}
/** O ícone do bloco como `<svg>` de dentro (sem endereço `data:`, que a política da rota recusa). */
function icone(nome: CenaIcon | 'sinal-coracao', x: number, y: number, lado: number): string {
  const url = nome === 'sinal-coracao' ? CENA_SIGNAL_ICONS.coracao : CENA_ICONS[nome]
  const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1))
  return svg.replace(/^<svg([^>]*)>/, (_tudo, atributos: string) => {
    const resto = atributos.replace(/\s(?:width|height|xmlns)="[^"]*"/g, '')
    return `<svg x="${x}" y="${y}" width="${lado}" height="${lado}"${resto}>`
  })
}
const documento = (titulo: string, largura: number, altura: number, corpo: string, estilo = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img"><title>${titulo}</title>${estilo ? `<style>${estilo}</style>` : ''}${corpo}</svg>`

const centro = (coluna: number, linha: number) =>
  [CASA_L * coluna + CASA_L / 2, CASA_A * linha + CASA_A / 2] as const

const ESTRELA = 'M0-19l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L0 11l-11.7 6.3 2.2-13.1L-19-5.1-5.8-7z'
const PASSO_S = 0.7
const ESPERA_S = 1
const FIM_S = 1.6

/** O palco de uma resposta; com `roda`, o personagem faz o caminho e recomeça. */
function desenharPalco(titulo: string, palco: PalcoDesenhado, roda: boolean): string {
  let estilo = ''
  let corpo = `<svg width="${L}" height="${A}" viewBox="0 0 1180 600" preserveAspectRatio="none">${miolo(arte(palco.cenario).svg)}</svg>`
  let grade = ''
  for (let c = 1; c < 6; c++) grade += `M${CASA_L * c} 0V${A}`
  for (let l = 1; l < 4; l++) grade += `M0 ${CASA_A * l}H${L}`
  corpo += `<path d="${grade}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-dasharray="7 9"/>`
  const passos = Math.max(1, ...palco.atores.map((a) => (a.caminho?.length ?? 1) - 1))
  const duracao = ESPERA_S + passos * PASSO_S + FIM_S
  const pct = (s: number) => `${((s / duracao) * 100).toFixed(1)}%`
  // No escuro, a lâmpada é a apagada: a arte pronta dela é clara e a criança leria "luz acesa".
  const apagada = (quem: string) => palco.escuro && quem === 'lampada'
  if (palco.escuro) {
    corpo += `<rect width="${L}" height="${A}" fill="#050a1c" fill-opacity=".45"/>`
    estilo += '.apagada{filter:grayscale(1) brightness(.62)}'
  }
  palco.atores.forEach((ator, i) => {
    const [x, y] = centro(ator.coluna, ator.linha)
    const caminho = ator.caminho ?? []
    const pontos = caminho.map(([c, l]) => centro(c, l))
    if (pontos.length > 1) {
      corpo += `<path d="M${pontos.map((p) => p.join(' ')).join('L')}" fill="none" stroke="#1b2547" stroke-width="16" stroke-linecap="round" stroke-dasharray="1 26"/><path d="M${pontos.map((p) => p.join(' ')).join('L')}" fill="none" stroke="#ffd34d" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 26"/>`
      const [inicio] = pontos
      if (inicio && !roda)
        corpo += `<g opacity=".35" transform="translate(${inicio[0]} ${inicio[1]}) scale(${FIGURA})">${miolo(arte(ator.quem).svg)}</g>`
    }
    let classe = ''
    if (roda && pontos.length > 1) {
      classe = ` class="a${i}"`
      const quadros = pontos.map(
        ([px, py], n) =>
          `${n ? '' : '0%,'}${pct(ESPERA_S + n * PASSO_S)}{transform:translate(${px - x}px,${py - y}px)}`,
      )
      estilo += `@keyframes a${i}{${quadros.join('')}100%{transform:none}}.a${i}{animation:a${i} ${duracao}s linear infinite}`
    } else if (roda && ator.acao === 'pula') {
      classe = ` class="a${i}"`
      estilo += `@keyframes a${i}{0%,35%,75%,100%{transform:none}55%{transform:translateY(-62px)}}.a${i}{animation:a${i} 1.8s ease-in-out infinite}`
    }
    const pulo = !roda && ator.acao === 'pula' ? -46 : 0
    if (ator.acao === 'pula')
      corpo += `<ellipse cx="${x}" cy="${y + 52}" rx="38" ry="8" fill="#0b1530" fill-opacity=".35"/>`
    corpo += `<g${classe || (apagada(ator.quem) ? ' class="apagada"' : '')}><g transform="translate(${x} ${y + pulo}) scale(${FIGURA})">${miolo(arte(ator.quem).svg)}</g></g>`
    if (ator.acao === 'som') {
      const onda = roda ? ' class="som"' : ''
      if (roda)
        estilo += `@keyframes som{0%,30%{opacity:0}45%,85%{opacity:1}100%{opacity:0}}.som{animation:som 1.8s linear infinite}`
      corpo += `<g${onda} fill="none" stroke="#c93d78" stroke-width="9" stroke-linecap="round"><path d="M${x + 62} ${y - 34}q16 20 0 42M${x + 82} ${y - 48}q28 34 0 70"/></g>`
    }
    if (ator.acao === 'parado')
      corpo += `<g transform="translate(${x + 54} ${y - 48})"><circle r="24" fill="#fff"/><path d="M-9-9V9M9-9V9" stroke="#1b2547" stroke-width="7" stroke-linecap="round"/></g>`
  })
  if (palco.estrelas !== undefined) {
    corpo += `<rect x="300" y="185" width="360" height="150" rx="40" fill="#1b2547" stroke="#fff" stroke-width="5"/>`
    for (let i = 0; i < 3; i++) {
      const cheia = i < palco.estrelas
      const nova = roda && cheia && i >= (palco.estrelasAntes ?? 0)
      if (nova)
        estilo += `@keyframes e${i}{0%,${20 + i * 15}%{transform:scale(0)}${30 + i * 15}%,100%{transform:none}}.e${i}{transform-box:fill-box;transform-origin:center;animation:e${i} 3s ease-out infinite}`
      const forma = `<path d="${ESTRELA}" fill="${cheia ? '#ffd34d' : 'none'}" stroke="${cheia ? '#e0a800' : '#8fa0cc'}" stroke-width="2.4" stroke-linejoin="round"/>`
      corpo += `<g transform="translate(${370 + i * 110} 262) scale(2.5)">${cheia && nova ? `<path d="${ESTRELA}" fill="none" stroke="#8fa0cc" stroke-width="2.4"/><g class="e${i}">${forma}</g>` : forma}</g>`
    }
  }
  if (estilo) estilo += '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'
  return documento(titulo, L, A, corpo, estilo)
}

const BLOCO_A = 84
const FONTE = 'font-family="\'Baloo 2\',Nunito,\'Trebuchet MS\',sans-serif" font-weight="800"'

const alturaDe = (blocos: readonly BlocoDesenhado[]): number =>
  blocos.reduce((s, b) => s + BLOCO_A + (b.dentro ? alturaDe(b.dentro) + 26 : 0), 0)

function desenharBlocos(blocos: readonly BlocoDesenhado[], x: number, topo: number, l: number) {
  let y = topo
  let corpo = ''
  for (const bloco of blocos) {
    const cor = CORES[bloco.gaveta]
    if (bloco.dentro) {
      const miolo = alturaDe(bloco.dentro)
      corpo += `<path d="M${x + 14} ${y}h${l - 28}q14 0 14 14v${BLOCO_A - 28}q0 14-14 14H${x + 28}v${miolo}h${l - 42}q14 0 14 13t-14 13H${x + 14}q-14 0-14-14V${y + 14}q0-14 14-14z" fill="${cor}"/>`
    } else
      corpo += `<rect x="${x}" y="${y}" width="${l}" height="${BLOCO_A - 4}" rx="14" fill="${cor}"/>`
    corpo += icone(bloco.figura, x + 14, y + 14, 52)
    corpo += `<text x="${x + 78}" y="${y + 53}" ${FONTE} font-size="32" fill="#fff">${bloco.palavra}</text>`
    const escolhas = bloco.escolhas ?? []
    escolhas.forEach((escolha, i) => {
      const ex = x + l - 70 * (escolhas.length - i)
      if (typeof escolha === 'number')
        corpo += `<rect x="${ex}" y="${y + 12}" width="58" height="56" rx="14" fill="#fff"/><text x="${ex + 29}" y="${y + 54}" ${FONTE} font-size="38" text-anchor="middle" fill="#0f1a33">${escolha}</text>`
      else
        corpo += `<rect x="${ex}" y="${y + 12}" width="58" height="56" rx="14" fill="#0f1a33"/>${icone(escolha, ex + 7, y + 18, 44)}`
    })
    y += BLOCO_A
    if (bloco.dentro) {
      corpo += desenharBlocos(bloco.dentro, x + 28, y, l - 28)
      y += alturaDe(bloco.dentro) + 26
    }
  }
  return corpo
}

/** As pilhas do programa, cada uma com o personagem dela em cima. */
function desenharPrograma(pergunta: PerguntaDesenhada): string {
  const { pilhas, fala } = pergunta.programa
  const largura = 440
  const altura = 116 + Math.max(...pilhas.map((p) => alturaDe(p.blocos))) + 24
  const total = pilhas.length * (largura + 24) + 24
  const corpo = pilhas
    .map((pilha, i) => {
      const x = 24 + i * (largura + 24)
      return `<circle cx="${x + 50}" cy="62" r="46" fill="#fff" stroke="#c9d6ec" stroke-width="4"/><g transform="translate(${x + 50} 62) scale(.98)">${miolo(arte(pilha.quem).svg)}</g>${desenharBlocos(pilha.blocos, x, 116, largura)}`
    })
    .join('')
  return documento(
    fala,
    total,
    altura,
    `<rect width="${total}" height="${altura}" rx="28" fill="#eaf0f8"/>${corpo}`,
  )
}

const comecar: BlocoDesenhado = { figura: 'bandeira', palavra: 'Começar', gaveta: 'quando' }
const aoTocar: BlocoDesenhado = { figura: 'toque', palavra: 'Ao tocar', gaveta: 'quando' }
const andar = (seta: CenaIcon, casas: number): BlocoDesenhado => ({
  figura: 'pegadas',
  palavra: 'Andar',
  gaveta: 'mover',
  escolhas: [seta, casas],
})
const pular: BlocoDesenhado = { figura: 'pular', palavra: 'Pular', gaveta: 'mover' }

/** Uma pergunta por curso, na ordem da trilha. */
export const PERGUNTAS_DESENHADAS: readonly PerguntaDesenhada[] = [
  {
    id: 'robo',
    programa: {
      fala: 'O programa do robô: Começar. Andar uma casa para cima. Andar duas casas para a direita.',
      pilhas: [{ quem: 'robo', blocos: [comecar, andar('cima', 1), andar('direita', 2)] }],
    },
    respostas: [
      {
        id: 'antes',
        texto: 'Uma casa para o lado',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 2, linha: 2 },
            { quem: 'foguete', coluna: 4, linha: 2 },
            {
              quem: 'robo',
              coluna: 1,
              linha: 1,
              caminho: [
                [0, 2],
                [0, 1],
                [1, 1],
              ],
            },
          ],
        },
      },
      {
        id: 'em-cima-do-cachorro',
        texto: 'Em cima do cachorro',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 2, linha: 2 },
            { quem: 'foguete', coluna: 4, linha: 2 },
            {
              quem: 'robo',
              coluna: 2,
              linha: 1,
              caminho: [
                [0, 2],
                [0, 1],
                [1, 1],
                [2, 1],
              ],
            },
          ],
        },
      },
      {
        id: 'no-foguete',
        texto: 'Em cima do foguete',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 2, linha: 2 },
            { quem: 'foguete', coluna: 4, linha: 2 },
            {
              quem: 'robo',
              coluna: 4,
              linha: 1,
              caminho: [
                [0, 2],
                [0, 1],
                [1, 1],
                [2, 1],
                [3, 1],
                [4, 1],
              ],
            },
          ],
        },
      },
    ],
    certa: 'em-cima-do-cachorro',
  },
  {
    id: 'toque',
    programa: {
      fala: 'O programa do cachorro: Ao tocar, fazer um som. O programa do pássaro: Ao tocar, Pular.',
      pilhas: [
        {
          quem: 'cachorro',
          blocos: [aoTocar, { figura: 'alto', palavra: 'Som', gaveta: 'som', escolhas: ['bicho'] }],
        },
        { quem: 'passaro', blocos: [aoTocar, pular] },
      ],
    },
    respostas: [
      {
        id: 'os-dois',
        texto: 'Os dois respondem',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 1, linha: 2, acao: 'som' },
            { quem: 'passaro', coluna: 4, linha: 2, acao: 'pula' },
          ],
        },
      },
      {
        id: 'so-o-passaro',
        texto: 'Só o pássaro pula',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 1, linha: 2 },
            { quem: 'passaro', coluna: 4, linha: 2, acao: 'pula' },
          ],
        },
      },
      {
        id: 'so-o-cachorro',
        texto: 'Só o cachorro faz um som',
        palco: {
          cenario: 'floresta',
          atores: [
            { quem: 'cachorro', coluna: 1, linha: 2, acao: 'som' },
            { quem: 'passaro', coluna: 4, linha: 2 },
          ],
        },
      },
    ],
    certa: 'so-o-cachorro',
  },
  {
    id: 'peixe',
    programa: {
      fala: 'O programa do peixe: Começar. Repetir três vezes: Andar uma casa para a direita.',
      pilhas: [
        {
          quem: 'peixe',
          blocos: [
            comecar,
            {
              figura: 'repetir',
              palavra: 'Repetir',
              gaveta: 'repetir',
              escolhas: [3],
              dentro: [andar('direita', 1)],
            },
          ],
        },
      ],
    },
    respostas: ([1, 3, 4] as const).map((casas) => ({
      id: `${casas}-casas`,
      texto: casas === 1 ? 'Anda uma casa' : `Anda ${casas === 3 ? 'três' : 'quatro'} casas`,
      palco: {
        cenario: 'lagoa',
        atores: [
          {
            quem: 'peixe',
            coluna: 1 + casas,
            linha: 2,
            caminho: Array.from({ length: casas + 1 }, (_, i) => [1 + i, 2] as const),
          },
        ],
      },
    })),
    certa: '3-casas',
  },
  {
    id: 'placar',
    programa: {
      fala: 'O programa do gato: Começar com uma estrela. O programa da estrela: Ao tocar, mais uma estrela. Você toca na estrela uma vez.',
      pilhas: [
        {
          quem: 'gato',
          blocos: [
            comecar,
            {
              figura: 'iniciarEstrelas',
              palavra: 'Começar com',
              gaveta: 'cena',
              escolhas: [1],
            },
          ],
        },
        {
          quem: 'estrela',
          blocos: [
            aoTocar,
            {
              figura: 'acrescentarEstrelas',
              palavra: 'Mais estrelas',
              gaveta: 'cena',
              escolhas: [1],
            },
          ],
        },
      ],
    },
    respostas: ([1, 2, 3] as const).map((estrelas) => ({
      id: `${estrelas}-estrelas`,
      texto: ['Uma estrela', 'Duas estrelas', 'Três estrelas'][estrelas - 1] ?? '',
      palco: { cenario: 'praia', atores: [], estrelas, estrelasAntes: 1 },
    })),
    certa: '2-estrelas',
  },
  {
    id: 'foguete',
    programa: {
      fala: 'O programa do foguete: Ao tocar. Se a luz está acesa: Andar três casas para cima. A luz está apagada.',
      pilhas: [
        {
          quem: 'foguete',
          blocos: [
            aoTocar,
            {
              figura: 'se',
              palavra: 'Se',
              gaveta: 'repetir',
              escolhas: ['luzAcesa'],
              dentro: [andar('cima', 3)],
            },
          ],
        },
      ],
    },
    respostas: [
      {
        id: 'sobe',
        texto: 'O foguete sobe',
        palco: {
          cenario: 'noite',
          escuro: true,
          atores: [
            { quem: 'lampada', coluna: 1, linha: 2 },
            {
              quem: 'foguete',
              coluna: 4,
              linha: 0,
              caminho: [
                [4, 3],
                [4, 2],
                [4, 1],
                [4, 0],
              ],
            },
          ],
        },
      },
      {
        id: 'espera',
        texto: 'O foguete fica parado',
        palco: {
          cenario: 'noite',
          escuro: true,
          atores: [
            { quem: 'lampada', coluna: 1, linha: 2 },
            { quem: 'foguete', coluna: 4, linha: 3, acao: 'parado' },
          ],
        },
      },
    ],
    certa: 'espera',
  },
  {
    id: 'sinal',
    programa: {
      fala: 'O programa do sapo: Ao tocar, Enviar coração. O programa do robô: Receber coração, Ir até o sapo. Você toca no sapo.',
      pilhas: [
        {
          quem: 'sapo',
          blocos: [
            aoTocar,
            {
              figura: 'enviarSinal',
              palavra: 'Enviar',
              gaveta: 'cena',
              escolhas: ['sinal-coracao'],
            },
          ],
        },
        {
          quem: 'robo',
          blocos: [
            {
              figura: 'receberSinal',
              palavra: 'Receber',
              gaveta: 'quando',
              escolhas: ['sinal-coracao'],
            },
            { figura: 'alvo', palavra: 'Ir até o sapo', gaveta: 'mover' },
          ],
        },
      ],
    },
    respostas: [
      {
        id: 'sapo-anda',
        texto: 'O sapo vai até o robô',
        palco: {
          cenario: 'lagoa',
          atores: [
            { quem: 'robo', coluna: 5, linha: 2 },
            {
              quem: 'sapo',
              coluna: 4.4,
              linha: 2,
              caminho: [
                [1, 2],
                [2, 2],
                [3, 2],
                [4.4, 2],
              ],
            },
          ],
        },
      },
      {
        id: 'ninguem',
        texto: 'Os dois ficam parados',
        palco: {
          cenario: 'lagoa',
          atores: [
            { quem: 'sapo', coluna: 1, linha: 2, acao: 'parado' },
            { quem: 'robo', coluna: 5, linha: 2, acao: 'parado' },
          ],
        },
      },
      {
        id: 'robo-anda',
        texto: 'O robô vai até o sapo',
        palco: {
          cenario: 'lagoa',
          atores: [
            { quem: 'sapo', coluna: 1, linha: 2 },
            {
              quem: 'robo',
              coluna: 1.6,
              linha: 2,
              caminho: [
                [5, 2],
                [4, 2],
                [3, 2],
                [1.6, 2],
              ],
            },
          ],
        },
      },
    ],
    certa: 'robo-anda',
  },
]

const PASTA = '/api/lesson-visuals/'
const NOME = 'previsao-cena-viva-'
export const urlDoPrograma = (pergunta: string) => `${PASTA}${NOME}${pergunta}-programa-v1.svg`
export const urlDaResposta = (pergunta: string, resposta: string) =>
  `${PASTA}${NOME}${pergunta}-${resposta}-v1.svg`

/** Todas as figuras pelo nome do arquivo (a rota `lesson-visuals` serve só estas e as de antes). */
export function figurasDaCenaViva(): [string, string][] {
  return PERGUNTAS_DESENHADAS.flatMap((pergunta): [string, string][] => [
    [`${NOME}${pergunta.id}-programa-v1.svg`, desenharPrograma(pergunta)],
    ...pergunta.respostas.flatMap(({ id, texto, palco }): [string, string][] => {
      const parada: [string, string] = [
        `${NOME}${pergunta.id}-${id}-v1.svg`,
        desenharPalco(texto, palco, false),
      ]
      return id === pergunta.certa
        ? [parada, [`${NOME}${pergunta.id}-${id}-roda-v1.svg`, desenharPalco(texto, palco, true)]]
        : [parada]
    }),
  ])
}
