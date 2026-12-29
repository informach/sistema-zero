import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS, clipesDoCurso } from './faixa-explorador-cena-viva-videos'
import { falaLimpa } from './faixa-faisca-cena-viva-videos'

const raiz = resolve(import.meta.dir, '../../..')
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(raiz, caminho), 'utf8'))
const aulas = clipesDoCurso('cade-o-passaro')
const medidas: Record<string, number[]> = ler('scripts/cursos/estudio/explorador-medidas.json')[
  'cade-o-passaro'
]
type Peca = { id: string; arte: string; x: number; y: number; escala: number; de?: number }
const pecas = (parte: number): Peca[] =>
  ler(`art/aulas/receitas/${CURSO_DOS_VIDEOS}/${CURSO_DOS_VIDEOS}-a02-p0${parte}.json`).pecas

// O palco: a casa do cachorro e a do pássaro, na grade de 6 × 4 do desenho de 1180 × 600.
const casa = (coluna: number, linha: number) => {
  const [x, y, k] = medidas.cena as [number, number, number]
  const [w, h] = [(1180 / 6) * k, 150 * k]
  return [x + w * coluna, y + h * linha, w, h]
}
const CACHORRO = casa(1, 2)
const PASSARO = casa(4, 2)
const DO_CACHORRO = [
  'personagem-cachorro',
  'escolhida-quando',
  'pega-um-0',
  'escolhida-som',
  'pega-um-1',
]
const DO_PASSARO = [
  'personagem-passaro',
  'escolhida-quando-passaro',
  'pega-dois-2',
  'escolhida-mover',
  'pega-dois-3',
]
const esconder = [
  'personagem-passaro',
  'escolhida-quando-passaro',
  'pega-tres-4',
  'escolhida-jeito',
  'pega-tres-5',
  'campo-olho',
  'item-olho-1',
  'botao-rodar',
]
const voltar = [
  'bloco-some-5-sz-cv-mostrar',
  'escolhida-repetir-e-decidir',
  'pega-volta-6',
  'escolhida-jeito',
  'pega-volta-7',
  'botao-rodar',
]
// Ao encaixar Aparecer a mesa rola, mantendo o bloco novo dentro da área visível.
const [x, y, w, h] = medidas['cade-o-passaro-bloco-dois-3-sz-cv-pular']!
const dy =
  medidas['cade-o-passaro-bloco-volta-7-sz-cv-mostrar']![1]! -
  medidas['cade-o-passaro-bloco-volta-6-sz-cv-esperar']![1]! -
  85.1
const expressao = [
  [x!, y! + dy, w!, h!],
  'escolhida-jeito',
  'pega-cara-8',
  'campo-cara',
  'item-cara-3',
]
const TOQUES: Record<number, (string | number[])[]> = {
  4: [CACHORRO, PASSARO, 'botao-rodar', ...esconder, ...esconder, 'botao-verificar'],
  5: ['botao-rodar', ...voltar, ...voltar, 'botao-verificar'],
  6: [
    ...expressao,
    'campo-espera',
    'item-espera-2',
    'botao-rodar',
    PASSARO,
    'bloco-longo-6-sz-cv-esperar',
    'escolhida-mover',
    'pega-extra-9',
    'botao-rodar',
    ...expressao,
    'botao-rodar',
    PASSARO,
    'botao-enviar',
    'botao-confirmar',
  ],
  2: [
    ...DO_CACHORRO,
    'campo-som',
    'item-som-2',
    'botao-rodar',
    CACHORRO,
    ...DO_CACHORRO,
    'campo-som',
    'item-som-2',
    'botao-rodar',
    CACHORRO,
    'botao-verificar',
  ],
  3: [
    PASSARO,
    ...DO_PASSARO,
    'botao-rodar',
    PASSARO,
    CACHORRO,
    ...DO_PASSARO,
    'botao-rodar',
    PASSARO,
    CACHORRO,
    'botao-verificar',
  ],
}

describe('Cadê o pássaro?, aulas 1 e 2 · da narração até o toque no player', () => {
  test('cada pergunta de pensar tem pausa, e a resposta vem depois dela', () => {
    const pausas = aulas
      .flatMap((c) => c.linhas)
      .filter((l) => l.poses.some(([, , tempo, comVer]) => tempo === 3 && !comVer))
    expect(pausas.length).toBeGreaterThan(0)
    for (const l of pausas) expect(falaLimpa(l.ancora).trim()).toMatch(/\?$/)
  })
  test('no jogo pronto, o pássaro some depois da bandeira e volta na mesma casa', () => {
    const lista = pecas(1)
    const peca = (id: string) => lista.find((p) => p.id.startsWith(id))!
    const [antes, volta] = [peca('ator-passaro-pronto'), peca('ator-passaro-volta')]
    expect([volta.x, volta.y]).toEqual([antes.x, antes.y])
    const [bandeira, cao, ave] = lista.filter((p) => p.id.startsWith('toque')).slice(-3)
    expect(volta.de!).toBeGreaterThan(bandeira!.de! + 1)
    expect(cao!.de!).toBeGreaterThan(volta.de!)
    expect(ave!.de!).toBeGreaterThan(cao!.de!)
    const salto = (volta as Peca & { mover: { em: number; y: number }[] }).mover
    expect(salto[0]!.em).toBeGreaterThan(ave!.de!)
    expect(Math.min(...salto.map((p) => p.y))).toBeLessThan(volta.y - 50)
    expect(salto.at(-1)!.y).toBeCloseTo(volta.y, 1)
  })
  test('o pulo termina antes da expressão, e o arraste muda a casa da volta', () => {
    const lista = pecas(6)
    for (const cena of [3, 7]) {
      const retorno = lista.find((p) => p.id === `ator-volta-${cena}`) as Peca & {
        mover: { em: number; duracao: number }[]
      }
      const cara = lista.find((p) => p.id === `ator-surpreso-${cena}`)!
      const pouso = retorno.mover.at(-1)!
      expect(cara.de!).toBeGreaterThanOrEqual(pouso.em + pouso.duracao)
      expect(cara.arte).toEndWith('cade-susto')
    }
    const movimento = (id: string) =>
      (lista.find((p) => p.id === id) as Peca & { mover: { x: number; y: number }[] }).mover
    const andar = movimento('sai-arrasto-5')
    const mao = movimento('mao-arrasto-5')
    expect(andar.at(-1)!.y).toBeLessThan(movimento('bloco-aparecer-5').at(-1)!.y)
    expect(mao[1]!.x - mao[2]!.x).toBeCloseTo(andar[1]!.x - andar[2]!.x)
    const posicao = (id: string) => lista.find((p) => p.id === id)!.x
    expect(posicao('ator-novo-5') - posicao('ator-passaro-5')).toBeCloseTo(PASSARO[2]! * 0.8, 1)
  })
  for (const [n, alvos] of Object.entries(TOQUES))
    test(`parte ${n} · toques na ordem e dentro dos controles`, () => {
      // A tela mora em (700, 124) com escala 0,8, e o círculo do toque tem 120 × 120.
      const pontos = pecas(+n)
        .filter((p) => p.id.startsWith('toque'))
        .flatMap((p) => {
          // No editável longo, a mesma bolinha volta do lado de fora do quadro a cada toque.
          const trilho = (p as Peca & { mover?: { x: number; y: number }[] }).mover ?? []
          return [p, ...trilho]
            .filter(({ y }) => y < 1400)
            .map(
              ({ x, y }) =>
                [(x + 60 * p.escala - 700) / 0.8, (y + 60 * p.escala - 124) / 0.8] as const,
            )
        })
      expect(pontos.length).toBe(alvos.length)
      const fora = alvos.filter((alvo, i) => {
        const [x, y, w, h] = typeof alvo === 'string' ? medidas[`cade-o-passaro-${alvo}`]! : alvo
        const [a, b] = pontos[i]!
        return !(a >= x! && a <= x! + w! && b >= y! && b <= y! + h!)
      })
      expect(fora).toEqual([])
    })
})
