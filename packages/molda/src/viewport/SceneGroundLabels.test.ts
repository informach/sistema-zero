import { describe, expect, test } from 'bun:test'
import { OrthographicCamera, Vector3 } from 'three'
import { groundCasaLabels } from './SceneGroundLabels'

function camera(direction: [number, number, number], target = new Vector3(0, 0, 0), half = 6) {
  const view = new OrthographicCamera(-half, half, half, -half, 0.1, 500)
  view.position.copy(target).add(new Vector3(...direction).normalize().multiplyScalar(40))
  view.lookAt(target)
  view.updateMatrixWorld(true)
  view.updateProjectionMatrix()
  return view
}

describe('as casas nas bordas do chão', () => {
  test('números nas colunas e letras nas linhas, dentro da tela e sem se encostar', () => {
    const labels = groundCasaLabels(camera([1, 1, 1]), new Vector3(), 800, 600)
    const colunas = labels.filter((label) => label.eixo === 'coluna')
    const linhas = labels.filter((label) => label.eixo === 'linha')
    expect(colunas.length).toBeGreaterThan(3)
    expect(linhas.length).toBeGreaterThan(3)
    expect(colunas.every((label) => /^\d+$/.test(label.text))).toBe(true)
    expect(linhas.every((label) => /^[A-Z]+$/.test(label.text))).toBe(true)
    // As casas do meio da mesa (o alvo está no 0) aparecem: coluna 17 e linha Q.
    expect(colunas.some((label) => label.text === '17')).toBe(true)
    expect(linhas.some((label) => label.text === 'Q')).toBe(true)
    for (const label of labels) {
      expect(label.x >= 10 && label.x <= 790 && label.y >= 10 && label.y <= 590).toBe(true)
    }
    for (const group of [colunas, linhas])
      for (const [i, a] of group.entries())
        for (const b of group.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y) >= 18).toBe(true)
  })

  test('a borda fica do lado da câmera e acompanha a vista', () => {
    // Da frente e da direita (+x, +z), a borda dos números fica embaixo do alvo na tela.
    const frente = groundCasaLabels(camera([1, 1, 1]), new Vector3(), 800, 600)
    const yNumeros = frente.filter((label) => label.eixo === 'coluna').map((label) => label.y)
    expect(Math.min(...yNumeros)).toBeGreaterThan(300)
    // Com o alvo deslocado, as casas mostradas mudam junto (a coluna 27 só aparece lá).
    const longe = groundCasaLabels(
      camera([1, 1, 1], new Vector3(10, 0, 0)),
      new Vector3(10, 0, 0),
      800,
      600,
    )
    expect(longe.some((label) => label.eixo === 'coluna' && label.text === '27')).toBe(true)
    expect(frente.some((label) => label.eixo === 'coluna' && label.text === '27')).toBe(false)
  })

  test('sem tamanho de tela não desenha nada', () => {
    expect(groundCasaLabels(camera([1, 1, 1]), new Vector3(), 0, 0)).toEqual([])
  })
})
