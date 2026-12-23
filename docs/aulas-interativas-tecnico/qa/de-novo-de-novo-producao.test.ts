import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { clipesDoCurso, CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

type Peca = { id: string; arte: string; x: number; y: number; escala: number }
type Tempo = { fala: string; offset: number; vez: number }
type Plano = { de: Tempo; ate: Tempo; entradaS: number; saidaS: number; alvo: string }
type Receita = {
  pecas: Peca[]
  som: { efeitos: { efeito: string; em: Tempo }[] }
  camera: Plano[]
}

const artes = resolve(import.meta.dir, '../../../art/aulas')
function receita(parte: number): Receita {
  const nome = `${curso}-a04-p0${parte}.json`
  return JSON.parse(readFileSync(resolve(artes, 'receitas', curso, nome), 'utf8'))
}
// [x, y, largura, altura] de cada controle no editor de 1280 × 800.
const CONTROLES = {
  gavetaAzul: [22, 219, 86, 86],
  gavetaRosa: [22, 323, 86, 86],
  gavetaLaranja: [22, 427, 86, 86],
  primeiroDaGaveta: [145, 95, 140, 75],
  numero: [320, 189, 80, 58],
  tres: [267, 278, 88, 88],
  bandeira: [736, 170, 58, 58],
  verificar: [1130, 829, 136, 32],
  enviar: [1118, -40, 162, 28],
  confirmar: [794, 586, 81, 28],
} as const
const VEZ_DA_CRIANCA: [number, string, (keyof typeof CONTROLES)[]][] = [
  [
    2,
    'estudio-p2',
    [
      'gavetaLaranja',
      'primeiroDaGaveta',
      'gavetaAzul',
      'primeiroDaGaveta',
      'bandeira',
      'verificar',
    ],
  ],
  [3, 'estudio-dois', ['numero', 'tres', 'bandeira', 'verificar']],
  [4, 'estudio-um-envio', ['gavetaRosa', 'primeiroDaGaveta', 'bandeira', 'enviar', 'confirmar']],
]

describe('De novo, de novo! · da narração até o toque no player', () => {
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

  test('o sino toca uma vez do lado de fora e três do lado de dentro', () => {
    const sinos = receita(4).som.efeitos.filter((s) => s.efeito === 'sino-do-jogo')
    const nesta = (fala: string) => sinos.filter((s) => s.em.fala === fala).length
    expect(nesta('o sino toca uma')).toBe(1)
    expect(nesta('agora são três')).toBe(3)
  })

  test('a câmera não abre por um instante entre dois planos', () => {
    for (const parte of [1, 2, 3, 4]) {
      const { camera } = receita(parte)
      for (const [i, atual] of camera.entries()) {
        const anterior = camera[i - 1]
        if (!anterior) continue
        const onde = `${parte} · ${atual.alvo}`
        expect([anterior.ate.fala, anterior.ate.vez], onde).toEqual([atual.de.fala, atual.de.vez])
        const vao = atual.de.offset - atual.entradaS - (anterior.ate.offset + anterior.saidaS)
        expect(Math.abs(vao), onde).toBeLessThan(0.005)
      }
    }
  })

  test('os cartões do Dedé não controlam os olhos nem a boca do Dedé que fala', () => {
    const ids = (arquivo: string) =>
      new Set(
        Array.from(
          readFileSync(resolve(artes, arquivo), 'utf8').matchAll(/\bid="([^"]+)"/g),
          (m) => m[1],
        ),
      )
    const avatar = ids('flat-2d/prototipos/dede-crianca.svg')
    expect(avatar.has('dede-crianca-boca-rest')).toBe(true)
    const cartao = ids('estudio/faisca-cv-dede-passo.svg')
    expect([...cartao].filter((id) => avatar.has(id))).toEqual([])
  })

  test('a espera para pensar não se soma aos três segundos de corte', () => {
    for (const clipe of clipesDoCurso('de-novo-de-novo'))
      expect(clipe.linhas.at(-1)!.poses.some(([, , pausa]) => pausa)).toBe(false)
  })
})
