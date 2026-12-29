import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { refresh } from './catalogo'
import { margemDeEdicao } from './faisca'
import { art, read, work } from './kit'
import { request, speech } from './mcp'
import { reconcile } from './reconciliar'

const all = refresh()
test('Missão Aurora usa o caderno integrado com os 16 laboratórios e duas partes por aula', () => {
  const clipes = all.filter((e) => e.curso === 'computacao-inventor')
  expect(clipes.length).toBe(30)
  for (let n = 1; n <= 15; n++) {
    const aula = clipes.filter((e) => e.c.aula === n)
    expect(aula.map((e) => e.c.clipe.slice(-3))).toEqual(['p01', 'p02'])
    for (const e of aula) {
      expect(e.faixa).toBe('inventor')
      expect(margemDeEdicao(e)).toBe(1.5)
      expect(existsSync(e.file)).toBe(true)
      const receita = JSON.parse(read(e.file))
      for (const peca of receita.pecas) {
        expect(existsSync(join(art, '../estudio', peca.arte + '.svg'))).toBe(true)
      }
      const laboratorios = e.c.planos.filter((p: { alvo?: string }) =>
        p.alvo?.startsWith('computador-iv-'),
      )
      expect(laboratorios.length).toBe(e === aula[0] ? 0 : n === 13 ? 2 : 1)
      for (const p of laboratorios) expect(e.texto).toContain(p.ancora)
    }
  }
})
test('Computação do Construtor mantém as duas partes e a folga para a edição', () => {
  const clipes = all.filter((e) => e.curso === 'computacao-construtor')
  expect(clipes.length).toBe(28)
  for (let n = 1; n <= 14; n++) {
    const aula = clipes.filter((e) => e.c.aula === n)
    expect(aula.map((e) => e.c.clipe.slice(-3))).toEqual(['p01', 'p02'])
    for (const e of aula) {
      expect(e.faixa).toBe('construtor')
      expect(margemDeEdicao(e)).toBe(1.5)
      expect(existsSync(e.file)).toBe(true)
    }
  }
})
test('Explorador inclui as quatro áreas e preserva três segundos entre clipes', () => {
  const cursos = {
    'computacao-explorador': 32,
    'matematica-olimpica-explorador': 79,
    'olitef-explorador-fundamentos': 42,
    'criacao-de-jogos-explorador': 51,
  }
  for (const [curso, quantidade] of Object.entries(cursos)) {
    const clipes = all.filter((e) => e.curso === curso)
    expect(clipes.length, curso).toBe(quantidade)
    for (const e of clipes) {
      expect(e.faixa).toBe('explorador')
      expect(margemDeEdicao(e)).toBe(1.5)
    }
  }
})
const clip = all.find((e) => e.id === 'computacao-faisca/computacao-faisca-a01-p01')!
test('A fila se reconstrói a partir das fontes editoriais sem depender de editores ou mídia local', () => {
  expect(all.length).toBeGreaterThanOrEqual(182)
  expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
  for (const e of all) {
    expect(e.texto.trim()).not.toBe('')
    expect(e.c.elenco).toContain(e.c.locutor)
    expect(request(e).estimate_only).toBe(true)
  }
})
test('A convidada Vivi usa ViviPro sem iniciar uma gravação', () => {
  const voice = request({ ...clip, c: { ...clip.c, locutor: 'vivi' } })
  expect(voice.voice_id).toBe('njR7TXxWdxcL9pKkglqe')
  expect(voice.estimate_only).toBe(true)
})
test('Golas e cinturas contínuas, sem faixa do casaco sobre a blusa', async () => {
  const { assets } = JSON.parse(read(join(art, 'prototipos.json'))) as {
    assets: {
      id: string
      kind: string
      wardrobe?: { style: string; shirt: string; inner: string }
    }[]
  }
  const family = assets.filter((a) => a.kind === 'family-redraw')
  expect(family).toHaveLength(12)
  const guest = assets.find((a) => a.id === 'vivi')
  if (guest?.kind !== 'guest') throw new Error('Vivi deve estar disponível como convidada')
  for (const { id, wardrobe } of [...family, guest]) {
    const svg = read(join(art, 'prototipos', `${id}.svg`))
    const shoulder = Number(svg.match(/data-shoulder-y="([\d.]+)"/)?.[1])
    const hip = Number(
      svg.match(/data-part="coxa-e" transform="translate\([\d.]+ ([\d.]+)\)"/)?.[1],
    )
    expect(hip, id).toBeGreaterThan(shoulder)
    const { data, info } = await sharp(Buffer.from(svg))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    // A faixa central atravessa o pescoço, o torso e o cós.
    const open = ['casaco-leve', 'cardigan', 'overshirt', 'jacket'].includes(wardrobe!.style)
    const outer = Buffer.from(wardrobe!.shirt.slice(1), 'hex')
    const inner = Buffer.from(wardrobe!.inner.slice(1), 'hex')
    let holes = 0,
      ribbon = 0,
      lining = 0
    for (let y = Math.floor(shoulder) - 36; y <= hip + 2; y++) {
      for (let x = 230; x < 250; x++) {
        const i = (y * info.width + x) * 4
        if (data[i + 3] !== 255) holes++
        if (!open || y < hip - 70) continue
        const color = data.subarray(i, i + 3)
        if (color.equals(outer)) ribbon++
        if (color.equals(inner)) lining++
      }
    }
    expect(holes, id).toBe(0)
    if (open) {
      expect(lining, id).toBeGreaterThan(100)
      expect(ribbon, id).toBe(0)
    }
  }
})
test('MCP não repete gravação e respeita o teto de créditos', async () => {
  const task = all.find((e) => e.id === 'matematica-olimpica-faisca/video-1-ideia')!
  const sample = { ...task, take: 'teste-' + crypto.randomUUID() }
  let estimates = 0
  const fake = async (tool: string, data: any) => {
    expect(tool).toBe('creative_generate_speech')
    expect(data.estimate_only).toBe(true)
    expect(data.generations_count).toBe(1)
    estimates++
    return { estimate: { generations_count: 1, credits: 30 } }
  }
  expect(await speech(sample, fake)).toEqual({ id: task.id, creditos: 30 })
  await expect(speech(sample, fake, 2)).rejects.toThrow(/orçamento/)
  expect(estimates).toBe(2)
  if (existsSync(join(work, clip.take + '.mp3'))) {
    await speech(clip, fake)
    expect(estimates).toBe(2)
  }
})
test('Conflito preserva a edição e nunca altera a base', () => {
  const p = { artboards: [{ production: { source: 's', overrides: [] }, cor: 'azul' }] }
  const left = structuredClone(p),
    right = structuredClone(p)
  left.artboards[0]!.cor = 'verde'
  right.artboards[0]!.cor = 'amarelo'
  expect(() => reconcile(p, left, right)).toThrow(/Conflito/)
  expect(p.artboards[0]!.cor).toBe('azul')
})
test('Palmas de perfil têm contato contínuo e simétrico sem virar no impacto', async () => {
  // Isole cada mão em transparência. No filme, a pele do pescoço pode mascarar uma fresta.
  const hands = JSON.parse(
    execFileSync(
      'python',
      [
        '-B',
        '-c',
        `
from pathlib import Path
from xml.etree import ElementTree as ET
import json,sys
ET.register_namespace('', 'http://www.w3.org/2000/svg')
hands=[]
for f in Path(sys.argv[1]).glob('*.svg'):
 if f.stem=='zappy':continue
 root=ET.parse(f).getroot()
 for side in ['e','d']:
  wrist=root.find(f'.//*[@data-part="mao-{side}"]')
  scale=float(wrist.get('transform').split('scale(')[1].split(')')[0])
  palm=wrist.find('.//*[@data-hand="palma"]')
  palm.attrib.pop('style',None)
  assert not palm.findall('.//*[@data-part]'), 'O gesto deve ter um único perfil estável'
  hands.append([f.stem,side,scale,ET.tostring(palm,encoding='unicode')])
print(json.dumps(hands))
`,
        join(art, 'prototipos'),
      ],
      { encoding: 'utf8' },
    ),
  ) as [string, string, number, string][]
  expect(hands.length).toBeGreaterThanOrEqual(24)
  const pairs = new Map<string, Map<string, Buffer>>()
  for (const [actor, side, scale, hand] of hands) {
    // Projetar cada silhueta no mesmo plano, com a posição real do punho.
    const sign = side === 'd' ? 1 : -1
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="180" viewBox="-20 -43 40 45"><g transform="translate(${(sign * 10) / scale} 0) scale(${sign} 1)">${hand}</g></svg>`
    const alpha = await sharp(Buffer.from(svg))
      .ensureAlpha()
      .extractChannel('alpha')
      .raw()
      .toBuffer()
    if (!pairs.has(actor)) pairs.set(actor, new Map())
    pairs.get(actor)!.set(side, alpha)
  }
  for (const [actor, masks] of pairs) {
    const right = masks.get('d')!,
      left = masks.get('e')!
    // As bordas se encontram no eixo. Só a espessura do traço pode atravessá-lo.
    // Comparar os perfis espelhados separadamente, sem a pele do pescoço ao fundo.
    for (let row = 0; row < 180; row++) {
      const start = row * 160
      const label = actor + ' y=' + (row / 4 - 43)
      expect(Math.min(left[start + 79]!, right[start + 80]!), label).toBeGreaterThan(240)
      expect(Math.max(left[start + 84]!, right[start + 75]!), label).toBeLessThan(20)
      const a = left.subarray(start, start + 80).findIndex((v) => v > 127)
      const b = right.subarray(start + 80, start + 160).findLastIndex((v) => v > 127)
      expect(Math.abs(a + b - 79), label).toBeLessThanOrEqual(1)
    }
  }
})

test('o módulo Em casa antecede as seis aulas próprias de Finanças na fila de gravação', () => {
  const clips = all.filter((e) => e.curso === 'educacao-financeira-realizador-responsaveis')
  expect(clips.map((e) => e.c.aula)).toEqual([
    ...Array.from({ length: 14 }, (_, i) => i + 1),
    ...Array.from({ length: 12 }, (_, i) => 15 + Math.floor(i / 2)),
  ])
  expect(clips[0]?.c.clipe).toBe('olitef-realizador-responsaveis-casa-a01')
  expect(clips[14]?.c.clipe).toBe('olitef-realizador-responsaveis-a01-p01')
})
