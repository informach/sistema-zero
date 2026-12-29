/**
 * Os moldes das missões do Inventor ao Realizador. O molde traz os passos e a conferência; a missão
 * traz a história, os números e as frases. A Faísca, o Explorador e o Construtor têm os deles, com
 * outra fala, nos arquivos da própria faixa.
 */
import {
  type Arquivo,
  dados,
  fila,
  fontesCertas,
  type Missao,
  type Pagina,
  type Passo,
  type Pergunta,
  pagina,
  type Regra,
  reais,
} from './missao'

/** O que toda missão conta, seja qual for o molde. `dica` troca a dica geral do molde. */
interface Historia {
  nome: string
  fala: string
  dica?: string
  perguntas: Pergunta[]
  fim: string
}
const responder = (perguntas: Pergunta[], fala: string): Passo => [
  'Responder',
  '',
  perguntas.length > 1 ? `${fala} São duas perguntas.` : fala,
  perguntas[0]?.dica ?? '',
  'respondeu',
]
const minuscula = (nome: string) => nome.charAt(0).toLowerCase() + nome.slice(1)

/* ══ Computação ══ */

/** Uma página com os fatos que a pessoa compara: quando foi e como quem escreveu sabe. */
export const fonte = (m: {
  id: string
  titulo: string
  quem: string
  quando: string
  texto: string
  /** Quem publica: duas páginas do mesmo lugar não contam como duas fontes. */
  origem: string
  busca: string
  sabe: string
  fatos?: Record<string, string>
  resto?: Partial<Pagina>
}): Pagina =>
  pagina(m.id, m.titulo, [m.quem, m.quando], m.texto, m.origem, m.busca, {
    ...dados({ Quando: m.quando, 'Como sabe?': m.sabe, ...m.fatos }),
    ...m.resto,
  })

/** Pesquisar, ler, citar duas fontes que valem e concluir. */
export const pesquisar = (
  m: Historia & {
    paginas: Pagina[]
    busca: string
    /** O que fazer no primeiro passo. Sem isto, "No Navegador, pesquise …". */
    procurar?: string
    certas: [string, string]
    /** O que as duas certas têm em comum, no passo de citar. */
    citar: string
    ondeOlhar: string
    falta: string
    porque: Record<string, string>
    concluir?: string
    /** Um passo entre pesquisar e citar, com a pergunta dele: separar dado de opinião, ver quem publicou. */
    separar?: { passo: [titulo: string, fala: string, dica: string]; pergunta: Pergunta }
  },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'Antes de citar, veja quem escreveu, quando e como essa pessoa sabe.',
  apps: 'Navegador, Arquivos',
  paginas: m.paginas,
  passos: [
    [
      'Pesquisar',
      'Navegador',
      m.procurar ?? `No Navegador, pesquise ${m.busca}.`,
      'Duas ou três palavras do pedido bastam. Depois, toque em Pesquisar.',
      'busca',
    ],
    ...(m.separar
      ? [
          [
            m.separar.passo[0],
            'Navegador',
            m.separar.passo[1],
            m.separar.passo[2],
            'campo:separar',
          ] as Passo,
        ]
      : []),
    ['Citar duas fontes', 'Navegador', m.citar, m.ondeOlhar, 'fontes=2'],
    responder(m.perguntas, m.concluir ?? 'Releia o que você citou e conclua embaixo.'),
  ],
  faz: [`busca ${m.busca}`, ...m.certas.flatMap((id) => [`pagina ${id}`, `citar ${id}`])],
  confere: [fontesCertas(m.certas, m.falta, m.porque)],
  perguntas: m.separar ? [{ ...m.separar.pergunta, id: 'separar' }, ...m.perguntas] : m.perguntas,
  fim: m.fim,
})

/** Escolher o anexo certo e mandar o recado. Os outros ficam, cada um com o seu motivo. */
export const mandar = (
  m: Historia & {
    para: string
    arquivos: Arquivo[]
    certo: string
    escolher: [fala: string, dica: string]
    recado: string
    escrever?: [fala: string, dica: string]
    /** Por que cada um dos outros não vai. */
    ficam: Record<string, string>
    apps?: string
    antes?: { passos: Passo[]; faz: string[]; confere: Regra[] }
  },
): Missao => {
  const nome = m.arquivos.find((f) => f.id === m.certo)?.name ?? ''
  const antes = m.antes?.passos.at(-1)?.[4]
  return {
    nome: m.nome,
    fala: m.fala,
    dica:
      m.dica ?? 'Abra o arquivo antes de anexar. Depois de enviado, não dá para buscar de volta.',
    apps: m.apps ?? 'Mensagens, Arquivos, Texto',
    recado: { to: m.para },
    arquivos: m.arquivos,
    passos: [
      ...(m.antes?.passos ?? []),
      [
        'Escolher o anexo',
        'Mensagens',
        m.escolher[0],
        m.escolher[1],
        `${antes ? `${antes} + ` : ''}anexoDe=${m.certo}`,
      ],
      [
        'Escrever e enviar',
        'Mensagens',
        m.escrever?.[0] ?? 'Escreva um recado que diga o que vai no anexo e envie.',
        m.escrever?.[1] ?? 'Uma frase basta: o que é e de quando é.',
        `enviadoDe=${m.certo}`,
      ],
      responder(m.perguntas, 'Enviado. Pense no que ficou de fora e responda embaixo.'),
    ],
    faz: [...(m.antes?.faz ?? []), `anexo ${m.certo}`, `enviar ${m.recado}`],
    confere: [
      ...(m.antes?.confere ?? []),
      ['enviadoDe', m.certo, `Falta enviar o recado com ${nome} no anexo.`, m.ficam],
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/** Desenhar do próprio jeito, salvar o projeto e exportar a imagem. */
export const desenhar = (
  m: Historia & {
    oque: string
    arquivo: string
    arte: string
    cores: NonNullable<Missao['desenho']>['colors']
    /** Quantas cores o pedido quer, no mínimo. */
    minimo?: 2 | 3
    como: [fala: string, dica: string]
  },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'O projeto continua dando para mudar. A imagem é para mostrar e enviar.',
  apps: 'Desenho, Arquivos',
  desenho: { colors: m.cores, size: 8 },
  passos: [
    ['Desenhar', 'Desenho', m.como[0], m.como[1], m.minimo ? 'coloriu' : 'rabiscou'],
    [
      'Salvar o projeto',
      'Desenho',
      'Dê um nome ao desenho e toque em Salvar o projeto.',
      `O nome fica no pé da janela. ${m.arquivo} é um bom nome.`,
      `${m.minimo ? 'coloriu + ' : ''}pintou`,
    ],
    [
      'Exportar a imagem',
      'Desenho',
      'Agora toque em Exportar imagem.',
      'Mudou alguma coisa depois de salvar? Salve o projeto de novo antes de exportar.',
      `${m.minimo ? 'coloriu + ' : ''}exportou`,
    ],
    responder(m.perguntas, 'Você tem dois arquivos do mesmo desenho. Responda embaixo.'),
  ],
  faz: [
    `rascunho:Desenho ${m.arte}`,
    `salvar:pc projeto|${m.arquivo}|${m.arte}`,
    `salvar:pc imagem|${m.arquivo}.png|${m.arte}`,
  ],
  confere: [
    ...(m.minimo
      ? [
          [
            'cores',
            ['2', '3', '4', '5'].slice(m.minimo - 2),
            `O pedido quer ${m.minimo === 2 ? 'duas' : 'três'} cores ou mais no desenho.`,
          ] as Regra,
        ]
      : []),
    ['pintou', 'sim', 'Pinte o desenho e salve o projeto em Este PC.'],
    ['exportou', 'sim', 'Falta a imagem do mesmo desenho. Use Exportar imagem.'],
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})

/** Dois a quatro slides, salvos e apresentados. */
export const apresentar = (
  m: Omit<Historia, 'perguntas'> & {
    arquivo: string
    /** O que cada slide pede, a fala, a dica e um exemplo do que cabe nele. */
    slides: [pede: string, fala: string, dica: string, exemplo: string][]
    art: string
    perguntas?: Pergunta[]
  },
): Missao => {
  const corpo = m.slides.map((s) => s[3]).join('~')
  const ate = (i: number) =>
    m.slides
      .slice(0, i + 1)
      .map((_, n) => `slide:${n}`)
      .join(' + ')
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Uma ideia por slide. Salve antes de apresentar.',
    apps: 'Slides, Arquivos',
    slides: { asks: m.slides.map((s) => s[0]), art: [m.art], name: m.arquivo },
    passos: [
      ...m.slides.map(
        ([, fala, dica], i) => [`Slide ${i + 1}`, 'Slides', fala, dica, ate(i)] as Passo,
      ),
      [
        'Salvar e apresentar',
        'Slides',
        'Salve com um nome. Depois, toque em Apresentar e veja como quem assiste.',
        'Mudou alguma frase? Salve de novo antes de apresentar.',
        'criou:slides + apresentar',
      ],
      ...(m.perguntas ? [responder(m.perguntas, 'Pense em quem assiste e responda embaixo.')] : []),
    ],
    faz: [
      `rascunho:Slides ${corpo}`,
      `salvar:pc slides|${m.arquivo}|${corpo}`,
      `apresentar ${corpo}`,
    ],
    confere: [
      ['criou:slides', 'sim', 'Escreva em todos os slides e salve a apresentação.'],
      ['apresentar', 'sim', 'Falta tocar em Apresentar para ver os slides passando.'],
    ],
    ...(m.perguntas ? { perguntas: m.perguntas } : {}),
    fim: m.fim,
  }
}

/** Um texto com linhas começadas: cada uma pede uma coisa. */
export const escrever = (
  m: Historia & {
    titulo: string
    arquivo: string
    /** O começo da linha, o passo e um exemplo do que cabe nela. */
    linhas: [comeco: string, fala: string, dica: string, exemplo: string][]
    apps?: string
    arquivos?: Arquivo[]
    paginas?: Pagina[]
    /** O que se lê antes de escrever. */
    antes?: { passos: Passo[]; faz: string[]; confere: Regra[] }
  },
): Missao => {
  const corpo = m.linhas.map(([comeco, , , exemplo]) => `${comeco}${exemplo}`).join('\n')
  const antes = m.antes?.passos.at(-1)?.[4]
  const ate = (i: number) =>
    m.linhas
      .slice(0, i + 1)
      .map((_, n) => `escreveu:${n}`)
      .join(' + ')
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Frases completas e curtas. Quem lê não estava lá com você.',
    apps: m.apps ?? 'Texto, Arquivos',
    escrever: { title: m.titulo, lines: m.linhas.map((l) => l[0]), name: m.arquivo },
    ...(m.arquivos ? { arquivos: m.arquivos } : {}),
    ...(m.paginas ? { paginas: m.paginas } : {}),
    passos: [
      ...(m.antes?.passos ?? []),
      ...m.linhas.map(
        ([comeco, fala, dica], i) =>
          [
            comeco.replace(/[: ]+$/, ''),
            'Texto',
            fala,
            dica,
            `${antes && !i ? `${antes} + ` : ''}${ate(i)}`,
          ] as Passo,
      ),
      [
        'Salvar',
        'Texto',
        `Dê um nome e toque em Salvar. ${m.arquivo} é um bom nome.`,
        'O nome e o botão Salvar ficam no pé da janela.',
        `${ate(m.linhas.length - 1)} + criou:texto`,
      ],
      responder(m.perguntas, 'Releia o que você escreveu e responda embaixo.'),
    ],
    faz: [
      ...(m.antes?.faz ?? []),
      `rascunho:Texto ${corpo}`,
      `salvar:pc texto|${m.arquivo}|${corpo}`,
    ],
    confere: [
      ...(m.antes?.confere ?? []),
      ...m.linhas.map(
        ([comeco], i) =>
          [
            `escreveu:${i}`,
            'sim',
            `Falta uma frase depois de “${comeco.trim()}”, com duas palavras ou mais.`,
          ] as Regra,
      ),
      ['criou:texto', 'sim', 'O texto ainda não foi salvo em Este PC.'],
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/* ══ Matemática ══ */

type Formato = [largura: number, altura: number]
interface Malha {
  /** "a base", "o palco": o que se monta. */
  oque: string
  colunas?: number
  linhas?: number
  unidade?: 'm' | 'cm'
  materiais?: { nome: string; medida: 'volta' | 'dentro'; preco: number }[]
}
const malha = (m: Malha) =>
  ({
    tipo: 'canteiro',
    modo: 'medir',
    colunas: m.colunas ?? 10,
    linhas: m.linhas ?? 8,
    ...(m.unidade ? { unidade: m.unidade } : {}),
    ...(m.materiais ? { materiais: m.materiais } : {}),
  }) as const

/** Um formato só: acertar os dois lados e responder. `fatos` troca o pedido dos passos. */
export const montar = (
  m: Historia &
    Malha & {
      formato: Formato
      /** A fala e a dica de cada lado, quando a pessoa tem de descobrir a medida. */
      largura?: [fala: string, dica: string, falta: string]
      altura?: [fala: string, dica: string, falta: string]
    },
): Missao => {
  const [a, b] = m.formato
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Perímetro é a volta. Área é o que fica dentro.',
    apps: 'Laboratório, Calculadora',
    painel: malha(m),
    passos: [
      [
        'Acertar a largura',
        'Laboratório',
        m.largura?.[0] ?? `Comece pela largura: ${a}.`,
        m.largura?.[1] ?? 'A largura é o lado deitado. Use o mais e o menos.',
        `lado=${a}`,
      ],
      [
        'Acertar a altura',
        'Laboratório',
        m.altura?.[0] ?? `Agora a altura: ${b}.`,
        m.altura?.[1] ?? 'A altura é o lado em pé. Cada toque no mais põe outra fileira igual.',
        `lado=${a} + altura=${b}`,
      ],
      responder(m.perguntas, 'Leia as medidas ao lado da malha e responda embaixo.'),
    ],
    faz: [`lado ${a}`, `altura ${b}`],
    confere: [
      ['lado', String(a), m.largura?.[2] ?? `A largura precisa ser ${a}.`],
      ['altura', String(b), m.altura?.[2] ?? `A altura precisa ser ${b}.`],
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/** Dois ou três formatos na lista "Já testei", para comparar. O lado maior vem primeiro. */
export const testar = (m: Historia & Malha & { formatos: Formato[] }): Missao => {
  const chaves = m.formatos.map(([a, b]) => `testou:${a}x${b}`)
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Mude uma medida de cada vez e compare os formatos na lista Já testei.',
    apps: 'Laboratório, Calculadora',
    painel: { ...malha(m), testes: true },
    passos: [
      ...m.formatos.map(
        ([a, b], i) =>
          [
            `Testar ${a} por ${b}`,
            'Laboratório',
            i
              ? `Agora monte ${a} por ${b} e guarde também.`
              : `Monte ${m.oque} de ${a} por ${b} e guarde na lista.`,
            i
              ? 'Mude os dois lados antes de guardar.'
              : 'Acerte a largura e a altura. Depois, toque em Guardar este teste.',
            chaves.slice(0, i + 1).join(' + '),
          ] as Passo,
      ),
      responder(m.perguntas, 'Compare os formatos na lista e responda embaixo.'),
    ],
    faz: m.formatos.flatMap(([a, b]) => [`lado ${a}`, `altura ${b}`, 'teste sim']),
    confere: m.formatos.map(
      ([a, b], i) => [chaves[i], 'sim', `Falta guardar ${a} por ${b} na lista Já testei.`] as Regra,
    ),
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/** As faixas de temperatura: abrir todas, deixar aberta a que o pedido quer e responder. */
export const temperaturas = (
  m: Historia & {
    dias: [nome: string, min: number, max: number][]
    /** "Abrir cada lugar", "Abrir cada noite". */
    abrir: string
    /** O que deixar aberto no fim, e o recado de quem deixou outro. */
    certo: number
    qual: string
    engano: string
    media?: boolean
  },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'Do lado negativo, quanto mais longe do zero, mais frio.',
  apps: 'Laboratório, Calculadora',
  painel: {
    tipo: 'clima',
    modo: 'faixas',
    dias: m.dias.map(([nome, min, max]) => ({ nome, min, max })),
    ...(m.media ? { media: true } : {}),
  },
  passos: [
    [
      m.abrir,
      'Laboratório',
      'Toque em cada nome e leia a mínima, a máxima e a variação.',
      'Os nomes ficam no alto do laboratório. Passe por todos antes de decidir.',
      m.dias.map((_, i) => `linha:${i}`).join(' + '),
    ],
    [
      'Decidir e responder',
      '',
      `${m.qual} Depois, responda embaixo.`,
      m.perguntas[0]?.dica ?? '',
      'respondeu',
    ],
  ],
  faz: [...m.dias.map((_, i) => `linha ${i}`), `linha ${m.certo}`],
  confere: [
    ...m.dias.map(([nome], i) => [`linha:${i}`, 'sim', `Falta abrir ${nome}.`] as Regra),
    ['linha', String(m.certo), m.engano],
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})

/** Registrar os votos que faltam. Com `porcento`, o segundo passo é ver a parte de cada um. */
export const votacao = (
  m: Historia & {
    opcoes: string[]
    ja: number[]
    votos: number[]
    porcento?: boolean
    linha?: { valor: number; nome: string }
  },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'O voto de agora fica em destaque. Toque na opção com o mesmo nome.',
  apps: 'Laboratório, Calculadora',
  painel: {
    tipo: 'votos',
    modo: 'barras',
    opcoes: m.opcoes.map((nome) => ({ nome })),
    ja: m.ja,
    fila: fila(m.votos),
    ...(m.porcento ? { porcento: true } : {}),
    ...(m.linha ? { linha: m.linha } : {}),
  },
  passos: [
    [
      'Registrar os votos',
      'Laboratório',
      `Faltam ${m.votos.length} votos. Registre cada um na opção certa.`,
      'Leia o nome em destaque. Vá um de cada vez até o fim.',
      'contou',
    ],
    ...(m.porcento
      ? [
          [
            'Ver em porcentagem',
            'Laboratório',
            'Com todos os votos lá dentro, toque em Ver em porcentagem.',
            'O botão aparece embaixo das opções quando acabam os votos.',
            'contou + porcento',
          ] as Passo,
        ]
      : []),
    responder(m.perguntas, 'Compare as barras e responda embaixo.'),
  ],
  faz: [...m.votos.map((v) => `voto ${v}`), ...(m.porcento ? ['porcento sim'] : [])],
  confere: [
    ['contou', 'sim', 'Ainda há votos para registrar.'],
    ...(m.porcento ? [['porcento', 'sim', 'Falta ver os votos em porcentagem.'] as Regra] : []),
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})

/** Cada comando da planilha: o título do passo, a fala, a dica, a chave, a ação e a falta. */
const COMANDOS = {
  ordem: [
    'Ordenar',
    'Toque em Maior primeiro para ordenar a tabela.',
    'O botão fica no alto da planilha.',
    'ordem:usou',
    'ordem sim',
    'Falta ordenar com Maior primeiro.',
  ],
  grafico: [
    'Fazer o gráfico',
    'Toque em Gráfico de barras e compare o tamanho delas.',
    'O botão fica no alto da planilha.',
    'grafico=2',
    'grafico 2',
    'Falta fazer o gráfico de barras.',
  ],
  soma: [
    'Somar',
    'Toque em Somar para juntar os números da coluna.',
    'O resultado aparece embaixo da tabela.',
    'soma:usou',
    'soma sim',
    'Falta somar a coluna.',
  ],
  media: [
    'Achar a média',
    'Toque em Média.',
    'A média divide o total em partes iguais, uma para cada linha.',
    'media:usou',
    'media sim',
    'Falta tocar em Média.',
  ],
  filtro: [
    'Filtrar',
    'Toque no filtro para deixar só as linhas do pedido.',
    'O filtro esconde as outras linhas. Elas continuam na tabela.',
    'filtro:usou',
    'filtro sim',
    'Falta usar o filtro.',
  ],
} as const
export type ComandoDaTabela = keyof typeof COMANDOS

/** Uma tabela pronta ou por preencher, os comandos que a missão usa e a pergunta. */
export const tabela = (
  m: Historia & {
    titulo: string
    colunas: string[]
    linhas: [string, ...number[]][]
    coluna?: 1 | 2 | 3
    preencher?: boolean
    comandos: ComandoDaTabela[]
    /** Os que fazem parte do caminho, na ordem. */
    usa: ComandoDaTabela[]
    filtro?: { nome: string; linhas: number[] }
    apps?: string
  },
): Missao => {
  const c = m.coluna ?? 1
  const feito: string[] = m.preencher ? ['tabela'] : []
  const passos: Passo[] = m.preencher
    ? [
        [
          'Preencher a tabela',
          'Planilha',
          'Passe o número de cada ficha para a linha com o mesmo nome.',
          'Toque na célula vazia e escreva só o número.',
          'tabela',
        ],
      ]
    : []
  for (const usa of m.usa) {
    const [titulo, fala, dica, chave] = COMANDOS[usa]
    feito.push(chave)
    passos.push([
      titulo,
      'Planilha',
      usa === 'filtro'
        ? `Toque em Só ${m.filtro?.nome}. As outras linhas somem por enquanto.`
        : fala,
      dica,
      feito.join(' + '),
    ])
  }
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Leia o nome de cada coluna antes dos números.',
    apps: m.apps ?? 'Planilha, Calculadora',
    painel: {
      tipo: 'tabela',
      titulo: m.titulo,
      colunas: m.colunas,
      linhas: m.linhas.map(([nome, ...valores]) => ({ nome, valores })),
      ...(m.preencher ? { preencher: 'escrever' as const } : {}),
      coluna: c,
      comandos: m.comandos,
      ...(m.filtro ? { filtro: m.filtro } : {}),
    },
    passos: [...passos, responder(m.perguntas, 'Leia a planilha e responda embaixo.')],
    faz: [
      ...(m.preencher ? m.linhas.map((l, i) => `cel:${i} ${l[c]}`) : []),
      ...m.usa.map((usa) => COMANDOS[usa][4]),
    ],
    confere: [
      ...(m.preencher
        ? m.linhas.map(
            (l, i) =>
              [
                `cel:${i}`,
                String(l[c]),
                `Confira a linha ${l[0]}: o número não é o da ficha.`,
              ] as Regra,
          )
        : []),
      ...m.usa.map((usa) => {
        const [, , , chave, , falta] = COMANDOS[usa]
        const [k = '', vale = 'sim'] = chave.split('=')
        return [k, vale, falta] as Regra
      }),
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/* ══ Educação financeira ══ */

/** O valor em reais, ou a porcentagem da primeira linha ("15%"). `vezes` multiplica pela quantidade. */
export type LinhaDoPreco = [nome: string, valor: number | `${number}%`, tipo?: 'vezes' | 'solta']

/** Dois ou três carrinhos (ou lojas): abrir o total de cada um e comparar. */
export const carrinhos = (
  m: Historia & {
    lojas: LinhaDoPreco[][]
    loja?: 'Carrinho' | 'Loja'
    quantidade?: { nome: string; max: number; certa: number; fala: string; dica: string }
  },
): Missao => {
  const nome = m.loja ?? 'Carrinho'
  const artigo = nome === 'Loja' ? 'a loja' : 'o carrinho'
  const letras = m.lojas.map((_, i) => 'ABC'[i] ?? '')
  const totais = letras.map((_, i) => `somou:${i}`)
  const q = m.quantidade
  const base = q ? `quantidade=${q.certa}` : ''
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Some o que aumenta e tire o que diminui. Só depois compare os totais.',
    apps: 'Mercado, Calculadora',
    painel: {
      tipo: 'carrinhos',
      nome,
      lojas: m.lojas.map((linhas) => ({
        linhas: linhas.map(([n, valor, tipo]) => ({
          nome: n,
          ...(typeof valor === 'string' ? { porcento: Number(valor.slice(0, -1)) } : { valor }),
          ...(tipo ? { [tipo]: true } : {}),
        })),
      })),
      ...(q ? { quantidade: { nome: q.nome, max: q.max } } : {}),
    },
    passos: [
      ...(q ? [[`Escolher a quantidade`, 'Mercado', q.fala, q.dica, base] as Passo] : []),
      ...letras.map(
        (letra, i) =>
          [
            `Ver o total de ${letra}`,
            'Mercado',
            i
              ? `Agora abra ${artigo} ${letra} e compare com o que você já viu.`
              : `Toque n${artigo} ${letra} para ver o total.`,
            'O total soma todas as linhas, com o frete e o desconto.',
            [base, ...totais.slice(0, i + 1)].filter(Boolean).join(' + '),
          ] as Passo,
      ),
      responder(m.perguntas, 'Compare os totais e responda embaixo.'),
    ],
    faz: [...(q ? [`quantidade ${q.certa}`] : []), ...letras.map((_, i) => `produto ${i}`)],
    confere: [
      ...(q
        ? [
            [
              'quantidade',
              String(q.certa),
              'A quantidade ainda não é a do pedido. Leia de novo quantas são.',
            ] as Regra,
          ]
        : []),
      ...letras.map(
        (letra, i) => [totais[i], 'sim', `Falta ver o total d${artigo} ${letra}.`] as Regra,
      ),
    ],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/** Um Pix de treino: para quem, quanto e o saldo depois. */
export const pix = (
  m: Historia & {
    saldo: number
    valor: number
    contatos: { nome: string; detalhe?: string }[]
    /** A posição do contato certo, quando há mais de um. */
    quem?: [posicao: number, falta: string, enganos?: Record<string, string>]
    /** Quando o pedido não diz o valor: a fala, a dica e o recado de cada engano. */
    conta?: [fala: string, dica: string, falta: string, enganos: Record<string, string>]
  },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'É dinheiro de treino. Na vida real, confira nome e valor antes de confirmar.',
  apps: 'Banco, Calculadora',
  painel: { tipo: 'pix', saldo: m.saldo, contatos: m.contatos },
  passos: [
    [
      m.quem ? 'Escolher quem e quanto' : 'Escrever o valor',
      'Banco',
      m.conta?.[0] ?? `Em Banco, escreva o valor do Pix: ${reais(m.valor)}.`,
      m.conta?.[1] ?? 'Toque no campo do valor e escreva só o número.',
      m.quem ? 'contato + pago' : 'pago',
    ],
    [
      'Conferir e pagar',
      'Banco',
      'Confira para quem vai e quanto é. Se estiver certo, pague.',
      'O comprovante mostra o saldo antes e o saldo agora.',
      'pix',
    ],
    responder(m.perguntas, 'Leia o comprovante e responda embaixo.'),
  ],
  faz: [...(m.quem ? [`contato ${m.quem[0]}`] : []), `pago ${m.valor}`, `pix ${m.valor}`],
  confere: [
    ...(m.quem ? [['contato', String(m.quem[0]), m.quem[1], m.quem[2]] as Regra] : []),
    [
      'pix',
      String(m.valor),
      m.conta?.[2] ?? `O Pix precisa ser de ${reais(m.valor)}. Faça outro com o valor certo.`,
      m.conta?.[3],
    ] as Regra,
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})

/** Avançar no tempo, um período de cada vez: guardar, gastar, juros ou parcelas. */
export const avancar = (
  m: Historia & {
    /** No plural: Semanas, Meses, Parcelas. */
    periodo: string
    /** No singular, para os passos: "a semana", "o mês", "a parcela". */
    um: string
    inicio: number
    conta:
      | { tipo: 'soma'; valor: number }
      | { tipo: 'juro'; porcento: number; composto: boolean; comparar?: boolean }
    rotulo: string
    titulo?: string
    max: number
    ate: number
    linha?: { valor: number; nome: string }
    /** O passo, quando a pessoa descobre onde parar. */
    passo?: [titulo: string, fala: string, dica: string]
    falta: string
    enganos?: Record<string, string>
    app?: 'Banco' | 'Investimentos'
  },
): Missao => {
  const app = m.app ?? 'Banco'
  const nome = minuscula(m.periodo)
  return {
    nome: m.nome,
    fala: m.fala,
    dica: m.dica ?? 'Avance um de cada vez e veja o que muda de um para o outro.',
    apps: `${app}, Calculadora`,
    painel: {
      tipo: 'periodos',
      nome: m.periodo,
      max: m.max,
      inicio: m.inicio,
      conta: m.conta,
      rotulo: m.rotulo,
      ...(m.titulo ? { titulo: m.titulo } : {}),
      ...(m.linha ? { linha: m.linha } : {}),
    },
    passos: [
      m.passo
        ? [m.passo[0], app, m.passo[1], m.passo[2], 'periodos']
        : [
            `Avançar ${m.ate} ${nome}`,
            app,
            `Em ${app}, avance até ${m.um} ${m.ate}, um passo de cada vez.`,
            'Leia o valor a cada avanço. O gráfico mostra o caminho.',
            `periodos=${m.ate}`,
          ],
      responder(m.perguntas, 'Leia o valor e responda embaixo.'),
    ],
    faz: [`periodos ${m.ate}`],
    confere: [['periodos', String(m.ate), m.falta, m.enganos] as Regra],
    perguntas: m.perguntas,
    fim: m.fim,
  }
}

/** Duas ou três edições do jornal: ler todas, deixar a última aberta e comparar. */
export const edicoes = (
  m: Historia & { edicoes: [nome: string, manchete: string, texto: string][] },
): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'Compare a mesma informação nas edições: taxa com taxa, preço com preço.',
  apps: 'Jornal, Calculadora',
  painel: {
    tipo: 'jornal',
    edicoes: m.edicoes.map(([nome, manchete, texto]) => ({ nome, manchete, texto })),
  },
  passos: [
    ...m.edicoes.map(
      ([nome], i) =>
        [
          `Ler ${minuscula(nome)}`,
          'Jornal',
          i ? `Agora toque em ${nome} e veja o que mudou.` : `Toque em ${nome} e leia os números.`,
          'Os números estão na manchete e no texto.',
          m.edicoes
            .slice(0, i + 1)
            .map((_, n) => `linha:${n}`)
            .join(' + '),
        ] as Passo,
    ),
    responder(m.perguntas, 'Compare as edições e responda embaixo.'),
  ],
  faz: m.edicoes.map((_, i) => `linha ${i}`),
  confere: [
    ...m.edicoes.map(([nome], i) => [`linha:${i}`, 'sim', `Falta tocar em ${nome}.`] as Regra),
    ['linha', String(m.edicoes.length - 1), 'Deixe aberta a edição mais recente.'],
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})

/** Os momentos de um investimento, um a um, com o caixa ao lado. */
export const momentos = (m: Historia & { itens: [nome: string, valor: number][] }): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica ?? 'O que sai do caixa diminui. O que entra aumenta. O resultado junta tudo.',
  apps: 'Investimentos, Calculadora',
  painel: { tipo: 'momentos', itens: m.itens.map(([nome, valor]) => ({ nome, valor })) },
  passos: [
    ...m.itens.map(
      ([nome, valor], i) =>
        [
          nome,
          'Investimentos',
          `Toque em ${nome}. ${valor < 0 ? 'Saem' : 'Entram'} ${reais(Math.abs(valor))}.`,
          'Os momentos seguem a ordem em que aconteceram.',
          m.itens
            .slice(0, i + 1)
            .map((_, n) => `mes:${n + 1}`)
            .join(' + '),
        ] as Passo,
    ),
    responder(m.perguntas, 'O caixa está completo. Responda embaixo.'),
  ],
  faz: m.itens.map((_, i) => `mes ${i + 1}`),
  confere: [
    ...m.itens.map(([nome], i) => [`mes:${i + 1}`, 'sim', `Falta abrir ${nome}.`] as Regra),
    [
      'mes',
      String(m.itens.length),
      `Termine no último momento, ${minuscula(m.itens.at(-1)?.[0] ?? '')}, para ver o resultado.`,
    ],
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})
