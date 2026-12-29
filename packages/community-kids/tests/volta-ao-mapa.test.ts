import { expect, test } from 'bun:test'
import {
  enderecoDaTentativa,
  origemDaAtividade,
  origemDoMapa,
  trilhaDoMapa,
  voltaDaAtividade,
  voltaDeAprender,
} from '../src/components/kids/explorador/volta-ao-mapa'

const TRILHA = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const MAPA = `mapa-${TRILHA}`

test('o jogo aberto pelo mapa da trilha volta para o mapa, e o mapa continua na trilha', () => {
  expect(origemDoMapa(TRILHA.toUpperCase())).toBe(MAPA)
  expect(origemDaAtividade(MAPA)).toBe(MAPA)
  expect(voltaDaAtividade('biblioteca', MAPA)).toEqual({
    href: `/trilhas/${TRILHA}/biblioteca/biblioteca`,
    label: 'Voltar ao mapa',
  })
  expect(voltaDeAprender(MAPA)?.href).toBe(`/trilhas/${TRILHA}`)
  expect(enderecoDaTentativa('t1', MAPA)).toBe(`/bibliotecas/tentativa/t1?de=${MAPA}`)
  expect(enderecoDaTentativa('t1', MAPA, 1)).toBe(`/bibliotecas/tentativa/t1?rodada=2&de=${MAPA}`)
})

test('as outras origens seguem como antes e um caminho livre não vale', () => {
  const trilha = `trilha-${TRILHA}`
  expect(origemDaAtividade(trilha)).toBe(trilha)
  expect(voltaDaAtividade('biblioteca', trilha).href).toBe(`/trilhas/${TRILHA}`)
  expect(enderecoDaTentativa('t1', trilha, 0)).toBe(
    `/bibliotecas/tentativa/t1?de=${trilha}&rodada=1`,
  )
  for (const from of [undefined, '', 'mapa-', 'mapa-../../admin', '/trilhas/x']) {
    expect(trilhaDoMapa(from)).toBeNull()
    expect(origemDaAtividade(from)).toBeUndefined()
    expect(voltaDaAtividade('biblioteca', from).href).toBe('/bibliotecas/biblioteca')
    expect(voltaDeAprender(from)).toBeNull()
  }
})
