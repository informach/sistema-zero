import { afterEach, beforeAll, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as Blockly from 'blockly/core'
import { assemblerEntries } from '../../blockly/assembler'
import { notifyBlockMetadataChange } from '../../blockly/authoring'
import { registerExtensionBlocks } from '../../blockly/blocks'
import { assetPickerBuiltins } from '../../blockly/fields/assetPickerBuiltins'
import { setBlockLocked } from '../../blockly/lockIcon'
import { ensureBlocklyInitialized } from '../../blockly/setup'
import { trainingGameBlocks } from '../../official-extensions/training-game/blocks'
import { AssemblerPanel } from './AssemblerPanel'

/**
 * Montador por cartões: os campos marcados ("szAssembler" no data do bloco) viram cartões; tocar
 * no cartão muda o campo do bloco, mesmo travado. Espaço headless de verdade; o Blockly entrega os
 * eventos numa tarefa depois da mudança.
 */
beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})
afterEach(() => cleanup())

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const mark = (...fields: string[]) => JSON.stringify({ szAssembler: fields })

function guidedWorkspace() {
  const workspace = new Blockly.Workspace()
  Blockly.serialization.workspaces.load(
    {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'sz_jt_scene',
            id: 'cena',
            y: 0,
            data: mark('ART'),
            movable: false,
            deletable: false,
            editable: false,
          },
          { type: 'sz_jt_title', id: 'nome', y: 100, data: mark('TEXT') },
          { type: 'sz_jt_rounds', id: 'rodadas', y: 200, data: mark('COUNT') },
          {
            type: 'sz_jt_calc',
            id: 'conta',
            y: 300,
            data: mark('OP'),
            fields: { A: 'grupos', OP: '*', B: 'itens' },
          },
          // Sem marca: não aparece.
          { type: 'sz_jt_rounds', id: 'outro', y: 400 },
        ],
      },
    },
    workspace,
  )
  return workspace
}

const field = (workspace: Blockly.Workspace, id: string, name: string) =>
  workspace.getBlockById(id)?.getFieldValue(name)

describe('montador por cartões', () => {
  it('lista os campos marcados, na ordem dos blocos, com o tipo de cartão certo', () => {
    const workspace = guidedWorkspace()
    const entries = assemblerEntries(workspace)
    expect(entries.map((entry) => [entry.blockId, entry.fieldName, entry.kind])).toEqual([
      ['cena', 'ART', 'choice'],
      ['nome', 'TEXT', 'text'],
      ['rodadas', 'COUNT', 'number'],
      ['conta', 'OP', 'choice'],
    ])
    const scene = entries[0]
    expect(scene?.title).toBe('Cenário')
    expect(scene?.options?.map((option) => option.value)).toEqual(
      assetPickerBuiltins('jt-scene').map((art) => art.value),
    )
    expect(scene?.options?.every((option) => option.thumb?.startsWith('data:image/svg+xml'))).toBe(
      true,
    )
    expect(entries[3]?.options?.map((option) => option.label)).toEqual(['×', '+', '−', '÷'])
    workspace.dispose()
  })

  it('tocar no cartão muda o campo do bloco, mesmo travado, e o cartão acompanha', async () => {
    const workspace = guidedWorkspace()
    try {
      render(<AssemblerPanel workspace={workspace} strip={false} />)
      expect(screen.getByRole('complementary', { name: 'Montador' })).toBeTruthy()
      const arts = assetPickerBuiltins('jt-scene')
      const other = arts.find((art) => art.value !== field(workspace, 'cena', 'ART'))
      if (!other) throw new Error('falta uma segunda arte pronta')
      const card = screen.getByRole('button', { name: `Cenário: ${other.label}` })
      expect(card.getAttribute('aria-pressed')).toBe('false')
      await act(async () => {
        fireEvent.click(card)
        await tick()
      })
      expect(field(workspace, 'cena', 'ART')).toBe(other.value)
      // A trava continua: o montador não destrava o bloco.
      expect(workspace.getBlockById('cena')?.isOwnEditable()).toBe(false)
      expect(
        screen
          .getByRole('button', { name: `Cenário: ${other.label}` })
          .getAttribute('aria-pressed'),
      ).toBe('true')

      // Lista: o sinal da conta.
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'OP: +' }))
        await tick()
      })
      expect(field(workspace, 'conta', 'OP')).toBe('+')

      // Número: − e +.
      const before = Number(field(workspace, 'rodadas', 'COUNT'))
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Aumentar Terminar depois de rodadas' }))
        await tick()
      })
      expect(Number(field(workspace, 'rodadas', 'COUNT'))).toBe(before + 1)
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Diminuir Terminar depois de rodadas' }))
        await tick()
      })
      expect(Number(field(workspace, 'rodadas', 'COUNT'))).toBe(before)

      // Texto: grava ao sair da caixa.
      const input = screen.getByRole('textbox', { name: 'Nome do jogo' })
      await act(async () => {
        fireEvent.change(input, { target: { value: 'Fábrica de grupos' } })
        fireEvent.blur(input)
        await tick()
      })
      expect(field(workspace, 'nome', 'TEXT')).toBe('Fábrica de grupos')

      // Mudar no bloco também muda o cartão.
      await act(async () => {
        workspace.getBlockById('conta')?.setFieldValue('-', 'OP')
        await tick()
      })
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'OP: −' }).getAttribute('aria-pressed')).toBe(
          'true',
        )
      })
    } finally {
      workspace.dispose()
    }
  })

  it('"Ouvir" fala em português quando o navegador tem voz', async () => {
    const spoken: { text: string; lang: string }[] = []
    class FakeUtterance {
      lang = ''
      rate = 1
      constructor(public text: string) {}
    }
    const win = window as unknown as Record<string, unknown>
    const previous = { synth: win.speechSynthesis, utterance: win.SpeechSynthesisUtterance }
    win.speechSynthesis = {
      cancel: () => {},
      speak: (u: FakeUtterance) => spoken.push({ text: u.text, lang: u.lang }),
    }
    win.SpeechSynthesisUtterance = FakeUtterance
    const workspace = guidedWorkspace()
    try {
      render(<AssemblerPanel workspace={workspace} strip />)
      const label = assetPickerBuiltins('jt-scene')[0]?.label ?? ''
      fireEvent.click(screen.getByRole('button', { name: `Ouvir: ${label}` }))
      expect(spoken).toEqual([{ text: label, lang: 'pt-BR' }])
    } finally {
      workspace.dispose()
      win.speechSynthesis = previous.synth
      win.SpeechSynthesisUtterance = previous.utterance
    }
  })

  it('some sem campo marcado e aparece quando a professora marca um', async () => {
    const workspace = new Blockly.Workspace()
    try {
      const block = workspace.newBlock('sz_jt_rounds')
      const { container } = render(<AssemblerPanel workspace={workspace} strip={false} />)
      expect(container.querySelector('[data-sz-assembler]') === null).toBe(true)
      await act(async () => {
        block.data = mark('COUNT')
        setBlockLocked(block, true)
        notifyBlockMetadataChange(workspace)
        await tick()
      })
      expect(container.querySelector('[data-sz-assembler]') === null).toBe(false)
    } finally {
      workspace.dispose()
    }
  })
})
