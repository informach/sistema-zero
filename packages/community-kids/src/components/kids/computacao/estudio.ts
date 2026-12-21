import { gunzipSync, gzipSync, strToU8 } from 'fflate'

const paletas = [
  ['#7cefff', '#1e2052', '#7cefff', '#ffcb40'],
  ['#ffd6b0', '#49215c', '#ffd6b0', '#ffbb7f'],
  ['#befbd6', '#0b424e', '#89f6d3', '#ffe993'],
] as const
const contrato = `Estúdio em Rede · Contrato de entrada

Entrada · fila de passes
Enquanto houver passes, ler o primeiro. Admitir se estiver válido e ainda não usado. Senão, recusar. Registrar a decisão e remover a ficha já tratada.
Saída · uma decisão por passe, na mesma ordem.

Teste do contrato
1. Válido e novo
2. Válido e usado
3. Vencido e novo
4. Fila vazia
Escreva as previsões e compare com o programa.`

function cartaz(arte: number, chamada: number, paleta: number, credito: string) {
  const [ceu, fundo, tipo, destaque] = paletas[paleta]!
  const titulo = chamada === 1 ? 'Sessão das 15h' : 'Luz às 15h'
  const estrela = (x: number, y: number, s: number, cor: string) =>
    `<path transform="translate(${x} ${y}) scale(${s})" fill="${cor}" d="M0 -12 Q1 -2 10 0 Q2 0 0 12 Q-1 1 -10 0 Q-1 -2 0 -12"/>`
  const serra = `<rect width="360" height="120" fill="${ceu}"/>
 <circle cx="267" cy="48" r="36" fill="${destaque}"/>
 <path d="M0 82L49 46L116 97L166 61L237 110L323 53L360 80V120H0Z" fill="#799fe6"/>
 <path d="M0 119L115 10L239 120Z" fill="#714fe0"/>
 <path d="M73 50L115 10L159 49L135 44L124 54L109 39L90 51Z" fill="white"/>
 <path d="M0 60L111 118L210 66L283 96L360 63V120H0Z" fill="${fundo}"/>
 ${estrela(45, 26, 0.65, 'white')}${estrela(192, 32, 0.86, 'white')}`
  const orbita = `<circle cx="225" cy="56" r="48" fill="${destaque}"/>
 <circle cx="212" cy="42" r="28" fill="#ff8f59"/>
 <ellipse transform="translate(225 56) rotate(-19)" rx="100" ry="17" fill="none" stroke="${ceu}" stroke-width="5"/>
 <circle cx="84" cy="64" r="23" fill="${ceu}"/>
 ${estrela(333, 79, 1.2, ceu)}${estrela(44, 39, 1.15, '#ffc537')}${estrela(145, 34, 0.73, 'white')}${estrela(111, 90, 0.6, 'white')}
 <circle cx="325" cy="20" r="6" fill="white"/>`
  const retrato = `<rect x="118" y="20" width="124" height="78" rx="9" fill="white"/>
 <rect x="118" y="20" width="124" height="16" rx="6" fill="#15cca2"/>
 <circle cx="146" cy="56" r="12" fill="#8058fc"/>
 <path d="M128 90 Q146 48 164 90Z" fill="#8058fc"/>
 <path d="M177 52h48m-48 16h31m-31 16h41" stroke="${fundo}" stroke-width="5"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" class="print" viewBox="0 0 360 210" role="img" aria-label="${titulo} · ${credito}" stroke-linejoin="round" stroke-linecap="round">
 <rect width="360" height="210" fill="${fundo}"/>
 ${arte === 1 ? serra : arte === 2 ? orbita : retrato}
 <rect y="117" width="360" height="93" fill="${fundo}"/>
 <g font-family="Nunito, sans-serif" font-weight="1000">
 <text x="16" y="137" font-size="13" fill="${tipo}">ESTÚDIO EM REDE</text>
 <text x="16" y="171" font-size="31" fill="white">${titulo}</text>
 <text x="17" y="196" font-size="13" fill="${destaque}">${credito}</text>
 </g>
 <path d="M306 134l10 8-10 8ZM330 134l10 8-10 8Z" fill="${ceu}"/>
 <path d="M318 134l10 8-10 8Z" fill="${destaque}"/>
 </svg>`
}

// A moldura só escolhe combinações editoriais. Nenhum texto, URL ou SVG do aluno vira arquivo.
export function prepararEstudio(video: string) {
  const modelos = [0, 1, 2].map((arte) =>
    [0, 1].map((chamada) => paletas.map((_, i) => cartaz(arte, chamada, i, 'CREDITO'))),
  )
  const faixa = Array.from(
    { length: 64 },
    (_, i) => `<circle cx="${17 + i * 5}" cy="110" r="1" fill="white"/>`,
  ).join('')
  const original = strToU8(
    cartaz(1, 0, 0, 'Equipe Luz · Versão 2').replace(
      '</svg>',
      `<metadata>Equipe Luz · versão 2</metadata>${faixa}</svg>`,
    ),
  )
  const pacote = gzipSync(original)
  const copia = gunzipSync(pacote)
  const confere = original.length === copia.length && copia.every((v, i) => v === original[i])
  return {
    dados: { video, modelos, original: original.length, pacote: pacote.length, confere },
    material({
      kind,
      art,
      copy,
      palette,
    }: {
      kind: unknown
      art?: unknown
      copy?: unknown
      palette?: unknown
    }) {
      if (kind === 'contrato')
        return new File([contrato], 'Contrato-de-entrada.txt', { type: 'text/plain;charset=utf-8' })
      if (kind === 'pacote')
        return new File([new Uint8Array(pacote)], 'cartaz-v2.svg.gz', { type: 'application/gzip' })
      if (kind === 'original' && confere)
        return new File([new Uint8Array(copia)], 'cartaz-v2.svg', { type: 'image/svg+xml' })
      if (
        kind !== 'cartaz' ||
        (art !== 1 && art !== 2) ||
        (copy !== 0 && copy !== 1) ||
        (palette !== 0 && palette !== 1 && palette !== 2)
      )
        return null
      const credito = (art === 1 ? 'Equipe Mar' : 'Equipe Sol') + ' · uso exclusivo da turma'
      return new File([cartaz(art, copy, palette, credito)], 'Estudio-em-Rede.svg', {
        type: 'image/svg+xml',
      })
    },
  }
}
