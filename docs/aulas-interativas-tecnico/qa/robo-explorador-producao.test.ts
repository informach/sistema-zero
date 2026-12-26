import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS, clipesDoCurso } from './faixa-explorador-cena-viva-videos'
import { falaLimpa } from './faixa-faisca-cena-viva-videos'

const raiz = resolve(import.meta.dir, '../../..')
const clipes = clipesDoCurso('o-robo-explorador')
const medidas: Record<string, number[]> = JSON.parse(
  readFileSync(resolve(raiz, 'scripts/cursos/estudio/explorador-medidas.json'), 'utf8'),
)['o-robo-explorador']
type Peca = {
  id: string
  arte: string
  x: number
  y: number
  escala: number
  de?: unknown
  mover?: unknown[]
}
type Passo = { em: number; x: number; y: number }
/** Onde a peça aparece, em ordem. A mão e o toque são uma peça só, que espera fora do quadro (y 1400) entre uma vez e outra. */
const vezes = (p: Peca) =>
  [{ x: p.x, y: p.y }, ...((p.mover ?? []) as Passo[])].filter(({ y }) => y < 1400)
function receita(parte: number): {
  tratamentoVoz?: { tempos: number[][] }
  pecas: Peca[]
  situacoes: { acao: string; ilustracao: string }[]
} {
  const arquivo = `${CURSO_DOS_VIDEOS}-a01-p0${parte}.json`
  return JSON.parse(
    readFileSync(resolve(raiz, 'art/aulas/receitas', CURSO_DOS_VIDEOS, arquivo), 'utf8'),
  )
}
const pecas = (parte: number) => receita(parte).pecas

// O bloco da gaveta e as casas do palco têm o lugar conferido na captura; aqui basta o alvo do toque.
const BLOCO = [122, 89, 304, 80]
const PULAR = [122, 211, 160, 84]
const TOQUES: Record<number, (string | number[])[]> = {
  2: [
    'escolhida-quando',
    BLOCO,
    'escolhida-mover',
    BLOCO,
    'campo-seta-setas-1',
    'item-setas-1-2-cima',
    'botao-rodar',
    'escolhida-quando',
    BLOCO,
    'escolhida-mover',
    BLOCO,
    'campo-seta-setas-1',
    'item-setas-1-2-cima',
    'botao-rodar',
    'botao-verificar',
  ],
  3: [
    'botao-rodar',
    'escolhida-mover',
    BLOCO,
    'botao-rodar',
    'campo-casas-casas-2',
    'item-casas-2-3',
    'botao-rodar',
    'escolhida-mover',
    BLOCO,
    'campo-casas-casas-2',
    'item-casas-2-3',
    'botao-rodar',
    'botao-verificar',
  ],
  4: [
    'escolhida-mover',
    BLOCO,
    'campo-seta-setas-3',
    'item-setas-3-3-baixo',
    'escolhida-som',
    BLOCO,
    'botao-rodar',
    'escolhida-mover',
    BLOCO,
    'campo-seta-setas-3',
    'item-setas-3-3-baixo',
    'escolhida-som',
    BLOCO,
    'botao-rodar',
    'botao-verificar',
  ],
  5: [
    'botao-comeco',
    'palco',
    'botao-rodar',
    'botao-comeco',
    'campo-casas-casas-quatro-2',
    'item-casas-quatro-2-2',
    'botao-rodar',
    'botao-comeco',
    'palco',
    'botao-rodar',
    'campo-casas-casas-quatro-2',
    'item-casas-quatro-2-2',
    'botao-rodar',
    'escolhida-mover',
    PULAR,
    'botao-rodar',
    'botao-enviar',
    'botao-confirmar',
  ],
}

describe('O robô explorador · da narração até o toque no player', () => {
  test('cada pergunta de pensar tem pausa, e a resposta vem depois dela', () => {
    const perguntas = clipes
      .flatMap((c) => c.linhas)
      .filter((l) => l.funcao === 'dar tempo de pensar')
    expect(perguntas.length).toBe(5)
    for (const l of perguntas) {
      expect(l.poses.some(([, , tempo]) => (tempo ?? 0) >= 3)).toBe(true)
      expect(falaLimpa(l.ancora).trim()).toMatch(/\?$/)
    }
  })
  test('a explicação flui da gaveta ao bloco e há tempo para ver o jogo rodar', () => {
    for (const clipe of clipes.slice(1)) {
      const vez = clipe.linhas.findIndex((l) => /sua vez/.test(l.ancora))
      expect(vez).toBeGreaterThan(0)
      const passos = clipe.linhas.slice(vez + 1)
      const rodar = passos.filter((l) => l.alvo === 'botao-rodar')
      expect(rodar.length).toBeGreaterThan(0)
      for (const l of rodar)
        expect(l.poses.some(([, , s, junto]) => junto && (s ?? 0) >= 2)).toBe(true)
      for (const l of clipe.linhas.filter(
        (l) => l.funcao === 'abrir a gaveta' || l.funcao === 'mostrar o desenho e o nome do bloco',
      )) {
        expect(l.poses.some(([, , s]) => s)).toBe(false)
      }
      // A espera depende do trajeto. O último desafio tem três testes e o pulo extra.
      for (const l of passos.filter((l) =>
        /^Toque no (Começar|Andar|Som)\b|^Toque na seta|^Escolha a seta|^Se quiser, conte/.test(
          l.ancora,
        ),
      )) {
        expect(l.poses.some(([, , s]) => s)).toBe(false)
      }
    }
  })
  test('a aula conta as casas em voz alta e escolhe o mesmo número no bloco', () => {
    const contagem = (parte: number) =>
      pecas(parte).flatMap((p) => /robo-numero-(\d)$/.exec(p.arte)?.[1] ?? [])
    expect(contagem(3).join('')).toBe('12341234')
    expect(contagem(5).join('')).toBe('123123')
  })
  test('na vez da criança, o foguete vai para a mesma casa, e a fala diz que ela pode escolher', () => {
    const lista = pecas(5)
    const fins = lista
      .filter((p) => p.id.startsWith('ator-foguete') && p.mover?.length)
      .map((p) => vezes(p).at(-1)!)
      .map(({ x, y }) => [x, y])
    expect(fins.length).toBe(2)
    expect(fins[1]).toEqual(fins[0]!)
    // As quatro fileiras de casas livres acendem nas duas vezes.
    expect(lista.filter((p) => /robo-casas-livres-\d$/.test(p.arte)).length).toBe(8)
    const falas = clipes[4]!.linhas.map((l) => falaLimpa(l.ancora)).join(' ')
    expect(falas).toMatch(/você pode escolher a casa que quiser/)
    expect(falas).toMatch(/a mesma casa que eu escolhi ou outra/)
  })
  test('o jogo pronto roda depois do toque na bandeira, e o dedo segue o robô', () => {
    const lista = pecas(1)
    const passos = (arte: RegExp) => lista.find((p) => arte.test(p.id))!.mover as Passo[]
    const robo = passos(/^ator-robo-pronto/)
    const toque = lista.find((p) => p.id.startsWith('toque'))!.de as number
    expect(robo[0]!.em).toBeGreaterThan(toque)
    // O caminho da aula, por cima do cachorro: uma casa para cima, quatro para a direita e uma para baixo.
    expect(robo.length).toBe(6)
    expect(robo[0]!.y).toBeLessThan(robo[5]!.y)
    expect(robo[0]!.y).toBeLessThan(
      pecas(1).find((p) => p.id.startsWith('ator-cachorro-pronto'))!.y,
    )
    expect(robo[4]!.x).toBeGreaterThan(robo[0]!.x)
    expect(robo[5]!.x).toBe(robo[4]!.x)
    const dedo = passos(/^mao/)
    for (const passo of robo) expect(dedo.some((d) => Math.abs(d.em - passo.em) < 0.02)).toBe(true)
  })
  test('as pausas vêm depois de agora, solto e verde, no mesmo tempo da câmera', () => {
    const tempos = JSON.parse(
      readFileSync(resolve(raiz, 'scripts/cursos/estudio/robo-explorador-tempos.json'), 'utf8'),
    )
    for (const [parte, palavra, original, fim] of [
      [4, 'agora', 7.73, 8.2],
      [5, 'solto', 19.71, 19.91],
      [5, 'verde', 62.82, 63.16],
    ] as const) {
      expect(receita(parte).tratamentoVoz?.tempos).toContainEqual([original, fim])
      expect(tempos[parte].palavras).toContainEqual([palavra, expect.any(Number), fim])
    }
  })
  test('cada situação aponta para uma ilustração que está na cena', () => {
    for (const parte of [1, 2, 3, 4, 5]) {
      const { pecas: lista, situacoes } = receita(parte)
      expect(situacoes.length).toBeGreaterThan(0)
      const ids = new Set(lista.map((p) => p.id))
      expect(situacoes.filter((s) => !ids.has(s.ilustracao))).toEqual([])
    }
  })
  test('a mão é sempre a que toca na tela, com os dedos atrás do indicador', () => {
    for (const parte of [1, 2, 3, 4, 5]) {
      const maos = pecas(parte).filter((p) => p.id.startsWith('mao'))
      expect(maos.length).toBeGreaterThan(0)
      expect(new Set(maos.map((p) => p.arte))).toEqual(new Set(['explorador-cv-robo-mao']))
    }
  })
  for (const [n, alvos] of Object.entries(TOQUES))
    test(`parte ${n} · toques na ordem e dentro dos controles`, () => {
      // A tela mora em (700, 124) com escala 0,8, e o círculo do toque tem 120 × 120.
      const pontos = pecas(+n)
        .filter((p) => p.id.startsWith('toque'))
        .flatMap((p) =>
          vezes(p).map(
            ({ x, y }) =>
              [(x + 60 * p.escala - 700) / 0.8, (y + 60 * p.escala - 124) / 0.8] as const,
          ),
        )
      expect(pontos.length).toBe(alvos.length)
      const fora = alvos.filter((alvo, i) => {
        const [x, y, w, h] = typeof alvo === 'string' ? medidas[`o-robo-explorador-${alvo}`]! : alvo
        const [a, b] = pontos[i]!
        return !(a >= x! && a <= x! + w! && b >= y! && b <= y! + h!)
      })
      expect(fora).toEqual([])
    })
})
