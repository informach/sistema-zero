import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'

// A simulação usa somente estes arquivos da missão. O diário nunca entra no ZIP.
export function prepararMissao(mapa: string) {
  const files = [
    ['rota.txt', '08/05', 'Debinha', 'Destino · cratera Verde'],
    ['mapa.svg', '11/05', 'Dedé', 'Mapa da cratera Azul'],
    ['rota.txt', '12/05', 'Debinha', 'Destino · cratera Azul'],
  ] as const
  const meta = files.slice(1).map(([nome, edicao, autoria]) => ({ nome, autoria, edicao }))
  const originais = {
    'rota.txt': strToU8(
      `Missão Órbita\n${files[2][3]}\nSair da base e seguir a linha violeta. Confirmar a chegada na bandeira.\n`,
    ),
    'mapa.svg': strToU8(mapa),
    'metadados.json': strToU8(JSON.stringify(meta, null, 2)),
  }
  const zip = zipSync(originais)
  const extraidos = unzipSync(zip)
  const ficha: typeof meta = JSON.parse(strFromU8(extraidos['metadados.json']!))
  const docs = ficha.map(({ nome, edicao, autoria }) => {
    const texto = strFromU8(extraidos[nome]!)
    return [nome, edicao, autoria, nome === 'rota.txt' ? texto.split('\n')[1] : texto]
  })
  return {
    pacote: new Blob([new Uint8Array(zip)], { type: 'application/zip' }),
    dados: {
      files,
      docs,
      raw: Object.values(originais).reduce((size, file) => size + file.byteLength, 0),
      size: zip.byteLength,
    },
  }
}
