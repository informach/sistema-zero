import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'

export type Livro = NonNullable<AventuraDasIlhas['livro']>
export const plantas = ['cenoura', 'tomate', 'couve'] as const
export const animais = ['Cervo', 'Esquilo', 'Coelho', 'Panda', 'Pato', 'Ovelha']
export const locaisDosBichos = [4, 5, 3, 11, 2, 10]

export function abrirLivro(g: Pick<AventuraDasIlhas, 'livro' | 'farm'>): Livro {
  if (g.livro) return g.livro
  const etapa = g.farm
  return {
    canteiros: [etapa ? { planta: 'cenoura', etapa: etapa === 2 ? 2 : 1 } : null, null, null],
    colheitas: [0, 0, 0],
    paginas: [],
    saltos: [0, 0],
    piquenique: false,
  }
}

export function cultivar(livro: Livro, indice: number, acao: string) {
  if (!Number.isInteger(indice) || indice < 0 || indice >= 3) return ''
  const atual = livro.canteiros[indice]
  const planta = plantas.find((p) => p === acao)
  if (!atual && planta) {
    livro.canteiros[indice] = { planta, etapa: 1 }
    return 'Você plantou ' + planta + '. Agora é hora de regar.'
  }
  if (atual?.etapa === 1 && acao === 'regar') {
    atual.etapa = 2
    return 'Cresceu! Já pode colher.'
  }
  if (atual?.etapa === 2 && acao === 'colher') {
    const j = plantas.indexOf(atual.planta)
    livro.colheitas[j] = Math.min(99, (livro.colheitas[j] ?? 0) + 1)
    livro.canteiros[indice] = null
    return 'Você colocou ' + atual.planta + ' na cesta!'
  }
  return ''
}

// As pistas seguem a numeração dos bichos no diário, que também guarda as fotos.
export const convites = {
  faisca: { ordem: [2], pista: 'Convide o Coelho. Ele tem orelhas compridas.' },
  explorador: { ordem: [2, 4], pista: 'Primeiro o Coelho. Depois o Pato.' },
  construtor: { ordem: [1, 2, 3], pista: 'Esquilo, Coelho e Panda vão juntos, nessa ordem.' },
  inventor: {
    ordem: [4, 1, 5],
    pista: 'A fila era Esquilo, Pato e Ovelha. Troque os dois primeiros.',
  },
  arquiteto: {
    ordem: [0, 3, 2, 1],
    pista: 'Cervo abre a fila. Panda vem logo antes do Coelho. Esquilo é o último.',
  },
  visionario: {
    ordem: [4, 0, 5, 1, 3],
    pista:
      'Pato antes do Cervo, Cervo antes da Ovelha. Esquilo depois da Ovelha. Panda fecha a fila.',
  },
  realizador: {
    ordem: [2, 5, 3, 0, 4, 1],
    pista:
      'Una os pares Coelho e Ovelha, Pato e Esquilo, Panda e Cervo. O Coelho abre a fila e o Cervo vem logo antes do Pato.',
  },
} satisfies Record<Faixa, { ordem: number[]; pista: string }>

export function filaDeConvidados(livro: Livro, faixa: Faixa) {
  const salvo = livro.convidados
  if (
    !salvo ||
    salvo.faixa !== faixa ||
    !salvo.ordem.every((n, j) => convites[faixa].ordem[j] === n)
  )
    return []
  return salvo.ordem
}

export function convidar(livro: Livro, faixa: Faixa, animal: number) {
  const fila = filaDeConvidados(livro, faixa)
  const alvo = convites[faixa].ordem
  if (alvo[fila.length] !== animal) return false
  livro.convidados = { faixa, ordem: [...fila, animal] }
  return true
}

// A missão pode ser refeita para outra faixa sem retirar o acesso ao Bosque.
export function ponteAberta(g: Pick<AventuraDasIlhas, 'phase' | 'livro'>) {
  return g.phase >= 5 || g.livro?.ponte === true
}

export function tarefa(
  g: Pick<AventuraDasIlhas, 'phase' | 'pets' | 'livro'>,
  livro: Livro,
  faixa: Faixa,
) {
  if (!ponteAberta(g)) return 'ponte'
  if (livro.piquenique) return 'festa'
  if (!livro.colheitas.some(Boolean)) return 'horta'
  if (!g.pets.length) return 'foto'
  if (filaDeConvidados(livro, faixa).length < convites[faixa].ordem.length) return 'convites'
  return 'mesa'
}

export const percursos = [
  { nome: 'Saltos do Moinho', x: -136, z: 47, desvios: [0, 0, 0.6, 0.6, 0, -0.6, 0] },
  { nome: 'Saltos das Ruínas', x: -109, z: -121, desvios: [0, -1.2, 0.2, 1.6, 0.2, -1.2, 0] },
]

export function percurso(i: number) {
  const p = percursos[i]
  if (!p) throw Error('Percurso desconhecido')
  return p.desvios.map((dx, j) => ({
    x: p.x + dx,
    z: p.z - 700 * i - j * 4.1,
    h: 0.28 + j * 0.49,
    largura: i ? 2.9 : 3.25,
  }))
}

export const paginas: [string, string, string][] = [
  [
    'O vento',
    'No alto do percurso do moinho.',
    'Íris tentou desenhar o vento. Na segunda tentativa, desenhou as folhas voando.',
  ],
  [
    'A maré',
    'Atrás das sombrinhas da praia.',
    'A água apagou o desenho na areia. Íris guardou o caminho com conchas.',
  ],
  [
    'A flor',
    'Debaixo da árvore rosa do mirante.',
    'Uma mancha de tinta virou uma pétala. O Cinza perdeu um pedacinho.',
  ],
  [
    'As pedras',
    'No alto do percurso das ruínas.',
    'Íris não chegou de uma vez. A cada salto, descobriu mais uma parte do caminho.',
  ],
  [
    'A noite',
    'Perto das barracas do acampamento.',
    'No escuro, um Lumi acendeu. Íris ligou os pontos e encontrou uma estrela.',
  ],
  [
    'O abrigo',
    'Entre as casinhas de cogumelo.',
    'Capi guardou o primeiro mapa. Sem ele, ninguém lembraria como a trilha melhorou.',
  ],
]
export const esconderijos: [number, number, number][] = [
  [1, 108, 149],
  [2, -146, -125],
  [4, -101, -649],
  [5, -19, -830],
]
