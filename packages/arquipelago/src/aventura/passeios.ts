import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'

// O ponto de encontro fica no chão, fora do volume do brinquedo, inclusive ao sair antes do fim.
export const atracoes = [
  { id: 'roda', nome: 'Roda-gigante', icone: 'ferris-wheel', x: 57, z: 12.4, segundos: 24 },
  { id: 'carrossel', nome: 'Carrossel', icone: 'star', x: 76, z: 25, segundos: 16 },
  { id: 'montanha', nome: 'Montanha-russa', icone: 'mountain', x: 89, z: 7, segundos: 17 },
  { id: 'trem', nome: 'Trenzinho', icone: 'route', x: 69, z: 52, segundos: 35 },
  { id: 'balanco', nome: 'Balanço', icone: 'wind', x: 78, z: 42, segundos: 14 },
  { id: 'toboga', nome: 'Escorregador', icone: 'chevrons-up', x: 93, z: 35, segundos: 7 },
  { id: 'pulo', nome: 'Pula-pula', icone: 'arrow-up', x: 49, z: 47, segundos: 12 },
  { id: 'barco', nome: 'Barquinho', icone: 'sailboat', x: 94, z: 51, segundos: 19 },
  { id: 'baloes', nome: 'Balões giratórios', icone: 'wind', x: 49, z: 32, segundos: 18 },
] as const
export type Brinquedo = (typeof atracoes)[number]['id']

export const escadaDoCastelo = { x: 122, z: -105, largura: 2.2, profundidade: 0.57 } as const

export const visitas = {
  faisca: {
    pista: 'Toque no sol para abrir a passagem.',
    codigo: '0',
    ajuda: 'Toque em Brincar. Para voltar, toque em Sair.',
  },
  explorador: {
    pista: 'Primeiro o sol. Depois a lua.',
    codigo: '01',
    ajuda: 'Escolha um brinquedo e toque em Brincar.',
  },
  construtor: {
    pista: 'Monte a sequência do céu. Sol, lua e estrela.',
    codigo: '012',
    ajuda: 'Escolha o ponto de embarque. Você pode repetir o passeio.',
  },
  inventor: {
    pista: 'Dia, noite, dia. Complete com uma estrela.',
    codigo: '0102',
    ajuda: 'Experimente os dois ritmos e compare os percursos.',
  },
  arquiteto: {
    pista: 'Repita duas vezes o par estrela e lua. Termine com o sol.',
    codigo: '21210',
    ajuda: 'Use o mapa do parque para planejar seu circuito.',
  },
  visionario: {
    pista: 'Inverta a ordem de sol, estrela e lua. Repita a nova ordem.',
    codigo: '120120',
    ajuda: 'Compare os passeios com a câmera fixa em Menos movimento.',
  },
  realizador: {
    pista: 'Comece com estrela, sol e lua. Espelhe esse trio e termine com a lua.',
    codigo: '2011021',
    ajuda: 'Monte um roteiro pelas nove atrações. O diário registra suas visitas.',
  },
} satisfies Record<Faixa, { pista: string; codigo: string; ajuda: string }>

export const simbolos = ['Sol', 'Lua', 'Estrela']
export function retomarEnigma(faixa: Faixa, enigma: AventuraDasIlhas['enigma']) {
  const codigo = visitas[faixa].codigo
  if (!enigma || enigma.faixa !== faixa || enigma.acertos >= codigo.length) return ''
  return codigo.slice(0, enigma.acertos)
}
export function testarSequencia(faixa: Faixa, anterior: string, tecla: string) {
  const codigo = visitas[faixa].codigo
  const tentativa = anterior + tecla
  const erro = !/^[012]$/.test(tecla) || !codigo.startsWith(tentativa)
  return { erro, atual: erro ? anterior : tentativa, abriu: !erro && tentativa === codigo }
}

export function pontoDeVisita(x: number, z: number, aberta: boolean) {
  const perto = (a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r
  for (const a of atracoes) if (perto(a.x, a.z, 1.8)) return a.id
  if (x >= 35 && x <= 110 && z >= -19 && z <= 58) return 'parque'
  // A parede da biblioteca separa as duas interações, mesmo junto à estante.
  if (z > -106 && perto(102, -103, 4.1)) return 'livros'
  if (perto(102, -111, 4.1) && aberta) return 'tesouro'
  if (
    z > escadaDoCastelo.z + escadaDoCastelo.profundidade / 2 &&
    perto(escadaDoCastelo.x, -102, 4.3)
  )
    return 'torre'
  if (perto(112, -106, 4.8)) return 'trono'
  if (x >= 96 && x <= 128 && z <= -89 && z >= -116) return 'sala'
  if (perto(112, -86, 10)) return 'castelo'
  return ''
}
