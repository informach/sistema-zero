import { afterEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { SZIRV2 } from '#ir'
import { projectUses3DArrows, projectUsesKeyboardControls, VirtualGamepad } from './VirtualGamepad'

afterEach(() => cleanup())

describe('projectUsesKeyboardControls', () => {
  const emptyIR = (): SZIRV2 => ({
    version: 2,
    html: [],
    css: [],
    behavior: { start: [], events: [], loops: [] },
    extensions: [],
  })

  it('distingue projeto sem teclado de controle de movimento aninhado', () => {
    expect(projectUsesKeyboardControls(emptyIR())).toBe(false)

    const ir = emptyIR()
    ir.behavior.loops.push({
      type: 'g2d:updateEachFrame',
      body: [{ type: 'g2d:topDown', spriteVar: 'jogador', speed: 4 }],
    })
    expect(projectUsesKeyboardControls(ir)).toBe(true)
    expect(projectUses3DArrows(ir)).toBe(false)
  })

  it('identifica as setas da Ilha do Farol dentro do ciclo de animação', () => {
    const ir = emptyIR()
    ir.behavior.loops.push({
      type: 'g3d:animate',
      worldVar: 'ilha',
      body: [{ type: 'g3d:topDown', objVar: 'heroi', speed: { type: 'num', value: 4 } }],
    })
    expect(projectUses3DArrows(ir)).toBe(true)
    expect(projectUsesKeyboardControls(ir)).toBe(true)
  })

  it('reconhece perguntas e eventos de tecla em qualquer profundidade', () => {
    const ir = emptyIR()
    ir.behavior.events.push({
      type: 'if',
      cond: { type: 'g2d:keyDown', key: 'Space' },
      then: [],
    })
    expect(projectUsesKeyboardControls(ir)).toBe(true)
  })

  it('reconhece o movimento em primeira pessoa do Jogo 3D Avançado', () => {
    const ir = emptyIR()
    ir.behavior.loops.push({
      type: 'g3k:onUpdate',
      dtName: 'dt',
      body: [{ type: 'g3k:moveFps', charVar: 'heroi', speed: { type: 'num', value: 6 } }],
    })

    expect(projectUsesKeyboardControls(ir)).toBe(true)
  })
})

describe('VirtualGamepad', () => {
  it('na barra da aula mostra só setas e solta a tecla quando o toque é cancelado', () => {
    const actions: string[] = []
    render(
      <VirtualGamepad directionBar onInput={({ action, code }) => actions.push(action + code)} />,
    )
    const bar = within(screen.getByRole('group', { name: 'Mover o personagem' }))
    expect(bar.getAllByRole('button')).toHaveLength(4)
    const right = bar.getByRole('button', { name: 'Mover para a direita' })
    fireEvent.pointerDown(right, { pointerId: 1 })
    fireEvent.pointerCancel(right, { pointerId: 1 })
    expect(actions).toEqual(['keydownArrowRight', 'keyupArrowRight'])
  })

  it('envia keydown/keyup, expõe estado e pode ser ocultado e restaurado', () => {
    const messages: Array<{ action: 'keydown' | 'keyup'; key: string; code: string }> = []
    render(<VirtualGamepad onInput={(message) => messages.push(message)} />)

    const up = screen.getByRole('button', { name: 'Mover para cima' })
    fireEvent.pointerDown(up, { pointerId: 1 })
    expect(up.getAttribute('aria-pressed')).toBe('true')
    expect(messages).toEqual([{ action: 'keydown', key: 'ArrowUp', code: 'ArrowUp' }])

    fireEvent.pointerUp(up, { pointerId: 1 })
    expect(up.getAttribute('aria-pressed')).toBe('false')
    expect(messages.at(-1)).toEqual({ action: 'keyup', key: 'ArrowUp', code: 'ArrowUp' })

    const left = screen.getByRole('button', { name: 'Mover para a esquerda' })
    fireEvent.pointerDown(left, { pointerId: 2 })
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles na tela' }))
    expect(messages.at(-1)).toEqual({ action: 'keyup', key: 'ArrowLeft', code: 'ArrowLeft' })
    expect(screen.queryByRole('button', { name: 'Mover para a esquerda' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar controles na tela' }))
    expect(screen.getByRole('button', { name: 'Mover para a esquerda' })).not.toBeNull()
  })
})
