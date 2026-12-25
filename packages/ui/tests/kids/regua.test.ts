import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import {
  CORES,
  desde,
  ESTADOS,
  FAIXAS,
  medidaDaFaixa,
  type NomeDaMedida,
  passo,
  REGUA,
} from '../../src/kids/regua'
import { reguaCss } from '../../src/kids/regua-css'

const RAIZ = join(import.meta.dir, '../../../..')
const DS = join(RAIZ, 'docs/propostas/padrao-plataforma-2026-12-24/design-system/project')

describe('a régua das sete faixas', () => {
  test('o regua.css está em dia com o regua.ts (`bun run regua:gen`)', async () => {
    const noDisco = await Bun.file(join(import.meta.dir, '../../src/kids/regua.css')).text()
    expect(noDisco.replaceAll('\r\n', '\n')).toBe(reguaCss())
  })

  test('as cores com função são as do design system', async () => {
    const tokens = (await Bun.file(join(DS, 'tokens.json')).json()) as {
      color: { tokens: { name: string; value: string }[] }
    }
    const doDs = new Map(tokens.color.tokens.map((t) => [t.name, t.value.toLowerCase()]))
    const diferentes = Object.entries(CORES).flatMap(([nome, [base, degrau]]) =>
      [
        [`cor-${nome}`, base],
        [`cor-${nome}-degrau`, degrau],
      ].filter(([token, cor]) => doDs.get(token ?? '') !== cor),
    )
    expect(diferentes).toEqual([])
    expect(
      Object.entries(ESTADOS).filter(([nome, cor]) => doDs.has(nome) && doDs.get(nome) !== cor),
    ).toEqual([])
  })

  test('nenhuma medida cresce de uma faixa para a seguinte', () => {
    const sobem = Object.entries(REGUA).filter(([, m]) =>
      m.valores.some((v, i) => i > 0 && v > (m.valores[i - 1] ?? 0)),
    )
    expect(sobem.map(([nome]) => nome)).toEqual([])
  })

  test('o que se toca nunca fica abaixo de 44 px', () => {
    for (const nome of ['toque', 'grande', 'ouvir', 'parada'] as NomeDaMedida[])
      for (const faixa of FAIXAS) expect(medidaDaFaixa(nome, faixa)).toBeGreaterThanOrEqual(44)
  })

  test('"Botões maiores" aumenta o botão em todas as faixas', () => {
    const css = reguaCss()
    for (const faixa of FAIXAS) {
      const trecho = css
        .split(`[data-sz-large-controls="true"] [data-band="${faixa}"]`)[1]
        ?.split('}')[0]
      const rem = Number(/--fx-toque: ([\d.]+)rem/.exec(trecho ?? '')?.[1])
      expect(rem * 16).toBeGreaterThan(medidaDaFaixa('toque', faixa))
    }
  })

  test('o degrau da escadinha pega a faixa mais próxima que ficou para trás', () => {
    const valores = { faisca: 'a', construtor: 'b', arquiteto: 'c' }
    expect(FAIXAS.map((f) => passo(f, valores)).join('')).toBe('aabbccc')
    expect(passo('faisca', { construtor: 1 })).toBeUndefined()
    expect(FAIXAS.filter((f) => desde(f, 'inventor'))).toEqual(FAIXAS.slice(3))
  })

  test('sem faixa (a entrada), valem as medidas da Faísca', () => {
    const css = reguaCss()
    // No computador e no celular; as outras faixas vêm depois e mandam quando existem.
    expect(css.match(/:root,\s+\[data-band="faisca"\] \{/g)).toHaveLength(2)
    expect(css.indexOf(':root,')).toBeLessThan(css.indexOf('[data-band="explorador"]'))
  })
})
