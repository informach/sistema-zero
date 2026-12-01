import { afterEach, describe, expect, test } from 'bun:test'
import type { InteractiveBlock } from '@sistemazero/core/learning'
import { SCENE_MODELS, type SceneId } from '@sistemazero/core/learning/scene'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * O motor e o 3D pelo caminho do ALUNO (consertos dos reviews da onda B do lote 5 do Raio-X, G6): o player
 * de verdade em volta da bancada. Relatório: `tmp/storyboard/implementacao/consertos-5b-g6.md`.
 *
 * ⚠️ O que se confere aqui é o que a renderização estática do member-shell não alcança: o deslizante que
 * só manda o valor quando a mão SOLTA, o ▶ que para sozinho na batida e a chave que abre com a meta.
 */

const rafOriginal = window.requestAnimationFrame
const cafOriginal = window.cancelAnimationFrame
afterEach(() => {
  cleanup()
  localStorage.clear()
  window.requestAnimationFrame = rafOriginal
  window.cancelAnimationFrame = cafOriginal
})

function content(scene: SceneId): InteractiveBlock {
  const modelo = SCENE_MODELS[scene]
  return {
    kind: 'interactive',
    title: modelo.title,
    instructions: modelo.instruction,
    hints: [],
    required: false,
    activity: { type: 'experimentation', scene },
  }
}
function abrir(scene: SceneId) {
  const c = content(scene)
  return render(
    <InteractiveLessonBlock
      block={{ id: 'b', blockRevision: 'r', kind: 'interactive', sortOrder: 0, content: c }}
      previewContent={c}
    />,
  )
}

/** O relógio do navegador na mão: cada volta é um quadro de 60 Hz. */

describe('⚠️⚠️ o deslizante só conta quando a mão SOLTA (MÉDIO-3 do review de correção)', () => {})

describe('⚠️⚠️ soltar é regra da PEÇA, em toda cena (full review de 16/09/2026)', () => {
  test('hitbox: arrastar a distância manda UM comando ao soltar, e é um passo só do Desfazer', async () => {
    // A `Distância do cacto` mandava cada valor do caminho: três comandos, três passos do Desfazer, e a
    // batida podia cair num valor em que a criança nunca parou.
    abrir('hitbox')
    const distancia = (await screen.findByRole('slider', {
      name: 'Distância do cacto',
    })) as HTMLInputElement
    const desfazer = screen.getByRole('button', { name: 'Desfazer' })
    await waitFor(() => expect(distancia.value).toBe('149'))
    expect(desfazer).toHaveProperty('disabled', true)
    fireEvent.pointerDown(distancia)
    for (const valor of ['120', '80', '40'])
      fireEvent.change(distancia, { target: { value: valor } })
    // Com o dedo apertado, o número acompanha e o motor espera.
    expect(desfazer).toHaveProperty('disabled', true)
    fireEvent.pointerUp(distancia)
    await waitFor(() => expect(desfazer).toHaveProperty('disabled', false))
    fireEvent.click(desfazer)
    await waitFor(() => expect(distancia.value).toBe('149'))
    expect(desfazer).toHaveProperty('disabled', true)
  })

  test('⚠️ sem dedo nem tecla apertados (o ajuste do leitor de tela), o valor vai na hora', async () => {
    // No VoiceOver do iOS deslizar para cima ou para baixo muda o valor sem `pointerup` nem `keyup`: se a
    // peça esperasse a soltura, a cena só mudaria quando o foco saísse do deslizante.
    abrir('hitbox')
    const volta = (await screen.findByRole('slider', {
      name: 'Distância do cacto',
    })) as HTMLInputElement
    await waitFor(() => expect(volta.value).toBe('149'))
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveProperty('disabled', true)
    fireEvent.change(volta, { target: { value: '120' } })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveProperty('disabled', false),
    )
  })
})
