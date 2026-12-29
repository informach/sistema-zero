import type { AgeBand } from '@sistemazero/core/age-bands'
import { Blocks, Box, Lightbulb, Music, Palette } from 'lucide-react'
import type { FerramentaDeCriar } from '../figura-da-ferramenta'
import { type CorDeFuncao, desde, passo } from '../regua'
import type { Icone } from '../tipos'

export type { FerramentaDeCriar }

interface Palavras {
  nome: string
  cor: CorDeFuncao
  icone: Icone
  /** "um jogo", "uma ideia": muda o jeito de concordar das outras frases. */
  feminino?: true
  um: string
  varios: string
  /** No fecho, quando a galeria tem mais do que `varios`: as criações do Molda. */
  tudo?: string
  /** Embaixo da conta, no fecho. */
  sozinho?: string
  /** A fala do Zappy na Faísca, com criações. */
  convite: string
  /** Na primeira vez, até o Explorador. */
  primeira: { faisca: string; explorador: string }
  /** Na primeira vez, do Construtor em diante: o título e a frase. */
  vazia: Partial<Record<AgeBand, readonly [string, string]>>
  /** Na abertura do Construtor e do Inventor. */
  nivel: { construtor: string; inventor: string }
  frase: string
  novo: { faisca: string; explorador: string; construtor: string; arquiteto: string }
  /** Quando a galeria não veio: criar mesmo assim. */
  mesmoAssim: { faisca: string; explorador: string }
  /** No cartão tracejado de começar do Realizador. */
  dica: string
  busca?: string
  abrir: string
  /** O nome da coluna do tipo na tabela, quando não é "Tipo". */
  coluna?: string
}

/** O que muda de uma ferramenta para a outra: a cor, o desenho e as palavras. */
export const ASSUNTO: Readonly<Record<FerramentaDeCriar, Palavras>> = {
  estudio: {
    nome: 'Estúdio',
    cor: 'azul',
    icone: Blocks,
    um: 'jogo',
    varios: 'jogos',
    sozinho: 'A foto da capa aparece quando você sai do editor.',
    convite: 'Toque num jogo para continuar. Ou comece um novo!',
    primeira: {
      faisca: 'Ainda não tem jogo aqui. Toque em Criar um jogo e faça o primeiro!',
      explorador: 'Vamos fazer o seu primeiro jogo? Você monta blocos e o jogo acontece no palco.',
    },
    vazia: {
      construtor: ['Nenhum projeto ainda', 'Comece em “Novo projeto”: um jogo com regras e fases.'],
      arquiteto: ['Nenhum projeto ainda', 'Use “Novo projeto” para começar.'],
      visionario: ['Seu portfólio ainda está vazio', 'Crie o primeiro trabalho em “Novo projeto”.'],
      realizador: ['Você ainda não tem projetos', 'Crie o primeiro!'],
    },
    nivel: { construtor: 'Jogo 2D', inventor: 'Jogo 2D e 3D' },
    frase: 'Monte jogos com blocos: regras, valores e fases.',
    novo: {
      faisca: 'Criar um jogo',
      explorador: 'Fazer um jogo novo',
      construtor: 'Novo projeto',
      arquiteto: 'Novo projeto',
    },
    mesmoAssim: { faisca: 'Criar mesmo assim', explorador: 'Fazer um jogo novo' },
    dica: 'Comece do zero no Estúdio.',
    busca: 'Procurar jogo',
    abrir: 'Abrir',
  },
  pinta: {
    nome: 'Pinta',
    cor: 'roxo',
    icone: Palette,
    um: 'desenho',
    varios: 'desenhos',
    sozinho: 'Tudo é guardado sozinho enquanto você desenha.',
    convite: 'Toque num desenho para continuar. Ou faça um novo!',
    primeira: {
      faisca: 'Vamos fazer o seu primeiro desenho?',
      explorador: 'O que você quer desenhar primeiro? Depois ele pode entrar no seu jogo!',
    },
    vazia: {
      construtor: [
        'Nenhum desenho ainda',
        'Comece em “Novo projeto”: um personagem, um cenário, peças ou um mapa.',
      ],
      arquiteto: [
        'Nenhum desenho ainda',
        'Use “Criar novo” para começar, ou “Trazer um arquivo” para abrir um arquivo do Pinta.',
      ],
      visionario: [
        'Seu portfólio ainda está vazio',
        'Crie o primeiro trabalho em “Criar novo” ou traga um arquivo do Pinta.',
      ],
      realizador: [
        'Nada por aqui ainda',
        'Toque em “Criar novo” para começar o seu primeiro desenho!',
      ],
    },
    nivel: { construtor: 'Completo', inventor: 'Completo' },
    frase: 'Desenhe com camadas, quadros e mapas.',
    novo: {
      faisca: 'Desenhar',
      explorador: 'Fazer um desenho novo',
      construtor: 'Novo projeto',
      arquiteto: 'Criar novo',
    },
    mesmoAssim: { faisca: 'Desenhar mesmo assim', explorador: 'Fazer um desenho novo' },
    dica: 'Comece um desenho do zero.',
    busca: 'Procurar por nome, tipo ou jogo',
    abrir: 'Abrir',
  },
  molda: {
    nome: 'Molda',
    cor: 'teal',
    icone: Box,
    um: 'modelo',
    varios: 'modelos',
    tudo: 'criações',
    sozinho: 'Tudo é guardado sozinho enquanto você cria.',
    convite: 'Toque num modelo para continuar. Ou monte um novo!',
    primeira: {
      faisca: 'Vamos montar o seu primeiro modelo?',
      explorador: 'Aqui você junta formas e faz coisas em 3D. Dá para girar e ver atrás!',
    },
    vazia: {
      construtor: [
        'Nenhuma criação ainda',
        'Comece em “Novo projeto”: um modelo, uma textura ou um céu.',
      ],
      arquiteto: [
        'Nenhuma criação ainda',
        'Use “Criar novo” para começar, ou “Trazer um arquivo” para abrir um arquivo do Molda.',
      ],
      visionario: [
        'Seu portfólio ainda está vazio',
        'Crie o primeiro trabalho em “Criar novo” ou traga um arquivo do Molda.',
      ],
      realizador: [
        'Nada por aqui ainda',
        'Toque em “Criar novo” para montar a sua primeira criação!',
      ],
    },
    nivel: { construtor: 'Intermediário', inventor: 'Intermediário' },
    frase: 'Modele em 3D com vistas e materiais.',
    novo: {
      faisca: 'Montar',
      explorador: 'Fazer um modelo novo',
      construtor: 'Novo projeto',
      arquiteto: 'Criar novo',
    },
    mesmoAssim: { faisca: 'Montar mesmo assim', explorador: 'Fazer um modelo novo' },
    dica: 'Um modelo, uma textura ou um céu.',
    busca: 'Procurar por nome ou tipo',
    abrir: 'Abrir',
  },
  pensa: {
    nome: 'Pensa',
    cor: 'laranja',
    icone: Lightbulb,
    feminino: true,
    um: 'ideia',
    varios: 'ideias',
    convite: 'Toque numa ideia para continuar a história. Ou comece uma nova!',
    primeira: {
      faisca: 'Vamos contar a sua primeira ideia?',
      explorador: 'Todo jogo começa com uma ideia. A gente pensa em três quadros!',
    },
    vazia: {
      construtor: ['Nenhum quadro ainda', 'Comece em “Novo projeto”: o plano do jogo com o Zappy.'],
      arquiteto: [
        'Nenhum quadro ainda',
        'Use “Nova ideia” para começar, ou “Abrir cópia de um quadro”.',
      ],
      visionario: ['Seu portfólio ainda está vazio', 'Crie o primeiro quadro em “Nova ideia”.'],
      realizador: ['Nenhum quadro', 'Crie um em “Nova ideia” ou abra a cópia de um quadro.'],
    },
    nivel: { construtor: 'Com o Zappy', inventor: 'Com o Zappy' },
    frase: 'Planeje com o quadro e o Zappy.',
    novo: {
      faisca: 'Nova ideia',
      explorador: 'Pensar uma ideia nova',
      construtor: 'Novo projeto',
      arquiteto: 'Nova ideia',
    },
    mesmoAssim: { faisca: 'Pensar mesmo assim', explorador: 'Pensar uma ideia nova' },
    dica: 'Desenhe, escreva ou junte imagens.',
    abrir: 'Abrir quadro',
  },
  sonora: {
    nome: 'Sonora',
    cor: 'rosa',
    icone: Music,
    feminino: true,
    um: 'música',
    varios: 'músicas',
    sozinho: 'Tudo é guardado sozinho enquanto você cria.',
    convite: 'Toque numa música para continuar. Ou faça uma nova!',
    primeira: {
      faisca: 'Vamos fazer a sua primeira música?',
      explorador: 'Vamos fazer a sua primeira música? Cada cor é um som!',
    },
    vazia: {
      construtor: ['Nenhuma música ainda', 'Comece em “Novo projeto” e faça a primeira.'],
      arquiteto: ['Nenhuma música ainda', 'Use “Nova música” para começar.'],
      visionario: ['Seu portfólio ainda está vazio', 'Crie a primeira música em “Nova música”.'],
      realizador: ['Nada por aqui ainda', 'Toque em “Nova música” para começar a primeira.'],
    },
    nivel: { construtor: 'Melodia e ritmo', inventor: 'Duas partes' },
    frase: 'Monte músicas e sons para os seus jogos.',
    novo: {
      faisca: 'Fazer música',
      explorador: 'Fazer uma música nova',
      construtor: 'Novo projeto',
      arquiteto: 'Nova música',
    },
    mesmoAssim: { faisca: 'Fazer mesmo assim', explorador: 'Fazer uma música nova' },
    dica: 'Melodia, ritmo e efeitos.',
    busca: 'Procurar música',
    abrir: 'Abrir',
    coluna: 'Som',
  },
}

/** As frases que são as mesmas em todas as ferramentas, com a palavra e a concordância de cada uma. */
export function frasesDaGaleria(ferramenta: FerramentaDeCriar) {
  const { um, varios, feminino, tudo } = ASSUNTO[ferramenta]
  const [o, este, ele, nenhum] = feminino
    ? ['a', 'esta', 'ela', 'nenhuma']
    : ['o', 'este', 'ele', 'nenhum']
  const Este = maiuscula(este)
  const Ele = maiuscula(ele)
  return {
    titulo: feminino ? `Minhas ${varios}` : `Meus ${varios}`,
    todos: feminino ? `Todas as minhas ${varios}` : `Todos os meus ${varios}`,
    naoVieram: `${feminino ? 'Suas' : 'Seus'} ${varios} não vieram agora`,
    guardados: `${Ele}s continuam guardad${o}s.`,
    sumiu: `${Este} ${um} não está mais aqui`,
    naCaixa: `${Ele} pode estar na caixa “Tirei daqui”.`,
    escolhaOutro: `Escolha ${feminino ? 'outra' : 'outro'} na sua galeria.`,
    tirou: `Tirei ${este} ${um} daqui.`,
    apagar: `Apagar ${este} ${um} de vez?`,
    apagou: `Apaguei ${este} ${um}.`,
    naoTirou: `Não deu para tirar agora. ${maiuscula(o)} ${um} continua aqui.`,
    voltou: `${maiuscula(o)} ${um} voltou.`,
    naoCriou: `Não deu para criar ${feminino ? `uma ${um} nova` : `o ${um}`} agora`,
    cheia: `Tire ${feminino ? 'uma' : 'um'} ${um} que você não usa mais. ${Ele} espera 30 dias na caixa.`,
    repetido: `Você já tem ${feminino ? 'uma' : 'um'} ${um} com esse nome. Escolha outro.`,
    mexeu: `Você mexeu n${ele} `,
    nenhum: `${maiuscula(nenhum)} ${um}`,
    vieram: `${feminino ? 'as suas' : 'os seus'} ${varios}`,
    verTodos: feminino ? 'Ver todas' : 'Ver todos',
    ultimos: feminino ? 'Últimas' : 'Últimos',
    antigos: feminino ? 'Mais antigas' : 'Mais antigos',
    /** O fone de cada música: toca sem abrir. */
    ouvir: (nome: string) => `Ouvir ${o} ${um} ${nome}`,
    parar: (nome: string) => `Parar ${o} ${um} ${nome}`,
    /** No fecho, do Construtor em diante. A conta só é citada quando ela já guardou tudo. */
    guardadas: (quantos: number, naConta: boolean) => {
      const onde = naConta ? 'na sua conta' : 'neste aparelho'
      return quantos === 1
        ? `1 ${tudo ? 'criação' : um} guardad${tudo ? 'a' : o} ${onde}`
        : quantos
          ? `${quantos} ${tudo ?? varios} guardad${tudo ? 'a' : o}s ${onde}`
          : `${tudo ? 'Nenhuma criação' : `${maiuscula(nenhum)} ${um}`} ainda ${onde}`
    },
  }
}

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

export type OrdemDaGaleria = 'recentes' | 'nome' | 'antigos'

/** A busca só aparece no Explorador com mais criações do que cabe olhar. */
export const BUSCA_A_PARTIR_DE = 13

/** O que a galeria tem em cada faixa. O desenho vem da régua; aqui só mora o que aparece ou não. */
export function regrasDaGaleria(ferramenta: FerramentaDeCriar, faixa: AgeBand) {
  const jovem = desde(faixa, 'construtor')
  const emTabela = faixa === 'construtor' || faixa === 'inventor'
  const recentes = { id: 'recentes', nome: 'Mais recentes' } as const
  const ordens: readonly { id: OrdemDaGaleria; nome: string }[] = !jovem
    ? faixa === 'faisca'
      ? []
      : [
          { id: 'recentes', nome: frasesDaGaleria(ferramenta).ultimos },
          { id: 'nome', nome: 'Por nome' },
        ]
    : ferramenta === 'estudio'
      ? [recentes, { id: 'nome', nome: 'Nome (A a Z)' }]
      : emTabela || ferramenta === 'sonora' || (ferramenta === 'pensa' && faixa === 'realizador')
        ? [
            recentes,
            { id: 'nome', nome: 'Por nome' },
            { id: 'antigos', nome: frasesDaGaleria(ferramenta).antigos },
          ]
        : []
  return {
    jovem,
    /** Quem ainda não lê ouve o nome de cada criação, que traz o selo do tipo. */
    ouveCada: faixa === 'faisca',
    emTabela,
    ordens,
    colunas: passo<3 | 4>(faixa, { faisca: 3, arquiteto: 4, visionario: 3, realizador: 4 }) ?? 3,
    busca: jovem
      ? ASSUNTO[ferramenta].busca
        ? 1
        : null
      : faixa === 'faisca'
        ? null
        : BUSCA_A_PARTIR_DE,
    /** Quantas criações aparecem de cada vez. Até o Explorador, o "Ver mais" mostra todas. */
    porVez: jovem ? 60 : 6,
    /** A caixa "Tirei daqui". Na Faísca quem traz de volta é um adulto, pela Família. */
    caixa: faixa !== 'faisca',
    /** No "⋯", com a palavra embaixo de cada criação, ou só dentro da ferramenta (o Pensa). */
    acoes:
      !jovem || ferramenta === 'estudio' ? 'opcoes' : ferramenta === 'pensa' ? 'dentro' : 'a-vista',
    /** No Estúdio, o nome muda na própria lista. */
    nomeNoLugar: jovem && ferramenta === 'estudio',
    /** O botão amarelo de começar vai para o alto. */
    comecoNoAlto: desde(faixa, 'arquiteto'),
    /** O cartão tracejado de começar, que abre a galeria original. */
    cartaoDeComecar: faixa === 'realizador',
  } as const
}
