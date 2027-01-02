import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { arteDaAventura } from '../scripts/arte-da-aventura'
import clipes from '../src/aventura/apresentacao/clipes.json'
import fontesDosCenarios from '../src/aventura/cenarios/fontes.json'
import { type ManifestoDaAventura, pacotesDaIlha } from '../src/aventura/recursos/manifesto'
import { recursosDoAvatar } from '../src/aventura/recursos/vida-avatar'

test('a publicação e o playground compartilham os quatro pacotes e o mesmo Worker', async () => {
  const { arquivos, define } = await arteDaAventura()
  const m: ManifestoDaAventura = JSON.parse(define.ARQUIPELAGO_ARTE)
  const legado = await Bun.file(new URL('../src/aventura/modelos.json', import.meta.url)).json()
  const recanto = await Bun.file(
    new URL('../src/aventura/recanto/arte.json', import.meta.url),
  ).json()
  const cenarios = await Bun.file(
    new URL('../src/aventura/cenarios/arte.json', import.meta.url),
  ).json()
  const fonte = { ...legado, ...recanto, ...cenarios }
  const encontrados: Record<string, string> = {}
  expect(arquivos.size).toBe(5)
  expect(m.worker).toMatch(/^parte-[a-z0-9]+\.js$/)
  expect(arquivos.get(m.worker)?.type.split(';')[0]).toBe('text/javascript')
  expect(arquivos.get(m.worker)?.size).toBeGreaterThan(0)
  for (const p of m.pacotes) {
    const f = arquivos.get(p.arquivo)!
    expect(f.type.split(';')[0]).toBe('application/json')
    expect(f.size).toBe(p.bytes)
    expect(
      'sha256-' +
        createHash('sha256')
          .update(await f.text())
          .digest('base64'),
    ).toBe(p.integridade)
    const modelos = JSON.parse(await f.text())
    expect(Object.keys(modelos)).toEqual(p.ids)
    if (p.setor === 'substituto') {
      const glb = gunzipSync(Buffer.from(modelos.reserva, 'base64'))
      expect(glb.toString('ascii', 0, 4)).toBe('glTF')
      const cena = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
      expect(cena.animations.map((c: { name: string }) => c.name).sort()).toEqual(
        [...clipes].sort(),
      )
      expect(cena.skins.length).toBeGreaterThan(0)
    } else Object.assign(encontrados, modelos)
  }
  expect(Object.keys(encontrados).sort()).toEqual(Object.keys(fonte).sort())
  expect(m.pacotes.find((p) => p.setor === 'faisca')!.ids).toEqual(
    expect.arrayContaining(Object.keys(recanto)),
  )
  for (const [nome, { setor }] of Object.entries(fontesDosCenarios.modelos))
    expect(m.pacotes.find((p) => p.setor === setor)?.ids).toContain(`cenario_${nome}`)
  for (const id of Object.keys(fonte)) expect(encontrados[id] === fonte[id]).toBe(true)
  m.pacotes.reverse()
  for (const [i, primeiro] of (['faisca', 'bosque'] as const).entries()) {
    const ordem = pacotesDaIlha(m, i)
    expect(ordem.map((p) => p.setor)).toEqual([
      'comum',
      primeiro,
      i ? 'faisca' : 'bosque',
      'substituto',
    ])
  }
  const ciclo = structuredClone(m)
  ciclo.pacotes.find((p) => p.setor === 'comum')!.dependeDe = ['bosque']
  expect(() => pacotesDaIlha(ciclo, 0)).toThrow('Dependência inválida')
  const duplicado = structuredClone(m)
  duplicado.pacotes[1]!.ids.push(duplicado.pacotes[2]!.ids[0]!)
  expect(() => pacotesDaIlha(duplicado, 0)).toThrow('Modelo repetido')
  expect(() => pacotesDaIlha({ ...m, pacotes: m.pacotes.slice(1) }, 1)).toThrow()
}, 30000)

test('troca da reserva pelo perfil e cancelamento recolhem os recursos uma vez, inclusive os atrasados', () => {
  const controller = new AbortController()
  const ordem: string[] = []
  const reserva = recursosDoAvatar(controller.signal)
  reserva.registrar(() => ordem.push('reserva'))
  const perfil = recursosDoAvatar(controller.signal)
  perfil.registrar(() => ordem.push('perfil'))
  reserva.soltar()
  reserva.registrar(() => ordem.push('textura atrasada'))
  expect(ordem).toEqual(['reserva', 'textura atrasada'])
  controller.abort()
  perfil.soltar()
  recursosDoAvatar(controller.signal).registrar(() => ordem.push('cancelado'))
  expect(ordem).toEqual(['reserva', 'textura atrasada', 'perfil', 'cancelado'])
})

test('peças do perfil liberam geometria própria uma vez, mesmo com carga após a saída', () => {
  const sinal = new AbortController()
  const vida = recursosDoAvatar(sinal.signal)
  const descartes: string[] = []
  const geometria = { dispose: () => descartes.push('malha') }
  const atrasada = { dispose: () => descartes.push('atrasada') }
  vida.registrarExclusivo(geometria)
  vida.registrarExclusivo(geometria)
  expect(descartes).toEqual([])
  sinal.abort()
  vida.soltar()
  vida.registrarExclusivo(geometria)
  vida.registrarExclusivo(atrasada)
  vida.registrarExclusivo(atrasada)
  expect(descartes).toEqual(['malha', 'atrasada'])
})
