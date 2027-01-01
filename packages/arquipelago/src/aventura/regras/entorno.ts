import { nomes, trecho } from '../aguas'
import type { Ponto, Posicao } from '../contratos'
import { locaisDaAventura, type sites } from '../ilhas/geografia'
import { esconderijos, type Livro, percursos } from '../jornada'
import { embarqueProximo } from '../parque/exploracao'
import { atracoes, pontoDeVisita } from '../passeios'
import { lugares } from '../sinais'

// A malha do pomar e a rota de aproximação usam as mesmas âncoras físicas.
export const pomar = [
  { x: -92, z: -75 },
  { x: -96, z: -73 },
  { x: -98, z: -78 },
  { x: -95, z: -81 },
  { x: -91, z: -80 },
  { x: -88, z: -77 },
] as const

interface Regiao {
  readonly locais?: typeof sites
  tokens: readonly Ponto[]
  moradores: readonly Ponto[]
  inicio: number
  fim: number
  offset: (i: number) => number
}
export function chegouAoBosque(fase: number, z: number, fim: number) {
  return fase === 5 && z <= fim
}

interface Exploracao {
  encontrados: readonly number[]
  acesos: readonly number[]
  paginas: readonly number[]
  fruta: number | null
  diversao: number
  naTorre: boolean
  molhado: boolean
  castelo: boolean
}

// Só coordenadas do passo confirmado. A ordem dos baús e moradores desempata
// da mesma forma que o mapa original, mesmo com objetos fora da câmera.
export function avaliarEntorno(regiao: Regiao, u: Posicao, ilha: number, estado: Exploracao) {
  let distancia = Infinity,
    site = '',
    label = '',
    tok = -1,
    pet = -1
  const pontos = (regiao.locais ?? locaisDaAventura)[ilha]!
  const zLocal = u.z - regiao.offset(ilha)
  for (let j = 0; j < pontos.length; j++) {
    const ponto = pontos[j]
    if (!ponto) continue
    const [nome, x, z] = ponto
    const d = Math.hypot(u.x - x, zLocal - z)
    if (d < distancia) {
      distancia = d
      site = ilha + ':' + j
      label = nome
    }
  }
  if (distancia > 12) site = ''
  if (distancia > 27) label = ilha ? 'Bosque dos Bichos' : 'Ilha Faísca'
  if (estado.molhado) label = nomes[trecho(u.x, u.z)]!
  else if (u.z < regiao.inicio && u.z > regiao.fim && Math.abs(u.x) < 3) {
    label = 'Ponte do Bosque'
    site = ''
  }
  const animal = lugares.findIndex(
    ({ segredo: [x, z] }, k) =>
      estado.acesos.includes(k) && Math.hypot(x - u.x, z + regiao.offset(k >> 1) - u.z) < 3.2,
  )
  const folha =
    esconderijos.find(
      ([j, x, z]) => !estado.paginas.includes(j) && Math.hypot(u.x - x, u.z - z) < 3,
    )?.[0] ?? -1
  const maca = estado.fruta !== null && site === '0:7' ? pomar[estado.fruta] : undefined
  const frutaPerto =
    !!maca && Math.hypot(maca.x - u.x, maca.z - u.z) < (estado.diversao > 20 ? 3.6 : 2.45)
  for (let j = 0; j < regiao.tokens.length; j++) {
    const { x, z } = regiao.tokens[j]!
    if (!estado.encontrados.includes(j) && Math.hypot(x - u.x, z - u.z) < 7) tok = j
  }
  for (let j = 0; j < regiao.moradores.length; j++) {
    const { x, z } = regiao.moradores[j]!
    if (Math.hypot(x - u.x, z - u.z) < 10) pet = j
  }
  const embarque = embarqueProximo(u.x, u.z, u.y)
  const local = estado.naTorre
    ? u.x < 104
      ? 'mirante'
      : 'passarela'
    : (embarque?.id ?? pontoDeVisita(u.x, u.z, estado.castelo))
  if (local && !estado.molhado) {
    label = local === 'parque' || atracoes.some((a) => a.id === local) ? 'Parque' : 'Castelo'
  }
  return { site, label, tok, pet, animal, folha, frutaPerto, local, acao: embarque?.acao ?? '' }
}

type Plataforma = Posicao & { largura: number }
type Pista = { emPista: number; plataforma: number }

// O contato com uma plataforma intermediária pode durar só um passo.
// O retorno descreve o efeito a emitir uma única vez na entrada.
export function registrarPouso(
  u: Posicao,
  ilha: number,
  noChao: boolean,
  plataformas: readonly Plataforma[],
  pista: Pista,
  livro: Pick<Livro, 'saltos' | 'paginas'>,
) {
  const p = percursos[ilha]!
  const dentro =
    Math.abs(u.x - p.x) < 6 && u.z <= p.z + 5.2 - 700 * ilha && u.z >= p.z - 28 - 700 * ilha
  const j =
    dentro && noChao
      ? plataformas.findIndex(
          (t) =>
            Math.abs(u.x - t.x) < t.largura / 2 + 0.08 &&
            Math.abs(u.z - t.z) < t.largura / 2 + 0.08 &&
            Math.abs(t.y - u.y) < 0.16,
        )
      : -1
  const atual = dentro ? ilha : -1
  if (pista.emPista === atual && pista.plataforma === j) return 'igual'
  pista.emPista = atual
  pista.plataforma = j
  if (j !== livro.saltos[ilha]! + 1) return 'mudou'
  livro.saltos[ilha] = j
  if (j !== 6) return 'avancou'
  return livro.paginas.includes(3 * ilha) ? 'repetiu' : 'pagina'
}
