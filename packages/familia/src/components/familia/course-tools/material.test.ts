import { expect, test } from 'bun:test'
import { games, topicIds } from '@sistemazero/core/course-tools'
import { paintedItem, searchArt } from './definition'
import images from './drawings.json'
import {
  ages,
  levelFor,
  lexicon,
  matchingThemes,
  material,
  themes,
  titleFor,
  topicOf,
} from './material'
import backgrounds from './scenes.json'

test('Todos os interesses com arte, regra, histórias e escolhas que cabem na tela', () => {
  expect(themes.map(topicOf).sort((a, b) => a - b)).toEqual(
    topicIds.flatMap((id, i) => (id ? [i] : [])),
  )
  expect(new Set(themes.map((t) => t.scene)).size).toBe(28)
  expect(ages.map((age) => levelFor(age, 1))).toEqual([2, 3, 4, 6, 7])
  for (const [id, d] of Object.entries(lexicon)) {
    expect(id in images).toBe(true)
    expect(new Set(d.clues).size).toBe(5)
  }
  const stories = themes.flatMap((t) => t.narratives)
  for (const key of ['older', 'options', 'outcomes'] as const)
    expect(new Set(stories.map((s) => JSON.stringify(s[key]))).size).toBe(255)
  for (const t of themes) {
    expect(new Set(t.items.map((x) => lexicon[x]!.name)).size).toBe(8)
    expect(new Set(t.stepArt).size).toBe(10)
    const drawing = (id: string) => (images as Record<string, string>)[id]
    expect(new Set(t.items.map(drawing)).size).toBe(8)
    expect(new Set(t.stepArt.map(drawing)).size).toBe(10)
    expect(new Set([t.hero, t.goal, t.wall, t.confuse]).size).toBe(4)
    for (const id of t.stepArt) expect(id in images).toBe(true)
    expect(new Set(material(t, 8).rule.items)).toEqual(new Set(t.items))
    const variants = [0, 1, 2, 3].map((i) => decodeURIComponent(searchArt(t.find, i)))
    for (const variant of variants) expect(variant).toMatch(/,<svg [\s\S]+<\/svg>$/)
    expect(new Set(variants).size).toBe(4)
    for (const svg of variants) if (svg.includes('<pattern')) expect(svg).toContain('url(#print)')
    expect(['nina', 'bento', 'tito', 'bia', 'lia', 'luna', 'leo', 'beto']).toContain(t.host)
    expect(Boolean(t.obstacle)).not.toBe(Boolean(t.hazard))
    if (t.hazard) expect(t.hazard in images).toBe(true)
    expect(new Set([t.hero, t.goal, t.hazard || t.obstacle]).size).toBe(3)
    expect(drawing(t.goal)).not.toBe(drawing(t.bag))
    expect(t.scene in backgrounds).toBe(true)
    expect(new Set(t.items).size).toBe(8)
    expect(new Set([t.hero, t.goal, t.wall]).size).toBe(3)
    expect(t.hero).not.toBe(t.confuse)
    for (const id of [...t.items, t.hero, t.wall, t.goal, t.bag, t.confuse])
      expect(id in images).toBe(true)
    for (const g of games) expect(titleFor(g, t).length).toBeGreaterThan(3)
    for (const age of ages) {
      const kit = material(t, age)
      expect(new Set(kit.steps).size).toBe(10)
      expect(kit.stories).toHaveLength(3)
      expect(kit.situations).toHaveLength(5)
      for (const story of kit.stories) {
        expect(story.options.some((x) => x.includes('ajuda'))).toBe(true)
        expect(story.outcomes).toHaveLength(3)
        expect(new Set(story.art).size).toBe(3)
        for (const id of story.art) expect(id in images).toBe(true)
        for (const text of [
          story.text + ' ' + story.feeling + ' ' + story.options.join(' '),
          ...story.outcomes,
          ...kit.situations,
          ...kit.steps,
        ]) {
          expect(text.split(/\s+/).length).toBeLessThanOrEqual(35)
          expect(text).not.toMatch(/\b(errado|errou|perdeu|pais|aluno|undefined)\b|—/i)
        }
      }
    }
  }
})

test('Busca por apelidos, objetos e plurais nas fichas', () => {
  for (const [key, names] of Object.entries({
    gato: ['GATOS', 'cachorros'],
    oceano: ['peixes', 'TUBARÕES'],
    boneca: ['bonecas', 'casinha'],
    espaco: ['foguetes', 'astronauta'],
    bola: ['bola', 'gol'],
    jogar: ['videogame', 'Minecraft', 'Roblox'],
    criador: ['YouTube', 'vídeo'],
    serie: ['novela'],
    pipa: ['pipas'],
    argila: ['massinha'],
    cozinha: ['bolo'],
    maquiagem: ['maquiagem'],
  })) {
    for (const name of names) expect(matchingThemes(name).map((t) => t.key)).toContain(key)
  }
  expect(matchingThemes('zzzimpossivel')).toHaveLength(0)
  expect(matchingThemes('')).toHaveLength(85)
  expect(themes.find((t) => t.key === 'bola')).toMatchObject({ who: 'Beto', host: 'beto' })
})
test('O assunto com o nome procurado vem primeiro, e o adereço de outro assunto não passa na frente', () => {
  const first = (query: string) => matchingThemes(query)[0]?.key
  for (const [query, key] of Object.entries({
    avião: 'janelas',
    aviões: 'janelas',
    trem: 'trem',
    trens: 'trem',
    bola: 'bola',
    robô: 'robo',
    carro: 'carro',
    barco: 'oceano',
    arte: 'arte',
    dinossauro: 'dino',
    história: 'conto',
  }))
    expect([query, first(query)]).toEqual([query, key])
  const planes = matchingThemes('avião').map((t) => t.key)
  expect(planes).not.toContain('dino')
  expect(planes).not.toContain('quadra')
  expect(matchingThemes('inteligência artificial').map((t) => t.key)).toEqual(
    expect.arrayContaining(['robo', 'programar']),
  )
})
test('O que a criança chama pelo nome leva a um assunto que existe', () => {
  for (const [query, key] of Object.entries({
    Lego: 'pecas',
    princesa: 'fantasia',
    'super-herói': 'fantasia',
    superheróis: 'fantasia',
    unicórnio: 'fantasia',
    Pokémon: 'colecao',
    slime: 'argila',
    'Hot Wheels': 'carrinho',
    Barbie: 'boneca',
    'carro de corrida': 'carro',
    'boneca da Moana': 'boneca',
    xadrez: 'tabuleiro',
    sereia: 'oceano',
    trator: 'caminhao',
    cavalo: 'gato',
  }))
    expect([
      query,
      matchingThemes(query)
        .slice(0, 4)
        .map((t) => t.key),
    ]).toEqual([query, expect.arrayContaining([key])])
})
test('A cor está no desenho em todos os assuntos, inclusive nos traços sem preenchimento', () => {
  for (const id of new Set(themes.flatMap((t) => [...t.items, t.hero, t.goal]))) {
    const blue = decodeURIComponent(paintedItem(id, false)),
      orange = decodeURIComponent(paintedItem(id, true))
    expect(blue).not.toBe(orange)
    expect(blue).toMatch(/#(3389ff|afdfff|1652ae)/)
    expect(orange).toMatch(/#(ff8b24|ffd3a1|cd520b)/)
  }
})
