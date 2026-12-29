/**
 * As peças com que os vídeos da trilha "Criação de Jogos · Explorador" são escritos.
 *
 * A receita de cada bloco (direção de 24/12/2026, DIRETRIZES-PEDAGOGICAS.md, "A receita para explicar um
 * bloco"), na ordem:
 *   1. o que a gente quer que aconteça;
 *   2. onde o bloco mora: a cor da gaveta e a figura dela (`abre`);
 *   3. como ele é e como se chama (`mostra`);
 *   4. o que ele faz (`faz`);
 *   5. o toque, e o que mudou na mesa (`toca`);
 *   6. cada figura ou número de dentro: o que quer dizer e como muda (`muda`);
 *   7. a pergunta, o tempo de pensar, o teste e o porquê (`pensa`, `rodar`, `roda`).
 * "Agora é a sua vez!" repete o lugar e a figura, um gesto por frase, e termina perguntando pelo que a
 * criança vai ver no palco. `receita-dos-blocos.test.ts` confere a receita em todas as partes.
 */
import type { LinhaDaCena } from '../faixa-faisca-cena-viva-videos'

export const HELENA = 'helena'
export const ZAPPY = 'zappy'
export const DEDE = 'dede-crianca'
/** O Dedé de 12 anos, a idade dele na turma do Explorador. O robô explorador foi desenhado com ele. */
export const DEDE_12 = 'dede-inventor'
export const DEBINHA = 'debinha-crianca'
export const ESTUDIO = 'estudio-cena-viva'
export const PINTA = 'pinta-do-explorador'

export const OI = '[upbeat, welcoming voice]'
export const ENERGIA = '[engaging, energetic, conversational voice]'
export const ANIMA = '[upbeat, encouraging voice]'
export const CURIOSA = '[curious]'
export const PENSATIVA = '[thoughtful]'
export const ALEGRE = '[pleased, lively voice]'
export const VIVA = '[interested, animated voice]'
export const CALMA = '[confident, clear, unhurried voice]'
export const APOIO = '[reassuring, encouraging voice]'

export type Pose = LinhaDaCena['poses'][number]
/**
 * `ver`: mínimo excepcional de silêncio para uma ação que precisa continuar sozinha. A mão acompanha a fala.
 * `ancora`: só quando a frase se repete no clipe. Ela pode começar no fim da frase anterior.
 */
export type Batida = Omit<LinhaDaCena, 'ancora'> & { diz: string; ver?: number; ancora?: string }
export type Parte = string | Batida
export interface Rascunho {
  titulo: string
  cenario: string
  partes: readonly Parte[]
  terminaEm: string
}
export interface FalasDoCurso {
  slug: string
  clipes: readonly Rascunho[]
}

// ── o que a criança vê no Estúdio ────────────────────────────────────────────────────────────
/** A cor, o nome e a figura de cada gaveta. A fala diz sempre a cor e a figura. */
export const GAVETAS = {
  quando: { cor: 'amarela', nome: 'Quando', figura: 'bandeira' },
  mover: { cor: 'azul', nome: 'Mover', figura: 'seta' },
  jeito: { cor: 'roxa', nome: 'Jeito', figura: 'carinha' },
  som: { cor: 'rosa', nome: 'Som', figura: 'música' },
  repetir: { cor: 'laranja', nome: 'Repetir e decidir', figura: 'setas que dão a volta' },
  cena: { cor: 'verde', nome: 'Cena', figura: 'estrela' },
} as const
export type Gaveta = keyof typeof GAVETAS
/** O desenho de cada bloco (`packages/core/src/cena-art/icons.ts`) nas palavras da fala. */
export const BLOCOS = {
  Começar: { gaveta: 'quando', figura: 'bandeirinha' },
  'Ao tocar': { gaveta: 'quando', figura: 'mãozinha' },
  Encostar: { gaveta: 'quando', figura: 'bolinha' },
  Juntar: { gaveta: 'quando', figura: 'estrela' },
  'Ao acender': { gaveta: 'quando', figura: 'lâmpada' },
  'Na cena': { gaveta: 'quando', figura: 'plaquinha de cinema' },
  Receber: { gaveta: 'quando', figura: 'caixinha' },
  Andar: { gaveta: 'mover', figura: 'pegadas' },
  Pular: { gaveta: 'mover', figura: 'risquinho embaixo' },
  'Ir até': { gaveta: 'mover', figura: 'alvo' },
  Carinha: { gaveta: 'jeito', figura: 'rostinho' },
  Aparecer: { gaveta: 'jeito', figura: 'olho' },
  Virar: { gaveta: 'jeito', figura: 'duas setas' },
  Acender: { gaveta: 'jeito', figura: 'lâmpada' },
  Som: { gaveta: 'som', figura: 'alto-falante' },
  Tocar: { gaveta: 'som', figura: 'notinha' },
  Repetir: { gaveta: 'repetir', figura: 'setas' },
  Esperar: { gaveta: 'repetir', figura: 'relógio' },
  Se: { gaveta: 'repetir', figura: 'ponto de interrogação' },
  'Repetir até': { gaveta: 'repetir', figura: 'bandeirinha' },
  'Ganhar estrela': { gaveta: 'cena', figura: 'estrela' },
  'Começar com': { gaveta: 'cena', figura: 'estrela' },
  'Mais estrelas': { gaveta: 'cena', figura: 'sinal de mais' },
  'Estrelas do começo': { gaveta: 'cena', figura: 'seta que dá a volta' },
  'Menos estrelas': { gaveta: 'cena', figura: 'sinal de menos' },
  Enviar: { gaveta: 'cena', figura: 'caixinha' },
  'Mudar cena': { gaveta: 'cena', figura: 'plaquinha de cinema' },
  Fim: { gaveta: 'cena', figura: 'troféu' },
} as const satisfies Record<string, { gaveta: Gaveta; figura: string }>
export type Bloco = keyof typeof BLOCOS
/** O papel de cada plano na receita. O teste lê estes textos. */
export const FUNCAO = {
  abre: 'abrir a gaveta',
  mostra: 'mostrar o desenho e o nome do bloco',
  faz: 'dizer o que o bloco faz',
  toca: 'pôr o bloco na mesa',
  muda: 'mudar o que está dentro do bloco',
} as const

// ── a professora e os personagens ────────────────────────────────────────────────────────────
export const h = (pose: string, pausaS?: number): Pose =>
  pausaS ? [HELENA, pose, pausaS] : [HELENA, pose]
/** Outro tempo de ver, quando o passo pede mais ou menos que o comum. */
export const calma = (ver: number, batida: Batida): Batida => ({ ...batida, ver })
/** A professora ou os personagens em cena, com o tempo de ver o gesto. */
export const cena = (
  diz: string,
  imagem: string,
  poses: Pose[],
  funcao: string,
  muda?: [string, string],
  ver = 0,
): Batida => ({
  diz,
  ver,
  plano: 'conjunto',
  imagem,
  poses,
  parado: 'cenário',
  funcao,
  ...(muda ? { muda } : {}),
})
/** O Dedé ou a Debinha dizem uma frase curta, no máximo uma vez por curso. */
export const crianca = (quem: string, diz: string, imagem: string): Batida =>
  cena(diz, imagem, [[quem, 'falando']], 'a ideia de uma criança', undefined, 0)
/** O começo de um curso: a Helena se apresenta e o Zappy diz uma frase. */
export const abertura = (diz: string, zappy: string): Parte[] => [
  OI,
  {
    diz: 'Oi! Eu sou a Helena.',
    plano: 'médio da professora',
    imagem: 'A Helena no centro, da cintura para cima, acena. O crachá aparece inteiro.',
    poses: [h('aceno')],
    parado: 'cenário',
    funcao: 'vínculo',
  },
  cena(
    diz,
    'O Zappy entra voando, aceso, e para ao lado da Helena.',
    [h('apontar-d'), [ZAPPY, 'saudacao']],
    'apresentar o companheiro',
    ['zappy', 'mover'],
    0,
  ),
  cena(
    zappy,
    'O Zappy fala, batendo as asas; a Helena olha para ele.',
    [[ZAPPY, 'falando']],
    'convite',
    undefined,
    0,
  ),
]
/** O que a criança vai montar: o palco do jogo entra ao lado da Helena. */
export const promessa = (diz: string, palco: string, imagem: string): Parte[] => [
  ENERGIA,
  cena(diz, imagem, [h('apresentar')], 'mostrar o que ela vai fazer', [palco, 'aparecer']),
]
export const vamos = (imagem: string): Parte[] => [
  ANIMA,
  cena('Vamos começar?', `${imagem} **Pausa de 1 s.**`, [h('escuta', 1)], 'chamar a criança'),
]
/** A aula que continua um jogo: a professora cumprimenta antes de o Estúdio aparecer. */
export const OI_DE_NOVO: Batida = {
  diz: 'Oi!',
  plano: 'médio da professora',
  imagem:
    'A Helena sozinha, no centro, desde o primeiro quadro. Ela acena. O Estúdio só entra na fala seguinte.',
  poses: [h('aceno')],
  parado: 'parede',
  funcao: 'cumprimentar antes de retomar o jogo',
}
/** A pergunta e o tempo de pensar. Nada se mexe. */
export const pensa = (diz: string, imagem: string, s = 3): Batida => ({
  diz,
  plano: 'conjunto',
  imagem: `${imagem} **Pausa de ${s} s.**`,
  poses: [h('escuta', s)],
  parado: 'tudo',
  funcao: 'dar tempo de pensar',
})
/** A criança pensa por 3 s e, ainda sem fala, vê o palco mostrar a resposta. A voz só confirma. */
export const pensaETesta = (diz: string, imagem: string, teste: string, s: number): Batida => ({
  ...pensa(diz, ''),
  imagem: `${imagem} **Pausa de ${String(s).replace('.', ',')} s na fala:** por 3 s nada se mexe. Depois, ${teste}`,
  poses: [[HELENA, 'escuta', s, true]],
})
/** O convite para brincar: a fala para, e os personagens fazem o gesto com a criança. */
export const brinca = (diz: string, imagem: string, s: number, ...outros: Pose[]): Batida => ({
  diz,
  plano: 'conjunto',
  imagem: `${imagem} **Pausa de ${s} s na fala**, com todos em movimento.`,
  poses: [[HELENA, 'escuta', s, true], ...outros],
  parado: 'cenário',
  funcao: 'brincar junto',
})

// ── a tela ───────────────────────────────────────────────────────────────────────────────────
/** Uma coisa da tela em destaque. */
export const ve = (diz: string, alvo: string, imagem: string, ver = 0): Batida => ({
  diz,
  ver,
  plano: 'detalhe',
  alvo,
  imagem,
  poses: [],
  parado: 'Estúdio',
  funcao: 'ligar a fala ao que está na tela',
  muda: [alvo, 'contorno-progressivo'],
})
/** O resultado no palco. */
export const roda = (diz: string, alvo: string, imagem: string, ver = 0): Batida => ({
  diz,
  ver,
  plano: 'próximo',
  alvo,
  imagem,
  poses: [],
  parado: 'Estúdio',
  funcao: 'mostrar o resultado no palco',
  muda: [alvo, 'mover'],
})
export const quem = (diz: string, id: string, nome: string): Batida =>
  ve(
    diz,
    `${id}-na-fileira`,
    `Embaixo do palco, na fileira Personagens, a mão toca ${nome}. A miniatura ganha o contorno dourado.`,
  )
export const rodar = (diz: string, imagem: string, ver = 2): Batida =>
  ve(diz, 'botao-rodar', `A mão toca em Rodar, o botão verde em cima do palco. ${imagem}`, ver)
/** Com o jogo rodando, tocar num personagem é jogar: para mudar alguém de casa, ele precisa parar. */
export const comeco = (diz: string, imagem: string): Batida =>
  ve(
    diz,
    'botao-comeco',
    `A mão toca em Começo, o botão branco com a letra azul, em cima do palco, ao lado de Parar. ${imagem}`,
  )

// ── a receita de um bloco ────────────────────────────────────────────────────────────────────
/** Abrir a gaveta é um passo sozinho. */
export const abre = (diz: string, gaveta: Gaveta): Batida => {
  const { cor, nome, figura } = GAVETAS[gaveta]
  return {
    ...ve(
      diz,
      `gaveta-${gaveta}`,
      `A mão toca na gaveta ${cor}, ${nome}, na coluna da esquerda. A figura dela (${figura}) ganha um contorno, e a gaveta abre e mostra os blocos.`,
    ),
    funcao: FUNCAO.abre,
  }
}
/** O bloco ainda na gaveta: o desenho e o nome, sem ninguém tocar. */
export const mostra = (diz: string, bloco: Bloco): Batida => ({
  ...ve(
    diz,
    `gaveta-${BLOCOS[bloco].gaveta}`,
    `Dentro da gaveta aberta, só o bloco ${bloco} ganha um contorno, com o desenho dele bem de perto. A mão não toca em nada.`,
  ),
  funcao: FUNCAO.mostra,
})
/** O que o bloco faz, com o bloco de perto. */
export const faz = (diz: string, alvo: string, imagem: string, ver = 0): Batida => ({
  ...ve(diz, alvo, imagem, ver),
  funcao: FUNCAO.faz,
})
/** O toque: o bloco vai para a mesa e encaixa. O destaque continua durante a explicação do encaixe. */
export const toca = (diz: string, bloco: Bloco, onde: string, ver = 0): Batida => ({
  ...ve(
    diz,
    `gaveta-${BLOCOS[bloco].gaveta}`,
    `A mão toca no bloco ${bloco}. ${onde} A câmera mostra a gaveta e a mesa juntas.`,
    ver,
  ),
  funcao: FUNCAO.toca,
})
export const NOVO = 1.2
/** Uma figura ou um número de dentro do bloco: o que é e como se troca. */
export const muda = (diz: string, alvo: string, imagem: string, ver = 0): Batida => ({
  ...ve(diz, alvo, imagem, ver),
  funcao: FUNCAO.muda,
})

// ── o fim de cada parte ──────────────────────────────────────────────────────────────────────
export const verificar = (diz = 'Toque em Verificar projeto.'): Batida => ({
  diz,
  plano: 'próximo',
  alvo: 'botao-verificar',
  imagem:
    'A câmera acompanha a mão até Verificar projeto, à direita na faixa Objetivos do projeto, embaixo do editor. A mão toca o botão.',
  poses: [],
  parado: 'Estúdio',
  funcao: 'como terminar a parte',
  muda: ['botao-verificar', 'contorno-progressivo'],
})
/** Na primeira montagem de cada curso, a fala diz onde o botão fica. */
export const VERIFICAR_ONDE = 'Toque em Verificar projeto, o botão lá embaixo, do lado direito.'
/** A vez da criança: a mesa volta ao que ela tem, e cada instrução tem o seu plano. */
export const vez = (mesa: string, ...passos: Parte[]): Parte[] => [
  ANIMA,
  ve('Agora é a sua vez!', 'mesa', mesa),
  ...passos,
]
/** A pergunta que a criança confere no palco antes de Verificar projeto. */
export const confere = (diz: string, alvo: string, imagem: string): Batida => ({
  ...ve(diz, alvo, imagem, 1.5),
  funcao: 'conferir com os próprios olhos',
})
/** O envio com a pergunta da janela do Explorador, que é opcional. */
export const ENVIO: Batida[] = [
  {
    diz: 'Quando gostar do resultado, toque em Enviar meu projeto, lá em cima.',
    ver: 0,
    plano: 'próximo',
    alvo: 'botao-enviar',
    imagem:
      'A câmera aproxima a barra superior do Estúdio, com os botões vizinhos à vista. A mão toca Enviar meu projeto, ao lado de Reduzir.',
    poses: [],
    parado: 'Estúdio',
    funcao: 'como terminar o curso',
    muda: ['botao-enviar', 'contorno-progressivo'],
  },
  {
    diz: 'Se quiser, conte como foi montar o seu jogo.',
    ver: 0,
    plano: 'próximo',
    alvo: 'janela-do-envio',
    imagem:
      'A janela de confirmação abre com a pergunta “Como foi montar o seu jogo?” e a caixinha. A pergunta ganha um contorno. O botão Falar, que só existe com autorização da família, fica sem destaque.',
    poses: [],
    parado: 'Estúdio, atrás da janela',
    funcao: 'contar só se quiser',
    muda: ['pergunta-do-envio', 'contorno-progressivo'],
  },
  {
    diz: 'Depois, toque em Enviar.',
    ver: 1.1,
    plano: 'próximo',
    alvo: 'janela-do-envio',
    imagem: 'Na janela de confirmação, a mão toca Enviar, com a caixinha ainda vazia.',
    poses: [],
    parado: 'Estúdio, atrás da janela',
    funcao: 'mandar o jogo',
    muda: ['botao-confirmar', 'contorno-progressivo'],
  },
]
/** O fim do curso: o Estúdio sai e a turma comemora. */
export const festa = (diz: string, dede = DEDE): Batida =>
  cena(
    diz,
    'A janela fecha. A Helena, o Dedé e a Debinha comemoram de frente para a câmera.',
    [h('comemorar'), [dede, 'comemorar'], [DEBINHA, 'comemorar']],
    'fechar o curso',
  )
export const montagem = (titulo: string, ...partes: Parte[]): Rascunho => ({
  titulo,
  cenario: ESTUDIO,
  partes,
  terminaEm:
    'o resultado no palco e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
})
export const doSeuJeito = (titulo: string, ...partes: Parte[]): Rascunho => ({
  titulo,
  cenario: ESTUDIO,
  partes,
  terminaEm: 'a Helena, o Dedé e a Debinha comemorando, de frente para a câmera',
})
