/**
 * Os 7 cursos da trilha "Criação de Jogos · Faísca" feitos na Cena Viva (proposta de 06/12/2026,
 * itens 2 a 8; o item 1 é "Meu primeiro desenho no Pinta", curso que já existe). Cada curso tem uma
 * aula, como a faixa Faísca pede (sessões curtas, uma mudança por vez): conhecer o jogo pronto e
 * montar o seu, com os objetivos que o Estúdio confere e o envio.
 *
 * Esta é a parte do C7 que dá para fazer antes da ligação com a plataforma: o curso, a aula, o
 * projeto inicial, o gabarito (os exemplos da aula) e os objetivos, importáveis como rascunho no
 * admin ("Importar roteiro com partes"). Ficam com a equipe: a gravação e a narração dos vídeos
 * (os blocos `plannedVideo` dizem o que mostrar), as capas, o Passo a passo do projeto em PDF e o
 * ensaio com crianças da faixa antes de publicar. Pendências pedagógicas registradas em cada README
 * (experiência antes de cada conceito novo, quiz sem leitura) seguem para a decisão da equipe.
 *
 * Os projetos saem do código da Cena Viva pelo mesmo caminho da Ponte (`parseJS` → IR → blocos),
 * então os blocos de cada aula são exatamente os do catálogo da extensão.
 */

import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  type SocioemotionalSkill,
} from '../../../packages/core/src/socioemotional'
import { markLifecycleBlocksState } from '../../../packages/studio/src/blockly/blocksStateVersion'
import { buildWorkspaceStateFromIR } from '../../../packages/studio/src/blockly/workspaceState'
import { createBlankProjectSnapshot } from '../../../packages/studio/src/core/blankProject'
import {
  copyDocument,
  projectBlockTypes,
} from '../../../packages/studio/src/core/projectDocumentGuards'
import { generateProjectFiles } from '../../../packages/studio/src/generators/project'
import { normalizeSZIR, type SZIRV2, SZIRV2Schema } from '../../../packages/studio/src/ir/index'
import { cenaVivaManifest } from '../../../packages/studio/src/official-extensions/cena-viva/manifest'
import { parseJS } from '../../../packages/studio/src/parsers/js'

/** A pasta dos cursos da faixa (a pasta `faisca/` é do posto Faísca da Jornada, outra coisa). */
export const APP_DA_FAIXA = 'faixa-faisca'

const stamp = Date.parse('2026-12-07T12:00:00.000Z')

export type Objetivo = {
  id: string
  label: string
  hint: string
  rule: { type: 'usesBlock'; blockType: string; fields?: Record<string, string> }
}

export interface CursoCenaViva {
  /** O número do item na trilha (2 a 8). */
  item: number
  slug: string
  titulo: string
  descricaoCurta: string
  descricaoLonga: string
  /** O que a criança faz (da tabela da proposta). */
  oQueFaz: string
  blocosNovos: string
  /** A referência da tabela da proposta (texto livre; os códigos de verdade estão em `bncc`). */
  referencia: string
  /**
   * As habilidades da BNCC do curso todo (painel "Faixa e marcações"): só códigos do catálogo
   * (`@sistemazero/core/bncc`), tirados das "Referências relacionadas" do perfil Faísca no Guia de
   * Perfis Pedagógicos (06/12/2026). Os EF01 são a "aproximação com o 1º ano" que o guia cita para
   * a faixa: ficam no curso, mas não contam na cobertura da faixa (só o EI03 conta).
   */
  bncc: readonly string[]
  /**
   * As competências socioemocionais praticadas (`@sistemazero/core/socioemotional`), pelo que o
   * Guia descreve no perfil Faísca (prática registrada, nunca nota). Proposta para a equipe
   * conferir no painel do curso.
   */
  competencias: readonly SocioemotionalSkill[]
  comoObservar: string
  palco: '2d' | '3d'
  /** O começo dos ids dos exemplos (8 dígitos hexadecimais, fixo para sempre). */
  idBase: string
  inicio: string
  pronto: string
  jogoPronto: { titulo: string; instrucoes: string }
  abertura: { video: string; ponte: string }
  montagem: { video: string; ponte: string }
  objetivos: Objetivo[]
}

const elenco = (linhas: string[]) =>
  `  elenco: [\n${linhas.map((l) => `    ${l},`).join('\n')}\n  ],`
const roteiro = (quando: string, quem: string, com: string[], corpo: string[]) =>
  `    {\n      quando: "${quando}",\n      quem: "${quem}",\n      com: [${com.map((c) => `"${c}"`).join(', ')}],\n      fazer: function (eu) {\n${corpo.map((c) => `        ${c}`).join('\n')}\n      },\n    },`
const cena = (palco: string, inicio: string, atores: string[], roteiros: string[]) =>
  `SZCenaViva.cena({\n  palco: "${palco}",\n  inicio: "${inicio}",\n${elenco(atores)}\n  roteiros: [\n${roteiros.join('\n')}\n  ],\n});\n`

const GATO = '{ quem: "pronta:gato", coluna: 1, linha: 2 }'
const andarPular = roteiro('comecar', 'pronta:gato', [], ['eu.andar("direita", 2);', 'eu.pular();'])
const tocarGato = roteiro(
  'tocar',
  'pronta:gato',
  [],
  ['eu.som("palma");', 'eu.cara("feliz");', 'eu.pular();'],
)
/**
 * O jogo das três estrelas com a arte pronta (há uma estrela só, e arte nova vem só do Pinta): a
 * estrela pega conta no placar e pula duas casas adiante, e o gato a alcança de novo, três vezes
 * (conferido no motor: `cena-viva/__tests__/runtime.test.ts`, "o jogo das três estrelas").
 */
const ELENCO_DAS_ESTRELAS = [
  '{ quem: "pronta:gato", coluna: 0, linha: 1 }',
  '{ quem: "pronta:estrela", coluna: 1, linha: 1 }',
]
const gatoAnda = roteiro('comecar', 'pronta:gato', [], ['eu.andar("direita", 4);'])
const jogoDasEstrelas = (palco: '2d' | '3d') =>
  cena(palco, 'pronta:floresta', ELENCO_DAS_ESTRELAS, [
    gatoAnda,
    roteiro(
      'encostar',
      'pronta:estrela',
      ['pronta:gato'],
      ['eu.estrela();', 'eu.andar("direita", 2);'],
    ),
    roteiro('juntar', 'pronta:gato', ['3'], ['eu.cara("feliz");', 'eu.fim();']),
  ])
const inicioDasEstrelas = (palco: '2d' | '3d') =>
  cena(palco, 'pronta:floresta', ELENCO_DAS_ESTRELAS, [gatoAnda])

const VERIFICAR =
  'Funcionou? Clique em Verificar projeto. Se faltar alguma coisa, corrija os blocos e clique novamente. Depois, clique em Enviar meu projeto e confirme em Enviar.'

export const CURSOS: readonly CursoCenaViva[] = [
  {
    item: 2,
    slug: 'oi-gato',
    titulo: 'Oi, Gato!',
    descricaoCurta: 'Seu primeiro programa: o gato anda e pula quando você toca na bandeira.',
    descricaoLonga:
      'Você monta o primeiro programa da Cena Viva só com figuras: quando a bandeira é tocada, o gato anda duas casas e pula. Tudo com o dedo, sem precisar ler.',
    oQueFaz: 'Faz o personagem andar e pular quando toca a bandeira',
    blocosNovos: 'começar, andar, pular',
    referencia: 'EI03CO02, EF01CO02',
    // Guia, Computação: "Ordenar ações" (EI03CO02, EF01CO02). Decisões: "Escolhe uma alternativa e
    // aponta ou mostra um efeito que percebeu".
    bncc: ['EI03CO02', 'EF01CO02'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Aponta o que fará primeiro',
    palco: '2d',
    idBase: 'cea00002',
    inicio: cena('2d', 'pronta:praia', [GATO], []),
    pronto: cena('2d', 'pronta:praia', [GATO], [andarPular]),
    jogoPronto: {
      titulo: 'O gato anda e pula',
      instrucoes: 'Toque na bandeira verde e veja o gato andar e pular.',
    },
    abertura: {
      video:
        'Mostrar o palco da Cena Viva com o gato na praia. Tocar na bandeira verde: o gato anda duas casas e pula. Dizer o que a criança vai montar hoje: o programa que faz o gato andar e pular quando a bandeira é tocada. Convidar a tocar na bandeira do jogo pronto.',
      ponte: 'Sua vez! Toque na bandeira verde e veja o gato andar e pular.',
    },
    montagem: {
      video:
        'Montagem guiada, um gesto por vez, com o destino à vista antes da peça. 1) Abrir a gaveta Quando (amarela) e pôr o bloco da bandeira no espaço vazio. 2) Abrir a gaveta Mover (azul) e encaixar andar embaixo da bandeira; mostrar a seta para a direita e o número 2. 3) Encaixar pular embaixo de andar. 4) Tocar na bandeira e ver o gato andar e pular. 5) Mostrar Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar. Mostrar também segurar um bloco para ouvir o que ele faz.',
      ponte: 'Agora monte o seu! Primeiro a bandeira, depois andar e pular embaixo dela.',
    },
    objetivos: [
      {
        id: 'andar',
        label: 'Faça o gato andar quando tocar na bandeira.',
        hint: 'Procure o bloco andar na gaveta azul e encaixe embaixo da bandeira.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_andar' },
      },
      {
        id: 'pular',
        label: 'Faça o gato pular.',
        hint: 'O bloco pular fica na gaveta azul.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_pular' },
      },
    ],
  },
  {
    item: 3,
    slug: 'toca-que-eu-pulo',
    titulo: 'Toca que eu pulo',
    descricaoCurta: 'Toque no gato e ele faz um som, muda de cara e pula.',
    descricaoLonga:
      'Seu gato ganha uma reação ao toque: tocou, ele bate palma, fica feliz e pula. Você liga o toque ao que acontece, com os blocos de figura da Cena Viva.',
    oQueFaz: 'Toca no personagem e ele faz um som e muda de cara',
    blocosNovos: 'tocar, som, cara',
    referencia: 'EI03CO08, EI03CO09',
    // Guia, Mundo digital: "Diferenciar aparelho, ação e resultado" (EI03CO08, EI03CO09).
    // Autoconhecimento: "Conhecer palavras ou sinais para sentimentos" (a cara feliz, triste...).
    bncc: ['EI03CO08', 'EI03CO09'],
    competencias: ['reconhecer-o-que-sente'],
    comoObservar: 'Relaciona o toque ao efeito',
    palco: '2d',
    idBase: 'cea00003',
    inicio: cena('2d', 'pronta:praia', [GATO], [andarPular]),
    pronto: cena('2d', 'pronta:praia', [GATO], [andarPular, tocarGato]),
    jogoPronto: {
      titulo: 'Toque no gato',
      instrucoes: 'Toque no gato e veja o que ele faz.',
    },
    abertura: {
      video:
        'Mostrar o gato da aula anterior. Tocar no gato: ele bate palma, fica feliz e pula. Ligar ao dia a dia (a cócega e a risada: o toque é a ação, a palma e o pulo são a reação). Dizer o que a criança vai montar: a reação ao toque no gato. Convidar a tocar no gato do jogo pronto.',
      ponte: 'Sua vez! Toque no gato e veja como ele reage.',
    },
    montagem: {
      video:
        'Retomada no jogo da criança: tocar no gato, nada acontece, porque o toque ainda não tem reação. Montagem guiada: 1) gaveta Quando, bloco da mão tocando, no espaço vazio; o gato já aparece nele. 2) Gaveta Som (rosa): som, com a palma. 3) Gaveta Jeito (roxa): cara, com a cara feliz. 4) Gaveta Mover: pular. 5) Tocar no gato e conferir. 6) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora a reação do seu gato! Comece pelo bloco da mão tocando.',
    },
    objetivos: [
      {
        id: 'tocar',
        label: 'Faça o gato reagir quando você tocar nele.',
        hint: 'O bloco da mão tocando fica na gaveta amarela.',
        rule: { type: 'usesBlock', blockType: 'sz_frame_cv_tocar' },
      },
      {
        id: 'som',
        label: 'Faça o gato tocar um som.',
        hint: 'O bloco do som fica na gaveta rosa.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_som' },
      },
      {
        id: 'cara',
        label: 'Mude a cara do gato.',
        hint: 'O bloco da cara fica na gaveta roxa.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_cara' },
      },
    ],
  },
  {
    item: 4,
    slug: 'o-caminho-da-estrela',
    titulo: 'O caminho da estrela',
    descricaoCurta: 'Leve o gato até a estrela pelas casas, com as setas.',
    descricaoLonga:
      'O gato está longe da estrela. Você escolhe as setas e quantas casas ele anda para chegar lá, compara dois caminhos e faz o gato voltar ao começo quando quiser tentar de novo.',
    oQueFaz: 'Leva o personagem até a estrela pelas casas e compara dois caminhos',
    blocosNovos: 'setas, voltar ao começo',
    referencia: 'EI03CO04, EI03CO05, EF01CO03',
    // Guia: "Dar instruções ao personagem" (EI03CO04, EF01CO03) e "Experimentar outra solução"
    // (EI03CO05). Emoções e desafios: "Perceber que uma tentativa pode ser modificada"; decisões:
    // "Pede apoio ou revê uma ação depois de uma orientação concreta".
    bncc: ['EI03CO04', 'EI03CO05', 'EF01CO03'],
    competencias: ['persistir-diante-do-erro', 'rever-uma-decisao'],
    comoObservar: 'Mostra onde um caminho falha',
    palco: '2d',
    idBase: 'cea00004',
    inicio: cena(
      '2d',
      'pronta:floresta',
      [
        '{ quem: "pronta:gato", coluna: 0, linha: 3 }',
        '{ quem: "pronta:estrela", coluna: 4, linha: 0 }',
      ],
      [],
    ),
    pronto: cena(
      '2d',
      'pronta:floresta',
      [
        '{ quem: "pronta:gato", coluna: 0, linha: 3 }',
        '{ quem: "pronta:estrela", coluna: 4, linha: 0 }',
      ],
      [
        roteiro('comecar', 'pronta:gato', [], ['eu.andar("direita", 4);', 'eu.andar("cima", 3);']),
        roteiro('tocar', 'pronta:gato', [], ['eu.voltar();']),
      ],
    ),
    jogoPronto: {
      titulo: 'O caminho até a estrela',
      instrucoes: 'Toque na bandeira e veja o caminho do gato. Toque no gato para ele voltar.',
    },
    abertura: {
      video:
        'Mostrar o gato num canto e a estrela no outro. Contar as casas com o dedo: quatro para a direita, três para cima. Mostrar que o mesmo lugar pode ser alcançado por outro caminho (primeiro para cima, depois para a direita). Convidar a tocar na bandeira e depois no gato do jogo pronto.',
      ponte: 'Sua vez! Toque na bandeira e siga o caminho do gato com o dedo.',
    },
    montagem: {
      video:
        'Montagem guiada: 1) gaveta Quando, bandeira no espaço vazio. 2) Gaveta Mover: andar, seta para a direita e 4 casas; tocar na bandeira e contar. 3) Outro andar, seta para cima e 3 casas; tocar e ver o gato chegar na estrela. 4) Gaveta Quando: mão tocando, com o gato; gaveta Mover: voltar ao começo (a casinha). 5) Tocar no gato: ele volta. Mostrar um caminho que falha (3 casas em vez de 4) e corrigir. 6) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora leve o seu gato até a estrela! Conte as casas antes de escolher.',
    },
    objetivos: [
      {
        id: 'direita',
        label: 'Faça o gato andar para a direita.',
        hint: 'No bloco andar, escolha a seta para a direita.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_andar', fields: { SETA: 'direita' } },
      },
      {
        id: 'cima',
        label: 'Faça o gato andar para cima.',
        hint: 'No bloco andar, escolha a seta para cima.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_andar', fields: { SETA: 'cima' } },
      },
      {
        id: 'voltar',
        label: 'Faça o gato voltar ao começo.',
        hint: 'O bloco da casinha fica na gaveta azul.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_voltar' },
      },
    ],
  },
  {
    item: 5,
    slug: 'de-novo-de-novo',
    titulo: 'De novo, de novo!',
    descricaoCurta: 'Uma dança que se repete e uma música de sinos.',
    descricaoLonga:
      'Com o bloco que repete, o peixe dança para um lado e para o outro sem parar, e a estrela toca uma música de sinos. Você inventa o padrão da dança e da música.',
    oQueFaz: 'Faz uma dança que se repete e uma música de sinos',
    blocosNovos: 'repetir, nota, esperar',
    referencia: 'EI03CO01',
    // Guia: "Perceber padrões" (EI03CO01). Emoções e desafios: "Perceber que uma tentativa pode ser
    // modificada" (continuar ou inventar o padrão).
    bncc: ['EI03CO01'],
    competencias: ['persistir-diante-do-erro'],
    comoObservar: 'Continua ou inventa o padrão',
    palco: '2d',
    idBase: 'cea00005',
    inicio: cena(
      '2d',
      'pronta:floresta',
      [
        '{ quem: "pronta:peixe", coluna: 2, linha: 1 }',
        '{ quem: "pronta:estrela", coluna: 4, linha: 2 }',
      ],
      [],
    ),
    pronto: cena(
      '2d',
      'pronta:floresta',
      [
        '{ quem: "pronta:peixe", coluna: 2, linha: 1 }',
        '{ quem: "pronta:estrela", coluna: 4, linha: 2 }',
      ],
      [
        roteiro(
          'comecar',
          'pronta:peixe',
          [],
          [
            'eu.repetir("sempre", function () {',
            '  eu.andar("direita", 1);',
            '  eu.esperar(1);',
            '  eu.andar("esquerda", 1);',
            '  eu.esperar(1);',
            '});',
          ],
        ),
        roteiro(
          'comecar',
          'pronta:estrela',
          [],
          [
            'eu.repetir(2, function () {',
            '  eu.nota("do");',
            '  eu.nota("mi");',
            '  eu.nota("sol");',
            '});',
          ],
        ),
      ],
    ),
    jogoPronto: {
      titulo: 'A dança e os sinos',
      instrucoes: 'Toque na bandeira, veja a dança e escute os sinos.',
    },
    abertura: {
      video:
        'Mostrar o peixe dançando para um lado e para o outro e a estrela tocando três sinos duas vezes. Ligar ao dia a dia (o refrão de uma música que volta). Dizer o que a criança vai montar: a dança que não para e a música que se repete. Convidar a tocar na bandeira do jogo pronto e escutar.',
      ponte: 'Sua vez! Toque na bandeira, olhe a dança e escute os sinos.',
    },
    montagem: {
      video:
        'Montagem guiada: 1) gaveta Quando: bandeira, com o peixe. 2) Gaveta Repetir (laranja): repetir, escolhendo sempre (o infinito). 3) Dentro do repetir: andar para a direita 1, esperar, andar para a esquerda 1, esperar. 4) Outra bandeira, com a estrela; repetir 2 vezes; dentro, três notas (dó, mi, sol). 5) Tocar na bandeira, olhar e escutar. 6) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora a sua dança! Coloque os passos dentro do bloco que repete.',
    },
    objetivos: [
      {
        id: 'repetir',
        label: 'Faça uma dança que se repete.',
        hint: 'Coloque os passos dentro do bloco repetir, na gaveta laranja.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_repetir' },
      },
      {
        id: 'nota',
        label: 'Toque uma música de sinos.',
        hint: 'O bloco do sino fica na gaveta rosa.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_nota' },
      },
      {
        id: 'esperar',
        label: 'Faça uma pausa entre os passos.',
        hint: 'O bloco do relógio fica na gaveta laranja.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_esperar' },
      },
    ],
  },
  {
    item: 6,
    slug: 'acende-e-apaga',
    titulo: 'Acende e apaga',
    descricaoCurta: 'Uma lâmpada que acende e faz o gato aparecer.',
    descricaoLonga:
      'Começa no escuro. Tocou na lâmpada, a luz acende; quando a luz acende, o gato aparece feliz. Você escolhe o que acontece em cada momento: luz apagada e luz acesa.',
    oQueFaz: 'Uma lâmpada que acende e faz o gato aparecer',
    blocosNovos: 'acender, Quando acender, aparecer',
    referencia: 'EI03CO06, EI03CO07',
    // Guia: "Fazer uma escolha entre duas possibilidades" (EI03CO06) e "Diferenciar aparelho, ação
    // e resultado" (EI03CO07, ligado e desligado). Decisões: "Relacionar uma ação a uma
    // consequência visível".
    bncc: ['EI03CO06', 'EI03CO07'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Escolhe a ação certa para cada estado',
    palco: '2d',
    idBase: 'cea00006',
    inicio: cena(
      '2d',
      'pronta:noite',
      [
        '{ quem: "pronta:lampada", coluna: 4, linha: 0 }',
        '{ quem: "pronta:gato", coluna: 1, linha: 2 }',
      ],
      [roteiro('comecar', 'pronta:gato', [], ['eu.luz("apagar");', 'eu.mostrar("sumir");'])],
    ),
    pronto: cena(
      '2d',
      'pronta:noite',
      [
        '{ quem: "pronta:lampada", coluna: 4, linha: 0 }',
        '{ quem: "pronta:gato", coluna: 1, linha: 2 }',
      ],
      [
        roteiro('comecar', 'pronta:gato', [], ['eu.luz("apagar");', 'eu.mostrar("sumir");']),
        roteiro('tocar', 'pronta:lampada', [], ['eu.luz("acender");']),
        roteiro('acender', 'pronta:gato', [], ['eu.mostrar("aparecer");', 'eu.cara("feliz");']),
      ],
    ),
    jogoPronto: {
      titulo: 'Acenda a luz',
      instrucoes: 'Toque na bandeira e depois na lâmpada. Quem aparece?',
    },
    abertura: {
      video:
        'Mostrar o palco escuro e a lâmpada. Tocar na lâmpada: a luz acende e o gato aparece feliz. Ligar ao dia a dia (acender a luz do quarto e ver quem está lá). Dizer o que a criança vai montar: a lâmpada que acende e o que acontece quando a luz acende. Convidar a tocar na lâmpada do jogo pronto.',
      ponte: 'Sua vez! Toque na bandeira e depois na lâmpada.',
    },
    montagem: {
      video:
        'Retomada: no jogo da criança o palco fica escuro e o gato some, e tocar na lâmpada não faz nada. Montagem guiada: 1) gaveta Quando: mão tocando, escolhendo a lâmpada. 2) Gaveta Jeito: luz, com a lâmpada acesa. 3) Gaveta Quando: Quando acender (a lâmpada brilhando), com o gato. 4) Gaveta Jeito: mostrar, com o olho aberto (aparecer), e cara feliz. 5) Tocar na bandeira e na lâmpada. 6) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora a sua lâmpada! Primeiro o toque que acende a luz.',
    },
    objetivos: [
      {
        id: 'acender',
        label: 'Acenda a luz quando tocar na lâmpada.',
        hint: 'O bloco da luz fica na gaveta roxa.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_luz', fields: { LUZ: 'acender' } },
      },
      {
        id: 'quando-acender',
        label: 'Faça algo acontecer quando a luz acender.',
        hint: 'O bloco Quando acender fica na gaveta amarela.',
        rule: { type: 'usesBlock', blockType: 'sz_frame_cv_acender' },
      },
      {
        id: 'aparecer',
        label: 'Faça o gato aparecer.',
        hint: 'No bloco do olho, na gaveta roxa, escolha o olho aberto.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_mostrar', fields: { MODO: 'aparecer' } },
      },
    ],
  },
  {
    item: 7,
    slug: 'pega-tres-estrelas',
    titulo: 'Pega três estrelas!',
    descricaoCurta: 'Seu primeiro jogo: pegar as estrelas e comemorar.',
    descricaoLonga:
      'O gato pega as estrelas pelo caminho: cada estrela que ele encosta some e conta no placar. Com as estrelas juntas, o gato comemora e o jogo acaba. Você também pode trocar o personagem e manter a regra.',
    oQueFaz: 'O primeiro jogo: pegar três estrelas e comemorar',
    blocosNovos: 'encostar, estrela, juntar, fim',
    referencia: 'EI03CO04; Matemática: contagem',
    // Guia: "Dar instruções ao personagem" (EI03CO04); Matemática, contagem: EI03ET07 (relacionar
    // números às quantidades). Relações: "Participar de uma combinação simples antes de começar"
    // (a regra das três estrelas); emoções e desafios: retomar até juntar as três.
    bncc: ['EI03CO04', 'EI03ET07'],
    competencias: ['esperar-a-vez', 'persistir-diante-do-erro'],
    comoObservar: 'Troca o personagem e mantém a regra',
    palco: '2d',
    idBase: 'cea00007',
    inicio: inicioDasEstrelas('2d'),
    pronto: jogoDasEstrelas('2d'),
    jogoPronto: {
      titulo: 'Pegue a estrela',
      instrucoes: 'Toque na bandeira e veja o gato pegar a estrela e comemorar.',
    },
    abertura: {
      video:
        'Mostrar o gato andando: cada vez que ele encosta na estrela, o placar ganha uma estrela e ela pula para mais longe. Com três estrelas, o gato comemora e o jogo acaba. Contar as estrelas do placar junto com a criança. Dizer que este é o primeiro jogo dela. Convidar a tocar na bandeira do jogo pronto.',
      ponte: 'Sua vez! Toque na bandeira e conte as estrelas do placar.',
    },
    montagem: {
      video:
        'Retomada: no jogo da criança o gato passa pela estrela e nada acontece. Montagem guiada: 1) gaveta Quando: encostar, com a estrela e o gato. 2) Gaveta Cena (verde): estrela no placar. 3) Gaveta Mover: andar, seta para a direita e 2 casas (a estrela pula adiante). 4) Gaveta Quando: juntar, com o 3. 5) Cara feliz e fim (a bandeira quadriculada). 6) Tocar na bandeira e contar as estrelas. Mostrar que trocar o gato por outro personagem mantém a regra. 7) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora o seu jogo! Comece pelo bloco de encostar.',
    },
    objetivos: [
      {
        id: 'encostar',
        label: 'Faça algo acontecer quando o personagem encostar na estrela.',
        hint: 'O bloco de encostar fica na gaveta amarela.',
        rule: { type: 'usesBlock', blockType: 'sz_frame_cv_encostar' },
      },
      {
        id: 'estrela',
        label: 'Ganhe uma estrela no placar.',
        hint: 'O bloco da estrela fica na gaveta verde.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_estrela' },
      },
      {
        id: 'juntar',
        label: 'Comemore quando juntar as estrelas.',
        hint: 'O bloco de juntar fica na gaveta amarela.',
        rule: { type: 'usesBlock', blockType: 'sz_frame_cv_juntar' },
      },
      {
        id: 'fim',
        label: 'Termine o jogo.',
        hint: 'O bloco da bandeira quadriculada fica na gaveta verde.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_fim' },
      },
    ],
  },
  {
    item: 8,
    slug: 'meu-jogo-na-mesa-3d',
    titulo: 'Meu jogo na mesa 3D',
    descricaoCurta: 'O mesmo jogo das estrelas, agora na mesa 3D.',
    descricaoLonga:
      'Seu jogo das estrelas vai para a mesa 3D: as mesmas casas, vistas de cima e de lado. Você traz uma peça do Molda para o jogo e monta a mesma regra de pegar as estrelas.',
    oQueFaz: 'O mesmo jogo com uma peça do Molda, no palco 3D',
    blocosNovos: '(os mesmos, no 3D)',
    referencia: 'Construção 3D com câmera preparada',
    // Guia: "Dar instruções ao personagem" (EI03CO04) e, na Matemática da faixa, a posição com
    // ponto de referência (EF01MA12: perto, longe, em cima). Decisões: rever o mesmo jogo num palco
    // novo ("Pede apoio ou revê uma ação depois de uma orientação concreta").
    bncc: ['EI03CO04', 'EF01MA12'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Indica uma relação espacial: perto, longe, em cima',
    palco: '3d',
    idBase: 'cea00008',
    inicio: inicioDasEstrelas('3d'),
    pronto: jogoDasEstrelas('3d'),
    jogoPronto: {
      titulo: 'As estrelas na mesa 3D',
      instrucoes: 'Toque na bandeira e veja o gato pegar a estrela na mesa.',
    },
    abertura: {
      video:
        'Mostrar o jogo das estrelas na mesa 3D: as mesmas casas, vistas de cima e de lado. Mostrar o + Trazer do Molda trazendo uma peça para a mesa e arrastar a peça para uma casa com o palco parado. Perguntar o que está perto e o que está longe da estrela. Convidar a tocar na bandeira do jogo pronto.',
      ponte: 'Sua vez! Toque na bandeira e olhe a mesa: o que está perto da estrela?',
    },
    montagem: {
      video:
        'Montagem guiada, igual ao jogo das estrelas: 1) Parar, tocar no + Trazer do Molda e escolher uma peça; arrastar a peça para uma casa. 2) Gaveta Quando: encostar, com a estrela e o gato. 3) Estrela no placar e andar 2 casas para a direita. 4) Juntar com o 3, cara feliz e fim. 5) Tocar na bandeira e contar as estrelas. 6) Verificar projeto, Objetivo cumprido!, Enviar meu projeto e Enviar.',
      ponte: 'Agora o seu jogo na mesa! Traga uma peça do Molda e monte a regra das estrelas.',
    },
    objetivos: [
      {
        id: 'encostar',
        label: 'Faça algo acontecer quando o personagem encostar na estrela.',
        hint: 'O bloco de encostar fica na gaveta amarela.',
        rule: { type: 'usesBlock', blockType: 'sz_frame_cv_encostar' },
      },
      {
        id: 'estrela',
        label: 'Ganhe uma estrela no placar.',
        hint: 'O bloco da estrela fica na gaveta verde.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_estrela' },
      },
      {
        id: 'fim',
        label: 'Termine o jogo quando juntar as estrelas.',
        hint: 'Os blocos de juntar e da bandeira quadriculada ficam nas gavetas amarela e verde.',
        rule: { type: 'usesBlock', blockType: 'sz_cv_fim' },
      },
    ],
  },
]

/**
 * A trilha "Criação de Jogos · Faísca" com os 7 cursos na ordem dos itens (2 a 8) e as marcações
 * de cada curso. Vai para `docs/aulas-interativas/faixa-faisca/trilha.json`, que o script
 * `scripts/cursos/trilha-por-faixa.ts` lê para marcar os cursos e montar a trilha no ambiente
 * (as marcações e a trilha são dados de cada ambiente; o manifesto da aula não as leva). O item 1
 * ("Meu primeiro desenho no Pinta", `jornada-faisca-extra-2`) é outro curso e entra à mão.
 */
export const ARQUIVO_DA_TRILHA = 'trilha.json'

export function trilhaDaFaixa() {
  return {
    versao: 1,
    publico: 'kids',
    faixa: 'faisca',
    area: 'criacao-de-jogos',
    nome: 'Criação de Jogos · Faísca',
    objetivo:
      'Criar os primeiros jogos com blocos de figura, sem precisar ler: o personagem anda, reage ao toque, repete, acende a luz e junta estrelas, no palco e na mesa 3D.',
    metas: [
      'Fazer o personagem andar e pular',
      'Fazer o personagem reagir ao toque',
      'Levar o personagem até a estrela',
      'Repetir passos e criar um padrão',
      'Acender e apagar a luz da cena',
      'Juntar três estrelas e terminar o jogo',
      'Montar o mesmo jogo na mesa 3D',
    ],
    cursos: [...CURSOS]
      .sort((a, b) => a.item - b.item)
      .map((curso) => ({
        slug: curso.slug,
        titulo: curso.titulo,
        bncc: [...curso.bncc],
        competencias: [...curso.competencias],
      })),
  }
}

const competenciasDoCurso = (curso: CursoCenaViva) =>
  curso.competencias.map((c) => SOCIOEMOTIONAL_SKILL_DEFINITIONS[c].label).join(', ')

/** O projeto do Estúdio a partir do código da Cena Viva (o caminho da Ponte). */
export function projetoCenaViva(id: string, nome: string, source: string) {
  const ir = JSON.parse(
    JSON.stringify(
      normalizeSZIR({
        html: [],
        css: [],
        js: parseJS(source),
        // Com a extensão declarada, o código sai com o ciclo de vida dela (SZCenaViva.runProject):
        // o Rodar do palco roda o projeto de novo.
        extensions: [{ extensionId: cenaVivaManifest.id }],
      }),
    ),
  ) as SZIRV2
  SZIRV2Schema.parse(ir)
  if (!JSON.stringify(ir).includes('"cv:scene"'))
    throw new Error(`${id}: o código não virou blocos da Cena Viva`)
  const blocksState = markLifecycleBlocksState(buildWorkspaceStateFromIR(ir))
  const project = {
    ...createBlankProjectSnapshot(id, nome),
    createdAt: stamp,
    updatedAt: stamp,
    ir,
    blocksState,
    files: generateProjectFiles({ ir, projectName: nome }),
    assets: [],
    installedExtensions: [
      { id: cenaVivaManifest.id, version: cenaVivaManifest.version, installedAt: stamp },
    ],
    projectTools: projectBlockTypes(blocksState),
  }
  copyDocument(project)
  return project
}

const exemploId = (curso: CursoCenaViva, etapa: 1 | 2) =>
  `${curso.idBase}-0000-4000-8000-${String(etapa).padStart(12, '0')}`

/** Os blocos usados pelo projeto pronto (a paleta da aula e o `blocos.json`). */
export function blocosDoProjeto(blocksState: unknown): string[] {
  const tipos = new Set<string>()
  const visitar = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    if ('type' in v && typeof v.type === 'string' && v.type.startsWith('sz_')) tipos.add(v.type)
    for (const filho of Object.values(v)) visitar(filho)
  }
  visitar(blocksState)
  return [...tipos].sort()
}

/** O manifesto da aula: conhecer o jogo pronto, depois montar o seu e enviar. */
export function manifestoDoCurso(curso: CursoCenaViva) {
  const inicio = projetoCenaViva(`${curso.slug}-inicio`, curso.titulo, curso.inicio)
  const pronto = projetoCenaViva(curso.slug, curso.titulo, curso.pronto)
  const paleta = blocosDoProjeto(pronto.blocksState)
  const manifest = {
    version: 5,
    courseSlug: curso.slug,
    lessonSlug: 'aula-1',
    title: curso.titulo,
    blocks: [
      {
        key: 'video-abertura',
        plannedVideo: `Título: ${curso.jogoPronto.titulo}\n\n${curso.abertura.video}\n\nVídeo curto, só com figuras na tela (a faixa Faísca ainda não lê): mostrar o gesto e o resultado no palco. Gravação e narração com a equipe.`,
      },
      {
        key: 'ponte-abertura',
        content: { kind: 'dialogue', pose: 'speaking', text: curso.abertura.ponte },
      },
      {
        key: 'jogo-pronto',
        content: {
          kind: 'interactive',
          title: curso.jogoPronto.titulo,
          required: true,
          instructions: curso.jogoPronto.instrucoes,
          hints: [],
          activity: {
            type: 'project-play',
            project: pronto,
            stage: { width: 960, height: 600 },
            completion: 'participation',
            targets: [],
          },
        },
      },
      {
        key: 'video-montagem',
        plannedVideo: `Título: Monte o seu\n\n${curso.montagem.video}\n\n${VERIFICAR} Gravação e narração com a equipe.`,
      },
      {
        key: 'ponte-montagem',
        content: { kind: 'dialogue', pose: 'speaking', text: curso.montagem.ponte },
      },
      {
        key: 'projeto',
        content: {
          kind: 'studio',
          purpose: 'submission',
          chain: `${curso.slug}-${curso.palco}`,
          level: 'iniciante-2d',
          allowedModes: ['blocks'],
          allowLevelReveal: false,
          allowBlocks: paleta,
          initialProject: inicio,
          projectExamples: {
            version: 1,
            examples: { [exemploId(curso, 1)]: inicio, [exemploId(curso, 2)]: pronto },
            sections: {
              'monte-o-seu': {
                entryExampleId: exemploId(curso, 1),
                solutionExampleId: exemploId(curso, 2),
              },
            },
          },
        },
      },
    ],
    sections: [
      {
        key: 'conheca-o-jogo',
        title: 'Conheça o jogo',
        intent: 'explanation',
        objective: `${curso.oQueFaz}.`,
        blockKeys: ['video-abertura', 'ponte-abertura', 'jogo-pronto'],
        workspaceKey: null,
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: ['video-abertura', 'jogo-pronto'] },
      },
      {
        key: 'monte-o-seu',
        title: 'Monte o seu',
        intent: 'delivery',
        objective: `Montar com os blocos ${curso.blocosNovos} e enviar.`,
        blockKeys: ['video-montagem', 'ponte-montagem', 'projeto'],
        workspaceKey: 'projeto',
        externalTool: null,
        pendingMedia: [],
        completion: {
          version: 1,
          blockIds: ['video-montagem', 'projeto'],
          projectChecks: curso.objetivos,
          submissionUpToDate: true,
        },
      },
    ],
  }
  return { manifest, inicio, pronto, paleta }
}

export function modulosDoCurso(curso: CursoCenaViva): string {
  return `# ${curso.titulo}

**Título do curso:** ${curso.titulo}

**Descrição curta:** ${curso.descricaoCurta}

**Descrição longa:** ${curso.descricaoLonga}

## Módulo 1 · ${curso.titulo}

**Resumo:** ${curso.oQueFaz}. Blocos novos: ${curso.blocosNovos}.

### Aula 1. ${curso.titulo}

1. Conheça o jogo (vídeo, recado do Zappy e o jogo pronto).
2. Monte o seu (vídeo, recado do Zappy, Estúdio com os objetivos e o envio).

## Notas de produção

- Trilha Criação de Jogos · Faísca, item ${curso.item} (proposta Cena Viva de 06/12/2026). Referência: ${curso.referencia}. Como observar (do guia): ${curso.comoObservar}.
- Faixa e marcações (painel do curso no Admin, ou \`bun scripts/cursos/trilha-por-faixa.ts marcar --ator <seu id>\`): faixa Faísca, área Criação de Jogos, BNCC ${curso.bncc.join(', ')}, competências: ${competenciasDoCurso(curso)}.
- Extensão inicial: Cena Viva, palco ${curso.palco.toUpperCase()}. A aula usa o editor no jeito da faixa Faísca, que a plataforma liga para a faixa (C7b, na staging desde 08/12/2026).
- Gerado por \`docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts\`; não editar os arquivos gerados à mão.
`
}

export function readmeDoCurso(curso: CursoCenaViva, paleta: string[]): string {
  return `# ${curso.titulo}

Trilha **Criação de Jogos · Faísca**, item ${curso.item} (proposta Cena Viva de 06/12/2026). O item 1 é o
curso do Pinta "Meu primeiro desenho no Pinta", que já existe e entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | ${curso.oQueFaz} |
| Blocos novos | ${curso.blocosNovos} |
| Referência | ${curso.referencia} |
| Como observar (do guia) | ${curso.comoObservar} |
| BNCC (marcações do curso) | ${curso.bncc.join(', ')} |
| Competências socioemocionais | ${competenciasDoCurso(curso)} |
| Palco | ${curso.palco.toUpperCase()} |

## O que está pronto (rascunho importável no admin)

- \`modulos.md\`: o cadastro do curso e do módulo.
- \`aula-1.manifesto.json\`: a aula, com o jogo pronto, o projeto inicial, o gabarito (os exemplos
  da aula) e os objetivos que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro
  com partes", no modo "Atualizar pelo manifesto".
- \`blocos.json\`: os blocos que o curso libera (${paleta.join(', ')}).
- \`${curso.slug}-inicio.szproject.json\` e \`${curso.slug}.szproject.json\`: o projeto inicial e o pronto.
- Na plataforma (C7b, na staging desde 08/12/2026): a Cena Viva liberada na faixa, o editor no jeito
  da Faísca e a nova criação com a escolha do palco.

## O que falta antes de publicar

- Gravar e narrar os dois vídeos (os blocos \`plannedVideo\` dizem o que mostrar), com as capas.
- O Passo a passo do projeto em PDF, no padrão visual da plataforma (figuras, sem texto para ler).
- Decisão da equipe sobre a experiência antes do conceito novo e sobre um quiz que não dependa de
  leitura (as Diretrizes pedem os dois; a faixa Faísca ainda não lê).
- As marcações do curso e o lugar na trilha, em cada ambiente: \`bun scripts/cursos/trilha-por-faixa.ts\`
  com \`--trilha docs/aulas-interativas/faixa-faisca/trilha.json\` (passos \`marcar\` e \`trilha\`; ver
  \`docs/operations/cursos-passo-a-passo.md\`, "Trilha por faixa").
- O ensaio com crianças da faixa num tablet de verdade (passo 6 da proposta).
`
}
