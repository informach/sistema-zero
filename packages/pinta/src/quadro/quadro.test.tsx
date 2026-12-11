import { describe, expect, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import { createRef } from 'react'
import { QuadroDeDesenho, type QuadroDeDesenhoHandle } from './QuadroDeDesenho'
import {
  CORES_DO_QUADRO,
  type ContextoDoQuadro,
  desenharQuadro,
  estenderTraco,
  FUNDO_DO_QUADRO,
  guardarTraco,
  MAX_PONTOS_POR_TRACO,
  MAX_TRACOS_DO_QUADRO,
  pontoNoQuadro,
  type TracoDoQuadro,
} from './quadro'

// O quadro pequeno do Pinta (11/12/2026): a régua do ponteiro, os tetos e o desenho num contexto
// 2D que só anota. O happy-dom não tem `getContext`: o pixel de verdade é conferido no navegador.

function contextoQueAnota() {
  const chamadas: string[] = []
  const contexto: ContextoDoQuadro = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    fillRect: (x, y, w, h) => chamadas.push(`fillRect ${x} ${y} ${w} ${h} ${contexto.fillStyle}`),
    beginPath: () => chamadas.push('beginPath'),
    moveTo: (x, y) => chamadas.push(`moveTo ${x} ${y}`),
    lineTo: (x, y) => chamadas.push(`lineTo ${x} ${y}`),
    arc: (x, y, r) => chamadas.push(`arc ${x} ${y} ${r}`),
    fill: () => chamadas.push(`fill ${contexto.fillStyle}`),
    stroke: () => chamadas.push(`stroke ${contexto.strokeStyle} ${contexto.lineWidth}`),
  }
  return { contexto, chamadas }
}

describe('o quadro pequeno do Pinta', () => {
  test('as cores saem da paleta Arcade e nenhuma é o fundo', () => {
    expect(CORES_DO_QUADRO.map((item) => item.cor)).toEqual([
      '#000000',
      '#ff2121',
      '#ff8135',
      '#78dc52',
      '#003fad',
      '#8e2ec4',
    ])
    expect(CORES_DO_QUADRO.some((item) => item.cor === FUNDO_DO_QUADRO)).toBe(false)
  })

  test('o ponteiro vira ponto na escala do quadro, sem sair dele', () => {
    const caixa = { left: 10, top: 20, width: 320, height: 200 }
    expect(pontoNoQuadro(170, 120, caixa, 640, 400)).toEqual({ x: 320, y: 200 })
    expect(pontoNoQuadro(-50, 900, caixa, 640, 400)).toEqual({ x: 0, y: 400 })
    expect(pontoNoQuadro(5, 5, { left: 0, top: 0, width: 0, height: 0 }, 640, 400)).toEqual({
      x: 0,
      y: 0,
    })
  })

  test('o traço não repete o mesmo ponto e para no teto', () => {
    const traco: TracoDoQuadro = { cor: '#000000', espessura: 8, pontos: [{ x: 1, y: 1 }] }
    expect(estenderTraco(traco, { x: 1, y: 1 })).toBe(traco)
    expect(estenderTraco(traco, { x: 2, y: 1 }).pontos).toHaveLength(2)
    const cheio = {
      ...traco,
      pontos: Array.from({ length: MAX_PONTOS_POR_TRACO }, (_, i) => ({ x: i, y: 0 })),
    }
    expect(estenderTraco(cheio, { x: -1, y: -1 })).toBe(cheio)
  })

  test('a lista guarda o traço com ponto e para no teto', () => {
    const traco: TracoDoQuadro = { cor: '#000000', espessura: 8, pontos: [{ x: 1, y: 1 }] }
    expect(guardarTraco([], { ...traco, pontos: [] })).toEqual([])
    expect(guardarTraco([], traco)).toEqual([traco])
    const cheia = Array.from({ length: MAX_TRACOS_DO_QUADRO }, () => traco)
    expect(guardarTraco(cheia, traco)).toBe(cheia)
  })

  test('o quadro desenha o fundo branco, a bolinha de um ponto e a linha de vários', () => {
    const { contexto, chamadas } = contextoQueAnota()
    desenharQuadro(
      contexto,
      [
        { cor: '#ff2121', espessura: 8, pontos: [{ x: 5, y: 6 }] },
        {
          cor: '#003fad',
          espessura: 8,
          pontos: [
            { x: 0, y: 0 },
            { x: 10, y: 10 },
          ],
        },
      ],
      640,
      400,
    )
    expect(chamadas).toEqual([
      'fillRect 0 0 640 400 #ffffff',
      'beginPath',
      'arc 5 6 4',
      'fill #ff2121',
      'beginPath',
      'moveTo 0 0',
      'lineTo 10 10',
      'stroke #003fad 8',
    ])
  })

  test('na tela: botões de cor, apagar, desfazer e limpar; o traço avisa e o desfazer volta', () => {
    const avisos: boolean[] = []
    const handle = createRef<QuadroDeDesenhoHandle>()
    const view = render(
      <QuadroDeDesenho
        rotulo="Seu desenho"
        largura={640}
        altura={400}
        onMudar={(vazio) => avisos.push(vazio)}
        handleRef={handle}
      />,
    )
    expect(view.getAllByRole('button')).toHaveLength(CORES_DO_QUADRO.length + 3)
    const desfazer = view.getByRole('button', { name: 'Desfazer' }) as HTMLButtonElement
    expect(desfazer.disabled).toBe(true)
    const quadro = view.getByRole('img', { name: 'Seu desenho' })
    fireEvent.pointerDown(quadro, { pointerId: 1, clientX: 4, clientY: 4 })
    fireEvent.pointerMove(quadro, { pointerId: 1, clientX: 8, clientY: 8 })
    fireEvent.pointerUp(quadro, { pointerId: 1 })
    expect(desfazer.disabled).toBe(false)
    expect(avisos).toEqual([true, false])
    fireEvent.click(desfazer)
    expect(desfazer.disabled).toBe(true)
    expect(avisos).toEqual([true, false, true])
    fireEvent.click(view.getByRole('button', { name: 'Apagar' }))
    expect(view.getByRole('button', { name: 'Apagar' }).getAttribute('aria-pressed')).toBe('true')
    expect(typeof handle.current?.png).toBe('function')
  })
})
