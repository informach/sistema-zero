/**
 * Matemática do Arquiteto (13 e 14 anos): errar num laboratório sempre rende um recado, e a tela e o
 * servidor concordam sobre o que é certo. O servidor não manda frase quando o laboratório está
 * errado: quem fala é o `jogos.js` de cada nível, e uma conta com a medida de outro laboratório
 * derrubava a frase inteira. A criança errava e nada acontecia.
 */
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { getActivityLabEngine } from '@sistemazero/core/activity-labs/engine/registry'

const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/arquiteto/bibliotecas/matematica-olimpica',
)
const telas = resolve(import.meta.dirname, '../public/mat-construtor')
const SUJEIRA = /undefined|NaN|Infinity|null|\[object/

const TEXTO_INTERNO =
  /família|relação central|previsão|acima do esperado|abaixo do esperado|missão|justifique|refute|explique sua conclusão/i
const GENTE_DE_FORA =
  /\b(?:Ana|Beto|Bia|Caio|Davi|Dani|Duda|Eli|Eva|Lia|Léo|Max|Nina|Nilo|Pedro|Rui|Vivi)\b/u
const POSSIVEIS = [
  ...Array.from({ length: 700 }, (_, n) => String(n - 20)),
  ...['4,5', '5,4', '13/3', '4; 3', '5; 4', '7,211', '7,8102', '8,2462', '28,2743', '7,0686'],
]

type Tentativa = { id: number; respostas: string[] }

/** Os três roteiros do nível num navegador de mentira: `falas` guarda o que o Zappy diria. */
function abrir(nivel: string) {
  const roteiros = ['mapa.js', 'desenhos.js', 'jogos.js'].map((nome) =>
    readFileSync(resolve(telas, `arquiteto-${nivel}`, nome), 'utf8'),
  )
  const elemento = () => ({
    addEventListener() {},
    insertAdjacentHTML() {},
    scrollIntoView() {},
    querySelectorAll: () => [],
    querySelector: () => null,
    classList: { toggle() {}, add() {}, remove() {} },
    style: {},
    dataset: {},
    textContent: '',
  })
  const elementos = new Map<string, ReturnType<typeof elemento>>()
  const mundo = {
    innerWidth: 1366,
    structuredClone,
    requestAnimationFrame() {},
    document: {
      getElementById(id: string) {
        const achado = elementos.get(id) ?? elemento()
        elementos.set(id, achado)
        return achado
      },
      querySelector: elemento,
      querySelectorAll: () => [],
    },
    window: { addEventListener() {} },
  }
  const correr = runInNewContext(
    `${roteiros.join('\n;\n')}
    let falas = []
    const enviados = []
    draw = () => {}
    save = () => {}
    msg = (texto) => { falas.push(texto) }
    send = (mensagem) => { enviados.push(mensagem) }
    const sentar = (caso) => {
      id = caso
      D = data[caso]
      game = games.findIndex((jogo) => jogo.slice(1, 4).flat().includes(caso))
      S = structuredClone(D.lab || {})
      ans = ''
      options = D.o
      win = review = false
      ready = tip = ''
      falas = []
      return typeof revisedTool === 'function' ? revisedTool() : tool()
    }
    ;(codigo) => eval(codigo)`,
    mundo,
  ) as (codigo: string) => unknown
  const pedir = <T>(codigo: string) => JSON.parse(String(correr(`JSON.stringify(${codigo})`))) as T
  return {
    pedir,
    casos: pedir<
      { id: number; lab: Record<string, unknown> | null; o: string[]; aberta: boolean }[]
    >(
      'data.map((d, id) => { D = d; return { id, lab: d.lab ?? null, o: d.o, aberta: !!openQ() } })',
    ),
    desenho: (caso: number) => pedir<string>(`sentar(${caso})`),
    /** O recado de cada resposta recusada pelo servidor, na ordem. */
    errar: ({ id, respostas }: Tentativa) =>
      pedir<string[]>(
        `(sentar(${id}), ${JSON.stringify(respostas)}.forEach((r) => { ans = r; result({ passed: false }) }), falas.map((f) => String(f ?? '')))`,
      ),
    /** O que aparece ao lado depois do acerto. */
    explicar: (id: number, resposta: string) =>
      pedir<string>(
        `(sentar(${id}), ans = ${JSON.stringify(resposta)}, result({ passed: true, feedback: 'Certo.' }), String(S.labFeedback ?? 'undefined'))`,
      ),
    /** A montagem que vai para o servidor sem a criança tocar no quadro. */
    montagem: (id: number) => pedir<Record<string, unknown>>(`(sentar(${id}), native())`),
    /** O que sai para o servidor quando a criança aperta Conferir. */
    enviar: (id: number, resposta: string) =>
      pedir<string>(
        `(sentar(${id}), ans = ${JSON.stringify(resposta)}, get('play').inert = false, verify(), enviados.at(-1).answer)`,
      ),
  }
}

/** O laboratório de cada caso, como o servidor o lê. */
function avaliadores(nivel: string) {
  const etapas = new Map<string, { workspace: { interaction: { config: never } } }[]>()
  for (const arquivo of readdirSync(resolve(docs, 'importacao')))
    if (arquivo.startsWith(`matematica-arquiteto-${nivel}-`))
      for (const { key, content } of JSON.parse(
        readFileSync(resolve(docs, 'importacao', arquivo), 'utf8'),
      ).activities)
        etapas.set(key, content.variants[0].steps)
  const mapa = JSON.parse(readFileSync(resolve(docs, `mapa-${nivel}.json`), 'utf8')) as {
    jogos: {
      rodadas: { chave: string; etapa: number; caso: number; transferencia: boolean }[][]
    }[]
  }
  const passos = new Map(
    mapa.jogos.flatMap(({ rodadas }) => rodadas.flat()).map((passo) => [passo.caso, passo]),
  )
  return (caso: number, quadro: unknown, resposta: string) => {
    const passo = passos.get(caso)
    if (!passo) throw new Error(`Caso ${caso} fora do mapa`)
    const config = etapas.get(passo.chave)?.[passo.etapa - 1]?.workspace.interaction.config as
      | { launch: { family: never }; transfer: { launch: { family: never } } }
      | undefined
    if (!config) throw new Error(`Caso ${caso} sem etapa no manifesto`)
    const launch = passo.transferencia ? config.transfer.launch : config.launch
    return getActivityLabEngine(launch.family).assess(launch as never, quadro as never, resposta)
  }
}

for (const [nivel, total] of [
  ['basico', 24],
  ['intermediario', 82],
  ['avancado', 58],
] as const)
  describe(`Matemática do Arquiteto, ${nivel}`, () => {
    const tela = abrir(nivel)
    const avaliar = avaliadores(nivel)
    const labs = tela.casos.filter(({ lab, aberta }) => lab && !aberta)
    // Procurar a resposta certa entre centenas é a parte demorada: uma vez por laboratório.
    const achadas = new Map<number, string | undefined>()
    const certaDe = (id: number, o: string[]) => {
      if (!achadas.has(id)) {
        const quadro = tela.montagem(id)
        achadas.set(
          id,
          (o.length ? o : POSSIVEIS).find((r) => avaliar(id, quadro, r).correct),
        )
      }
      return achadas.get(id)
    }

    test('nenhum laboratório fica mudo quando a criança erra', () => {
      expect(labs).toHaveLength(total)
      for (const { id, o } of labs) {
        const respostas = o.length ? o : ['0', '1', '7', '-3', '1000000', '2,5', '1/3', 'abc']
        const recados = tela.errar({ id, respostas })
        expect([id, recados.length]).toEqual([id, respostas.length])
        for (const recado of recados) {
          expect([id, recado.trim().length > 14]).toEqual([id, true])
          expect(recado).not.toMatch(SUJEIRA)
        }
      }
    })

    test('a explicação do acerto não traz medida de outro laboratório', () => {
      let explicados = 0
      const semCerta: number[] = []
      for (const { id, o } of labs) {
        const certa = certaDe(id, o)
        if (certa === undefined) {
          semCerta.push(id)
          continue
        }
        const frase = tela.explicar(id, certa)
        expect([id, frase]).not.toEqual([id, 'undefined'])
        expect(frase).not.toMatch(SUJEIRA)
        if (frase) explicados++
      }
      expect(explicados).toBeGreaterThan(0)
      // No Avançado, os laboratórios de argumento só registram a ideia no servidor.
      if (nivel !== 'avancado') expect(semCerta).toEqual([])
    }, 20_000)

    test('nenhum texto da tela traz nome interno, jeito de prova ou personagem de fora', () => {
      const textos = tela.pedir<string[]>(
        `data.flatMap((d) => {
          D = d
          const { q, d: dicas = [], e, m, x = [], crit = [], pede = [], o = [], order = [] } = d
          return [q, ...dicas, e, m, ...x.map(([, t]) => t), ...crit, ...pede.map((p) => p.d), ...o, ...order.map((p) => p.label)]
        }).filter(Boolean).concat(bridges.flat().filter((t) => typeof t === 'string'), typeof prompts === 'undefined' ? [] : prompts)`,
      )
      expect(textos.length).toBeGreaterThan(900)
      const ruins = textos.filter((t) => TEXTO_INTERNO.test(t) || GENTE_DE_FORA.test(t))
      expect(ruins).toEqual([])
    })

    test('o segundo erro traz a conta inteira, e a mesma frase nunca vem duas vezes seguidas', () => {
      for (const { id, o } of labs) {
        const certa = certaDe(id, o)
        const engano = o.length ? (o.find((r) => r !== certa) ?? '') : '987654'
        const frases = tela.errar({ id, respostas: Array(5).fill(engano) as string[] })
        for (const [k, frase] of frases.entries())
          if (k) expect([id, k, frase]).not.toEqual([id, k, frases[k - 1]])
        // Nas frases “vale sempre?”, a conta depende do n que a criança escolheu.
        if (certa !== undefined && !(nivel === 'avancado' && id >= 81 && id <= 84))
          expect([id, frases[1]]).toEqual([id, tela.explicar(id, certa)])
      }
    }, 20_000)

    test('na pergunta aberta, só passa quem marcou cada parte', () => {
      const abertas = tela.casos.filter(({ aberta }) => aberta)
      expect(abertas.length).toBeGreaterThan(0)
      for (const { id } of abertas) {
        const falta = tela.pedir<[string, string, string]>(
          `(sentar(${id}), [reviewGap(), (S.reviewed = stepCriteria().map((_, i) => i), reviewGap()), (S.lacking = [0], reviewGap())])`,
        )
        expect([id, falta[0].startsWith('Falta marcar uma parte: ')]).toEqual([id, true])
        expect([id, falta[1]]).toEqual([id, ''])
        expect([id, falta[2].startsWith('Ainda falta uma parte: ')]).toEqual([id, true])
      }
    })
  })

test('Básico: o mesmo engano duas vezes pede o próximo passo em vez de repetir a frase', () => {
  const tela = abrir('basico')
  const [primeiro, segundo] = tela.errar({ id: 56, respostas: ['25', '25'] })
  expect(primeiro).toContain('25 é a porcentagem')
  expect(segundo).not.toBe(primeiro)
})

test('nenhum desenho mostra "undefined", "NaN" nem "null" para a pessoa', () => {
  for (const nivel of ['basico', 'intermediario', 'avancado']) {
    const tela = abrir(nivel)
    for (const id of tela.pedir<number[]>('data.map((_, id) => id)')) {
      const lido = tela.desenho(id).replace(/<[^>]+>/g, ' ')
      expect([nivel, id, SUJEIRA.exec(lido)?.[0]]).toEqual([nivel, id, undefined])
    }
  }
})

test('Básico: o calendário mostra só duas semanas e não entrega o dia pedido', () => {
  const desenho = abrir('basico').desenho(110)
  expect(desenho).toContain('45 − 0 × 7')
  expect(desenho).toContain('>13</span>')
  expect(desenho).not.toContain('>14</span>')
  expect(desenho).not.toContain('>45</span>')
})

test('Básico: a camada do bloco é o produto dos lados da base', () => {
  const desenho = abrir('basico').desenho(217)
  expect(desenho).toContain('Bloco de 6 × 4 × 2')
  expect(desenho).toContain('6 × 4 = 24 cubos')
})

test('Intermediário: 13/3 e 4,3333 valem o mesmo na equação, e 4,33 pede mais casas', () => {
  const tela = abrir('intermediario')
  const avaliar = avaliadores('intermediario')
  const lab = tela.casos[359]?.lab
  for (const certa of ['13/3', '4,3333', '4.3333', '4,33333'])
    expect([certa, avaliar(359, lab, tela.enviar(359, certa)).correct]).toEqual([certa, true])
  for (const errada of ['4,33', '4,3334', '4', '13'])
    expect([errada, avaliar(359, lab, tela.enviar(359, errada)).correct]).toEqual([errada, false])
  expect(tela.errar({ id: 359, respostas: ['4,33'] })[0]).toContain('4 casas decimais')
})

test('Intermediário: o quadro não faz a conta da pergunta, só a de outros números', () => {
  const tela = abrir('intermediario')
  const casos = tela.pedir<number[]>('data.map((_, id) => id)')
  let guardados = 0
  for (const id of casos) {
    const desenho = tela.desenho(id)
    expect([id, /Ver cálculo/.test(desenho)]).toEqual([id, false])
    if (!/Quando um dobra|Teste com outro/.test(desenho)) continue
    guardados++
    expect([id, desenho.includes('<b>?</b>')]).toEqual([id, true])
    // Nem "direta" nem "inversa" vem marcada.
    if (desenho.includes('Quando um dobra'))
      expect([id, / class="on"/.test(desenho)]).toEqual([id, false])
  }
  expect(guardados).toBeGreaterThan(55)
})

test('Intermediário: a lista de grupos não vem pronta, e a criança monta letra por letra', () => {
  const tela = abrir('intermediario')
  for (const [caso, inteira] of [
    [14, 10],
    [18, 10],
    [23, 10],
    [32, 6],
  ] as const) {
    const fichas = tela.desenho(caso).split('class="cases')[1]?.split('</div>')[0] ?? ''
    const prontas = fichas.match(/<\w+[^>]*>[A-Z]+</g)?.length ?? 0
    expect([caso, prontas > 0 && prontas < inteira]).toEqual([caso, true])
  }
  const montou = tela.pedir<string[]>(
    `(sentar(23), edit = (o) => Object.assign(S, o), addLetter('B', 'C', 2, true), addLetter('B', 'A', 2, true), S.kept.concat(falas))`,
  )
  expect(montou[0]).toBe('BC')
  expect(montou[1]).toContain('BA é o mesmo grupo que AB')
})

test('Avançado: pergunta aberta com conta só compara o texto depois do número certo', () => {
  const tela = abrir('avancado')
  const casos = tela.pedir<
    {
      id: number
      pede: { l: string; v: string; o?: string[]; e?: [string, string][] }[]
      solto?: boolean
    }[]
  >('data.flatMap(({ pede, solto }, id) => (pede ? [{ id, pede, solto }] : []))')
  expect(casos).toHaveLength(72)
  const recado = (id: number, valores: string[]) =>
    tela.pedir<string>(`(sentar(${id}), S.asked = ${JSON.stringify(valores)}, askedMistake())`)
  for (const { id, pede, solto } of casos) {
    const certos = pede.map(({ v }) => v)
    expect([id, recado(id, certos)]).toEqual([id, ''])
    if (solto) expect([id, recado(id, [...certos].reverse())]).toEqual([id, ''])
    expect(recado(id, [])).toContain(pede[0]?.o ? 'responda' : 'escreva um número')
    for (const [k, { e }] of pede.entries())
      for (const engano of ['987654', ...(e ?? []).map(([valor]) => valor)]) {
        const frase = recado(
          id,
          certos.map((v, j) => (j === k ? engano : v)),
        )
        expect([id, engano, frase.length > 12]).toEqual([id, engano, true])
        expect(frase).not.toMatch(SUJEIRA)
      }
  }
})
