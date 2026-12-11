import { describe, expect, test } from 'bun:test'
import type * as Blockly from 'blockly/core'
import { cenaDrawerCss } from '../../official-extensions/cena-viva/faisca'
import { CENA_LIT_CLASS, setCenaLitBlocks } from './faiscaEditor'

/** Um workspace de mentira: só os blocos pelo id e as classes de cada um. */
function fakeWorkspace(ids: string[]) {
  const classes = new Map(ids.map((id) => [id, new Set<string>()]))
  const workspace = {
    getBlockById: (id: string) => {
      const set = classes.get(id)
      return set
        ? {
            addClass: (name: string) => set.add(name),
            removeClass: (name: string) => set.delete(name),
          }
        : null
    },
  } as unknown as Blockly.WorkspaceSvg
  const lit = () => [...classes].filter(([, set]) => set.has(CENA_LIT_CLASS)).map(([id]) => id)
  return { workspace, lit }
}

describe('o bloco aceso do Explorador (L8)', () => {
  test('acende os blocos das linhas que rodam e apaga os que saíram', () => {
    const { workspace, lit } = fakeWorkspace(['andar', 'pular', 'cara'])
    let on = setCenaLitBlocks(workspace, [], ['andar'])
    expect(lit()).toEqual(['andar'])
    on = setCenaLitBlocks(workspace, on, ['pular', 'cara'])
    expect(lit()).toEqual(['pular', 'cara'])
    on = setCenaLitBlocks(workspace, on, [])
    expect(lit()).toEqual([])
    expect(on).toEqual([])
  })

  test('um bloco apagado no meio da partida é ignorado', () => {
    const { workspace, lit } = fakeWorkspace(['andar'])
    expect(setCenaLitBlocks(workspace, ['sumiu'], ['andar', 'outro'])).toEqual(['andar'])
    expect(lit()).toEqual(['andar'])
  })

  test('o contorno aceso só vale no escopo do Explorador (a Faísca não muda)', () => {
    const css = cenaDrawerCss()
    const rule = css.split('\n').find((line) => line.includes(CENA_LIT_CLASS)) ?? ''
    expect(rule.startsWith('[data-sz-explorador] ')).toBe(true)
    expect(css.includes(`[data-sz-faisca] .${CENA_LIT_CLASS}`)).toBe(false)
  })
})
