/**
 * O BLOCO "CONHEÇA A AULA" (11/12/2026): uma experiência guiada que ensina a criança a usar o
 * ambiente da aula, apontando para os controles DE VERDADE da parte em que o bloco está.
 *
 * São cinco temas, um por peça da aula. A mesma experiência serve a todas as faixas: a autoria
 * coloca o bloco uma vez e quem joga decide o jeito pela faixa da criança (`estiloConheca`):
 * - `mostra` (Faísca): o Zappy faz o gesto primeiro e a criança repete;
 * - `tenta` (Explorador): a criança procura sozinha e pede "Mostrar como" se precisar;
 * - `dicas` (Construtor em diante e adultos): dicas curtas, com "Pular tudo".
 *
 * Nunca é critério de conclusão e nunca trava a parte (como a fala do Zappy). Feita, fica gravada
 * no progresso do bloco (`answers.conheca` = o próprio tema), e o members avisa a aula de que o tema
 * já foi feito em qualquer aula, para não repetir.
 *
 * Contrato PURO, sem framework: core, members, admin e member-shell leem as mesmas listas.
 */
import type { AgeBand } from '../age-bands/vocabulary'

export const CONHECA_TEMAS = ['video', 'experiencia', 'jogo', 'estudio', 'botoes'] as const
export type ConhecaTema = (typeof CONHECA_TEMAS)[number]

export interface ConhecaBlock {
  kind: 'conheca'
  tema: ConhecaTema
}

export type ConhecaEstilo = 'mostra' | 'tenta' | 'dicas'

/**
 * Os controles que um passo pode apontar. O member-shell sabe achar cada um na parte e reconhecer
 * o gesto da criança; um alvo que não existe na parte (ex.: divisória que não dá para arrastar)
 * faz o passo ser pulado.
 */
export const CONHECA_ALVOS = [
  'video-tela-cheia',
  'video-sair-tela-cheia',
  'experiencia-ampliar',
  'experiencia-descobrir',
  'experiencia-voltar',
  'jogo-ampliar',
  'jogo-video-maior',
  'jogo-voltar',
  'editor-expandir',
  'editor-mexer',
  'editor-reduzir',
  'divisoria',
  'ajuda',
] as const
export type ConhecaAlvo = (typeof CONHECA_ALVOS)[number]

/** Os desenhos que a pergunta do fim pode mostrar (o member-shell tem um ícone para cada). */
export type ConhecaIcone =
  | 'expand'
  | 'shrink'
  | 'volume'
  | 'pause'
  | 'help'
  | 'back'
  | 'plus'
  | 'minus'
  | 'sparkles'

export interface ConhecaPasso {
  alvo: ConhecaAlvo
  /** A fala de cada estilo. Uma ação por fala; a criança da Faísca ouve, as outras leem. */
  fala: Record<ConhecaEstilo, string>
}

export interface ConhecaRoteiro {
  tema: ConhecaTema
  /** O nome que aparece no cartão e no Admin. */
  titulo: string
  /** O convite do Zappy no cartão. */
  convite: string
  /** Os passos em palavras, para o cartão e o plano do Explorador. */
  resumo: readonly string[]
  passos: readonly ConhecaPasso[]
  adesivo: string
  /** A pergunta do fim do estilo `tenta` (contar o que aprendeu); errar só mostra a certa. */
  pergunta: { texto: string; opcoes: readonly { icone: ConhecaIcone; certa: boolean }[] }
  /** O que o Admin mostra ao escolher o tema. */
  descricao: string
}

export const CONHECA_ROTEIROS: Readonly<Record<ConhecaTema, ConhecaRoteiro>> = {
  video: {
    tema: 'video',
    titulo: 'Conheça o vídeo',
    convite: 'Vamos conhecer o vídeo?',
    resumo: ['Deixar o vídeo grande', 'Deixar o vídeo pequeno'],
    passos: [
      {
        alvo: 'video-tela-cheia',
        fala: {
          mostra: 'Olha: este botão deixa o vídeo grande. Agora toque você!',
          tenta: 'Um destes botões deixa o vídeo grande. Qual será? Procure e toque nele.',
          dicas: 'Tela cheia deixa o vídeo do tamanho da tela.',
        },
      },
      {
        alvo: 'video-sair-tela-cheia',
        fala: {
          mostra: 'Isso! Agora toque aqui para o vídeo voltar.',
          tenta: 'O vídeo ficou grande. Agora faça ele voltar ao tamanho de antes.',
          dicas: 'Para voltar, use o mesmo botão ou a tecla Esc.',
        },
      },
    ],
    adesivo: 'Adesivo do vídeo',
    pergunta: {
      texto: 'Qual botão deixa o vídeo grande?',
      opcoes: [
        { icone: 'expand', certa: true },
        { icone: 'volume', certa: false },
        { icone: 'pause', certa: false },
      ],
    },
    descricao: 'Deixar o vídeo grande e pequeno. Coloque numa parte com vídeo.',
  },
  experiencia: {
    tema: 'experiencia',
    titulo: 'Conheça a experiência',
    convite: 'Vamos conhecer a experiência?',
    resumo: ['Ampliar a experiência', 'Tocar para descobrir', 'Voltar à aula'],
    passos: [
      {
        alvo: 'experiencia-ampliar',
        fala: {
          mostra: 'Toque em Ampliar experiência para ver maior.',
          tenta: 'Deixe a experiência maior. Procure o botão de ampliar.',
          dicas: 'Ampliar experiência abre a experiência na tela toda.',
        },
      },
      {
        alvo: 'experiencia-descobrir',
        fala: {
          mostra: 'Tem uma coisa escondida. Toque para descobrir!',
          tenta: 'Explore a cena e descubra uma coisa nova.',
          dicas: 'Cada descoberta acende no contador.',
        },
      },
      {
        alvo: 'experiencia-voltar',
        fala: {
          mostra: 'Agora toque em Voltar à aula.',
          tenta: 'Volte para a aula quando terminar.',
          dicas: 'Voltar à aula fecha a experiência sem perder o que você descobriu.',
        },
      },
    ],
    adesivo: 'Adesivo da experiência',
    pergunta: {
      texto: 'Qual botão deixa a experiência grande?',
      opcoes: [
        { icone: 'expand', certa: true },
        { icone: 'help', certa: false },
        { icone: 'back', certa: false },
      ],
    },
    descricao:
      'Ampliar, descobrir e voltar. Coloque numa parte com uma experiência de tocar e descobrir.',
  },
  jogo: {
    tema: 'jogo',
    titulo: 'Conheça o jogo',
    convite: 'Vamos conhecer o jogo?',
    resumo: ['Ampliar o jogo', 'Vídeo pequeno no canto', 'Voltar à aula'],
    passos: [
      {
        alvo: 'jogo-ampliar',
        fala: {
          mostra: 'Toque em Ampliar jogo para jogar grande.',
          tenta: 'Deixe o jogo grande para jogar melhor.',
          dicas: 'Ampliar jogo abre o jogo na tela toda.',
        },
      },
      {
        alvo: 'jogo-video-maior',
        fala: {
          mostra: 'O vídeo ficou pequeno no canto. Toque no + para ele crescer.',
          tenta: 'O vídeo ficou no canto. Faça ele crescer um pouco.',
          dicas: 'Enquanto você joga, o vídeo fica no canto. O + e o − mudam o tamanho.',
        },
      },
      {
        alvo: 'jogo-voltar',
        fala: {
          mostra: 'Agora toque em Voltar à aula.',
          tenta: 'Volte para a aula.',
          dicas: 'Voltar à aula fecha o jogo.',
        },
      },
    ],
    adesivo: 'Adesivo do jogo',
    pergunta: {
      texto: 'Qual botão faz o vídeo pequeno crescer?',
      opcoes: [
        { icone: 'plus', certa: true },
        { icone: 'minus', certa: false },
        { icone: 'pause', certa: false },
      ],
    },
    descricao: 'Ampliar o jogo, o vídeo pequeno no canto e voltar. Coloque numa parte com jogo.',
  },
  estudio: {
    tema: 'estudio',
    titulo: 'Conheça o Estúdio',
    convite: 'Vamos conhecer a ferramenta?',
    resumo: ['Expandir', 'Fazer uma mudança', 'Reduzir'],
    passos: [
      {
        alvo: 'editor-expandir',
        fala: {
          mostra: 'Toque em Expandir para a ferramenta ficar grande.',
          tenta: 'Deixe a ferramenta grande para trabalhar com espaço.',
          dicas: 'Expandir abre a ferramenta na tela toda.',
        },
      },
      {
        alvo: 'editor-mexer',
        fala: {
          mostra: 'Agora faça uma mudança. Toque e experimente!',
          tenta: 'Faça uma mudança no seu projeto.',
          dicas: 'O que você faz é guardado sozinho.',
        },
      },
      {
        alvo: 'editor-reduzir',
        fala: {
          mostra: 'Toque em Reduzir para voltar à aula.',
          tenta: 'Volte a ferramenta para o tamanho da aula.',
          dicas: 'Reduzir volta para a aula com o projeto do jeito que ficou.',
        },
      },
    ],
    adesivo: 'Adesivo do Estúdio',
    pergunta: {
      texto: 'Qual botão deixa a ferramenta grande?',
      opcoes: [
        { icone: 'expand', certa: true },
        { icone: 'shrink', certa: false },
        { icone: 'help', certa: false },
      ],
    },
    descricao: 'Expandir, mexer e reduzir o Estúdio, o Pinta ou o Molda da parte.',
  },
  botoes: {
    tema: 'botoes',
    titulo: 'Conheça os botões',
    convite: 'Vamos conhecer os botões da aula?',
    resumo: ['Mudar o tamanho dos dois lados', 'Pedir ajuda'],
    passos: [
      {
        alvo: 'divisoria',
        fala: {
          mostra: 'Arraste esta faixa para o lado. Um lado cresce e o outro diminui.',
          tenta: 'Esta faixa muda o tamanho dos dois lados. Arraste para experimentar.',
          dicas: 'Arraste a divisória para dar mais espaço a um dos lados.',
        },
      },
      {
        alvo: 'ajuda',
        fala: {
          mostra: 'Ficou com dúvida? Toque em Preciso de ajuda.',
          tenta: 'Encontre o botão para pedir ajuda e toque nele.',
          dicas: 'Preciso de ajuda manda sua dúvida para quem acompanha você.',
        },
      },
    ],
    adesivo: 'Adesivo dos botões',
    pergunta: {
      texto: 'Qual botão pede ajuda?',
      opcoes: [
        { icone: 'help', certa: true },
        { icone: 'back', certa: false },
        { icone: 'expand', certa: false },
      ],
    },
    descricao: 'A divisória entre os dois lados e o Preciso de ajuda. Serve em qualquer parte.',
  },
}

/** O fim de toda experiência: a fala que leva ao Próxima parte de verdade. */
export const CONHECA_FIM: Readonly<Record<ConhecaEstilo, string>> = {
  mostra: 'Você ganhou o adesivo! Toque em Próxima parte para seguir.',
  tenta: 'Você ganhou o adesivo! Quando quiser, siga para a próxima parte.',
  dicas: 'Pronto. Siga para a próxima parte quando quiser.',
}

export function isConhecaTema(value: unknown): value is ConhecaTema {
  return typeof value === 'string' && (CONHECA_TEMAS as readonly string[]).includes(value)
}

/** O jeito da experiência pela faixa. Sem faixa (gamificação fora do ar): as dicas. */
export function estiloConheca(band: AgeBand | string | null | undefined): ConhecaEstilo {
  if (band === 'faisca') return 'mostra'
  if (band === 'explorador') return 'tenta'
  return 'dicas'
}

/** O bloco salvo é válido? `null` quando sim; a frase do problema quando não. */
export function conhecaBlockIssue(content: unknown): string | null {
  if (typeof content !== 'object' || content === null || Array.isArray(content))
    return 'O bloco Conheça a aula está vazio.'
  const c = content as Record<string, unknown>
  if (c.kind !== 'conheca') return 'O bloco não é um Conheça a aula.'
  if (!isConhecaTema(c.tema)) return 'Escolha o que a criança vai conhecer.'
  if (Object.keys(c).some((key) => key !== 'kind' && key !== 'tema'))
    return 'O bloco Conheça a aula só guarda o tema.'
  return null
}

/**
 * O tema combina com a parte? Só AVISA a autoria (não impede publicar): a experiência pula os
 * passos cujo controle a parte não tem, e um tema sem nada para mostrar fica vazio.
 */
export function conhecaParteIssue(
  tema: ConhecaTema,
  blocosDaParte: readonly { kind?: unknown; content?: unknown }[],
): string | null {
  const kinds = blocosDaParte.map((b) => {
    const content = b.content as Record<string, unknown> | undefined
    return { kind: content?.kind ?? b.kind, content }
  })
  const tem = (kind: string) => kinds.some((b) => b.kind === kind)
  const atividade = (type: string) =>
    kinds.some(
      (b) =>
        b.kind === 'interactive' &&
        typeof b.content?.activity === 'object' &&
        (b.content.activity as Record<string, unknown> | null)?.type === type,
    )
  if (tema === 'video' && !tem('video'))
    return 'Conheça o vídeo precisa de um vídeo na mesma parte.'
  if (tema === 'experiencia' && !atividade('experimentation'))
    return 'Conheça a experiência precisa de uma experiência de tocar e descobrir na mesma parte.'
  if (tema === 'jogo' && !atividade('project-play'))
    return 'Conheça o jogo precisa de um jogo pronto na mesma parte.'
  if (tema === 'estudio' && !tem('studio') && !tem('pinta') && !tem('molda'))
    return 'Conheça o Estúdio precisa de um Estúdio, Pinta ou Molda na mesma parte.'
  return null
}
