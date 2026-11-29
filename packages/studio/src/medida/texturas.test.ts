import { describe, expect, test } from 'bun:test'
import { contarTexturas } from './texturas'

function textura(extra: Record<string, unknown> = {}) {
  return { isTexture: true, type: 1009, image: { width: 4, height: 2 }, ...extra }
}
function medir(objetos: unknown[], recursos: object[], extra: Record<string, unknown> = {}) {
  const props = new Map<object, Record<string, unknown>>()
  for (const t of recursos) props.set(t, { __webglTexture: {} })
  const renderer = {
    info: { memory: { textures: recursos.length } },
    properties: { get: (o: object) => props.get(o) ?? {} },
  }
  const cena = {
    traverse(f: (o: unknown) => void) {
      for (const o of objetos) f(o)
    },
    ...extra,
  }
  return { props, renderer, cena, contar: () => contarTexturas(cena, renderer) }
}

describe('censo lógico das texturas realmente alocadas', () => {
  test('uniform compilado, material, fundo, ambiente e sombras; cada handle uma vez', () => {
    const solo = textura(),
      sombra = textura(),
      fundo = textura()
    const alias = textura(),
      naoCarregada = textura()
    const material = { map: alias, uniforms: { array: { value: [solo, naoCarregada] } } }
    const m = medir(
      [
        { material },
        {
          material: [material],
          shadow: { map: { texture: sombra }, mapPass: { textures: [sombra] } },
        },
      ],
      [solo, sombra, fundo],
      { background: fundo, environment: fundo },
    )
    m.props.set(material, { uniforms: { mcnSolo: { value: solo } } })
    m.props.set(alias, m.props.get(solo) ?? {})
    expect(m.contar()).toEqual({
      bytes: 96,
      cobertura: { completa: true, contadas: 3, alocadas: 3, problemas: [] },
    })
  })

  test('tipo, faces do cubo e mipmaps completos, inclusive dimensões não quadradas', () => {
    const mip = textura({ type: 1016, generateMipmaps: true }) // (8 + 2 + 1) * 4 * 2
    const cubo = textura({
      isCubeTexture: true,
      image: Array.from({ length: 6 }, () => ({ width: 2, height: 2 })),
    })
    const m = medir([{ material: { map: mip, envMap: cubo } }], [mip, cubo])
    expect(m.contar().bytes).toBe(88 + 96)
    expect(m.contar().cobertura.completa).toBe(true)
  })

  test('recursos internos não enumerados tornam o subtotal incompleto', () => {
    const t = textura(),
      interno = textura()
    const m = medir([{ material: { map: t } }], [t, interno])
    expect(m.contar()).toMatchObject({
      bytes: 32,
      cobertura: { completa: false, contadas: 1, alocadas: 2 },
    })
  })

  test('formato, dimensões, tipo e introspecção ausentes nunca viram zero aprovado', () => {
    for (const extra of [
      { isCompressedTexture: true },
      { isData3DTexture: true },
      { type: -1 },
      { image: null },
      { image: { width: 0, height: 2 } },
      { image: { width: 2, height: 2, depth: 3 } },
      { isCubeTexture: true },
    ]) {
      const t = textura(extra),
        m = medir([{ material: { map: t } }], [t])
      expect(m.contar().cobertura.completa).toBe(false)
      expect(m.contar().cobertura.problemas.length).toBeGreaterThan(0)
    }
    expect(contarTexturas(null, null).cobertura.completa).toBe(false)
    const m = medir([], [])
    expect(contarTexturas(m.cena, { info: m.renderer.info }).cobertura.completa).toBe(false)
    expect(m.contar()).toEqual({
      bytes: 0,
      cobertura: { completa: true, contadas: 0, alocadas: 0, problemas: [] },
    })
  })
})
