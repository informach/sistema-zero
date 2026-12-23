import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso, clipesDoCurso } from './faixa-faisca-cena-viva-videos'

// Retângulos do Estúdio de 1280 × 800. O menu acompanha o Andar selecionado.
const controles = {
  azul: [22, 219, 86, 86],
  andar: [145, 95, 140, 75],
  iniciar: [736, 170, 58, 58],
  primeira: [306, 190, 72, 55],
  ultima: [306, 338, 72, 55],
  cimaPrimeira: [297, 277, 88, 88],
  cimaUltima: [297, 425, 88, 88],
  direitaUltima: [395, 523, 88, 88],
  verificar: [1130, 829, 136, 32],
  enviarProjeto: [1118, -40, 162, 28],
  confirmar: [794, 586, 81, 28],
} as const
type Peca = { id: string; arte: string; x: number; y: number; escala: number }
const passo = ['azul', 'andar', 'iniciar'] as const
const subir = ['azul', 'andar', 'ultima', 'cimaUltima'] as const
const sequencias: [number, (keyof typeof controles)[]][] = [
  [2, [...passo, ...passo, ...passo, 'verificar']],
  [3, [...subir, ...subir, 'iniciar', 'verificar']],
  [
    4,
    [
      'primeira',
      'cimaPrimeira',
      'iniciar',
      'ultima',
      'direitaUltima',
      'iniciar',
      'enviarProjeto',
      'confirmar',
    ],
  ],
]

describe('O caminho da estrela', () => {
  for (const [parte, ordem] of sequencias) {
    test(`parte ${parte} · todos os toques atingem os controles na ordem da demonstração`, () => {
      const nome = `${curso}-a03-p0${parte}.json`
      const arquivo = resolve(import.meta.dir, '../../../art/aulas/receitas', curso, nome)
      const { pecas }: { pecas: Peca[] } = JSON.parse(readFileSync(arquivo, 'utf8'))
      const tela = pecas.find((p) => p.id.startsWith('moldura-'))!
      expect(tela.arte).toBe(
        parte === 4 ? 'faisca-cv-estudio-dois-envio' : 'faisca-cv-estudio-dois',
      )
      const toques = pecas.filter((p) => p.id.startsWith('toque'))
      expect(toques).toHaveLength(ordem.length)
      for (const [i, p] of toques.entries()) {
        const [x, y, w, h] = controles[ordem[i]!]
        const a = (p.x + 60 * p.escala - tela.x) / tela.escala - 37
        const b = (p.y + 60 * p.escala - tela.y) / tela.escala - 77
        expect(a >= x && a <= x + w && b >= y && b <= y + h, p.id + ' → ' + ordem[i]).toBe(true)
      }
    })
  }
  test('a espera para pensar não se soma aos três segundos de corte', () => {
    for (const clipe of clipesDoCurso('o-caminho-da-estrela')) {
      expect(clipe.linhas.at(-1)!.poses.some(([, , pausa]) => pausa)).toBe(false)
    }
  })
})
