import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { clipesDoCurso, CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

type Peca = {
  id: string
  arte: string
  x: number
  y: number
  escala: number
  de?: Tempo
  mover?: { em: Tempo; y: number }[]
}
type Tempo = { fala: string; offset: number; vez: number }
type Plano = {
  de: Tempo
  ate: Tempo
  entradaS: number
  saidaS: number
  alvo: string
  plano: string
  compor: { ids: string[]; ocultar?: boolean; firme?: boolean }[]
}
type Receita = {
  pecas: Peca[]
  som: { efeitos: { efeito: string; em: Tempo }[] }
  camera: Plano[]
  gestos: { ator: string; em: Tempo; pose: string; junto?: true }[]
}

const artes = resolve(import.meta.dir, '../../../art/aulas')
function receita(parte: number): Receita {
  const nome = `${curso}-a04-p0${parte}.json`
  return JSON.parse(readFileSync(resolve(artes, 'receitas', curso, nome), 'utf8'))
}
// [x, y, largura, altura] de cada controle no editor de 1280 × 800.
const CONTROLES = {
  bandeiraQuePisca: [154, 112, 196, 84],
  sinoLaFora: [153, 352, 205, 70],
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
    'estudio-dois',
    [
      'bandeiraQuePisca',
      'gavetaLaranja',
      'primeiroDaGaveta',
      'gavetaAzul',
      'primeiroDaGaveta',
      'bandeira',
      'verificar',
    ],
  ],
  [3, 'estudio-dois', ['numero', 'tres', 'bandeira', 'verificar']],
  [4, 'estudio-dois', ['gavetaRosa', 'primeiroDaGaveta', 'bandeira', 'verificar']],
  [5, 'estudio-dois-envio', ['sinoLaFora', 'bandeira', 'enviar', 'confirmar']],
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

  test('a aula 2 abre com a Helena acenando sozinha, e o Estúdio só entra depois', () => {
    const { camera, gestos, pecas } = receita(4)
    const [oi, conjunto] = camera
    expect([oi!.plano, oi!.alvo, conjunto!.plano]).toEqual([
      'medio-da-professora',
      'helena',
      'conjunto',
    ])
    // As peças das cenas seguintes têm hora de entrar (`de`); as outras já estariam na tela.
    const escondidas = new Set(oi!.compor.filter((g) => g.ocultar && g.firme).flatMap((g) => g.ids))
    expect(pecas.filter((p) => !p.de && !escondidas.has(p.id)).map((p) => p.id)).toEqual([])
    expect(gestos[0]).toMatchObject({ pose: 'aceno', em: { fala: 'oi lembra do' } })
  })

  test('o sino toca uma vez do lado de fora e três do lado de dentro', () => {
    const vezes = (parte: number, fala: string) =>
      receita(parte).som.efeitos.filter((s) => s.efeito === 'sino-do-jogo' && s.em.fala === fala)
        .length
    expect(vezes(4, 'e o sino ele')).toBe(1)
    expect(vezes(5, 'pula e toca')).toBe(3)
    // O jogo da vez da criança faz o mesmo que o da explicação.
    expect(vezes(4, 'na bandeira verde e')).toBe(1)
    expect(vezes(5, 'na bandeira verde e')).toBe(3)
  })

  test('a bandeira inicia três pulos visíveis e a retomada mostra dois', () => {
    for (const [parte, cena, n] of [
      [1, 6, 3],
      [2, 1, 2],
    ] as const) {
      const { pecas, camera } = receita(parte)
      const sapo = pecas.find((p) => p.id === 'ator-sapo-' + cena)!
      const caminho = sapo.mover!
      const pousos = caminho.filter(
        (m, i) => i > 0 && Math.abs(m.y - sapo.y) < 0.1 && caminho[i - 1]!.y < sapo.y - 1,
      )
      expect(pousos).toHaveLength(n)
      expect(camera.some((c) => c.alvo === sapo.id && c.plano === 'proximo')).toBe(true)
      if (parte === 1) {
        const toque = pecas.find((p) => p.id.startsWith('toque') && p.id.endsWith('-6'))!.de!
        expect(toque.fala).toBe(caminho[0]!.em.fala)
        expect(toque.offset).toBeLessThan(caminho[0]!.em.offset)
      }
    }
  })
  test('a mesa começa vazia: o Começar só entra depois do toque na bandeira que pisca', () => {
    const { pecas } = receita(2)
    const antes = pecas.filter((p) => p.id === 'fantasma-1' || p.id === 'bloco-comecar-1')
    expect(antes.map((p) => p.id)).toEqual(['fantasma-1'])
    for (const cena of [2, 4]) expect(pecas.some((p) => p.id === `fantasma-${cena}`)).toBe(true)
  })

  test('a câmera não abre por um instante entre dois planos', () => {
    for (const parte of [1, 2, 3, 4, 5]) {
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
  test('depois do “Valendo!”, o Dedé e a Helena levantam os braços três vezes com a criança', () => {
    const juntos = receita(1).gestos.filter((g) => g.pose === 'maos-ao-alto' && g.junto)
    for (const ator of ['dede-crianca', 'helena']) {
      const vezes = juntos.filter((g) => g.ator === ator).map((g) => g.em.offset)
      expect(vezes).toHaveLength(3)
      // O mesmo intervalo entre uma vez e outra: a criança acompanha o ritmo.
      expect(vezes[2]! - vezes[1]!).toBeCloseTo(vezes[1]! - vezes[0]!, 5)
    }
    expect(receita(1).gestos.some((g) => g.pose === 'cara-cansada')).toBe(true)
  })
})
