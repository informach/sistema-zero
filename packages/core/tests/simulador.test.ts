// O computador das atividades: o que cada programa faz, os passos da missão e a conferência.
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type Command,
  confere,
  executar,
  FAIXAS_DO_COMPUTADOR,
  fatos,
  iniciar,
  linhasDoCarrinho,
  marcaDe,
  painelDoTipo,
  passosDaMissao,
  reproduzir,
  type SimConfig,
  type SimSolution,
  simConfig,
  simLogica,
  simSolution,
  totalDoCarrinho,
  treinos,
  valorNoPeriodo,
} from '../src/activity-games/explorador/simulador'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import {
  ActivityInteractionDefinitionSchema,
  ActivityInteractionMarksSchema,
} from '../src/activity-interactions/schemas'

const base = {
  mechanic: 'simulador',
  version: 1,
  id: 'teste',
  band: 'construtor',
  title: 'Teste',
  goal: 'Faça a missão.',
  help: 'Olhe a tela.',
  apps: ['Arquivos', 'Lixeira', 'Ajustes', 'Mensagens', 'Texto'],
  files: [
    { id: 'fotos', name: 'Fotos', kind: 'pasta', folder: 'pc', body: '' },
    { id: 'mapa', name: 'Mapa', kind: 'texto', folder: 'nuvem', body: 'O caminho' },
    { id: 'velho', name: 'Mapa', kind: 'texto', folder: 'pc', body: 'O caminho antigo' },
  ],
  pages: [],
  fields: [],
  model: 'desktop',
  data: [],
  labels: [],
} as const
const config = (mais: object = {}) => simConfig.parse({ ...base, ...mais }) as SimConfig
const fim = (c: SimConfig, ...passos: Command[]) => {
  const s = iniciar(c)
  const recusas = passos.map((p) => executar(c, s, p))
  return { s, v: fatos(c, s), recusas }
}
const solucao = (rules: SimSolution['rules'], example: Command[]) =>
  simSolution.parse({
    mechanic: 'simulador',
    id: 'teste',
    rules,
    example,
    explanation: 'Isso mesmo.',
  }) as SimSolution
const conferir = (c: SimConfig, s: SimSolution, steps: Command[]) =>
  simLogica.evaluate(c, s, { mechanic: 'simulador', id: c.id, steps }, {} as never)

describe('arquivos', () => {
  test('a cópia guarda de que arquivo veio, e o original fica no lugar', () => {
    const { s, v, recusas } = fim(config(), ['copiar', 'mapa'], ['colar', 'fotos'])
    expect(recusas).toEqual(['', ''])
    expect(v['em:mapa:fotos']).toBe('sim')
    expect(v['em:mapa:nuvem']).toBe('sim')
    expect(v['copiou:mapa']).toBe('sim')
    expect(s.files.find((f) => f.id === v.chegou)?.folder).toBe('fotos')
  })
  test('um nome repetido não apaga ninguém: a cópia ganha número, ou troca se a criança pedir', () => {
    const c = config()
    const junto = fim(c, ['copiar', 'mapa'], ['colar', 'pc'])
    expect(junto.s.files.filter((f) => f.folder === 'pc').map((f) => f.name)).toEqual([
      'Fotos',
      'Mapa',
      'Mapa (2)',
    ])
    const trocado = fim(c, ['copiar', 'mapa'], ['trocar', 'pc'])
    expect(trocado.v['em:velho:lixo']).toBe('sim')
    expect(trocado.v['em:mapa:pc']).toBe('sim')
  })
  test('mover leva direto, e a pasta nova vale pelo nome que a criança deu', () => {
    const { v } = fim(config(), ['nova:pc', 'Expedição'], ['mover:novo-1', 'velho'])
    expect(v['em:velho:expedicao']).toBe('sim')
    expect(v['em:velho:pc']).toBeUndefined()
  })
  test('sem internet, só abre o que foi copiado para Este PC', () => {
    const c = config()
    expect(fim(c, ['net', 'off'], ['abrir', 'mapa']).recusas[1]).toContain('internet')
    const { v } = fim(
      c,
      ['copiar', 'mapa'],
      ['colar', 'fotos'],
      ['net', 'off'],
      ['abrir', 'novo-1'],
    )
    expect(v['semRede:mapa']).toBe('sim')
  })
  test('a versão antiga volta, e a de hoje continua no histórico', () => {
    const c = config({
      files: [
        {
          ...base.files[1],
          versions: [
            { id: 'hoje', when: 'Hoje, 9h', size: '2 KB', who: 'Você', body: 'O caminho' },
            { id: 'ontem', when: 'Ontem, 18h', size: '4 KB', who: 'Você', body: 'O texto inteiro' },
          ],
        },
      ],
    })
    expect(fim(c).v['versao:mapa']).toBe('hoje')
    const { s, v } = fim(c, ['versao:mapa', 'ontem'])
    expect(v['versao:mapa']).toBe('ontem')
    expect(s.files[0]?.body).toBe('O texto inteiro')
    expect(s.files[0]?.versions).toHaveLength(2)
  })
  test('o que já começa na Lixeira volta para o lugar de onde saiu', () => {
    const c = config({
      files: [
        base.files[0],
        { id: 'capa', name: 'Capa', kind: 'imagem', folder: 'lixo', from: 'fotos', body: 'x' },
      ],
    })
    expect(fim(c).v['em:capa:lixo']).toBe('sim')
    expect(fim(c, ['restaurar', 'capa']).v['em:capa:fotos']).toBe('sim')
  })
})

const tipos: [string, object, Command[], Record<string, string>][] = [
  [
    'canteiro para plantar',
    {
      apps: ['Laboratório'],
      panel: { tipo: 'canteiro', modo: 'plantar', colunas: 3, linhas: 2 },
    },
    [
      ['planta', '0'],
      ['planta', '1'],
      ['planta', '1'],
      ['planta', '5'],
    ],
    { plantou: '2' },
  ],
  [
    'canteiro para medir',
    {
      apps: ['Laboratório'],
      panel: { tipo: 'canteiro', modo: 'medir', colunas: 10, linhas: 10, testes: true },
    },
    [
      ['lado', '4'],
      ['altura', '6'],
      ['teste', ''],
    ],
    { area: '24', volta: '20', formato: '6x4', 'testou:6x4': 'sim', testes: '1' },
  ],
  [
    'votos',
    {
      apps: ['Laboratório'],
      panel: {
        tipo: 'votos',
        modo: 'barras',
        opcoes: [{ nome: 'Futebol' }, { nome: 'Dança' }],
        ja: [2, 1],
        fila: [{ quem: 'Lia', opcao: 1 }],
      },
    },
    [['voto', '1']],
    { contou: 'sim', 'votos:0': '2', 'votos:1': '2' },
  ],
  [
    'cofrinho',
    { apps: ['Banco'], panel: { tipo: 'cofre', moedas: 6 } },
    [
      ['moeda', '0'],
      ['moeda', '3'],
      ['moeda', '4'],
    ],
    { guardou: '3' },
  ],
  [
    'notas',
    {
      apps: ['Banco'],
      panel: { tipo: 'notas', notas: [10, 5, 2, 2], nome: 'Livro', art: 'capa', preco: 14 },
    },
    [
      ['nota', '0'],
      ['nota', '2'],
      ['nota', '3'],
    ],
    { separou: '14' },
  ],
  [
    'semanas',
    { apps: ['Banco'], panel: { tipo: 'semanas', inicio: 4, porSemana: 3, max: 6 } },
    [['periodos', '2']],
    { juntou: '10' },
  ],
  [
    'história em quadros',
    {
      apps: ['Slides'],
      panel: {
        tipo: 'historia',
        quadros: [
          { nome: 'Pipa no céu', art: 'pipa' },
          { nome: 'Papel e vareta', art: 'cesta' },
        ],
      },
    },
    [
      ['quadro:0', '1'],
      ['quadro:1', '0'],
      ['apresentar', 'historia'],
    ],
    { 'quadro:0': '1', 'quadro:1': '0', apresentar: 'sim' },
  ],
  [
    'tabela para preencher',
    {
      apps: ['Planilha'],
      panel: {
        tipo: 'tabela',
        titulo: 'Colheita',
        colunas: ['Horta', 'Quilos'],
        linhas: [
          { nome: 'Norte', valores: [12.5] },
          { nome: 'Sul', valores: [-3] },
        ],
        preencher: 'escrever',
        comandos: ['grafico', 'ordem'],
      },
    },
    [
      ['cel:0', '12,5'],
      ['cel:1', '-3'],
      ['ordem', 'sim'],
    ],
    { tabela: 'sim', ordem: 'sim', 'ordem:usou': 'sim' },
  ],
  [
    'texto por blocos',
    {
      write: { title: 'Bilhete', blocks: ['amanhã', 'A feira', 'começa'] },
    },
    [
      ['bloco', '1'],
      ['bloco', '2'],
      ['bloco', '0'],
    ],
    { frase: 'A feira começa amanhã' },
  ],
]

describe('laboratórios', () => {
  for (const [nome, mais, passos, vale] of tipos)
    test(nome, () => {
      const { v, recusas } = fim(config(mais), ...passos)
      expect(recusas.filter(Boolean)).toEqual([])
      expect(v).toMatchObject(vale)
    })

  test('o carrinho soma quantidade, porcentagem e frete, e não soma a linha que só informa', () => {
    const c = config({
      apps: ['Mercado'],
      panel: {
        tipo: 'carrinhos',
        nome: 'Loja',
        quantidade: { nome: 'Camisetas', max: 10 },
        lojas: [
          {
            linhas: [
              { nome: 'Cada camiseta', valor: 40, vezes: true },
              { nome: 'Cupom', porcento: -15 },
              { nome: 'Frete', valor: 12.5 },
              { nome: 'Preço cheio', valor: 60, solta: true },
            ],
          },
          { linhas: [{ nome: 'Cada camiseta', valor: 38, vezes: true }] },
        ],
      },
    })
    const p = painelDoTipo(c, 'carrinhos')!
    expect(linhasDoCarrinho(p, 0, 3).map((l) => l.dinheiro)).toEqual([120, -18, 12.5, 60])
    expect(totalDoCarrinho(p, 0, 3)).toBe(114.5)
    expect(fim(c, ['quantidade', '3'], ['produto', '1']).v['somou:1']).toBe('sim')
  })

  test('os períodos somam, rendem simples e rendem composto', () => {
    const periodos = (conta: object, inicio = 1000) =>
      painelDoTipo(
        config({
          apps: ['Banco'],
          panel: { tipo: 'periodos', nome: 'Meses', max: 24, inicio, conta, rotulo: 'Saldo' },
        }),
        'periodos',
      )!
    expect(valorNoPeriodo(periodos({ tipo: 'soma', valor: -80 }), 3)).toBe(760)
    expect(valorNoPeriodo(periodos({ tipo: 'juro', porcento: 10, composto: false }), 2)).toBe(1200)
    expect(valorNoPeriodo(periodos({ tipo: 'juro', porcento: 10, composto: true }), 2)).toBe(1210)
    expect(valorNoPeriodo(periodos({ tipo: 'juro', porcento: 10, composto: true }), 2, false)).toBe(
      1200,
    )
  })

  test('no Pix, a criança escolhe quem recebe, e pode fazer outro depois', () => {
    const c = config({
      apps: ['Banco'],
      panel: { tipo: 'pix', saldo: 50, contatos: [{ nome: 'Ana Lima' }, { nome: 'Ana Luz' }] },
    })
    expect(fim(c, ['pago', '20'], ['pix', '20']).recusas[1]).toContain('quem')
    expect(fim(c, ['contato', '1'], ['pago', '60'], ['pix', '60']).recusas[2]).toContain('saldo')
    const { v } = fim(c, ['contato', '1'], ['pago', '20'], ['pix', '20'])
    expect(v.recebeu).toBe('1')
    expect(
      fim(c, ['contato', '1'], ['pago', '20'], ['pix', '20'], ['outroPix', '']).v.pix,
    ).toBeUndefined()
  })
})

describe('desenho', () => {
  const c = config({
    band: 'faisca',
    apps: ['Desenho'],
    draw: { colors: ['amarelo', 'vermelho'], size: 6, model: `12${'0'.repeat(34)}` },
  })
  test('usa a folha e as cores da missão, e sabe quando ficou igual', () => {
    const { v } = fim(c, ['traco', '001'], ['traco', '012'])
    expect(v.igual).toBe('sim')
    expect(v.cores).toBe('2')
    expect(fim(c, ['traco', '241']).recusas[0]).not.toBe('')
    expect(fim(c, ['traco', '003']).recusas[0]).not.toBe('')
  })
})

describe('passos e conferência', () => {
  const passos = [
    {
      title: 'Copiar',
      app: 'Arquivos',
      say: 'Copie o Mapa da Nuvem.',
      tip: 'Procure na Nuvem.',
      done: [{ key: 'pegou:mapa' }],
    },
    {
      title: 'Guardar',
      say: 'Guarde em Fotos.',
      tip: 'Abra a pasta Fotos.',
      done: [{ key: 'em:mapa:fotos' }],
    },
  ]
  const c = config({ steps: passos })
  const regras = solucao(
    [
      {
        key: 'em:mapa:fotos',
        accept: ['sim'],
        hint: 'O Mapa ainda não está em Fotos.',
      },
    ],
    [
      ['copiar', 'mapa'],
      ['colar', 'fotos'],
    ],
  )
  test('o passo de agora é o primeiro que falta, e volta quando a criança desfaz', () => {
    const passo = (...feito: Command[]) => passosDaMissao(c, reproduzir(c, feito)!).atual
    expect(passo()).toBe(0)
    expect(passo(['copiar', 'mapa'])).toBe(1)
    expect(passo(['copiar', 'mapa'], ['colar', 'fotos'])).toBe(2)
    expect(passo(['copiar', 'mapa'], ['colar', 'fotos'], ['excluir', 'novo-1'])).toBe(1)
  })
  test('o exemplo precisa resolver a missão e todos os passos', () => {
    expect(simLogica.configIssue?.(c)).toBeNull()
    expect(simLogica.solutionIssue?.(c, regras)).toBeNull()
    const curto = config({
      steps: [passos[0], { ...passos[1], done: [{ key: 'abriu:mapa' }] }],
    })
    expect(simLogica.solutionIssue?.(curto, regras)).toContain('passo')
  })
  test('o passo não conta a resposta de uma pergunta nem começa feito', () => {
    const pergunta = { id: 'cor', label: 'Qual?', choices: ['Azul', 'Verde'] }
    const comResposta = (done: object[]) =>
      simLogica.configIssue?.(config({ fields: [pergunta], steps: [{ ...passos[0], done }] }))?.[1]
    expect(comResposta([{ key: 'campo:cor' }])).toBeUndefined()
    expect(comResposta([{ key: 'campo:cor', is: 'Azul' }])).toContain('resposta')
    expect(comResposta([{ key: 'em:mapa:nuvem' }])).toContain('começa feito')
  })
  test('cada engano recebe a sua frase, e a tela sabe o que destacar', () => {
    const pergunta = config({
      fields: [{ id: 'nome', label: 'Qual nome?', choices: ['Azul', 'Pipa', 'Coisa'] }],
    })
    const certa = solucao(
      [
        {
          key: 'campo:nome',
          accept: ['Pipa'],
          hint: 'Leia os nomes de novo.',
          when: [{ is: 'Azul', say: 'Azul diz a cor. Falta contar o que é o desenho.' }],
        },
      ],
      [['campo:nome', 'Pipa']],
    )
    expect(conferir(pergunta, certa, [['campo:nome', 'Pipa']]).result).toBe('passed')
    const azul = conferir(pergunta, certa, [['campo:nome', 'Azul']])
    expect(azul.feedback).toContain('Azul diz a cor')
    expect(azul.marks).toContain('campo-nome')
    expect(conferir(pergunta, certa, [['campo:nome', 'Coisa']]).feedback).toContain('Leia')
    expect(conferir(c, regras, [['abrir', 'velho']]).marks).toContain('arquivo-velho')
  })
  test('a correção que vai à tela aceita as marcas do engano', () => {
    // O caminho de verdade: o servidor confere o formato da correção antes de responder.
    const definicao = ActivityInteractionDefinitionSchema.parse({
      version: 1,
      kind: 'faisca_game',
      prompt: 'Abra o mapa.',
      hints: ['Olhe o nome.'],
      config: c,
      solution: regras,
    })
    const jogar = (steps: [string, string][]) =>
      evaluateActivityInteraction(definicao, {
        kind: 'faisca_game',
        play: { mechanic: 'simulador', id: regras.id, steps },
      })
    expect(jogar([['abrir', 'velho']]).marks).toContain('arquivo-velho')
    expect(jogar([]).result).toBe('not_yet')
    expect(
      ActivityInteractionMarksSchema.safeParse([marcaDe('arquivo', 'a'.repeat(40))]).success,
    ).toBe(true)
  })
  test('número vale pelo valor, com sinal e vírgula', () => {
    expect(confere('total', '-3', '3')).toBe(false)
    expect(confere('total', '2,5', '2.5')).toBe(true)
    expect(confere('total', '2.5', '25')).toBe(false)
    expect(confere('nome:x', 'Observações', 'observacoes')).toBe(true)
    expect(confere('campo:x', '-3', '3')).toBe(false)
  })
})

describe('contrato', () => {
  test('recusa painel, desenho e pergunta que a tela não conseguiria mostrar', () => {
    const erro = (mais: object) => simLogica.configIssue?.(config(mais))?.[1] ?? null
    expect(erro({ apps: ['Arquivos'], panel: { tipo: 'cofre', moedas: 6 } })).toContain('Banco')
    expect(erro({ draw: { colors: ['amarelo', 'azul'], size: 6, model: '1' } })).toContain('folha')
    expect(
      erro({
        fields: [{ id: 'x', label: 'Qual?', choices: ['A', 'B'], art: ['pipa'] }],
      }),
    ).toContain('figura')
    expect(
      erro({
        apps: ['Mercado'],
        panel: {
          tipo: 'carrinhos',
          nome: 'Loja',
          lojas: [
            { linhas: [{ nome: 'Preço', valor: 10, porcento: 5 }] },
            { linhas: [{ nome: 'Preço', valor: 10 }] },
          ],
        },
      }),
    ).toContain('porcentagem')
  })
})

// As missões que já estão no ar continuam resolvendo, uma por uma.
describe('missões do Construtor', () => {
  const pasta = resolve(
    import.meta.dir,
    '../../../docs/aulas-interativas/construtor/simuladores/bibliotecas',
  )
  for (const arquivo of readdirSync(pasta))
    test(arquivo, () => {
      const lote = JSON.parse(readFileSync(resolve(pasta, arquivo), 'utf8'))
      for (const atividade of lote.activities)
        for (const rodada of atividade.content.variants[0].steps) {
          const { config: c, solution } = rodada.workspace.interaction
          const missao = simConfig.parse(c) as SimConfig
          expect([missao.id, simLogica.configIssue?.(missao) ?? null]).toEqual([missao.id, null])
          expect([missao.id, simLogica.solutionIssue?.(missao, solution) ?? null]).toEqual([
            missao.id,
            null,
          ])
          expect(conferir(missao, solution, []).result).toBe('not_yet')
        }
    })
})

describe('o que o Explorador precisa', () => {
  test('o desenho pela metade não conta como o pedido, mesmo valendo o mesmo número', () => {
    const inteiro = `0011${'0'.repeat(60)}`
    expect(confere('rascunho:Desenho', inteiro, inteiro)).toBe(true)
    expect(confere('rascunho:Desenho', '0011', '11')).toBe(false)
  })

  test('com "~", vale o nome que a criança escreveu com a palavra pedida', () => {
    for (const nome of ['Passarinho', 'Meu passarinho', 'PASARINHO azul', 'Ave'])
      expect(confere('nome:desenho', '~passarinho|ave', nome)).toBe(true)
    for (const nome of ['Azul', 'Coisa', 'a', ''])
      expect(confere('nome:desenho', '~passarinho|ave', nome)).toBe(false)
    // Sem o "~", o nome continua inteiro.
    expect(confere('nome:desenho', 'Passarinho', 'Meu passarinho')).toBe(false)
  })

  test('a missão pode começar sem internet, e ligar de novo traz a Nuvem', () => {
    const c = config({ offline: true })
    const sem = fim(c, ['abrir', 'mapa'], ['abrir', 'velho'])
    expect(sem.recusas).toEqual(['Este arquivo precisa de internet.', ''])
    expect(sem.v['semRede:velho']).toBe('sim')
    const com = fim(c, ['net', 'on'], ['abrir', 'mapa'])
    expect(com.recusas).toEqual(['', ''])
    expect(com.v['semRede:mapa']).toBeUndefined()
    expect(iniciar(config()).values).toEqual({})
  })

  test('o texto aberto só para ler não ocupa a folha de quem escreve em partes', () => {
    const c = config({ write: { title: 'Diário', lines: ['O que vimos:', 'Como sabemos:'] } })
    const meu = 'O que vimos: uma pegada nova\nComo sabemos:'
    const lendo = fim(c, ['rascunho:Texto', meu], ['abrir', 'velho'])
    expect(lendo.recusas).toEqual(['', ''])
    expect(lendo.v['abriu:velho']).toBe('sim')
    expect(lendo.v['rascunho:Texto']).toBe(meu)
    expect([lendo.v['escreveu:0'], lendo.v['escreveu:1']]).toEqual(['sim', undefined])
    // Sem começos para completar, abrir é editar, como sempre foi.
    expect(fim(config(), ['abrir', 'velho']).v['rascunho:Texto']).toBeDefined()
  })

  test('cada programa lembra o arquivo que abriu, para a criança comparar dois', () => {
    const c = config({
      write: { title: 'Diário', lines: ['O que vimos:', 'Como sabemos:'] },
      files: [
        ...config().files,
        { id: 'dados', name: 'Dados', folder: 'pc', kind: 'tabela', body: 'Norte 85 g. Sul 30 g.' },
      ],
    })
    const dois = fim(c, ['abrir', 'velho'], ['abrir', 'dados'])
    expect(dois.recusas).toEqual(['', ''])
    expect([dois.v['lendo:Texto'], dois.v['aberto:Planilha'], dois.v.aberto]).toEqual([
      'velho',
      'dados',
      'dados',
    ])
  })

  test('"nao" vale quando o que o pedido proíbe não aconteceu', () => {
    expect(confere('em:senhas:nuvem', 'nao', undefined)).toBe(true)
    expect(confere('em:senhas:nuvem', 'nao', 'sim')).toBe(false)
  })

  test('a pergunta de dentro responde com as páginas lado a lado, uma por resposta', () => {
    const paginas = ['festa', 'baloes'].map((id) => ({
      id,
      title: id,
      author: 'Escola da vila',
      date: 'Dia 12',
      body: 'A festa é hoje.',
      tags: id,
      source: id,
    }))
    const pergunta = { id: 'fim', label: 'Qual delas é um anúncio?', inside: true }
    const missao = (choices: string[], apps = ['Navegador']) =>
      simConfig.safeParse({
        ...base,
        files: [],
        model: 'pesquisa',
        apps,
        pages: paginas,
        fields: [{ ...pergunta, choices }],
      })
    const queixa = (choices: string[], apps?: string[]) => {
      const lido = missao(choices, apps)
      return lido.success ? simLogica.configIssue?.(lido.data as SimConfig) : 'fora do contrato'
    }
    expect(queixa(['A primeira', 'A segunda'])).toBeNull()
    expect(queixa(['A primeira', 'A segunda', 'As duas'])).toEqual([
      ['fields'],
      'A pergunta de dentro do programa precisa de uma resposta por desenho.',
    ])
  })
})

describe('digitação no computador', () => {
  test('só a frase da rodada pedida cumpre a missão de cada faixa', () => {
    for (const band of FAIXAS_DO_COMPUTADOR) {
      for (const [i, treino] of treinos[band].entries()) {
        for (const [j, frase] of treino.lines.entries()) {
          const typing = { level: i + 1, round: j + 1 }
          const c = config({ band, typing, apps: ['Digitação'] })
          const example: Command[] = [['digitar', frase]]
          const sol = solucao(
            [{ key: 'digitou', accept: ['sim'], hint: 'Complete a frase.' }],
            example,
          )
          expect(simLogica.configIssue?.(c)).toBeNull()
          expect(simLogica.solutionIssue?.(c, sol)).toBeNull()
          expect(conferir(c, sol, []).result).toBe('not_yet')
          expect(reproduzir(c, [['digitar', frase.slice(1)]])).toBeNull()
          expect(conferir(c, sol, example).result).toBe('passed')
        }
      }
    }
  })
  test('um alvo do curso respeita o teclado da faixa e substitui a frase livre', () => {
    const apps = ['Digitação']
    const typing = { level: 1, round: 1, phrase: 'Ação!' }
    const c = config({ apps, typing })
    expect(simLogica.configIssue?.(c)).toBeNull()
    expect(reproduzir(c, [['digitar', 'fui ver a horta']])).toBeNull()
    expect(reproduzir(c, [['digitar', 'Ação!']])?.values.digitou).toBe('sim')
    for (const phrase of ['', ' a', 'a ', 'a  b', 'a\nb', '😃', 'a'.repeat(21)])
      expect(simConfig.safeParse({ ...base, apps, typing: { ...typing, phrase } }).success).toBe(
        false,
      )
    for (const [band, phrase] of [
      ['faisca', 'b'],
      ['faisca', 'a2'],
      ['explorador', 'Lua'],
    ])
      expect(
        simLogica.configIssue?.(config({ band, apps, typing: { ...typing, phrase } }))?.[0],
      ).toEqual(['typing', 'phrase'])
  })
  test('o treino livre não resolve outra atividade ou aceita uma rodada inexistente', () => {
    const typing = { level: 1, round: 1 }
    const apps = ['Digitação']
    expect(simLogica.configIssue?.(config({ typing }))?.[0]).toEqual(['apps'])
    expect(reproduzir(config({ apps }), [['digitar', 'fui ver a horta']])).toBeNull()
    expect(simConfig.safeParse({ ...base, apps, typing: { level: 5, round: 1 } }).success).toBe(
      false,
    )
    expect(simConfig.safeParse({ ...base, apps, typing: { level: 4, round: 0 } }).success).toBe(
      false,
    )
  })
})

test('uma missão mista não passa sem a digitação mesmo se o autor só conferir o arquivo', () => {
  const c = config({ apps: ['Arquivos', 'Digitação'], typing: { level: 1, round: 1 } })
  const abrir: Command = ['abrir', 'velho']
  const digitar: Command = ['digitar', 'fui ver a horta']
  const regras = [{ key: 'abriu:velho', accept: ['sim'], hint: 'Abra o mapa.' }]
  const resposta = solucao(regras, [abrir, digitar])
  expect(simLogica.solutionIssue?.(c, solucao(regras, [abrir]))).toBeTruthy()
  expect(simLogica.solutionIssue?.(c, resposta)).toBeNull()
  expect(conferir(c, resposta, [abrir]).result).toBe('not_yet')
  expect(conferir(c, resposta, [abrir, digitar]).result).toBe('passed')
})
