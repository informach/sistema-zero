import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS, clipesDoCurso, falaLimpa } from './faixa-faisca-cena-viva-videos'

const clipes = clipesDoCurso('oi-gato')
type Peca = {
  id: string
  arte: string
  x: number
  y: number
  escala: number
  de?: { fala: string }
}
function pecas(parte: number): Peca[] {
  const nome = `${CURSO_DOS_VIDEOS}-a01-p0${parte}.json`
  const dir = resolve(import.meta.dir, '../../../art/aulas/receitas', CURSO_DOS_VIDEOS)
  return JSON.parse(readFileSync(resolve(dir, nome), 'utf8')).pecas
}

describe('Oi, Gato! · da narração até o toque no player', () => {
  test('o convite é só para o jogo desta aula', () => {
    const fala = falaLimpa(clipes[0]!.fala)
    expect(fala).toContain('andar e pular')
    expect(fala).not.toMatch(/acender|estrela/i)
    expect(pecas(1).some((p) => /cartao-(lampada|estrela)/.test(p.arte))).toBe(false)
  })
  test('a pergunta vem sozinha e a resposta só ganha destaque depois da pausa', () => {
    const parte = clipes[2]!
    expect(falaLimpa(parte.fala)).toMatch(/por último\? É o Pular!/)
    const pergunta = parte.linhas.find((l) => l.poses.some(([, , tempo]) => tempo === 3))
    expect(pergunta).toBeDefined()
    expect(pecas(3).find((p) => p.id.startsWith('contorno-resposta-'))?.de?.fala).toContain(
      'é o pular',
    )
  })
  for (const n of [2, 3, 4])
    test(`parte ${n} · toques na ordem e dentro dos controles`, () => {
      const lista = pecas(n)
      const tela = lista.find((p) => p.arte === `faisca-cv-estudio-p${n}`)!
      expect(tela).toBeDefined()
      expect(lista.some((p) => /botao-(verificar|enviar)$/.test(p.arte))).toBe(false)
      const cena = tela.id.split('-').at(-1)
      // Centro do círculo de toque (120 × 120) relativo ao editor na moldura expandida.
      const pontos = lista
        .filter((p) => p.id.startsWith('toque') && p.id.endsWith(`-${cena}`))
        .map(
          (p) =>
            [
              (p.x + 60 * p.escala - tela.x) / tela.escala - 37,
              (p.y + 60 * p.escala - tela.y) / tela.escala - 77,
            ] as const,
        )
      const acertou = (i: number, x: number, y: number, w: number, h: number) => {
        const [a, b] = pontos.at(i)!
        expect(a >= x && a <= x + w && b >= y && b <= y + h).toBe(true)
      }
      if (n === 4) {
        acertou(-4, 1118, -40, 162, 28)
        acertou(-3, 404, 469, 108, 48)
        acertou(-2, 404, 469, 108, 48)
        acertou(-1, 794, 586, 81, 28)
      } else {
        if (n === 2) acertou(0, 154, 112, 196, 84)
        acertou(-4, 22, 219, 86, 86)
        acertou(-3, 145, n === 2 ? 95 : 201, 140, 75)
        acertou(-2, 736, 170, 58, 58)
        acertou(-1, 1130, 829, 136, 32)
      }
    })
})
