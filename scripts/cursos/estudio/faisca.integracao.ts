import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog } from './catalogo'
import { isSpark, sparkModel } from './faisca'
import { art, read } from './kit'
import { ajustarAoRitmoDaFala, inspect, prepare, recipe, zappyArt } from './receita'
import { textoDoDialogo } from './unidade'
import { nivelarVoz } from './voz'

const clips = catalog().filter(isSpark)

test('Faísca • cada lado da pipa acompanha seu número e conserva o tempo quando cabe', () => {
  const passo = (fala: string, offset: number) => ({
    em: { fala, offset },
    x: 12,
    y: 42,
    duracao: 0.3,
    arco: 0,
  })
  const passos = [passo('um', 0), passo('um', 0.4), passo('dois', 0)]
  const tempo = (t: number | string | { fala: string }) =>
    typeof t === 'object' && t.fala === 'dois' ? 1.35 : 1
  const ajustados = ajustarAoRitmoDaFala(passos, tempo, 2)
  expect(ajustados[0]!.duracao).toBeCloseTo(0.15, 3)
  expect(ajustados[1]!.em.offset + ajustados[1]!.duracao).toBeLessThan(0.35)
  expect(ajustados[2]).toEqual(passos[2]!)
  expect(passos[1]!.em.offset).toBe(0.4)
  expect(() => ajustarAoRitmoDaFala([...passos].reverse(), tempo, 2)).toThrow('ordem')
})

test('Faísca • Zappy mantém os três traços do braço esquerdo em espelho durante a fala', () => {
  const source = read(join(art, 'prototipos/zappy.svg'))
  const paths = ['29056f62', '1dec174c', '2a267142'].map((id) => {
    const piece = source.split('<g data-edi-object="node-' + id)[1]?.split('</g>')[0]
    return piece?.match(/<path [^>]+><\/path>/)?.[0]
  })
  expect(paths.every(Boolean)).toBe(true)
  const speaking = zappyArt(source)
  expect(speaking).toContain(
    '<g id="zappy-braco-direito" transform="translate(500 0) scale(-1 1)">' +
      paths.join('') +
      '</g>',
  )
  expect(source).not.toContain('data-edi-object="node-5f729476')
})

test('Faísca • nivela as vozes sem deslocar a fala nem preencher o silêncio', () => {
  const tone = (amplitude: number) => {
    const raw = Buffer.alloc(2 * 48000)
    for (let i = 4800; i < 43200; i++)
      raw.writeInt16LE(Math.round(amplitude * Math.sin((Math.PI * i) / 24)), i * 2)
    const adjusted = nivelarVoz(raw)
    expect(adjusted.length).toBe(raw.length)
    expect(adjusted.subarray(0, 9600).equals(Buffer.alloc(9600))).toBe(true)
    expect(adjusted.subarray(86400).equals(Buffer.alloc(9600))).toBe(true)
    return adjusted.readInt16LE(2 * 24012)
  }
  const quiet = tone(3200)
  const loud = tone(12000)
  expect(quiet).toBeGreaterThan(3200)
  expect(loud).toBeLessThan(12000)
  expect(Math.abs(20 * Math.log10(quiet / loud))).toBeLessThan(0.3)
  expect(() => nivelarVoz(Buffer.alloc(96000))).toThrow()
})

test('Faísca • a direção de voz do Zappy preserva as palavras da pergunta', () => {
  const fala = 'Ih, será que ficaram mais ursinhos?'
  expect(textoDoDialogo('[curious] Ih, [short pause] será que ficaram mais ursinhos?')).toBe(fala)
  expect(textoDoDialogo('[curious] Ih, será que ficaram menos ursinhos?')).not.toBe(fala)
})

test('Faísca • elenco, intervenções e alvos dos três cursos', () => {
  expect(clips).toHaveLength(54)
  for (const e of clips) {
    const model = recipe.parse(sparkModel(e))
    inspect(e, model)
    expect(model.gestos.every((g) => g.ator !== 'zappy' && g.pose !== 'falando')).toBe(true)
    expect(model.dialogos.map((d) => [d.ator, d.fala])).toEqual(
      e.c.eventos
        .filter((v: { pose: string }) => v.pose === 'falando')
        .map((v: { alvo: string; ancora: string }) => [v.alvo, v.ancora]),
    )
  }
})

test('Faísca • cada parte inclui as pausas uma vez e reserva 45 quadros em cada ponta', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ensaio-faisca-'))
  try {
    for (const e of clips) {
      const saved = existsSync(e.file)
      const spec = recipe.parse(saved ? JSON.parse(read(e.file)) : sparkModel(e))
      const plan = prepare(e, spec, dir, true)
      const v = plan.voice
      expect(v.duration).toBeCloseTo(e.c.duracaoEstimadaS + 3, 3)
      expect(v.words[0]!.start).toBeCloseTo(1.5)
      expect(v.duration - v.words.at(-1)!.end).toBeGreaterThanOrEqual(1.5)
      const pauses = JSON.parse(read(join(dir, 'pausas.json')))
      const events = e.c.eventos.filter((s: { pausaS?: number }) => s.pausaS)
      expect(pauses).toHaveLength(events.length)
      for (const s of events) {
        const t = v.at(s.ancora, s.ocorrencia, true)
        expect(
          pauses.some(
            (p: { start: number; end: number }) =>
              Math.abs(p.start - t) < 0.001 && Math.abs(p.end - t - s.pausaS) < 0.001,
          ),
        ).toBe(true)
      }
      plan.compose({
        gesture() {},
        draw(id) {
          return id
        },
        actor(id) {
          return id
        },
        key() {},
        wings() {},
        shots: [],
      })
      if (!saved) expect(plan.warnings.some((w) => w.includes('situação'))).toBe(true)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 90000)

test('Faísca • voo até a flor preserva o desafio e termina a instrução antes da espera', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 4)
  expect(partes).toHaveLength(2)
  const [inicio, fim] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  const convites = partes.flatMap((e) =>
    e.c.eventos
      .filter((v: { pausaS?: number }) => v.pausaS === 3)
      .map((v: { ancora: string }) => v.ancora),
  )
  expect(convites).toEqual([
    'Com o dedo, faça no ar o caminho que você acha que ela pode voar.',
    'Com o dedo, faça no ar um caminho até a flor.',
  ])
  expect(inicio!.pecas.filter((p) => p.mover.length).map((p) => p.id)).toEqual(['voo'])
  expect(inicio!.pecas.some((p) => p.tracarS)).toBe(false)
  expect(fim!.pecas.filter((p) => p.tracarS).map((p) => p.id)).toEqual(['praca', 'padaria'])
  expect(fim!.pecas.some((p) => p.mover.length)).toBe(false)
  expect(fim!.dialogos.map((d) => d.ator)).toEqual(['zappy'])
})

test('Faísca • o teste da abelha para na pedra e a borboleta aguarda a previsão', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 5)
  expect(partes).toHaveLength(2)
  const [inicio, fim] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  const voo = inicio!.pecas.find((p) => p.id === 'abelha')!
  expect(voo.mover[0]!.x).toBeGreaterThan(voo.x)
  expect(voo.mover.at(-1)).toMatchObject({ x: voo.x, y: voo.y })
  expect(
    inicio!.pecas.find((p) => p.id === 'telhado')!.mover.filter((m) => m.encaixarCom),
  ).toHaveLength(2)
  expect(inicio!.dialogos.map((d) => d.ator)).toEqual(['zappy'])
  expect(fim!.gestos.filter((g) => g.pose.startsWith('joinha-')).map((g) => g.pose)).toEqual([
    'joinha-cima',
    'joinha-baixo',
  ])
  expect(fim!.pecas.filter((p) => p.mover.length).map((p) => p.id)).toEqual(['nova'])
  expect(partes[1]!.c.eventos.find((v: { pausaS?: number }) => v.pausaS === 2)?.ancora).toBe(
    'onde você acha que o voo vai parar? Aponte.',
  )
})

test('Faísca • a aula 7 prepara as duas ações de cada aparelho do Faça você', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 7)
  expect(partes).toHaveLength(2)
  const [quarto, sala] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  expect(quarto!.dialogos.map((d) => d.ator)).toEqual(['debinha-crianca'])
  expect(sala!.dialogos.map((d) => d.ator)).toEqual(['zappy'])
  for (const r of [quarto!, sala!]) {
    const cliques = r.som.efeitos!.filter((s) => s.efeito === 'clique').map((s) => s.em)
    const toques = r.gestos.filter((g) => g.pose === 'pressionar')
    expect(toques.length).toBeGreaterThan(1)
    for (const g of toques) expect(cliques).toContainEqual(g.em)
  }
  const aula = JSON.parse(
    read(
      join(
        import.meta.dir,
        '../../../docs/aulas-interativas/faisca/computacao/nativo/aula-7.manifesto.json',
      ),
    ),
  )
  const [luz, vento] = aula.blocks.at(-1).content.activity.momentos
  expect(luz.interaction.solution).toMatchObject({ cena: 'luz', planos: [[0, 0]] })
  expect(vento.interaction.solution).toMatchObject({ cena: 'vento', planos: [[1, 0]] })
  const historia = partes[0]!.texto
  expect(historia).toMatch(
    /acendeu e o quarto ficou claro.*onde está o ursinho\?.*\[short pause\].*em cima da cama.*abraço nele.*outra lâmpada/s,
  )
  expect(historia).toMatch(
    /Aperte o botão no ar.*\[short pause\].*Acendeu!.*o que vai acontecer\?.*\[short pause\].*Apagou!/s,
  )
  expect(
    partes[0]!.c.eventos
      .filter((e: { pausaS?: number }) => e.pausaS)
      .map((e: { pausaS: number }) => e.pausaS),
  ).toEqual([3, 2, 3])
  const fala = partes[1]!.texto
  expect(fala).toMatch(
    /acendeu a luz.*mesmo interruptor apagou.*ventilador.*apertou o de ligar.*hélices giram.*sinal de mais.*vento ficou mais forte/s,
  )
  expect(fala).toContain(
    'Acenda e apague a luz da Debinha. Depois, ligue o ventilador do Dedé e aumente o vento.',
  )
  const contatos = sala!.gestos.filter((g) => g.ator === 'dede-crianca' && g.pose === 'pressionar')
  expect(contatos.map((g) => g.alvo)).toEqual(['ligar', 'aumentar'])
  const giro = sala!.pecas.find((p) => p.id === 'rotor')!.giro!
  expect(giro[0]!.de).toEqual(contatos[0]!.em)
  expect(giro.at(-1)!.de).toEqual(contatos[1]!.em)
  expect(giro.at(-1)!.voltasPorSegundo).toBeGreaterThan(giro[0]!.voltasPorSegundo)
  const fita = sala!.pecas.find((p) => p.id === 'fita')!
  for (const contato of contatos) expect(fita.mover.map((m) => m.em)).toContainEqual(contato.em)
})

test('Faísca • os sinais, os gestos e as condições da aula 6 continuam distintos', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 6)
  expect(partes).toHaveLength(2)
  const [rua, parque] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  expect(rua!.dialogos.map((d) => d.ator)).toEqual(['debinha-crianca'])
  expect(parque!.dialogos.map((d) => d.ator)).toEqual(['zappy'])
  const gestos = ['mao-pare', 'dedos-andando', 'bracos-abertos', 'telhado']
  expect(
    [rua!, parque!].flatMap((r) =>
      r.gestos.filter((g) => gestos.includes(g.pose)).map((g) => g.pose),
    ),
  ).toEqual(gestos)
  const contato = rua!.gestos.filter((g) => g.pose.startsWith('dar-mao-'))
  expect(contato.map((g) => g.ator)).toEqual(['helena', 'debinha-crianca'])
  expect(contato[0]!.em).toEqual(contato[1]!.em)
  expect(contato[0]!.segundos).toBe(contato[1]!.segundos)
  for (const e of partes)
    expect(
      e.c.eventos
        .filter((v: { pausaS?: number }) => v.pausaS)
        .map((v: { pausaS: number }) => v.pausaS),
    ).toEqual([2, 2, 3])
  expect(parque!.pecas.find((p) => p.id === 'cesta')!.pegada?.ator).toBe('dede-crianca')
  for (const id of ['ensolarado', 'chuvoso', 'arvore', 'casinha', 'cesta']) {
    const piece = parque!.pecas.find((p) => p.id === id)!
    expect(piece.ate).toBeUndefined()
    expect(piece.mover).toHaveLength(0)
  }
})

test('Faísca • a aula 8 reabre o desenho e troca as caixas com as marcas presas', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 8)
  expect(partes).toHaveLength(2)
  const [album, caixas] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  const aula = JSON.parse(
    read(
      join(
        import.meta.dir,
        '../../../docs/aulas-interativas/faisca/computacao/nativo/aula-8.manifesto.json',
      ),
    ),
  )
  const [cartao, selo] = aula.blocks.at(-1).content.activity.momentos
  expect(cartao.interaction.solution).toMatchObject({
    cena: 'cartao',
    planos: [
      [0, 0],
      [1, 1],
    ],
  })
  expect(selo.interaction.solution).toMatchObject({
    cena: 'selo',
    planos: [
      [0, 1],
      [1, 0],
    ],
  })
  expect(partes[0]!.texto).toMatch(
    /flor e uma abelha.*miniatura.*Aponte\. .*?short pause.*A da flor!.*abriu bem grande/s,
  )
  expect(partes[1]!.texto).toMatch(
    /escolheu uma lua.*estrela.*trocar de lugar.*Aponte para a caixa dele.*short pause.*tem a lua/s,
  )
  const flor = album!.pecas.find((p) => p.id === 'flor')!
  const abelha = album!.pecas.find((p) => p.id === 'abelha')!
  expect(flor.mover[0]!.x).toBeLessThan(abelha.mover[0]!.x)
  expect(flor.mover[0]!.proporcao).toBeLessThan(1)
  expect(flor.mover[0]!.proporcao).toEqual(abelha.mover[0]!.proporcao)
  expect(flor.mover.at(-1)!.proporcao).toBe(1)
  const piece = (id: string) => caixas!.pecas.find((p) => p.id === id)!
  expect(piece('lua').x).toBeLessThan(piece('estrela').x)
  expect(piece('lua').mover.at(-1)!.x).toBeGreaterThan(piece('estrela').mover.at(-1)!.x)
  const caminho = (id: string) => {
    const p = piece(id)
    return p.mover.slice(-3).map((m) => ({ ...m, x: m.x - p.x, y: m.y - p.y }))
  }
  for (const [base, tampa, marca] of [
    ['primeira', 'esquerda', 'lua'],
    ['segunda', 'direita', 'estrela'],
  ] as const) {
    expect(caminho(base)).toEqual(caminho(tampa))
    expect(caminho(base)).toEqual(caminho(marca))
  }
  expect(caixas!.dialogos[0]!.ator).toBe('dede-crianca')
  expect(album!.dialogos[0]!.ator).toBe('zappy')
})

test('Faísca • o desenho é do Dedé e a Debinha pede ajuda antes da pausa', () => {
  const partes = clips.filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 9)
  expect(partes).toHaveLength(2)
  const [folha, tela] = partes.map((e) => recipe.parse(JSON.parse(read(e.file))))
  const aula = JSON.parse(
    read(
      join(
        import.meta.dir,
        '../../../docs/aulas-interativas/faisca/computacao/nativo/aula-9.manifesto.json',
      ),
    ),
  )
  const [foto, aviso] = aula.blocks.at(-1).content.activity.momentos
  expect(foto.interaction.solution).toMatchObject({ cena: 'foto', planos: [[0, 1]] })
  expect(aviso.interaction.solution).toMatchObject({
    cena: 'aviso',
    planos: [
      [1, 0],
      [1, 1],
    ],
  })
  expect(partes[0]!.texto).toMatch(
    /Dedé desenhou.*antes de mostrar.*short pause.*Perguntar.*posso mostrar.*Não, eu quero guardar.*short pause.*Guardo na pasta/s,
  )
  expect(folha!.atores.map((a) => a.id)).not.toContain('debinha-crianca')
  expect(folha!.dialogos[0]!.ator).toBe('dede-crianca')
  expect(folha!.pecas.find((p) => p.id === 'folha')!.mover).toHaveLength(2)
  expect(partes[1]!.texto).toMatch(/aviso pedindo uma foto/s)
  expect(partes[1]!.texto).toMatch(
    /Não tirou foto.*Helena, você vem me ajudar.*adulto de confiança.*short pause.*olhar lá longe.*espreguiçar.*short pause/s,
  )
  expect(tela!.dialogos[0]!.ator).toBe('debinha-crianca')
  expect(tela!.pecas.map((p) => p.arte)).not.toContain('faisca-licenca-mostrar')
  expect(tela!.gestos.filter((g) => g.pose === 'maos-ao-alto').map((g) => g.ator)).toEqual([
    'helena',
    'debinha-crianca',
  ])
  for (const [i, e] of partes.entries()) {
    expect(
      e.c.eventos
        .filter((v: { pausaS?: number }) => v.pausaS)
        .map((v: { pausaS: number }) => v.pausaS),
    ).toEqual(i === 0 ? [3, 3, 4] : [4, 5])
  }
})
