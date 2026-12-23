import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS } from './faixa-faisca-cena-viva-videos'

type Peca = { id: string; arte: string; x: number; y: number; escala: number }
type Receita = {
  pecas: Peca[]
  gestos: { ator: string; pose: string; boca?: string; em: { fala: string } }[]
}
function receita(parte: number): Receita {
  const nome = `${CURSO_DOS_VIDEOS}-a02-p0${parte}.json`
  const dir = resolve(import.meta.dir, '../../../art/aulas/receitas', CURSO_DOS_VIDEOS)
  return JSON.parse(readFileSync(resolve(dir, nome), 'utf8'))
}
// [x, y, largura, altura] de cada controle no editor de 1280 × 800.
const CONTROLES = {
  gavetaAmarela: [22, 115, 86, 86],
  gavetaAzul: [22, 219, 86, 86],
  gavetaRoxa: [22, 323, 86, 86],
  gavetaRosa: [22, 427, 86, 86],
  primeiroDaGaveta: [145, 95, 140, 75],
  desenhoDoSom: [281, 255, 80, 58],
  bandeira: [736, 170, 58, 58],
  gato: [918, 384, 80, 92],
  verificar: [1130, 829, 136, 32],
  enviar: [1118, -40, 162, 28],
  confirmar: [794, 586, 81, 28],
} as const
const VEZ_DA_CRIANCA: [number, string, (keyof typeof CONTROLES)[]][] = [
  [
    2,
    'estudio-p2',
    [
      'gavetaAmarela',
      'primeiroDaGaveta',
      'gavetaAzul',
      'primeiroDaGaveta',
      'bandeira',
      'gato',
      'verificar',
    ],
  ],
  [3, 'estudio-dois', ['gavetaRosa', 'primeiroDaGaveta', 'bandeira', 'gato', 'verificar']],
  [
    4,
    'estudio-dois-envio',
    [
      'desenhoDoSom',
      'desenhoDoSom',
      'gavetaRoxa',
      // Abre e fecha: a Carinha é mostrada e a escolha fica para a criança.
      'gavetaRoxa',
      'bandeira',
      'gato',
      'enviar',
      'confirmar',
    ],
  ],
]

describe('Toca que eu pulo · da narração até o toque no player', () => {
  for (const [n, moldura, ordem] of VEZ_DA_CRIANCA)
    test(`parte ${n} · toques na ordem e dentro dos controles`, () => {
      const { pecas } = receita(n)
      const tela = pecas.find((p) => p.arte === `faisca-cv-${moldura}`)!
      expect(tela).toBeDefined()
      const cena = tela.id.split('-').at(-1)
      const toques = pecas.filter((p) => p.id.startsWith('toque') && p.id.endsWith(`-${cena}`))
      const acertos = toques.map((p, i) => {
        // Centro do círculo de toque (120 × 120) relativo ao editor na moldura expandida.
        const a = (p.x + 60 * p.escala - tela.x) / tela.escala - 37
        const b = (p.y + 60 * p.escala - tela.y) / tela.escala - 77
        const [x, y, w, h] = CONTROLES[ordem[i]!]
        return a >= x && a <= x + w && b >= y && b <= y + h ? ordem[i] : `fora: ${a}, ${b}`
      })
      expect(acertos).toEqual(ordem)
    })
  test('a Helena segura a cara de surpresa no silêncio, até o corte', () => {
    const surpresa = receita(4).gestos.find((g) => g.pose === 'surpresa')
    expect(surpresa).toMatchObject({ ator: 'helena', boca: 'O' })
  })
})
