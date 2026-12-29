import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import {
  ACABAMENTOS,
  CORES,
  desde,
  ESTADOS,
  FAIXAS,
  medidaDaFaixa,
  NO_CELULAR_DEITADO,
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

  test('a janela usa o véu das propostas mesmo quando há outra janela atrás', () => {
    expect(ACABAMENTOS['janela-veu']).toBe(ESTADOS.veu)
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

  test('as medidas de cada faixa são as do design system', async () => {
    type Tokens = { tokens: { name: string; value: string }[] }
    const ds = (await Bun.file(join(DS, 'tokens.json')).json()) as Record<string, Tokens> & {
      type: { groups: { styles: { name: string; fontSize: string }[] }[] }
    }
    const doDs = new Map<string, number>()
    for (const grupo of ['spacing', 'radius', 'toque', 'desenhos', 'relevo', 'larguras'])
      for (const { name, value } of ds[grupo]?.tokens ?? [])
        doDs.set(name, Number.parseFloat(value))
    for (const { styles } of ds.type.groups)
      for (const { name, fontSize } of styles) {
        const [faixa, ...nome] = name.split('-')
        doDs.set(`${nome.join('-')}-${faixa}`, Number.parseFloat(fontSize))
      }
    // A letra do botão mora nos estilos de texto do design system, com o nome do uso.
    const nomeLa: Partial<Record<NomeDaMedida, string>> = {
      letra: 'botao',
      letraG: 'botao-principal',
    }
    const semFicha = new Set<string>()
    const diferentes: string[] = []
    for (const nome of Object.keys(REGUA) as NomeDaMedida[]) {
      const token = nomeLa[nome] ?? nome.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)
      for (const faixa of FAIXAS) {
        const valor = doDs.get(`${token}-${faixa}`)
        if (valor === undefined) semFicha.add(nome)
        else if (valor !== medidaDaFaixa(nome, faixa))
          diferentes.push(`${nome} ${faixa}: ${medidaDaFaixa(nome, faixa)} no código, ${valor} lá`)
      }
    }
    expect(diferentes).toEqual([])
    // O liga e desliga já era igual nas sete faixas e não tem medida própria no design system.
    expect([...semFicha]).toEqual(['chaveLargura', 'chaveAltura', 'chaveFolga'])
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
    for (const nome of ['toque', 'grande', 'ouvir'] as const)
      expect(NO_CELULAR_DEITADO[nome]?.filter((px) => px < 44)).toEqual([])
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
    // No computador, no celular e nele deitado; as outras faixas vêm depois e mandam quando existem.
    expect(css.match(/:root,\s+\[data-band="faisca"\] \{/g)).toHaveLength(3)
    expect(css.indexOf(':root,')).toBeLessThan(css.indexOf('[data-band="explorador"]'))
  })
})
