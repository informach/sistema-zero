import { expect, test } from 'bun:test'
import { novoArranjo } from '@sistemazero/core/activity-games/sonora'
import { chaveSonora, criarMusica, sonsDoPerfil } from '../src/components/sonora/galeria'

test('Família usa Realizador, isolado de outras pessoas, faixas e do Kids, e fornece WAV ao Estúdio', async () => {
  const chave = chaveSonora('adult:ana', 'realizador')
  const musica = {
    ...novoArranjo('realizador'),
    id: 'abc',
    nome: 'Meu jogo',
    band: 'realizador',
    bpm: 48,
    partes: Array.from({ length: 8 }, () => ({ mel: [0, 120], bat: [], fx: [], bass: [] })),
  }
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const galeria = JSON.stringify({ lista: [musica], versoes: {} })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => (k === chave ? galeria : null) },
  })
  try {
    expect(sonsDoPerfil('ana', 'realizador')).toHaveLength(0)
    expect(sonsDoPerfil('adult:ana', 'visionario')).toHaveLength(0)
    expect(sonsDoPerfil('adult:beto', 'realizador')).toHaveLength(0)
    const itens = sonsDoPerfil('adult:ana', 'realizador')
    expect(itens.map((i) => i.role)).toEqual(['music', ...Array(6).fill('sound')])
    for (const item of itens) {
      const blob = item.audio()
      expect(blob.type).toBe('audio/wav')
      expect(blob.size).toBeLessThan(5000000)
      expect(await blob.slice(0, 4).text()).toBe('RIFF')
      expect(await blob.slice(8, 12).text()).toBe('WAVE')
      expect(new Uint8Array(await blob.slice(44).arrayBuffer()).some(Boolean)).toBe(true)
    }
  } finally {
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

import { cabeNaFaixa, documentoSonora } from '@sistemazero/core/activity-games/sonora'
import {
  copiarPista,
  criar,
  duracaoMaxima,
  emPistas,
  eventos,
  mudarDuracao,
  novoCompasso,
  onda,
  preparar,
  sample,
  segundos,
  wav,
} from '../src/components/sonora/motor'

test('sequência antiga preservada até a edição, com camadas na mesma casa e pausas', () => {
  const p = criar('faisca', 'Casa')
  p.seq.push([0, 2], [1, 3])
  const antiga = structuredClone(p)
  expect(emPistas(p).mel).toEqual([2])
  expect(p).toEqual(antiga)
  const b = preparar(p)
  b.bat.push(0)
  b.fx.push(4)
  mudarDuracao(b, 0, 2, 3)
  expect(eventos(p, 0)).toEqual([
    [0, 2],
    [1, 0],
    [2, 4],
  ])
  expect(eventos(p, 1)).toEqual([[1, 3]])
  expect(eventos(p, 2)).toEqual([])
  expect(
    documentoSonora.safeParse({ v: 1, musica: p, versoes: [{ data: 1, p: antiga }] }).success,
  ).toBe(true)
  expect(segundos({ ...p, band: 'explorador' }, b, 0, 2)).toBe(segundos(p, b, 0, 2))
  b.mel.push(3)
  expect(cabeNaFaixa(p.band, p)).toBe(false)
  b.mel.pop()
  b.bat.push(64)
  expect(cabeNaFaixa(p.band, p)).toBe(false)
  b.bat.pop()
  p.seq.push([1, 0])
  expect(cabeNaFaixa(p.band, p)).toBe(false)
})
test('a duração termina na próxima nota da mesma altura ou no fim da parte', () => {
  const p = criar('realizador', 'Duração')
  const b = p.partes[0]!
  b.mel.push(0, 9, 24)
  b.bass.push(120)
  expect(duracaoMaxima(b, 0, 0)).toBe(3)
  expect(duracaoMaxima(b, 3, 120)).toBe(1)
  mudarDuracao(b, 0, 0, 4)
  expect(cabeNaFaixa(p.band, p)).toBe(false)
  mudarDuracao(b, 0, 0, 3)
  expect(cabeNaFaixa(p.band, p)).toBe(true)
  const outra = novoCompasso()
  outra.fx.push(4)
  copiarPista(b, outra, 0)
  expect(outra.fx).toEqual([4])
  expect(outra.duracoes).toEqual([[0, 0, 3]])
  mudarDuracao(b, 0, 0, 1)
  expect(outra.duracoes).toEqual([[0, 0, 3]])
  outra.mel = []
  p.partes.push(outra)
  expect(cabeNaFaixa(p.band, p)).toBe(false)
})
test('WAVs de pistas têm o mesmo início, fim e ganho da soma, inclusive com balanço e eco', () => {
  const p = criar('visionario', 'Soma')
  const b = p.partes[0]!
  p.swing = 32
  b.mel.push(10)
  mudarDuracao(b, 0, 10, 3)
  b.fx.push(124)
  p.fx[4]!.eco = 50
  const som = new Int16Array(wav(p), 44)
  const mel = new Int16Array(wav(p, null, false, 0), 44)
  const fx = new Int16Array(wav(p, null, false, 2), 44)
  expect(mel.length).toBe(som.length)
  expect(fx.length).toBe(som.length)
  expect(mel.slice(0, 5000).some(Boolean)).toBe(false)
  expect(mel.some(Boolean) && fx.some(Boolean)).toBe(true)
  expect(som.every((x, i) => Math.abs(x - mel[i]! - fx[i]!) <= 1)).toBe(true)
  expect(onda(p)[0].length * 2).toBe(som.length)
})

import { abrirComBiblioteca, duplicarEfeito, excluirSom } from '../src/components/sonora/biblioteca'
import {
  efeito,
  emBranco,
  iniciais,
  modelo,
  nomes,
  renderizar,
} from '../src/components/sonora/efeitos'
import { abrirPiano, guardarPiano, note, somDoPiano } from '../src/components/sonora/musica'

test('A primeira edição conserva a altura, o início e a duração da grade anterior sem mudar o original', () => {
  const antes = criar('inventor', 'Minha música')
  antes.partes = [{ mel: [10], bat: [3], bass: [], fx: [], duracoes: [[0, 10, 3]] }]
  const p = abrirPiano(antes)
  if (!p.partes[0]) throw new Error('A grade convertida precisa de uma parte inicial')
  expect(p.partes[0].notes[0]).toMatchObject({
    pitch: 64,
    start: 240,
    duration: 720,
    original: false,
  })
  expect(antes.partes[0]?.piano).toBeUndefined()
  const { musica } = documentoSonora.parse({
    v: 1,
    musica: guardarPiano(p),
    versoes: [{ data: 1, p: antes }],
  })
  expect(abrirPiano(musica)).toEqual(p)
  expect(cabeNaFaixa('construtor', musica)).toBe(false)
})

for (const band of ['arquiteto', 'visionario', 'realizador'] as const)
  test(`Biblioteca de ${band} mantém o vínculo da cópia ao salvar, reabrir e usar em outra música`, () => {
    const p = abrirPiano(criar(band, 'Original'))
    p.laboratorio = [
      ...Array(iniciais).fill(null),
      { nome: 'Sinal', origem: -1, uid: 'original', dono: p.id, camadas: [emBranco()] },
    ]
    if (!p.partes[0]) throw new Error('O projeto novo precisa de uma parte inicial')
    p.partes[0].notes.push(note(2, iniciais, 0, 240))
    const duplicada = guardarPiano(duplicarEfeito(p, iniciais))
    const { musica } = documentoSonora.parse(
      JSON.parse(JSON.stringify({ v: 1, musica: duplicada, versoes: [] })),
    )
    expect(musica.laboratorio?.at(-1)?.fonteUid).toBe('original')
    expect(cabeNaFaixa('inventor', musica)).toBe(false)
    const nova = abrirComBiblioteca(abrirPiano(musica), abrirPiano(criar(band, 'Outra')))
    nova.partes[0].notes.push(note(2, iniciais + 1, 240, 240))
    const editada = excluirSom(nova, iniciais)
    expect(editada.partes[0].notes[0].pitch).toBe(iniciais)
    expect(musica.laboratorio?.[iniciais]?.nome).toBe('Sinal')
    for (const canal of [undefined, iniciais]) {
      const bytes = new Uint8Array(somDoPiano(guardarPiano(editada), canal))
      expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('RIFF')
      expect(bytes.slice(44).some(Boolean)).toBe(true)
    }
  })

test('Faísca, Explorador e Construtor mantêm as casas e os sons originais', () => {
  for (const faixa of ['faisca', 'explorador', 'construtor'] as const) {
    const nova = criarMusica(faixa, 'Casas')
    expect(nova.partes[0]?.piano).toBeUndefined()
    expect(nova.laboratorio).toBeUndefined()
    expect(cabeNaFaixa(faixa, nova)).toBe(true)
  }
})
for (const faixa of ['inventor', 'arquiteto', 'visionario', 'realizador'] as const) {
  test(`${faixa} mantém os sete modelos aprovados depois de guardar e reabrir`, () => {
    const nova = criarMusica(faixa, 'Modelos')
    const { musica } = documentoSonora.parse(
      JSON.parse(JSON.stringify({ v: 1, musica: nova, versoes: [] })),
    )
    expect(musica.laboratorio?.map((s) => s?.nome)).toEqual([...nomes])
    expect(musica.laboratorio?.[2]?.camadas[0]).toMatchObject({ duracao: 750, eco: 15, filtro: 85 })
    expect(musica.laboratorio?.[4]?.camadas[0]?.eco).toBe(28)
    for (let i = 0; i < iniciais; i++) {
      expect(efeito(musica, i)).toEqual(renderizar(modelo(i)))
      expect(efeito(musica, i).length).toBeGreaterThan(0)
    }
  })
}

test('Inventor preserva o modelo antigo na variação sem ajustes, mesmo ao reabrir', () => {
  const antiga = criar('inventor', 'Antiga')
  antiga.fx[2] = { altura: 3, dur: 125, eco: 7 }
  const original = sample(antiga, 2, 2)
  const p = abrirPiano(antiga)
  p.laboratorio = [
    ...Array(iniciais).fill(null),
    { ...modelo(2, p.fx[2]), nome: 'Laser 1', uid: 'teste', origem: 2, legado: p.fx[2] },
  ]
  const doc = { v: 1, musica: guardarPiano(p), versoes: [] }
  const { musica } = documentoSonora.parse(doc)
  expect(efeito(musica, 2)).toEqual(original)
  expect(efeito(musica, iniciais)).toEqual(original)
  expect(somDoPiano(musica, iniciais)).toEqual(somDoPiano(musica, 2))
  expect(antiga.laboratorio).toBeUndefined()
  const copia = musica.laboratorio?.[iniciais]
  if (!copia) throw Error('Faltou a variação')
  copia.origem = -1
  expect(cabeNaFaixa('realizador', musica)).toBe(false)
})
