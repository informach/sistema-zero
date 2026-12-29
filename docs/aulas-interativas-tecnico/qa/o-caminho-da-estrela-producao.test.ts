import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { clipesDoCurso, CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

// Retângulos do Estúdio de 1280 × 800. O menu acompanha o Andar selecionado.
const controles = {
  azul: [22, 219, 86, 86],
  andar: [145, 95, 140, 75],
  iniciar: [736, 170, 58, 58],
  mesa: [154, 112, 196, 84],
  numero: [381, 185, 105, 60],
  dois: [242, 279, 90, 88],
  seta: [306, 265, 72, 55],
  cima: [297, 351, 88, 88],
  amarela: [22, 115, 86, 86],
  encostar: [146, 199, 400, 80],
  rosa: [22, 427, 86, 86],
  som: [146, 95, 216, 84],
  somNaMesa: [153, 445, 216, 84],
  roxa: [22, 323, 86, 86],
  carinha: [146, 95, 203, 84],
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
  frente?: boolean
  mover?: { em: number; duracao: number; x: number; y: number }[]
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
  centroX: number
  plano: string
  compor: { ids: string[]; ocultar?: boolean; firme?: boolean; dx?: number }[]
}

function receita(parte: number): {
  atores: { id: string; x: number }[]
  pecas: Peca[]
  camera: Plano[]
  som: { efeitos: { em: number; efeito: string }[] }
} {
  const nome = `${curso}-a03-p0${parte}.json`
  const arquivo = resolve(import.meta.dir, '../../../art/aulas/receitas', curso, nome)
  return JSON.parse(readFileSync(arquivo, 'utf8'))
}
const passo = ['mesa', 'azul', 'andar'] as const
const subir = ['azul', 'andar', 'seta', 'cima', 'iniciar'] as const
const festa = ['amarela', 'encostar', 'rosa', 'som', 'iniciar'] as const
const cara = ['somNaMesa', 'roxa', 'carinha', 'iniciar'] as const
const sequencias: [number, (keyof typeof controles)[]][] = [
  [
    2,
    [
      ...passo,
      'iniciar',
      'numero',
      'dois',
      'iniciar',
      ...passo,
      'numero',
      'dois',
      'iniciar',
      'verificar',
    ],
  ],
  [3, ['iniciar', ...subir, ...subir, 'verificar']],
  [4, ['iniciar', ...festa, ...festa, 'verificar']],
  [5, [...cara, ...cara, 'enviarProjeto', 'confirmar']],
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
  test('aula 2 abre com a Helena no centro e só revela a mesa depois do oi', () => {
    const { atores, camera, pecas } = receita(4)
    const oi = camera[0]!
    const conjunto = camera[1]!
    expect(oi.plano).toBe('medio-da-professora')
    expect(oi.alvo).toBe('helena')
    expect(oi.de ?? 0).toBe(0)
    expect(oi.ate).toBeGreaterThan(1.95 - 1.5)
    const helena = atores.find((a) => a.id === 'helena')!
    const pose = oi.compor.find((g) => g.ids.includes('helena'))!
    expect(helena.x + (pose.dx ?? 0)).toBe(oi.centroX)
    expect(oi.zoom).toBeGreaterThan(conjunto.zoom)
    expect(conjunto.plano).toBe('conjunto')
    const mesa = pecas.filter((p) => p.frente && (p.de ?? 0) < oi.ate)
    expect(mesa.some((p) => p.id.startsWith('bloco-'))).toBe(true)
    for (const p of mesa) {
      expect(
        oi.compor.some((g) => g.ocultar && g.firme && g.ids.includes(p.id)),
        p.id,
      ).toBe(true)
      expect(
        conjunto.compor.some((g) => g.ocultar && g.ids.includes(p.id)),
        p.id,
      ).toBe(false)
    }
  })
  test('nenhuma volta ao plano geral entre dois enquadramentos', () => {
    for (const parte of [1, 2, 3, 4, 5]) {
      const { camera } = receita(parte)
      for (const [i, atual] of camera.entries()) {
        if (!i) continue
        const anterior = camera[i - 1]!
        const quadro = (s: number) => Math.round((s + 1.5) * 30)
        expect(quadro(atual.de - atual.entradaS), `${parte} · ${atual.alvo}`).toBe(
          quadro(anterior.ate + anterior.saidaS),
        )
      }
    }
  })
  test('a direção fica no palco durante toda a fala “pro lado da estrela”', () => {
    const { camera, pecas } = receita(2)
    // Tempos da tomada alinhada. A receita desconta os 45 quadros da margem inicial.
    const inicio = 21.65 - 1.5
    const fim = 22.95 - 1.5
    const seta = pecas.find((p) => p.arte === 'faisca-cv-estrela-direita')!
    const gato = pecas.find((p) => p.id === 'ator-gato-1')!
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
        parte === 5
          ? 'faisca-cv-estudio-p4'
          : parte === 3
            ? 'faisca-cv-estudio-p2'
            : 'faisca-cv-estudio-dois',
      )
      const toques = pecas.filter((p) => p.id.startsWith('toque'))
      expect(toques).toHaveLength(ordem.length)
      for (const [i, p] of toques.entries()) {
        const [x, y, w, h] = controles[ordem[i]!]
        const a = (p.x + 60 * p.escala - tela.x) / tela.escala - 37
        const b = (p.y + 60 * p.escala - tela.y) / tela.escala - 77
        expect(a >= x && a <= x + w && b >= y && b <= y + h, `${p.id} → ${ordem[i]}`).toBe(true)
      }
    })
  }
  test('cada passo aparece no palco e a reação acompanha o último passo', () => {
    for (const parte of [2, 3, 4, 5]) {
      const { pecas, camera, som } = receita(parte)
      const palmas = som.efeitos.filter((e) => e.efeito === 'palma-do-jogo')
      expect(palmas).toHaveLength(parte >= 4 ? 2 : 0)
      for (const cena of [1, 2]) {
        const passos = pecas.find((p) => p.id === `ator-gato-${cena}`)!.mover!
        for (const passo of passos) {
          // A câmera pode aproximar o palco durante um passo. Cada quadro precisa estar coberto.
          for (
            let frame = Math.round(passo.em * 30);
            frame < Math.round((passo.em + passo.duracao) * 30);
            frame++
          ) {
            expect(
              camera.some(
                (p) =>
                  /^(ator-|palco-)/.test(p.alvo) &&
                  Math.round(p.de * 30) <= frame &&
                  Math.round(p.ate * 30) > frame,
              ),
              `${parte} · quadro ${frame}`,
            ).toBe(true)
          }
        }
        const ultimo = passos.at(-1)!
        if (parte >= 4) expect(palmas[cena - 1]!.em).toBeCloseTo(ultimo.em + ultimo.duracao, 2)
        const sorriso = pecas.find((p) => p.id === `ator-feliz-${cena}`)
        if (parte === 5) expect(sorriso?.de).toBeCloseTo(ultimo.em + ultimo.duracao, 2)
        else expect(sorriso).toBeUndefined()
      }
    }
  })
  test('a espera para pensar não se soma aos três segundos de corte', () => {
    for (const clipe of clipesDoCurso('o-caminho-da-estrela')) {
      expect(clipe.linhas.at(-1)!.poses.some(([, , pausa]) => pausa)).toBe(false)
    }
  })
})
