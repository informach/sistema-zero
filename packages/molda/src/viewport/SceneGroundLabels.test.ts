import { describe, expect, test } from 'bun:test'
import { OrthographicCamera, Vector3 } from 'three'
import { groundCasaLabels, turntableCasaLabels } from './SceneGroundLabels'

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

describe('as casas da mesa presa do Explorador', () => {
  test('na diagonal: letras na borda +z e números na borda −x, presos à mesa', () => {
    const labels = turntableCasaLabels(camera([1, 1, 1], new Vector3(), 9), 5, 'mesa', 800, 600)
    const letras = labels.filter((label) => /^[A-E]$/.test(label.text))
    const numeros = labels.filter((label) => /^[1-5]$/.test(label.text))
    expect(letras.map((label) => label.text)).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(numeros.map((label) => label.text)).toEqual(['1', '2', '3', '4', '5'])
    // Da parada 0 as duas bordas ficam do lado esquerdo da mesa, a das letras embaixo.
    expect(Math.min(...letras.map((label) => label.y))).toBeGreaterThan(
      Math.min(...numeros.map((label) => label.y)),
    )
    for (const label of labels) expect(label.x < 400).toBe(true)
  })

  test('de cima: letras no alto, números à esquerda; de frente e de lado, nada', () => {
    const top = camera([0, 1, 0], new Vector3(), 9)
    top.up.set(0, 0, -1)
    top.lookAt(0, 0, 0)
    top.updateMatrixWorld(true)
    const labels = turntableCasaLabels(top, 5, 'top', 600, 600)
    const letras = labels.filter((label) => /^[A-E]$/.test(label.text))
    const numeros = labels.filter((label) => /^[1-5]$/.test(label.text))
    expect(letras).toHaveLength(5)
    expect(numeros).toHaveLength(5)
    expect(Math.max(...letras.map((label) => label.y))).toBeLessThan(300)
    expect(Math.max(...numeros.map((label) => label.x))).toBeLessThan(300)
    expect(letras.map((label) => label.x)).toEqual(
      [...letras.map((label) => label.x)].sort((a, b) => a - b),
    )
    expect(turntableCasaLabels(top, 5, 'front', 600, 600)).toEqual([])
    expect(turntableCasaLabels(top, 5, 'right', 600, 600)).toEqual([])
  })
})
