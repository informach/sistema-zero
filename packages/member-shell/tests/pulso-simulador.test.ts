import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import {
  boletim,
  exportarHorta,
} from '../src/components/activity-library/games/explorador/pulso-projeto'
import {
  quadrosDoExemplo,
  quente,
  rega,
  simularPulso,
  umido,
} from '../src/components/activity-library/games/explorador/pulso-simulador'

function cena(n: number, j = 0) {
  const path =
    import.meta.dir +
    '/../../../docs/aulas-interativas/visionario/computacao/nativo/aula-' +
    n +
    '.manifesto.json'
  const b = JSON.parse(readFileSync(path, 'utf8')).blocks.find(
    (bloco: { key: string }) => bloco.key === 'faca-voce',
  ).content
  if (!isInteractiveBlock(b) || b.activity.type !== 'faisca-game') throw Error(path)
  const c = b.activity.momentos[j]!.interaction.config
  if (c.mechanic !== 'aula_vs_computacao') throw Error('cena')
  return c
}
test('A regra no limite da horta não confunde menor e menor ou igual', () => {
  expect(simularPulso(cena(1), [1, 1, 1]).at(-1)?.texto).toBe('Alertas • A')
  expect(simularPulso(cena(1), [1, 0, 1]).at(-1)?.texto).toBe('Alertas • A, B')
  expect(simularPulso(cena(1, 1), [2, 1, 3, 0]).at(-1)?.nota).toContain('repetir')
})
test('A busca visita os índices e o gerador emite instruções que o robô executa', () => {
  expect(simularPulso(cena(2), [1, 1]).map((q) => q.foco + 1)).toEqual([8, 12, 14, 15, 16])
  expect(simularPulso(cena(2), [0, 2])).toHaveLength(16)
  expect(simularPulso(cena(3), [0, 1])).toHaveLength(1)
  expect(simularPulso(cena(3), [1, 1]).at(-1)?.nota).toBe('Leituras • 1, 2')
  expect(simularPulso(cena(3, 1), [1, 1, 1]).at(-1)?.nota).toBe('Leituras • 1, 2')
  expect(simularPulso(cena(3, 1), [1, 1, 0]).at(-1)?.nota).toBe('Leituras • 1, 2, 3')
})
test('O robô se move na grade e para no obstáculo ou antes dele, conforme o programa', () => {
  expect(simularPulso(cena(5), [0, 0, 1, 1]).map((x) => x.robo)).toEqual([3, 0, 1, 2])
  expect(simularPulso(cena(5), [1, 1, 0, 0]).map((x) => x.robo)).toEqual([7, 8, 5, 2])
  expect(simularPulso(cena(5), [1, 0, 1, 0]).map((x) => x.robo)).toEqual([7, 7])
  expect(simularPulso(cena(5, 1), [1, 0]).at(-1)?.foco).toBe(2)
  expect(simularPulso(cena(5, 1), [1, 1]).at(-1)?.texto).toBe('Colisão')
})
test('Orçamento, denominador, acesso e escala variam com os controles', () => {
  expect(simularPulso(cena(4), [1, 1]).map((x) => x.texto)).toEqual(
    [10, 8, 6].map((x) => 'Reserva • ' + x + ' L'),
  )
  expect(simularPulso(cena(6, 1), [0, 1]).at(-1)?.valores).toEqual([50, 50])
  expect(simularPulso(cena(6, 1), [1, 0]).at(-1)?.valores).toEqual([100, 0])
  expect(simularPulso(cena(8), [1, 1, 0]).at(-1)?.texto).toContain('20%')
  expect(simularPulso(cena(8), [1, 0, 1]).at(-1)?.texto).toContain('30%')
  expect(simularPulso(cena(10), [0, 1, 1]).at(-1)?.valores).toEqual([50, 100])
  expect(simularPulso(cena(10), [1, 0, 0]).at(-1)?.valores).toEqual([98, 99])
  expect(simularPulso(cena(11), [1, 0]).at(-1)?.texto).toContain('0 alertas')
})
test('O painel, o saldo físico e as três configurações aprovadas são coerentes', () => {
  const c = cena(15, 1)
  for (const [i, inicio] of [5, 6, 8].entries())
    for (const dose of [1, 2, 3]) {
      const cenarios = simularPulso(c, [i, dose - 1, 1])
      expect(cenarios.every((x) => x.nota.includes('atendidas'))).toBe(
        dose >= 2 && inicio - 2 * dose >= 2,
      )
      for (const [j, d] of [quente, umido].entries()) {
        const saldo = rega(inicio, dose, d).at(-1)!.saldo
        expect(cenarios[j]?.texto).toContain(saldo + ' L')
        expect(boletim(inicio, dose, d).resumo).toContain(saldo + ' L')
      }
      for (let bits = 0; bits < 8; bits++) {
        const dados = [1, 2, 4].map((x) => (x & bits ? 29 : 30))
        const v = rega(inicio, dose, dados)
        expect(v.every((x) => x.saldo >= 0)).toBe(true)
        expect(v.at(-1)!.saldo).toBe(inicio - dose * v.filter((x) => x.abriu).length)
        expect(exportarHorta(inicio, dose, dados)).not.toMatch(/https?:\/\//)
      }
    }
})
test('O painel leva até oito registros como texto e a proposta nasce em branco', () => {
  const html = exportarHorta(6, 2, quente, ['<teste> & 30%', ...Array(8).fill('dia')])
  expect(html).toContain('&lt;teste&gt; &amp; 30%')
  expect(html.match(/<li>/g)).toHaveLength(8)
  expect(html).toContain('id="decisao"></textarea>')
  expect(html).toContain('beforeprint')
  expect(exportarHorta(8, 2, umido)).not.toContain('id="aula"')
})
test('O teste de abertura não afirma que o arquivo foi salvo', () => {
  for (const v of [0, 1])
    expect(simularPulso(cena(2, 1), [v, 0, 0]).at(-1)?.texto).toContain('abertura')
  expect(simularPulso(cena(2, 1), [1, 0, 1]).at(-1)?.texto).toContain('salvo')
})
test('Uma falha no calor continua visível depois do dia úmido', () => {
  const t = simularPulso(cena(15, 1), [0, 1, 1])
  expect(t.at(-1)?.itens).toEqual(['Quente • reserva de 1 L', 'Úmido • reserva de 3 L'])
  expect(t.at(-1)?.nota).toContain('Dia quente')
  expect(simularPulso(cena(15, 1), [2, 2, 1]).at(-1)?.texto).toContain('viável')
  expect(simularPulso(cena(6, 1), [1, 1]).at(-1)?.texto).toContain('acima')
})
test('O obstáculo preserva a posição anterior e o gerador destaca cada comando', () => {
  const t = simularPulso(cena(5), [0, 1, 1, 0])
  expect(t.at(-1)?.caminho).toEqual([6, 3])
  expect(t.at(-1)?.robo).toBe(3)
  expect(
    simularPulso(cena(3), [1, 1])
      .slice(1)
      .map((q) => q.instrucao),
  ).toEqual([0, 1, 2, 3])
})
test('O exemplo monta o plano da cena, uma escolha por quadro, e para antes do resultado', () => {
  for (let n = 1; n <= 15; n++)
    for (const j of [0, 1]) {
      const c = cena(n, j)
      const exemplo = c.exemplo ?? []
      expect(exemplo).toHaveLength(c.grupos.length)
      const quadros = quadrosDoExemplo(c)
      expect(quadros).toHaveLength(c.grupos.length + 1)
      expect(quadros.at(-1)?.texto).toBe('Exemplo montado')
      const resultado = simularPulso(c, exemplo).at(-1)?.texto
      expect(quadros.map((q) => q.texto)).not.toContain(resultado)
    }
})

test('o painel dos canteiros conserva os alertas de cada passo e respeita o limite', () => {
  expect(simularPulso(cena(1), [1, 0, 1]).map((q) => q.alertas)).toEqual([
    ['A'],
    ['A', 'B'],
    ['A', 'B'],
  ])
  expect(simularPulso(cena(1), [1, 1, 1]).at(-1)?.alertas).toEqual(['A'])
})
