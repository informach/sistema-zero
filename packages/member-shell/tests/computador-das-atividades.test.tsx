import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  type Command,
  eixos,
  FAIXAS_DO_COMPUTADOR,
  type Machine,
  reproduzir,
  type SimConfig,
  type SimSolution,
  simLogica,
} from '@sistemazero/core/activity-games/simulador'
import { Glob } from 'bun'
import { renderToStaticMarkup } from 'react-dom/server'
import { DemoInteractionFields } from '../src/components/activity-library/demo-interaction-fields'
import { faltaNoExplorador } from '../src/components/activity-library/games/explorador/falta-no-jogo'
import { ehFaiscaFinArt } from '../src/components/activity-library/games/faisca-fin-art'
import MesaVirtual from '../src/components/simulador'
import { desenhoDoComputador } from '../src/components/simulador/desenhos'
import { ultimoAvisoDaFeira } from '../src/components/simulador/editores'
import { chaveLivre, exemploLivre, naMesa, restaurar } from '../src/components/simulador/livre'
import { ambienteLivre } from '../src/components/simulador/meu-computador'
import { MissaoNaAula } from '../src/components/simulador/na-aula'
import { convitePara } from '../src/components/simulador/programas'
import { comMaisUma, pedidoDoPasso, semAUltima } from '../src/components/simulador/registro'

const raiz = resolve(import.meta.dir, '../../..')
const TELAS = resolve(import.meta.dir, '../src/components/simulador')
const PECAS = resolve(import.meta.dir, '../../ui/src/kids')

type Rodada = { onde: string; config: SimConfig; solution: SimSolution }
type Interacao = { interaction?: Omit<Rodada, 'onde'> }
type Manifesto = {
  activities?: { key: string; content: { variants: { steps: { workspace: Interacao }[] }[] } }[]
  blocks?: { key: string; content?: { activity?: { momentos?: Interacao[] } } }[]
}
/** As rodadas das bibliotecas e as missões das aulas. */
const rodadas = (): Rodada[] =>
  [...new Glob('docs/aulas-interativas/*/simuladores/**/*.json').scanSync(raiz)].flatMap(
    (arquivo) => {
      const { activities = [], blocks = [] }: Manifesto = JSON.parse(
        readFileSync(join(raiz, arquivo), 'utf8'),
      )
      const grupos: [string, Interacao[]][] = [
        ...activities.map((a): [string, Interacao[]] => [
          a.key,
          a.content.variants.flatMap((v) => v.steps.map((passo) => passo.workspace)),
        ]),
        ...blocks.map((b): [string, Interacao[]] => [
          `${arquivo}, ${b.key}`,
          b.content?.activity?.momentos ?? [],
        ]),
      ]
      return grupos.flatMap(([onde, passos]) =>
        passos.flatMap(({ interaction }, i) =>
          interaction?.config.mechanic === 'simulador'
            ? [{ ...interaction, onde: `${onde}, rodada ${i + 1}` }]
            : [],
        ),
      )
    },
  )

const mesa = (config: SimConfig, steps: Command[]) =>
  renderToStaticMarkup(
    <MesaVirtual
      config={config}
      play={{ mechanic: 'simulador', id: config.id, steps }}
      disabled={false}
      marks={new Set()}
      onPlay={() => {}}
      onSay={() => {}}
    />,
  )

test('a ilha do Explorador usa os dados do jardim, da semana e da planilha das missões publicadas', () => {
  const todas = rodadas().filter(({ onde }) => onde.startsWith('ex.lab.1.'))
  expect(todas).toHaveLength(27)
  const tela = (id: string, inicio = false) => {
    const jogo = todas.find(({ config }) => config.id === id)
    if (!jogo) throw Error(id)
    return mesa(jogo.config, inicio ? [] : (jogo.solution.example as Command[]))
  }
  expect(tela('lab-1-1-0-1', true)).not.toContain('kz-banco-do-jardim')
  expect(tela('lab-1-1-0-1')).toContain('kz-banco-do-jardim')
  expect(tela('lab-1-2-0-0')).toContain('kz-volta-do-jardim')
  expect(tela('lab-1-0-1-2')).toContain('Hoje')
  expect(tela('lab-1-2-1-1')).toContain('Dia 1')
  expect(tela('lab-1-0-2-2').match(/data-comparar=/g)).toHaveLength(2)
  expect(tela('lab-1-1-2-1')).toContain('linha da pipoca')
}, 30000)

test('cada rodada abre no começo, no meio e no fim, e o caminho certo passa na conferência', () => {
  const todas = rodadas()
  expect(todas.length).toBeGreaterThanOrEqual(100)
  for (const { onde, config, solution } of todas) {
    const { example } = solution
    for (const n of new Set([0, 1, Math.ceil(example.length / 2), example.length])) {
      const html = mesa(config, example.slice(0, n) as Command[])
      const direta =
        config.apps.length === 1 && (config.typing || typeof config.workshop === 'object')
      expect(html, `${onde}, ação ${n}`).toContain(
        direta ? `class="${config.typing ? 'kz-dig' : 'kz-ofi'}"` : 'kz-computador',
      )
      expect(html, `${onde}, ação ${n}`).not.toMatch(/NaN|undefined|\[object/)
    }
    const conferir = (steps: Command[]) =>
      simLogica.evaluate(
        config,
        solution,
        { mechanic: 'simulador', id: config.id, steps },
        {} as never,
      ).result
    expect(conferir(example as Command[]), onde).toBe('passed')
    expect(conferir([]), `${onde}, sem nenhuma ação`).toBe('not_yet')
  }
  // São centenas de rodadas, cada uma desenhada quatro vezes.
}, 60_000)

test('toda figura pedida pelas missões tem desenho', () => {
  const artes = new Set<string>()
  const juntar = (x: unknown) => {
    if (Array.isArray(x)) for (const y of x) juntar(y)
    else if (x && typeof x === 'object')
      for (const [chave, valor] of Object.entries(x)) {
        if (chave !== 'art') juntar(valor)
        else for (const nome of [valor].flat()) if (nome) artes.add(String(nome))
      }
  }
  for (const { config } of rodadas()) juntar(config)
  expect([...artes].filter((nome) => !desenhoDoComputador(nome) && !ehFaiscaFinArt(nome))).toEqual(
    [],
  )
})

test('as telas usam só as peças do design system: nenhuma classe solta, nenhuma sem visual', () => {
  const pasta = join(PECAS, 'computador')
  const entrada = readFileSync(join(pasta, 'computador.css'), 'utf8')
  const folhas = [...entrada.matchAll(/@import\s+["']([^"']+\.css)["']/g)]
  const css = [
    readFileSync(join(PECAS, 'pecas.css'), 'utf8'),
    entrada,
    ...folhas.map(([, arquivo]) => readFileSync(join(pasta, arquivo!), 'utf8')),
  ].join('\n')
  const achados: string[] = []
  for (const item of readdirSync(TELAS, { recursive: true, withFileTypes: true })) {
    if (!item.isFile()) continue
    const arquivo = item.name
    const texto = readFileSync(join(item.parentPath, arquivo), 'utf8')
    for (const [, classes = ''] of texto.matchAll(/className="([^"]*)"/g))
      for (const classe of classes.split(/\s+/)) {
        // A figura ocupa a caixa que a peça deu a ela.
        if (classe === 'size-full' && arquivo === 'figura.tsx') continue
        if (!classe.startsWith('kz-')) achados.push(`${arquivo}: ${classe} não é do design system`)
        else if (!new RegExp(`\\.${classe}(?![\\w-])`).test(css))
          achados.push(`${arquivo}: ${classe} não tem visual`)
      }
    // Cor escrita à mão só em ilustração e nas tintas do desenho.
    if (arquivo === 'desenhos.ts') continue
    for (const [linha] of texto.matchAll(/^.*style=\{.*#[0-9a-f]{3,8}.*$/gim))
      achados.push(`${arquivo}: cor à mão em ${linha.trim()}`)
  }
  expect(achados).toEqual([])
})

test('o balão pede o passo da vez, com a dica dele, e depois manda conferir', () => {
  const config = {
    ...(rodadas()[0] as Rodada).config,
    offline: undefined,
    apps: ['Ajustes' as const],
    steps: [
      {
        title: 'Desligar a internet',
        app: 'Ajustes' as const,
        say: 'Desligue a internet.',
        tip: 'Abra Ajustes e toque em Internet.',
        done: [{ key: 'net', is: 'off' }],
      },
    ],
  }
  const estado = (steps: Command[]) => reproduzir(config, steps) as Machine
  expect(pedidoDoPasso(config, estado([]))).toEqual({
    pergunta: 'Desligue a internet.',
    dica: 'Abra Ajustes e toque em Internet.',
  })
  const pronto = pedidoDoPasso(config, estado([['net', 'off']]))
  expect(pronto?.dica).toBeNull()
  expect(pronto?.pergunta).toMatch(/[Cc]onfer/)
})

test('escrever conta como uma ação só, e Desfazer tira a última', () => {
  const { config } = rodadas()[0] as Rodada
  let acoes: Command[] = []
  for (const texto of ['O', 'Oi', 'Oi!'])
    acoes = comMaisUma(config, acoes, ['rascunho:Texto', texto])
  expect(acoes).toEqual([['rascunho:Texto', 'Oi!']])
  const play = { mechanic: 'simulador' as const, id: config.id, steps: acoes }
  expect(semAUltima(play).steps).toEqual([])
})

test('Conferir antes de começar diz por onde a missão começa', () => {
  // Sem passos, quem manda é a ordem dos programas da missão.
  const config = {
    ...(rodadas()[0] as Rodada).config,
    band: 'construtor' as const,
    steps: undefined,
  }
  const comDois = { ...config, apps: ['Arquivos', 'Texto'] } as FaiscaGameConfig
  expect(faltaNoExplorador(comDois)).toBe('Falta começar. Abra Arquivos.')
  expect(faltaNoExplorador({ ...comDois, band: 'faisca' } as FaiscaGameConfig)).toBe(
    'Falta começar. Toque na Caixa.',
  )
  expect(
    faltaNoExplorador({ ...config, apps: ['Laboratório', 'Calculadora'] } as FaiscaGameConfig),
  ).toBe('Falta começar. A missão está no computador.')
})

/** A rodada com este nome, no Explorador. */
const doExplorador = (nome: string) => {
  const rodada = rodadas().find((r) => r.config.band === 'explorador' && r.config.title === nome)
  if (!rodada) throw new Error(`não achei ${nome}`)
  return rodada
}

test('o convite da mesa diz a ação e o programa, com o nome que a criança vê', () => {
  expect(convitePara('faisca', 'Arquivos', 'Guardar o desenho')).toBe(
    'Vamos guardar o desenho. Toque na Caixa.',
  )
  expect(convitePara('explorador', 'Ajustes', 'Escolher o som')).toBe(
    'Vamos escolher o som. Abra os Ajustes.',
  )
})

test('todo texto e toda tabela que a missão deixa abrir aparecem inteiros no programa', () => {
  const quem = { texto: 'Texto', tabela: 'Planilha' } as const
  let lidos = 0
  for (const { onde, config } of rodadas())
    for (const { id, name, body, kind, folder } of config.files) {
      const app = kind === 'texto' || kind === 'tabela' ? quem[kind] : undefined
      // O que está na Lixeira só abre depois de restaurado.
      if (!app || !body || folder === 'lixo' || !config.apps.includes(app)) continue
      // Com um programa só, a mesa já abre com ele na frente. A internet se liga em Ajustes.
      const solta = { ...config, apps: [app], steps: undefined, offline: undefined }
      const html = mesa(solta, [['abrir', id]]).replaceAll('&#x27;', "'")
      for (const parte of body.split(/(?<=[.!?])\s+|[~\n]/))
        expect(html, `${onde}: ${name}`).toContain(parte.replaceAll('&', '&amp;'))
      lidos++
    }
  expect(lidos).toBeGreaterThan(100)
}, 60_000)

test('no Explorador, a resposta pode ser a própria página', () => {
  const { config, solution } = doExplorador('Notícia ou anúncio?')
  const antes = mesa(config, [])
  for (const { title } of config.pages) expect(antes).toContain(title)
  expect([...antes.matchAll(/kz-pagina-para-escolher/g)]).toHaveLength(config.pages.length)
  expect(mesa(config, solution.example as Command[])).toContain('aria-pressed="true"')
})

test('a missão sem internet começa desligada e a criança consegue ligar', () => {
  const { config } = doExplorador('Com e sem internet')
  expect(config.offline).toBe(true)
  expect(reproduzir(config, [])?.values.net).toBe('off')
  expect(mesa(config, [])).toContain('Sem internet')
  expect(reproduzir(config, [['net', 'on']])?.values.net).toBe('on')
})

test('o Explorador compara sozinho: a tela não diz a variação da temperatura', () => {
  const { config, solution } = doExplorador('Quanto esquentou?')
  expect(mesa(config, solution.example as Command[])).not.toContain('Variação')
})

test('o preço até 5 aparece em moedas, e o maior, em número', () => {
  const html = mesa(doExplorador('Três lojas, uma compra').config, [])
  // Leite e queijo da Loja azul e queijo da Loja amarela custam mais de 5.
  expect([...html.matchAll(/kz-preco-do-pc/g)]).toHaveLength(3)
})

test('guardar o texto montado leva a frase no primeiro toque', () => {
  const { solution } = doExplorador('Como plantar uma flor')
  const guardar = solution.example.find(([chave]) => chave === 'salvar:pc')
  const montada = solution.example.find(([chave]) => chave === 'rascunho:Texto')
  expect(guardar?.[1].endsWith(montada?.[1] ?? '?')).toBe(true)
  // O que a tela manda não depende do rascunho desenhado antes do toque.
  const tela = readFileSync(join(TELAS, 'editores.tsx'), 'utf8')
  expect(tela).toContain("salvar('texto', nome, frase)")
})

test('a atividade abre a rodada de digitação pedida, sem trocar de missão', () => {
  const c: SimConfig = {
    mechanic: 'simulador',
    version: 1,
    id: 'digitar',
    title: 'Digitação',
    goal: 'Digite a frase.',
    help: 'Observe as teclas.',
    band: 'construtor',
    model: 'desktop',
    apps: ['Digitação'],
    files: [],
    pages: [],
    fields: [],
    labels: [],
    data: [],
    typing: { level: 3, round: 2 },
  }
  const tela = mesa(c, [])
  expect(tela).not.toContain('kz-computador')
  expect(tela).toContain('class="kz-dig"')
  expect(tela).not.toContain('aria-label="Fechar"')
  expect(tela).toContain('aria-label="A alface está viçosa."')
  expect(tela).not.toContain('Missões')
  // O balão, a Dica e o Conferir são os da tela em volta. Aqui ficam só a frase e o teclado.
  expect(tela).not.toMatch(/Voltar|Concluir rodada|Rodada completa|Pausar|Conferir/)
  const tarefa = mesa(
    {
      ...c,
      title: 'Hora da venda',
      steps: [
        {
          title: 'Hora e h juntos',
          app: 'Digitação',
          say: c.goal,
          tip: c.help,
          done: [{ key: 'digitou' }],
        },
      ],
      typing: { level: 3, round: 2, phrase: 'Às 10h, 4 caixas.' },
    },
    [],
  )
  expect(tarefa).toContain('aria-label="Às 10h, 4 caixas."')
  expect(tarefa).not.toContain('A alface está viçosa.')
  // Reaberta depois de pronta: a frase inteira certa e o teclado parado continuam na tela.
  const retomada = mesa(c, [['digitar', 'A alface está viçosa.']])
  expect(retomada).toContain('data-fim="true"')
  expect(retomada).toContain('aria-label="A alface está viçosa."')
  expect(retomada).not.toContain('data-da-vez')
  expect(mesa({ ...c, typing: undefined }, [])).toContain('Missões')
})

test('as combinações dos controles do Inventor produzem medidas e desenhos finitos', async () => {
  const { FiguraOficina } = await import('../src/components/simulador/figuras-oficina')
  const { observar } = await import('../src/components/simulador/observacoes')
  const tipos = new Set(rodadas().map((r) => r.config.workshop))
  let total = 0
  for (const tipo of tipos) {
    if (typeof tipo !== 'string') continue
    const todos = eixos(tipo).reduce<number[][]>(
      (lista, [, valores]) =>
        lista.flatMap((atual) => Object.keys(valores).map((v) => [...atual, Number(v)])),
      [[]],
    )
    for (const valores of todos) {
      const resultado = observar(tipo, valores)
      const svg = renderToStaticMarkup(<FiguraOficina tipo={tipo} valores={valores} />)
      expect(resultado.length).toBeGreaterThan(0)
      expect(resultado + svg, `${tipo} ${valores.join(',')}`).not.toMatch(
        /NaN|Infinity|undefined|\[object/,
      )
      total++
    }
  }
  expect(total).toBeGreaterThan(1000)
})

test('a Oficina abre sem mesa, menu ou controles de janela. No computador mantém o X', () => {
  for (const band of FAIXAS_DO_COMPUTADOR) {
    const c: SimConfig = {
      ...ambienteLivre(band).config,
      apps: ['Oficina de Ideias'],
      panel: undefined,
      workshop: { round: 1 },
    }
    const tela = mesa(c, [])
    expect(tela).toContain('class="kz-ofi"')
    for (const fora of ['kz-computador', '<dialog', 'aria-label="Fechar"', 'Voltar', 'Conferir'])
      expect(tela).not.toContain(fora)
    for (const app of ['Oficina de Ideias', 'Digitação'] as const) {
      const livre = mesa({ ...c, apps: [app], workshop: undefined }, [])
      expect(livre).toContain('kz-computador')
      expect(livre).toContain('aria-label="Fechar"')
    }
  }
})
test('o Meu Computador usa os programas da faixa e exemplos próprios para os painéis', () => {
  for (const band of FAIXAS_DO_COMPUTADOR) {
    const { config: c, paineis } = ambienteLivre(band)
    expect(c.band).toBe(band)
    expect(c.apps).toContain('Digitação')
    expect(c.apps).toContain('Oficina de Ideias')
    for (const app of naMesa[band]) expect(c.apps).toContain(app)
    // As duas práticas são ícones da mesa em todas as faixas, sem passar por Programas.
    expect(naMesa[band].slice(-2)).toEqual(['Digitação', 'Oficina de Ideias'])
    expect(c.apps.includes('Texto')).toBe(band !== 'faisca')
    expect(c.apps.includes('Calculadora')).toBe(!['faisca', 'explorador'].includes(band))
    for (const app of c.apps) {
      const painel = exemploLivre(c, app, paineis)
      if (['Banco', 'Mercado', 'Investimentos', 'Laboratório', 'Jornal'].includes(app))
        expect(painel?.panel).toBeDefined()
      if (painel) expect(mesa(painel, [])).toContain('kz-programa')
    }
  }
  const faisca = ambienteLivre('faisca')
  expect(exemploLivre(faisca.config, 'Slides', faisca.paineis)?.panel?.tipo).toBe('historia')
  expect(ambienteLivre('explorador').config.write?.blocks).toBeDefined()
  expect(ambienteLivre('visionario').config.files.some((f) => f.versions)).toBe(true)
})
test('o arquivo salvo pode ser reaberto, com registro por perfil e faixa', () => {
  const c = ambienteLivre('construtor').config
  const passos = [
    ...Array.from({ length: 242 }, () => ['rascunho:Texto', 'Plano']),
    ['salvar:pc', 'texto|Minha ideia|Plano'],
  ]
  const play = restaurar(c, JSON.stringify(passos))
  const salvo = reproduzir(c, play.steps)?.files.find((f) => f.name === 'Minha ideia')
  expect(salvo?.body).toBe('Plano')
  expect(reproduzir(c, [...play.steps, ['abrir', salvo!.id]])?.values['rascunho:Texto']).toBe(
    'Plano',
  )
  expect(chaveLivre('a', 'construtor')).not.toBe(chaveLivre('b', 'construtor'))
  expect(chaveLivre('a', 'construtor')).not.toBe(chaveLivre('a', 'faisca'))
  expect(() => restaurar(c, '[["oficina","sim"]]')).toThrow()
})

test('o Family mostra as duas práticas da faixa na primeira renderização, sem aguardar outros jogos', () => {
  for (const band of FAIXAS_DO_COMPUTADOR) {
    for (const app of ['Oficina de Ideias', 'Digitação'] as const) {
      const config: SimConfig = {
        ...ambienteLivre(band).config,
        title: app,
        apps: [app],
        panel: undefined,
        ...(app === 'Digitação' ? { typing: { level: 1, round: 1 } } : { workshop: { round: 1 } }),
      }
      const tela = renderToStaticMarkup(
        <DemoInteractionFields
          id="demo-pratica"
          interaction={{ kind: 'faisca_game', version: 1, config, prompt: 'Pratique.', hints: [] }}
          disabled={false}
          onChange={() => {}}
        />,
      )
      expect(tela).toContain(app === 'Digitação' ? 'class="kz-dig"' : 'class="kz-ofi"')
      expect(tela).toContain(`data-faixa="${band}"`)
      expect(tela).not.toContain('Abrindo a atividade')
      expect(tela).not.toContain('kz-computador')
    }
  }
})

test('na aula, as práticas ficam no cartão, sem mesa nem diálogo de tela cheia', () => {
  for (const band of FAIXAS_DO_COMPUTADOR) {
    for (const app of ['Oficina de Ideias', 'Digitação'] as const) {
      const config: SimConfig = {
        ...ambienteLivre(band).config,
        title: app,
        apps: [app],
        panel: undefined,
        ...(app === 'Digitação' ? { typing: { level: 1, round: 1 } } : { workshop: { round: 1 } }),
      }
      const tela = renderToStaticMarkup(
        <MissaoNaAula
          faixa={band}
          programa={app}
          fala={{ pose: 'thinking', children: 'Faça você.', ouvir: ['Faça você.'] }}
          comandos={null}
          acao={null}
        >
          <MesaVirtual
            config={config}
            play={{ mechanic: 'simulador', id: config.id, steps: [] }}
            disabled={false}
            marks={new Set()}
            onPlay={() => {}}
            onSay={() => {}}
          />
        </MissaoNaAula>,
      )
      expect(tela).not.toContain('Meu Computador')
      expect(tela).toContain('Expandir')
      expect(tela).toContain(app === 'Digitação' ? 'class="kz-dig"' : 'class="kz-ofi"')
      expect(tela).not.toContain('kz-computador')
      expect(tela).toContain(app)
      expect(tela).not.toContain('data-ampliado="true"')
      expect(tela).not.toContain('aria-label="Fechar"')
    }
  }
})

test('a feira retoma a última versão local do texto sem mudar a ordem dos arquivos', () => {
  const base = { name: 'Aviso', kind: 'texto' as const, folder: 'pc', origin: 'feira' }
  const arquivos: Machine['files'] = [
    { ...base, id: 'primeiro', body: 'Rascunho' },
    { ...base, id: 'segundo', body: 'Feira das 9 às 16 horas' },
    { ...base, id: 'antigo', body: 'Exemplo anterior' },
    { ...base, id: 'outro', folder: 'lixo', body: 'Descartado' },
    { ...base, id: 'foto', kind: 'imagem', body: 'Mapa' },
  ]
  const antes = structuredClone(arquivos)
  expect(ultimoAvisoDaFeira(arquivos)).toBe('Feira das 9 às 16 horas')
  expect(arquivos).toEqual(antes)
  expect(ultimoAvisoDaFeira(arquivos.slice(2))).toBeUndefined()
  expect(ultimoAvisoDaFeira([])).toBeUndefined()
})
