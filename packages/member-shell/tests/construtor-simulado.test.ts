import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { lerSimulado } from '../src/components/activity-library/explorador-simulado/modelo'
import {
  avisoDeEntrega,
  JOGOS_DO_CONSTRUTOR_BASICO,
  rotuloDoTreino,
  tocarTecla,
} from '../src/components/activity-library/explorador-simulado/modelo-construtor'
import {
  manifestoDoSimulado,
  PROVAS_DO_CONSTRUTOR,
  simuladoDoConstrutorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from './support/simulado-falso'

test('lerSimulado aceita escolha e número (com a unidade) e o tipo de cada questão', () => {
  const content = tentativaDoSimulado(simuladoDoConstrutorDeTeste()).view().content
  const simulado = lerSimulado(content)
  expect(simulado?.questoes.map((q) => q.tipo)).toEqual([
    'escolha',
    'numero',
    'escolha',
    'escolha',
    'numero',
    'escolha',
  ])
  expect(simulado?.questoes[1]?.unidade).toBeNull()
  expect(simulado?.questoes[4]?.unidade).toBe('cm')
  expect(simulado?.questoes[1]?.alternativas).toEqual([])
  expect(simulado?.questoes[1]?.tema).toBe('Escolher a operação e conferir')
  expect(simulado?.trechos).toEqual([
    { inicio: 0, fim: 1 },
    { inicio: 2, fim: 3 },
    { inicio: 4, fim: 5 },
  ])
})

test('as provas vigentes do Construtor abrem no player com cinco alternativas por questão', () => {
  for (const prova of PROVAS_DO_CONSTRUTOR) {
    expect(manifestoDoSimulado(prova), prova).not.toBeNull()
    const view = tentativaDoSimulado(simuladoPublicado(prova)).view()
    expect(view.content.ageBand).toBe('construtor')
    expect(view.content.interactionPolicy?.mode).toBe('assessment')
    const simulado = lerSimulado(view.content)
    expect(simulado, prova).not.toBeNull()
    expect(simulado?.trechos).toHaveLength(3)
    for (const questao of simulado?.questoes ?? []) {
      expect(questao.tipo, prova).toBe('escolha')
      expect(questao.alternativas).toHaveLength(5)
      expect(questao.figura, `${prova} · ${questao.numero}`).not.toBeNull()
    }
  }
})

test('os títulos dos jogos são os do mapa do Básico do Construtor', () => {
  const mapa = JSON.parse(
    readFileSync(
      resolve(
        import.meta.dir,
        '../../../docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/mapa-basico.json',
      ),
      'utf8',
    ),
  ) as { jogos: { numero: number; titulo: string }[] }
  expect(mapa.jogos.map((j) => j.titulo)).toEqual([...JOGOS_DO_CONSTRUTOR_BASICO])
  expect(mapa.jogos.map((j) => j.numero)).toEqual(JOGOS_DO_CONSTRUTOR_BASICO.map((_, i) => i + 1))
  expect(rotuloDoTreino(8)).toBe('Treinar: jogo 08 · O chão e a cerca')
})

test('o teclado da tela e o aviso de entrega', () => {
  expect(tocarTecla('', '0')).toBe('0')
  expect(tocarTecla('0', '7')).toBe('7')
  expect(tocarTecla('123', '4')).toBe('1234')
  expect(tocarTecla('1234', '5')).toBe('1234')
  expect(tocarTecla('123', 'apagar')).toBe('12')
  expect(tocarTecla('123', 'limpar')).toBe('')
  expect(avisoDeEntrega(3, 2)).toBe(
    'Faltam 3 questões e 2 marcadas para revisar. Quer entregar mesmo assim?',
  )
  expect(avisoDeEntrega(1, 0)).toBe('Falta 1 questão. Quer entregar mesmo assim?')
  expect(avisoDeEntrega(0, 1)).toBe(
    'Todas respondidas, com 1 marcada para revisar. Quer entregar mesmo assim?',
  )
})

// HappyDOM só no processo filho, como no Simulado do Explorador.
test('Simulado do Construtor: as telas só com toques, o número, a bandeirinha, o rabisco e a correção, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/construtor-simulado-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 40_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b3 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 45_000)
