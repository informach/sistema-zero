export interface CensoDeTexturas {
  bytes: number
  cobertura: {
    completa: boolean
    contadas: number
    alocadas: number | null
    problemas: string[]
  }
}

/**
 * Limite lógico RGBA ao final do percurso, não VRAM física nem pico. A função viaja por
 * texto para a página: todas as ajudantes ficam dentro dela. Propriedades privadas do Three
 * são uma borda desconhecida; sem elas ou com recursos não enumerados, a cobertura é parcial.
 */
export function contarTexturas(cena: unknown, renderer: unknown): CensoDeTexturas {
  const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
  const inteiro = (v: unknown): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
  const problemas = new Set<string>()
  const candidatos = new Set<Record<string, unknown>>()
  const vistos = new Set<object>()
  const handles = new Set<unknown>()
  const info = objeto(renderer) && objeto(renderer.info) ? renderer.info : null
  const memoria = info && objeto(info.memory) ? info.memory : null
  const alocadas = memoria && inteiro(memoria.textures) ? memoria.textures : null
  const propriedades = objeto(renderer) && objeto(renderer.properties) ? renderer.properties : null
  const lerPropriedades = (v: object): Record<string, unknown> | null => {
    if (!propriedades || typeof propriedades.get !== 'function') return null
    const p: unknown = propriedades.get(v)
    return objeto(p) ? p : null
  }
  const incluir = (v: unknown): void => {
    if (!objeto(v) || vistos.has(v)) return
    vistos.add(v)
    if (v.isTexture === true) candidatos.add(v)
    else if (Array.isArray(v)) for (const item of v) incluir(item)
    else if ('value' in v) incluir(v.value)
  }
  let bytes = 0
  try {
    if (!objeto(cena) || typeof cena.traverse !== 'function') {
      problemas.add('Cena indisponível')
    } else {
      incluir(cena.background)
      incluir(cena.environment)
      cena.traverse((o: unknown) => {
        if (!objeto(o)) return
        const materiais = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of materiais) {
          if (!objeto(m)) continue
          for (const valor of Object.values(m)) incluir(valor)
          const p = lerPropriedades(m)
          for (const uniforms of [m.uniforms, p?.uniforms]) {
            if (objeto(uniforms)) for (const valor of Object.values(uniforms)) incluir(valor)
          }
        }
        if (objeto(o.shadow)) {
          for (const alvo of [o.shadow.map, o.shadow.mapPass]) {
            if (!objeto(alvo)) continue
            incluir(alvo.texture)
            incluir(alvo.textures)
            incluir(alvo.depthTexture)
          }
        }
      })
      if (!propriedades || typeof propriedades.get !== 'function')
        problemas.add('Alocações do renderer indisponíveis')
      for (const t of candidatos) {
        const handle = lerPropriedades(t)?.__webglTexture
        if (!handle || handles.has(handle)) continue
        handles.add(handle)
        if (
          t.isCompressedTexture ||
          t.isCompressedArrayTexture ||
          t.isDataArrayTexture ||
          t.isData3DTexture
        ) {
          problemas.add('Formato de textura sem estimativa')
          continue
        }
        const tamanhos = new Map([
          [1009, 1],
          [1010, 1],
          [1011, 2],
          [1012, 2],
          [1013, 4],
          [1014, 4],
          [1015, 4],
          [1016, 2],
          [1017, 2],
          [1018, 2],
          [1019, 2],
          [1020, 4],
        ])
        const componente = typeof t.type === 'number' ? tamanhos.get(t.type) : undefined
        const imagens = Array.isArray(t.image) ? t.image : [t.image]
        if (!componente || imagens.length === 0 || (t.isCubeTexture && imagens.length !== 6)) {
          problemas.add('Tipo ou faces de textura desconhecidos')
          continue
        }
        for (const imagem of imagens) {
          if (
            !objeto(imagem) ||
            !inteiro(imagem.width) ||
            imagem.width === 0 ||
            !inteiro(imagem.height) ||
            imagem.height === 0 ||
            (imagem.depth !== undefined && imagem.depth !== 1)
          ) {
            problemas.add('Dimensões de textura indisponíveis')
            continue
          }
          let largura = imagem.width,
            altura = imagem.height,
            texels = largura * altura
          const mipmaps =
            t.generateMipmaps === true || (Array.isArray(t.mipmaps) && t.mipmaps.length > 1)
          if (mipmaps)
            while (largura > 1 || altura > 1) {
              largura = Math.max(1, Math.floor(largura / 2))
              altura = Math.max(1, Math.floor(altura / 2))
              texels += largura * altura
            }
          const tamanho = texels * 4 * componente
          if (!Number.isSafeInteger(tamanho) || !Number.isSafeInteger(bytes + tamanho))
            problemas.add('Tamanho de textura fora da faixa segura')
          else bytes += tamanho
        }
      }
    }
  } catch {
    problemas.add('Falha ao ler as alocações do renderer')
  }
  if (alocadas === null || handles.size !== alocadas)
    problemas.add('Contagem incompleta em relação ao renderer')
  return {
    bytes,
    cobertura: {
      completa: problemas.size === 0,
      contadas: handles.size,
      alocadas,
      problemas: [...problemas],
    },
  }
}
