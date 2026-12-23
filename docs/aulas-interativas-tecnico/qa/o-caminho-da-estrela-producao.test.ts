import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { clipesDoCurso, CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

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
type Peca = {
  id: string
  arte: string
  x: number
  y: number
  escala: number
  de?: number
  ate?: number
}
type Plano = {
  de: number
  ate: number
  entradaS: number
  saidaS: number
  zoom: number
  alvo: string
}

function receita(parte: number): { pecas: Peca[]; camera: Plano[] } {
  const nome = `${curso}-a03-p0${parte}.json`
  const arquivo = resolve(import.meta.dir, '../../../art/aulas/receitas', curso, nome)
  return JSON.parse(readFileSync(arquivo, 'utf8'))
}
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
  test('a cópia no quintal não controla os olhos nem a boca da Debinha que fala', () => {
    const pasta = resolve(import.meta.dir, '../../../art/aulas')
    const avatar = readFileSync(resolve(pasta, 'flat-2d/prototipos/debinha-crianca.svg'), 'utf8')
    const figura = readFileSync(resolve(pasta, 'estudio/faisca-cv-estrela-debinha.svg'), 'utf8')
    const ids = (svg: string) => new Set(Array.from(svg.matchAll(/\bid="([^"]+)"/g), (m) => m[1]))
    const originais = ids(avatar)
    const copia = ids(figura)
    expect(originais.has('debinha-crianca-boca-rest')).toBe(true)
    expect([...copia].filter((id) => originais.has(id))).toEqual([])
    for (const [, ref] of figura.matchAll(/url\(#([^)]+)\)/g)) expect(copia.has(ref)).toBe(true)
  })
  test('nenhuma volta ao plano geral entre dois enquadramentos', () => {
    for (const parte of [1, 2, 3, 4]) {
      const { camera } = receita(parte)
      for (const [i, atual] of camera.entries()) {
        if (!i) continue
        const anterior = camera[i - 1]!
        const quadro = (s: number) => Math.round((s + 1.5) * 30)
        expect(quadro(atual.de - atual.entradaS), parte + ' · ' + atual.alvo).toBe(
          quadro(anterior.ate + anterior.saidaS),
        )
      }
    }
  })
  test('a direção fica no palco durante toda a fala “este lado”', () => {
    const { camera, pecas } = receita(2)
    // Tempos da tomada alinhada. A receita desconta os 45 quadros da margem inicial.
    const inicio = 13.18 - 1.5
    const fim = 13.99 - 1.5
    const seta = pecas.find((p) => p.arte === 'faisca-cv-estrela-direita')!
    const gato = pecas.find((p) => p.id === 'ator-gato-2')!
    expect(seta.de).toBeLessThanOrEqual(inicio)
    expect(seta.ate).toBeGreaterThanOrEqual(fim)
    expect(seta.x).toBeGreaterThan(gato.x)
    expect(
      camera.some((p) => p.alvo === gato.id && p.zoom >= 3 && p.de <= inicio && p.ate >= fim),
    ).toBe(true)
  })
  for (const [parte, ordem] of sequencias) {
    test(`parte ${parte} · todos os toques atingem os controles na ordem da demonstração`, () => {
      const { pecas } = receita(parte)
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
