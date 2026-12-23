/**
 * Os 7 cursos da trilha "Criação de Jogos · Faísca" feitos na Cena Viva (proposta de 06/12/2026,
 * itens 2 a 8; o item 1 é "Meu primeiro desenho no Pinta", curso que já existe). Cada curso tem uma
 * aula de quatro partes curtas (revisão de 23/12/2026, para os vídeos em flat 2D): conhecer o jogo e
 * a ideia, dois passos de montagem com um gesto cada e o jogo do jeito da criança, com o envio.
 *
 * O que o Guia de Perfis Pedagógicos pede na Faísca e está aqui: a produção vem começada, uma
 * mudança por vez, resultado visível em cada parte, contato em modelo preparado e escolha própria
 * no fim. As falas e o que aparece nos vídeos moram em `faixa-faisca-cena-viva-videos.ts`.
 *
 * Os projetos saem do código da Cena Viva pelo mesmo caminho da Ponte (`parseJS` → IR → blocos),
 * então os blocos de cada aula são exatamente os do catálogo da extensão.
 */

import type { CenaResultStep } from '../../../packages/core/src/learning/cena-viva-result'
import type { ConhecaTema } from '../../../packages/core/src/learning/conheca'
import type { SectionStructureRule } from '../../../packages/core/src/learning/section-progression'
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
import { clipesDoCurso, falaLimpa } from './faixa-faisca-cena-viva-videos'

/** A pasta dos cursos da faixa (a pasta `faisca/` é do posto Faísca da Jornada, outra coisa). */
export const APP_DA_FAIXA = 'faisca/criacao-de-jogos'

const stamp = Date.parse('2026-12-07T12:00:00.000Z')

export type Objetivo = {
  id: string
  /** O que a criança ouve quando cumpre ("Isso! …") e o que a equipe lê: só o que a regra confere. */
  label: string
  /** A pista. A faixa da aula mostra só a do primeiro objetivo que falta: uma pista por vez. */
  hint: string
  /**
   * `cenaVivaResult` confere o que ACONTECE na partida (quem, em que ordem, onde parou), porque
   * ter os blocos certos não garante o jogo certo. `usesBlock` fica para o que é do bloco: o Pular
   * dentro do Repetir.
   */
  rule: Extract<SectionStructureRule, { type: 'usesBlock' | 'cenaVivaResult' }>
}

/** Uma parte de montagem: um vídeo com um gesto, um resultado que a criança vê no palco. */
export interface PassoDaAula {
  titulo: string
  objetivo: string
  ponte: string
  /** O projeto depois desta parte (o gabarito dela e a entrada da próxima). */
  depois: string
  /**
   * O que esta parte confere, do mais simples ao que a parte ensina (o último é o que a criança
   * ouve em "Isso!"). A última parte repete os das anteriores: protege o que já funciona.
   */
  objetivos: Objetivo[]
  /** A chave da parte no manifesto. O progresso da criança mora nela: depois de publicada, não muda. */
  chave?: string
  /** A parte é de escolha livre: o que ela confere já funcionava na entrada. */
  livre?: true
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
  /** A ideia da aula, em palavras de adulto (vai para o Para observar). */
  ideia: string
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
  /** Um convite para o adulto continuar a ideia longe da tela. */
  foraDaTela: string
  palco: '2d' | '3d'
  /** O começo dos ids dos exemplos (8 dígitos hexadecimais, fixo para sempre). */
  idBase: string
  /** O primeiro número dos ids dos exemplos: sobe quando os projetos mudam (padrão 11). */
  exemplosDesde?: number
  /** O projeto que a criança recebe: a produção já começada, como o Guia pede. */
  inicio: string
  /** O jogo da primeira parte. Quando dá, em outra posição, para não entregar a montagem. */
  jogo: string
  jogoPronto: { titulo: string; instrucoes: string }
  ponteAbertura: string
  passos: readonly [PassoDaAula, PassoDaAula, PassoDaAula, ...PassoDaAula[]]
  /**
   * As aulas do curso, quando o jogo é grande demais para uma só. Cada uma começa no passo `desde`
   * (base zero) e continua o mesmo projeto. Sem a lista, o curso tem uma aula.
   */
  aulas?: readonly { desde: number; titulo: string }[]
  /** O bloco "Conheça a aula" de cada parte, um tema por vez. */
  conheca?: Partial<Record<number, ConhecaTema>>
}

const elenco = (linhas: string[]) =>
  `  elenco: [\n${linhas.map((l) => `    ${l},`).join('\n')}\n  ],`
const roteiro = (quando: string, quem: string, com: string[], corpo: string[]) =>
  `    {\n      quando: "${quando}",\n      quem: "${quem}",\n      com: [${com.map((c) => `"${c}"`).join(', ')}],\n      fazer: function (eu) {\n${corpo.map((c) => `        ${c}`).join('\n')}\n      },\n    },`
const cena = (palco: string, inicio: string, atores: string[], roteiros: string[]) =>
  `SZCenaViva.cena({\n  palco: "${palco}",\n  inicio: "${inicio}",\n${elenco(atores)}\n  roteiros: [\n${roteiros.join('\n')}\n  ],\n});\n`

const ator = (quem: string, coluna: number, linha: number) =>
  `{ quem: "pronta:${quem}", coluna: ${coluna}, linha: ${linha} }`
const comecar = (quem: string, corpo: string[]) => roteiro('comecar', `pronta:${quem}`, [], corpo)
const tocar = (quem: string, corpo: string[]) => roteiro('tocar', `pronta:${quem}`, [], corpo)
const encostar = (quem: string, em: string, corpo: string[]) =>
  roteiro('encostar', `pronta:${quem}`, [`pronta:${em}`], corpo)

const COMECAR = 'sz_frame_cv_comecar'
const GATO = 'pronta:gato'
const ESTRELA = 'pronta:estrela'
const LAMPADA = 'pronta:lampada'

/** Um objetivo pelo bloco e pelo lugar dele. */
const bloco = (
  id: string,
  label: string,
  hint: string,
  rule: Omit<Extract<Objetivo['rule'], { type: 'usesBlock' }>, 'type'>,
): Objetivo => ({ id, label, hint, rule: { type: 'usesBlock', ...rule } })
/** Um objetivo pelo que acontece depois da bandeira verde, nesta ordem. */
const naBandeira = (
  id: string,
  label: string,
  hint: string,
  ...start: CenaResultStep[]
): Objetivo => ({ id, label, hint, rule: { type: 'cenaVivaResult', start } })
/** Um objetivo pelo que acontece depois de tocar em alguém, nesta ordem. */
const noToque = (
  id: string,
  quem: string,
  label: string,
  hint: string,
  ...steps: CenaResultStep[]
): Objetivo => ({ id, label, hint, rule: { type: 'cenaVivaResult', tap: { who: quem, steps } } })

const VERIFICAR = 'Funcionou? Toque em Verificar projeto.'
const ENVIAR = 'Quando ficar do seu jeito, toque em Enviar meu projeto e, depois, em Enviar.'

// ── Oi, Gato! ────────────────────────────────────────────────────────────────────────────────
/**
 * O gato da montagem começa na primeira casa: a criança escolhe até cinco, e na segunda casa quatro
 * e cinco davam no mesmo lugar (o palco tem seis). No jogo pronto ele começa na segunda.
 */
const gatoNaPraia = (corpo?: string[], coluna = 0) =>
  cena('2d', 'pronta:praia', [ator('gato', coluna, 2)], corpo ? [comecar('gato', corpo)] : [])
const OI_GATO = {
  andar: naBandeira(
    'andar',
    'O gato anda quando o jogo começa.',
    'Abra a gaveta azul e toque no bloco das pegadas. Ele fica embaixo da bandeira.',
    { does: 'walk', who: GATO, when: 'comecar' },
  ),
  pular: naBandeira(
    'pular',
    'O gato também pula.',
    'Abra a gaveta azul e toque no Pular. Ele fica embaixo do Andar.',
    { does: 'jump', who: GATO, when: 'comecar' },
  ),
  ordem: naBandeira(
    'andar-e-depois-pular',
    'O gato anda e, depois, pula.',
    'Ele pulou primeiro. Ponha o Pular embaixo do Andar.',
    { does: 'walk', who: GATO, when: 'comecar' },
    { does: 'jump', who: GATO, when: 'comecar' },
  ),
}

// ── Toca que eu pulo ─────────────────────────────────────────────────────────────────────────
const gatoQueEspera = (corpo?: string[]) =>
  cena('2d', 'pronta:praia', [ator('gato', 2, 2)], corpo ? [tocar('gato', corpo)] : [])
const pulaNoToque: CenaResultStep = { does: 'jump', who: GATO, when: 'tocar' }
const TOCA = {
  pular: noToque(
    'pular-ao-tocar',
    GATO,
    'O gato pula quando você toca nele.',
    'Ponha primeiro o bloco da mãozinha, da gaveta amarela. O Pular fica embaixo dela.',
    pulaNoToque,
  ),
  aindaPula: noToque(
    'ainda-pula-ao-tocar',
    GATO,
    'O gato continua pulando quando você toca nele.',
    'Falta o pulo. Ponha o Pular embaixo da mãozinha.',
    pulaNoToque,
  ),
  som: noToque(
    'som-ao-tocar',
    GATO,
    'O toque também faz um som.',
    'Abra a gaveta rosa e toque no bloco do som. Ele fica embaixo do Pular.',
    { does: 'sound', who: GATO, when: 'tocar' },
  ),
}

// ── O caminho da estrela ─────────────────────────────────────────────────────────────────────
const direita = 'eu.andar("direita", 2);'
const subir = 'eu.andar("cima", 1);'
const somDaPalma = 'eu.som("palma");'
const sorrir = 'eu.cara("feliz");'
const caminho = (passos?: string[], reacao?: string[]) =>
  cena(
    '2d',
    'pronta:floresta',
    [ator('gato', 1, 2), ator('estrela', 3, 1)],
    [
      ...(passos ? [comecar('gato', passos)] : []),
      ...(reacao ? [encostar('gato', 'estrela', reacao)] : []),
    ],
  )
const CAMINHO = {
  anda: naBandeira(
    'anda',
    'O gato anda.',
    'Toque na bandeira clarinha da mesa. Na gaveta azul, toque no Andar.',
    { does: 'walk', who: GATO, when: 'comecar' },
  ),
  // Só a coluna: quem já achou o caminho inteiro na parte 2 também cumpriu esta parte.
  embaixo: naBandeira(
    'embaixo-da-estrela',
    'O gato andou para o lado o tanto certo.',
    'Faltou uma casa? Toque no número do Andar para escolher quanto o gato anda para a direita.',
    { does: 'stop', who: GATO, near: ESTRELA, columns: 0 },
  ),
  chegou: naBandeira(
    'chegou-na-estrela',
    'O gato chegou à estrela.',
    'Olhe onde o gato parou e onde está a estrela. Para que lado falta andar?',
    { does: 'meet', who: GATO, near: ESTRELA },
  ),
  som: naBandeira(
    'som-na-chegada',
    'O gato fez um som ao chegar à estrela.',
    'Na gaveta amarela, escolha Encostar com o gato e a estrela. Ponha o Som embaixo dele.',
    { does: 'meet', who: GATO, near: ESTRELA },
    { does: 'sound', who: GATO, when: 'encostar' },
  ),
  cara: naBandeira(
    'carinha-na-chegada',
    'O gato mudou de carinha ao encostar na estrela.',
    'Toque no Som do grupo Encostar. Na gaveta roxa, toque em Carinha.',
    { does: 'meet', who: GATO, near: ESTRELA },
    { does: 'face', who: GATO, when: 'encostar' },
  ),
}

// ── De novo, de novo! ────────────────────────────────────────────────────────────────────────
/** Sem corpo, a mesa vem vazia: o Começar também é da criança. */
const sapo = (corpo?: string[]) =>
  cena('2d', 'pronta:lagoa', [ator('sapo', 3, 2)], corpo ? [comecar('sapo', corpo)] : [])
const repetir = (vezes: string, dentro: string[]) => [
  `eu.repetir(${vezes}, function () {`,
  ...dentro.map((linha) => `  ${linha}`),
  '});',
]
const SAPO = 'pronta:sapo'
const DE_NOVO = {
  pula: naBandeira(
    'pula-quando-comeca',
    'O sapo pula quando o jogo começa.',
    'Toque na bandeira que pisca na mesa. O Repetir fica embaixo dela, com o Pular dentro.',
    { does: 'jump', who: SAPO, when: 'comecar' },
  ),
  repetir: bloco(
    'pular-de-novo',
    'O pulo está dentro do Repetir.',
    'Ponha o Repetir, da gaveta laranja. Depois, solte o Pular dentro dele.',
    { blockType: 'sz_cv_pular', withinBlock: 'sz_cv_repetir' },
  ),
  aindaPula: bloco(
    'pulo-continua-dentro',
    'O pulo continua dentro do Repetir.',
    'Falta o pulo. Ponha o Pular dentro do Repetir.',
    { blockType: 'sz_cv_pular', withinBlock: 'sz_cv_repetir' },
  ),
  // O número e o pulo no MESMO Repetir: um Repetir 4 só com a nota não faz o sapo pular mais.
  vezes: bloco(
    'mais-vezes',
    'O sapo pula mais de duas vezes.',
    'Toque no número do Repetir que tem o Pular e escolha outro.',
    {
      blockType: 'sz_cv_repetir',
      withinBlock: COMECAR,
      fieldOptions: { VEZES: ['3', '4', 'sempre'] },
      inputBlocks: { FAZER: { blockType: 'sz_cv_pular' } },
    },
  ),
  // Dentro ou fora do Repetir vale: o lugar do sino é escolha da criança. Com o "sempre", o sino de
  // fora nunca toca, e a pista leva de volta ao número.
  sino: naBandeira(
    'sino-na-danca',
    'O sapo pula e o sino toca.',
    'Na gaveta rosa, toque no sino. O sapo não para? Toque no número do Repetir e escolha o três.',
    { does: 'jump', who: SAPO, when: 'comecar' },
    { does: 'note', who: SAPO, when: 'comecar' },
  ),
}

// ── Acende e apaga ───────────────────────────────────────────────────────────────────────────
/** A noite começa clara e sem nenhum bloco: quem apaga e quem acende é a criança. */
const noite = (...roteiros: string[]) =>
  cena('2d', 'pronta:noite', [ator('lampada', 4, 1), ator('gato', 1, 2)], roteiros)
const lampadaApaga = comecar('lampada', ['eu.luz("apagar");'])
const lampadaAcende = tocar('lampada', ['eu.luz("acender");'])
const noClaro = (...corpo: string[]) => roteiro('acender', 'pronta:gato', [], corpo)
const ACENDE = {
  escuro: naBandeira(
    'comeca-no-escuro',
    'O jogo começa no escuro.',
    'Ponha o Acender, da gaveta roxa, embaixo do Começar. Toque no desenho da lâmpada e escolha a apagada.',
    { does: 'light-off', who: LAMPADA, when: 'comecar' },
  ),
  luz: noToque(
    'acender-ao-tocar',
    LAMPADA,
    'O toque na lâmpada acende a luz.',
    'Ponha a mãozinha, da gaveta amarela. O Acender, da gaveta roxa, fica embaixo dela.',
    { does: 'light-on', when: 'tocar' },
  ),
  pulo: noToque(
    'pular-no-claro',
    LAMPADA,
    'O gato pula quando a luz acende.',
    'Toque no gato, embaixo do palco. Depois, ponha o Ao acender e o Pular.',
    { does: 'light-on' },
    { does: 'jump', who: GATO, when: 'acender' },
  ),
  carinha: noToque(
    'carinha-no-claro',
    LAMPADA,
    'O gato muda de carinha quando a luz acende.',
    'Toque no bloco Pular. Depois, abra a gaveta roxa e toque na carinha.',
    { does: 'light-on' },
    { does: 'face', who: GATO, when: 'acender' },
  ),
}

// ── Pega três estrelas! ──────────────────────────────────────────────────────────────────────
/**
 * O jogo das três estrelas com a arte pronta (há uma estrela só, e arte nova vem só do Pinta): a
 * estrela encostada anda uma casa, e o gato a alcança de novo, três vezes. São três aulas, uma regra
 * por vez: o gato corre, a estrela conta, o jogo acaba (conferido no motor:
 * `cena-viva/__tests__/runtime.test.ts`).
 */
const tresEstrelas = (roteiros: string[] = [], inicio = 'pronta:floresta') =>
  cena('2d', inicio, [ator('gato', 0, 1), ator('estrela', 1, 1)], roteiros)
const umaCasa = 'eu.andar("direita", 1);'
const gatoCorre = (vezes: string, ...dentro: string[]) =>
  comecar('gato', repetir(vezes, [umaCasa, ...dentro]))
const gatoAndaEPula = gatoCorre('3', 'eu.pular();')
const estrelaPega = (...ganha: string[]) => encostar('estrela', 'gato', [umaCasa, ...ganha])
const comTres = roteiro('juntar', 'pronta:gato', ['3'], ['eu.fim();'])
const PEGA = {
  anda: naBandeira(
    'andar-de-novo',
    'O gato anda, e anda de novo.',
    'Toque na bandeira que pisca. Ponha o Repetir, da gaveta laranja, e o Andar dentro dele.',
    { does: 'walk', who: GATO, when: 'comecar', times: 2 },
  ),
  dentro: bloco(
    'andar-dentro-do-repetir',
    'O Andar está dentro do Repetir.',
    'Solte o Andar dentro do Repetir, da gaveta laranja.',
    { blockType: 'sz_cv_andar', withinBlock: 'sz_cv_repetir' },
  ),
  andaEPula: naBandeira(
    'andar-e-pular-tres-vezes',
    'O gato anda e pula, três vezes.',
    'O Pular ficou do lado de fora? Leve com o dedo para dentro do Repetir. No número, escolha o três.',
    ...[1, 2, 3].flatMap((): CenaResultStep[] => [
      { does: 'walk', who: GATO, when: 'comecar' },
      { does: 'jump', who: GATO, when: 'comecar' },
    ]),
  ),
  foge: naBandeira(
    'encostar-tres-vezes',
    'A estrela anda quando o gato encosta, três vezes.',
    'Toque na estrela, embaixo do palco. Ponha o Encostar e, embaixo dele, o Andar.',
    { does: 'meet', who: GATO, near: ESTRELA, times: 3 },
  ),
  estrela: naBandeira(
    'ganhar-ao-encostar',
    'Encostou, ganhou uma estrela.',
    'Confira se o gato anda antes de pular. Toque no Andar da estrela e pegue Ganhar estrela na gaveta verde.',
    { does: 'star', when: 'encostar', times: 3 },
  ),
  som: naBandeira(
    'som-ao-encostar',
    'Cada estrela faz um som.',
    'Toque no bloco Ganhar estrela. Depois, abra a gaveta rosa e toque no Som.',
    { does: 'sound', when: 'encostar', times: 3 },
  ),
  festa: naBandeira(
    'festa-com-tres',
    'Com três estrelas, tem festa.',
    'A festa veio cedo? Toque no número do Juntar e escolha o três. O Fim fica embaixo dele.',
    { does: 'star', when: 'encostar', times: 3 },
    { does: 'finish', when: 'juntar' },
  ),
}

// ── Meu jogo na mesa 3D ──────────────────────────────────────────────────────────────────────
const mesa = (
  roteiros: string[] = [],
  gato = ator('gato', 1, 1),
  estrela = ator('estrela', 3, 1),
) => cena('3d', 'pronta:floresta', [gato, estrela], roteiros)
const ateAEstrela = comecar('gato', ['eu.andar("direita", 2);'])
const chegouGanhou = encostar('gato', 'estrela', ['eu.estrela();', 'eu.som("palma");'])
const MESA = {
  chegar: naBandeira(
    'chegar-na-mesa',
    'O gato chega à estrela.',
    'O gato andou. A estrela ficou onde? Toque no número do Andar e escolha quantas casas.',
    { does: 'walk', who: GATO, when: 'comecar' },
    { does: 'meet', who: GATO, near: ESTRELA },
  ),
  estrela: naBandeira(
    'ganhar-na-mesa',
    'O gato chegou à estrela e ganhou!',
    'Ponha o Encostar, da gaveta amarela. A estrela, da gaveta verde, fica embaixo dele.',
    { does: 'meet', who: GATO, near: ESTRELA },
    { does: 'star', when: 'encostar' },
  ),
  som: naBandeira(
    'som-na-mesa',
    'A chegada faz um som.',
    'Toque no bloco Ganhar estrela. Depois, abra a gaveta rosa e toque no Som.',
    { does: 'sound', when: 'encostar' },
  ),
  pular: noToque(
    'pular-na-mesa',
    GATO,
    'O gato pula quando você toca nele.',
    'Ponha a mãozinha, da gaveta amarela. O Pular fica embaixo dela.',
    { does: 'jump', who: GATO, when: 'tocar' },
  ),
}

export const CURSOS: readonly CursoCenaViva[] = [
  {
    item: 2,
    slug: 'oi-gato',
    titulo: 'Oi, Gato!',
    descricaoCurta: 'Seu primeiro jogo: o gato anda e, depois, pula.',
    descricaoLonga:
      'Você monta o primeiro jogo tocando em blocos com figuras. Quando a bandeira verde é tocada, o gato anda e, depois, pula. No fim, você escolhe quantas casas ele anda.',
    oQueFaz: 'Faz o gato andar e, depois, pular quando toca na bandeira',
    ideia: 'Ordem: uma coisa acontece primeiro e a outra acontece depois.',
    blocosNovos: 'Começar, Andar, Pular',
    referencia: 'EI03CO02, EF01CO02',
    // Guia, Computação: "Ordenar ações" (EI03CO02, EF01CO02). Decisões: "Escolhe uma alternativa e
    // aponta ou mostra um efeito que percebeu".
    bncc: ['EI03CO02', 'EF01CO02'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Aponta o que o gato faz primeiro e o que faz depois',
    foraDaTela: 'Na hora de se vestir, pergunte o que vem primeiro e o que vem depois.',
    palco: '2d',
    idBase: 'cea00002',
    exemplosDesde: 21,
    inicio: gatoNaPraia(),
    jogo: gatoNaPraia(['eu.andar("direita", 2);', 'eu.pular();'], 1),
    jogoPronto: {
      titulo: 'O gato anda e pula',
      instrucoes: 'Toque na bandeira verde e olhe o gato. O que ele faz primeiro?',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde. O que o gato faz primeiro?',
    passos: [
      {
        titulo: 'O gato anda',
        objetivo: 'Pôr o Andar embaixo da bandeira e ver o gato andar.',
        ponte:
          'Toque na bandeira que pisca. Na gaveta azul, toque nas pegadas. Toque na bandeira verde. Andou? Toque em Verificar projeto.',
        depois: gatoNaPraia(['eu.andar("direita", 1);']),
        objetivos: [OI_GATO.andar],
      },
      {
        titulo: 'E depois, pula',
        objetivo: 'Pôr o Pular depois do Andar.',
        ponte: `Agora ponha o Pular embaixo do Andar e toque na bandeira verde. ${VERIFICAR}`,
        depois: gatoNaPraia(['eu.andar("direita", 1);', 'eu.pular();']),
        objetivos: [OI_GATO.andar, OI_GATO.pular, OI_GATO.ordem],
      },
      {
        titulo: 'O gato do seu jeito',
        livre: true,
        objetivo: 'Escolher quantas casas o gato anda e enviar o jogo.',
        ponte: `Toque no número do Andar e escolha quantas casas. ${ENVIAR}`,
        depois: gatoNaPraia(['eu.andar("direita", 3);', 'eu.pular();']),
        objetivos: [OI_GATO.andar, OI_GATO.pular, OI_GATO.ordem],
      },
    ],
    conheca: { 1: 'video', 2: 'estudio' },
  },
  {
    item: 3,
    slug: 'toca-que-eu-pulo',
    titulo: 'Toca que eu pulo',
    descricaoCurta: 'Você toca no gato, e ele responde.',
    descricaoLonga:
      'O gato fica esperando o seu toque. Tocou, ele pula e faz um som. No fim, você escolhe a resposta: outro som ou uma carinha.',
    oQueFaz: 'Toca no gato, e ele pula e faz um som',
    ideia: 'Toque e resposta: nada acontece até alguém tocar.',
    blocosNovos: 'Ao tocar, Som, Carinha',
    referencia: 'EI03CO08, EI03CO09',
    // Guia, Mundo digital: "Diferenciar aparelho, ação e resultado" (EI03CO08, EI03CO09).
    // Autoconhecimento: "Conhecer palavras ou sinais para sentimentos" (a cara feliz, triste...).
    bncc: ['EI03CO08', 'EI03CO09'],
    competencias: ['reconhecer-o-que-sente'],
    comoObservar: 'Mostra o que ela fez (o toque) e o que aconteceu (o pulo)',
    foraDaTela: 'Brinquem de estátua: a criança só se mexe quando alguém toca no ombro dela.',
    palco: '2d',
    idBase: 'cea00003',
    inicio: gatoQueEspera(),
    jogo: gatoQueEspera(['eu.pular();', 'eu.som("palma");']),
    jogoPronto: {
      titulo: 'O gato espera o toque',
      instrucoes: 'Toque na bandeira verde. Depois, toque no gato e veja o que acontece.',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde. Depois, toque no gato.',
    passos: [
      {
        titulo: 'Tocou, pulou',
        objetivo: 'Ligar o toque no gato ao pulo.',
        ponte: `Ponha a mãozinha e, embaixo dela, o Pular. Toque na bandeira verde e, depois, no gato. ${VERIFICAR}`,
        depois: gatoQueEspera(['eu.pular();']),
        objetivos: [TOCA.pular],
      },
      {
        titulo: 'Tocou, fez um som',
        objetivo: 'Juntar um som à resposta do gato.',
        ponte: `Agora ponha o Som embaixo do Pular. Toque na bandeira verde e, depois, no gato. ${VERIFICAR}`,
        depois: gatoQueEspera(['eu.pular();', 'eu.som("palma");']),
        objetivos: [TOCA.aindaPula, TOCA.som],
      },
      {
        titulo: 'A resposta é sua',
        livre: true,
        objetivo: 'Escolher um som ou uma carinha para o gato e enviar o jogo.',
        ponte: `Se quiser, experimente outro som ou uma carinha no gato. ${ENVIAR}`,
        depois: gatoQueEspera(['eu.pular();', 'eu.som("bicho");', 'eu.cara("surpreso");']),
        objetivos: [TOCA.aindaPula, TOCA.som],
      },
    ],
    conheca: { 1: 'jogo' },
  },
  {
    item: 4,
    slug: 'o-caminho-da-estrela',
    titulo: 'O caminho da estrela',
    descricaoCurta: 'Leve o gato até a estrela e faça a chegada ter som e sorriso.',
    descricaoLonga:
      'Escolha quantas casas andar e para onde ir. Quando o gato alcançar a estrela, faça tocar um som e mude a carinha dele.',
    oQueFaz: 'Monta o caminho e programa o que acontece na chegada',
    ideia: 'O número escolhe a distância. A seta escolhe a direção. Encostar dispara a reação.',
    blocosNovos: 'a seta do Andar e o evento Encostar',
    aulas: [
      { desde: 0, titulo: 'O caminho do gato' },
      { desde: 2, titulo: 'A festa da chegada' },
    ],
    referencia: 'EI03CO04, EI03CO05, EF01CO03',
    // Guia: "Dar instruções ao personagem" (EI03CO04, EF01CO03) e "Experimentar outra solução"
    // (EI03CO05). Emoções e desafios: "Perceber que uma tentativa pode ser modificada"; decisões:
    // "Pede apoio ou revê uma ação depois de uma orientação concreta".
    bncc: ['EI03CO04', 'EI03CO05', 'EF01CO03'],
    competencias: ['persistir-diante-do-erro', 'rever-uma-decisao'],
    comoObservar: 'Mostra com o dedo onde o gato parou e o que falta para chegar',
    foraDaTela:
      'No chão com quadrados, um dá as ordens (para o lado, para a frente) e o outro anda.',
    palco: '2d',
    idBase: 'cea00004',
    exemplosDesde: 21,
    inicio: caminho(),
    jogo: caminho([direita, subir]),
    jogoPronto: {
      titulo: 'O gato vai até a estrela',
      instrucoes: 'Toque na bandeira verde e siga o caminho do gato com o dedo.',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde e siga o caminho do gato com o dedo.',
    passos: [
      {
        titulo: 'Duas casas para a direita',
        objetivo: 'Montar o Começar e usar um Andar com o número 2 para parar embaixo da estrela.',
        ponte: `Toque na bandeira clarinha. Na gaveta azul, toque no Andar. Troque o um pelo dois e teste na bandeira verde. ${VERIFICAR}`,
        depois: caminho([direita]),
        objetivos: [CAMINHO.anda, CAMINHO.embaixo],
      },
      {
        titulo: 'Uma casa para cima',
        objetivo: 'Acrescentar um Andar de uma casa para cima e testar o caminho completo.',
        ponte: `Na gaveta azul, toque em Andar. No novo bloco, escolha a seta para cima. Deixe o número um e teste na bandeira verde. ${VERIFICAR}`,
        depois: caminho([direita, subir]),
        objetivos: [CAMINHO.anda, CAMINHO.chegou],
      },
      {
        titulo: 'O som da estrela',
        chave: 'som-na-chegada',
        objetivo: 'Criar o grupo Encostar e fazer o gato tocar um som quando chegar à estrela.',
        ponte: `Na gaveta amarela, toque em Encostar. Confira o gato e a estrela. Na gaveta rosa, toque em Som e teste na bandeira verde. ${VERIFICAR}`,
        depois: caminho([direita, subir], [somDaPalma]),
        objetivos: [CAMINHO.chegou, CAMINHO.som],
      },
      {
        titulo: 'O sorriso do gato',
        objetivo: 'Acrescentar uma carinha na chegada, testar o jogo e enviar o projeto.',
        ponte: `Toque no Som. Na gaveta roxa, toque em Carinha. Teste na bandeira verde e veja o rosto do gato. ${ENVIAR}`,
        depois: caminho([direita, subir], [somDaPalma, sorrir]),
        objetivos: [CAMINHO.chegou, CAMINHO.som, CAMINHO.cara],
      },
    ],
    conheca: { 2: 'botoes' },
  },
  {
    item: 5,
    slug: 'de-novo-de-novo',
    titulo: 'De novo, de novo!',
    descricaoCurta: 'Um sapo que pula de novo, e de novo.',
    descricaoLonga:
      'Com um bloco só, o sapo pula de novo quantas vezes você quiser. Depois, a dança ganha um sino: uma vez no fim ou junto de cada pulo.',
    oQueFaz: 'Faz o sapo repetir o pulo, escolhe quantas vezes e põe um sino na dança',
    ideia:
      'Repetição: o que está dentro do bloco acontece de novo. O que está fora acontece uma vez só.',
    blocosNovos: 'Repetir, Tocar (nota)',
    referencia: 'EI03CO01',
    // Guia: "Perceber padrões" (EI03CO01). Emoções e desafios: "Perceber que uma tentativa pode ser
    // modificada" (continuar ou inventar o padrão).
    bncc: ['EI03CO01'],
    competencias: ['persistir-diante-do-erro'],
    comoObservar: 'Mostra o que se repete e muda quantas vezes',
    foraDaTela: 'Inventem uma dança de um gesto só. A criança diz quantas vezes todos fazem.',
    palco: '2d',
    idBase: 'cea00005',
    exemplosDesde: 21,
    aulas: [
      { desde: 0, titulo: 'O sapo pula de novo' },
      { desde: 2, titulo: 'A música da dança' },
    ],
    inicio: sapo(),
    jogo: sapo(repetir('3', ['eu.pular();'])),
    jogoPronto: {
      titulo: 'O sapo que pula de novo',
      instrucoes: 'Toque na bandeira verde e conte os pulos do sapo.',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde e conte os pulos do sapo.',
    passos: [
      {
        titulo: 'Dentro do Repetir',
        objetivo: 'Montar o Começar e o Repetir, com o Pular dentro.',
        ponte: `Toque na bandeira que pisca. Ponha o Repetir e, dentro dele, o Pular. Toque na bandeira verde e conte. ${VERIFICAR}`,
        depois: sapo(repetir('2', ['eu.pular();'])),
        objetivos: [DE_NOVO.pula, DE_NOVO.repetir],
      },
      {
        titulo: 'Mais vezes',
        objetivo: 'Mudar quantas vezes o sapo pula.',
        ponte: `Toque no número do Repetir e escolha outro. Toque na bandeira verde. ${VERIFICAR}`,
        depois: sapo(repetir('4', ['eu.pular();'])),
        objetivos: [DE_NOVO.aindaPula, DE_NOVO.vezes],
      },
      {
        titulo: 'O sino no fim',
        objetivo: 'Pôr um sino embaixo do Repetir e ouvir quando ele toca.',
        ponte:
          'O sapo não para? Toque no botão vermelho e troque o número do Repetir pelo três. Ponha o sino da gaveta rosa. Toque na bandeira verde e escute. O sino tocou? Toque em Verificar projeto.',
        depois: sapo([...repetir('3', ['eu.pular();']), 'eu.nota("do");']),
        objetivos: [DE_NOVO.aindaPula, DE_NOVO.sino],
      },
      {
        titulo: 'A música da dança',
        livre: true,
        objetivo: 'Escolher o lugar do sino, dentro ou fora do Repetir, e enviar o jogo.',
        ponte: `Leve o sino com o dedo e solte dentro ou fora do Repetir. Toque na bandeira verde e escute. ${ENVIAR}`,
        depois: sapo(repetir('3', ['eu.pular();', 'eu.nota("do");'])),
        objetivos: [DE_NOVO.aindaPula, DE_NOVO.sino],
      },
    ],
  },
  {
    item: 6,
    slug: 'acende-e-apaga',
    titulo: 'Acende e apaga',
    descricaoCurta: 'No escuro, uma lâmpada. Quem acorda quando ela acende?',
    descricaoLonga:
      'Você apaga a luz quando o jogo começa e faz a lâmpada acender com um toque. Depois, o gato acorda no claro: pula e muda de carinha.',
    oQueFaz: 'Apaga e acende a lâmpada e faz o gato responder à luz',
    ideia: 'Dois estados: a luz está apagada ou está acesa.',
    blocosNovos: 'Acender, Ao acender',
    referencia: 'EI03CO06, EI03CO07',
    // Guia: "Fazer uma escolha entre duas possibilidades" (EI03CO06) e "Diferenciar aparelho, ação
    // e resultado" (EI03CO07, ligado e desligado). Decisões: "Relacionar uma ação a uma
    // consequência visível".
    bncc: ['EI03CO06', 'EI03CO07'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Diz ou mostra o que acontece no escuro e o que acontece no claro',
    foraDaTela: 'Com a luz do quarto, façam uma coisa no claro e outra no escuro.',
    palco: '2d',
    idBase: 'cea00006',
    exemplosDesde: 21,
    aulas: [
      { desde: 0, titulo: 'A luz da lâmpada' },
      { desde: 2, titulo: 'O gato acorda no claro' },
    ],
    inicio: noite(),
    jogo: noite(lampadaApaga, lampadaAcende, noClaro('eu.pular();')),
    jogoPronto: {
      titulo: 'A lâmpada e o gato',
      instrucoes: 'Toque na bandeira verde. Depois, toque na lâmpada e olhe o gato.',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde. Depois, toque na lâmpada.',
    passos: [
      {
        titulo: 'Começa no escuro',
        objetivo: 'Montar o Começar e pôr embaixo dele a lâmpada apagada.',
        ponte: `Toque na bandeira que pisca. Na gaveta roxa, toque em Acender. Toque no desenho da lâmpada e escolha a apagada. Toque na bandeira verde. ${VERIFICAR}`,
        depois: noite(lampadaApaga),
        objetivos: [ACENDE.escuro],
      },
      {
        titulo: 'O toque acende',
        objetivo: 'Ligar o toque na lâmpada à luz acesa.',
        ponte: `Ponha a mãozinha, da gaveta amarela, e o Acender, da gaveta roxa. Toque na bandeira verde e, depois, na lâmpada do palco. ${VERIFICAR}`,
        depois: noite(lampadaApaga, lampadaAcende),
        objetivos: [ACENDE.escuro, ACENDE.luz],
      },
      {
        titulo: 'O gato espera a luz',
        objetivo: 'Escolher o gato e fazer ele pular quando a luz acende.',
        ponte: `Toque no gato, embaixo do palco. Ponha o Ao acender e o Pular. Toque na bandeira verde e acenda a luz. ${VERIFICAR}`,
        depois: noite(lampadaApaga, lampadaAcende, noClaro('eu.pular();')),
        objetivos: [ACENDE.luz, ACENDE.pulo],
      },
      {
        titulo: 'A carinha no claro',
        objetivo: 'Escolher a carinha do gato no claro e enviar o jogo.',
        ponte: `Toque no Pular, no grupo do gato. Na gaveta roxa, toque em Carinha. Se quiser, escolha outra. Toque na bandeira verde e acenda a luz. ${ENVIAR}`,
        depois: noite(lampadaApaga, lampadaAcende, noClaro('eu.pular();', 'eu.cara("feliz");')),
        objetivos: [ACENDE.luz, ACENDE.pulo, ACENDE.carinha],
      },
    ],
  },
  {
    item: 7,
    slug: 'pega-tres-estrelas',
    titulo: 'Pega três estrelas!',
    descricaoCurta: 'Encostou, ganhou! Com três estrelas, tem festa.',
    descricaoLonga:
      'Este jogo tem um combinado: cada vez que o gato encosta na estrela, você ganha uma. Com três, tem festa. Você monta tudo, um pedaço em cada aula: o gato corre, a estrela conta e o jogo acaba.',
    oQueFaz: 'Faz o gato ganhar três estrelas e comemorar',
    ideia: 'O combinado do jogo: encostou, ganhou. Juntou três, acabou.',
    blocosNovos: 'Ganhar estrela, Juntar, Fim',
    referencia: 'EI03CO04; Matemática: contagem',
    // Guia: "Dar instruções ao personagem" (EI03CO04); Matemática, contagem: EI03ET07 (relacionar
    // números às quantidades). Relações: "Participar de uma combinação simples antes de começar"
    // (a regra das três estrelas); emoções e desafios: retomar até juntar as três.
    bncc: ['EI03CO04', 'EI03ET07'],
    competencias: ['esperar-a-vez', 'persistir-diante-do-erro'],
    comoObservar: 'Conta as estrelas e diz qual é o combinado do jogo',
    foraDaTela: 'Escondam três objetos. Achou, guarda na caixa. Com três, tem festa!',
    palco: '2d',
    idBase: 'cea00007',
    exemplosDesde: 21,
    aulas: [
      { desde: 0, titulo: 'O gato corre e pula' },
      { desde: 2, titulo: 'Encostou, ganhou' },
      { desde: 5, titulo: 'A festa das três estrelas' },
    ],
    inicio: tresEstrelas(),
    jogo: tresEstrelas([gatoAndaEPula, estrelaPega('eu.estrela();', 'eu.som("palma");'), comTres]),
    jogoPronto: {
      titulo: 'Três estrelas e festa',
      instrucoes: 'Toque na bandeira verde e conte as estrelas que o gato ganha.',
    },
    ponteAbertura: 'Sua vez! Toque na bandeira verde e conte as estrelas do gato.',
    passos: [
      {
        titulo: 'Anda de novo',
        objetivo: 'Montar o Começar e o Repetir, com o Andar dentro.',
        ponte: `Toque na bandeira que pisca. Ponha o Repetir e, dentro dele, o Andar. Toque na bandeira verde e conte as casas. ${VERIFICAR}`,
        depois: tresEstrelas([gatoCorre('2')]),
        objetivos: [PEGA.anda, PEGA.dentro],
      },
      {
        titulo: 'Anda e pula',
        objetivo: 'Pôr o Pular embaixo do Andar e repetir três vezes.',
        ponte: `Pegue o Pular, na gaveta azul. Leve com o dedo para dentro do Repetir, embaixo do Andar. Toque no número dois e escolha o três. Toque na bandeira verde. ${VERIFICAR}`,
        depois: tresEstrelas([gatoAndaEPula]),
        objetivos: [PEGA.andaEPula],
      },
      {
        titulo: 'A estrela foge',
        objetivo: 'Escolher a estrela e fazer ela andar quando o gato encosta.',
        ponte: `Toque na estrela, embaixo do palco. Ponha o Encostar e, embaixo dele, o Andar. Toque na bandeira verde. ${VERIFICAR}`,
        depois: tresEstrelas([gatoAndaEPula, estrelaPega()]),
        objetivos: [PEGA.andaEPula, PEGA.foge],
      },
      {
        titulo: 'Encostou, ganhou',
        objetivo: 'Pôr o Ganhar estrela no grupo do Encostar.',
        ponte: `Toque no Andar, embaixo do Encostar. Na gaveta verde, toque em Ganhar estrela. Toque na bandeira verde e conte. ${VERIFICAR}`,
        depois: tresEstrelas([gatoAndaEPula, estrelaPega('eu.estrela();')]),
        objetivos: [PEGA.foge, PEGA.estrela],
      },
      {
        titulo: 'Um som para cada estrela',
        objetivo: 'Pôr um som no grupo do Encostar.',
        ponte: `Toque no Ganhar estrela. Na gaveta rosa, toque em Som. Toque na bandeira verde e escute. ${VERIFICAR}`,
        depois: tresEstrelas([gatoAndaEPula, estrelaPega('eu.estrela();', 'eu.som("palma");')]),
        objetivos: [PEGA.estrela, PEGA.som],
      },
      {
        titulo: 'Três estrelas, festa!',
        objetivo: 'Fazer o jogo acabar em festa quando junta três estrelas.',
        ponte: `Toque no gato, embaixo do palco. Ponha o Juntar, da gaveta amarela, e o Fim, da gaveta verde. Troque o um pelo três. Toque na bandeira verde e espere a festa. ${VERIFICAR}`,
        depois: tresEstrelas([
          gatoAndaEPula,
          estrelaPega('eu.estrela();', 'eu.som("palma");'),
          comTres,
        ]),
        objetivos: [PEGA.estrela, PEGA.som, PEGA.festa],
      },
      {
        titulo: 'O lugar do seu jogo',
        livre: true,
        objetivo: 'Escolher outro lugar, conferir que o combinado continua e enviar o jogo.',
        ponte: `Escolha um lugar embaixo do palco. Toque na bandeira verde e espere a festa. ${ENVIAR}`,
        depois: tresEstrelas(
          [gatoAndaEPula, estrelaPega('eu.estrela();', 'eu.som("palma");'), comTres],
          'pronta:praia',
        ),
        objetivos: [PEGA.estrela, PEGA.som, PEGA.festa],
      },
    ],
  },
  {
    item: 8,
    slug: 'meu-jogo-na-mesa-3d',
    titulo: 'Meu jogo na mesa 3D',
    descricaoCurta: 'Um jogo em cima da mesa, com tudo o que você já sabe fazer.',
    descricaoLonga:
      'O gato e a estrela agora ficam numa mesa 3D. Você junta o que já sabe: o gato anda, ganha a estrela e pula quando você toca nele. O resto é você quem inventa.',
    oQueFaz: 'Monta um jogo na mesa 3D com o que aprendeu nas outras aulas',
    ideia: 'Juntar o que já sabe: quando começa, quando encosta e quando toca.',
    blocosNovos: 'nenhum: os mesmos blocos, na mesa',
    referencia: 'Construção 3D com câmera preparada',
    // Guia: "Dar instruções ao personagem" (EI03CO04) e, na Matemática da faixa, a posição com
    // ponto de referência (EF01MA12: perto, longe, em cima). Decisões: rever o mesmo jogo num palco
    // novo ("Pede apoio ou revê uma ação depois de uma orientação concreta").
    bncc: ['EI03CO04', 'EF01MA12'],
    competencias: ['rever-uma-decisao'],
    comoObservar: 'Usa perto, longe e em cima para contar onde o gato está',
    foraDaTela: 'Ponham três brinquedos na mesa e digam qual está perto e qual está longe.',
    palco: '3d',
    idBase: 'cea00008',
    exemplosDesde: 21,
    aulas: [
      { desde: 0, titulo: 'O gato ganha a estrela' },
      { desde: 2, titulo: 'O jogo do seu jeito' },
    ],
    inicio: mesa(),
    jogo: mesa(
      [comecar('gato', ['eu.andar("direita", 3);']), chegouGanhou, tocar('gato', ['eu.pular();'])],
      ator('gato', 0, 2),
      ator('estrela', 3, 2),
    ),
    jogoPronto: {
      titulo: 'O gato em cima da mesa',
      instrucoes: 'Toque na bandeira verde. Depois, toque no gato. Ele chegou perto da estrela?',
    },
    ponteAbertura:
      'Sua vez! Toque na bandeira verde e, depois, no gato. Ele chegou perto da estrela?',
    passos: [
      {
        titulo: 'O gato chega à estrela',
        objetivo: 'Montar o Começar e um Andar de duas casas até a estrela.',
        ponte: `Toque na bandeira que pisca. Na gaveta azul, toque no Andar. Troque o um pelo dois. Toque na bandeira verde. ${VERIFICAR}`,
        depois: mesa([ateAEstrela]),
        objetivos: [MESA.chegar],
      },
      {
        titulo: 'Encostou, ganhou',
        objetivo: 'Fazer o gato ganhar a estrela, com um som, quando encosta nela.',
        ponte: `Ponha o Encostar, da gaveta amarela. Embaixo dele, a estrela, da gaveta verde, e o Som, da gaveta rosa. Toque na bandeira verde. ${VERIFICAR}`,
        depois: mesa([ateAEstrela, chegouGanhou]),
        objetivos: [MESA.chegar, MESA.estrela, MESA.som],
      },
      {
        titulo: 'O pulo na mesa',
        objetivo: 'Ligar o toque no gato ao pulo.',
        ponte: `Ponha a mãozinha e, embaixo dela, o Pular. Toque na bandeira verde e, depois, no gato. ${VERIFICAR}`,
        depois: mesa([ateAEstrela, chegouGanhou, tocar('gato', ['eu.pular();'])]),
        objetivos: [MESA.estrela, MESA.pular],
      },
      {
        titulo: 'O jogo é seu',
        livre: true,
        objetivo: 'Mudar uma coisa no jogo e enviar.',
        ponte: `Se quiser, mude uma coisa no seu jogo e veja como ficou. ${ENVIAR}`,
        depois: mesa([
          ateAEstrela,
          chegouGanhou,
          tocar('gato', ['eu.pular();', 'eu.cara("feliz");']),
        ]),
        objetivos: [MESA.estrela, MESA.pular],
      },
    ],
  },
]

/**
 * A trilha "Criação de Jogos · Faísca" com os 7 cursos na ordem dos itens (2 a 8) e as marcações
 * de cada curso. Vai para `docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json`, que o script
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

type Bloco = {
  type: string
  fields?: Record<string, unknown>
  next?: { block?: Bloco }
  inputs?: Record<string, { block?: Bloco }>
}
type Raiz = Bloco & { x?: number; y?: number }

/** A altura de uma linha de bloco na mesa da Faísca e o vão entre dois programas. */
const LINHA = 88
const VAO = 60

/** Quantas linhas um programa ocupa (o Repetir tem a tampa de baixo). */
const linhas = (bloco?: Bloco): number =>
  bloco
    ? 1 +
      Object.values(bloco.inputs ?? {}).reduce((s, input) => s + linhas(input.block) + 0.6, 0) +
      linhas(bloco.next?.block)
    : 0
const programa = (raiz: Raiz) => `${raiz.type}:${raiz.fields?.QUEM}`

/**
 * A mesa da Faísca é estreita: dois programas lado a lado se cobrem, e o número e a seta ficam
 * escondidos. Os programas vão um embaixo do outro, com o lugar dos blocos que a criança ainda vai
 * pôr já reservado (`espaco`: as linhas de cada programa na maior etapa da aula).
 */
function empilhar(raizes: Raiz[], espaco: Map<string, number>) {
  let y = 32
  for (const raiz of raizes) {
    raiz.x = 32
    raiz.y = Math.round(y)
    y += Math.max(linhas(raiz), espaco.get(programa(raiz)) ?? 0) * LINHA + VAO
  }
}

const raizesDe = (blocksState: unknown): Raiz[] =>
  (blocksState as { blocks: { blocks: Raiz[] } }).blocks.blocks

/** O projeto do Estúdio a partir do código da Cena Viva (o caminho da Ponte). */
export function projetoCenaViva(
  id: string,
  nome: string,
  source: string,
  espaco = new Map<string, number>(),
) {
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
  empilhar(raizesDe(blocksState), espaco)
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

/** Os projetos da aula, na ordem: o que a criança recebe e o que ela tem depois de cada parte. */
export function etapasDoCurso(curso: CursoCenaViva) {
  const fontes = [curso.inicio, ...curso.passos.map((passo) => passo.depois)]
  const montar = (espaco?: Map<string, number>) =>
    fontes.map((source, etapa) =>
      projetoCenaViva(
        etapa ? `${curso.slug}-etapa-${etapa}` : `${curso.slug}-inicio`,
        curso.titulo,
        source,
        espaco,
      ),
    )
  const espaco = new Map<string, number>()
  for (const etapa of montar())
    for (const raiz of raizesDe(etapa.blocksState))
      espaco.set(programa(raiz), Math.max(espaco.get(programa(raiz)) ?? 0, linhas(raiz)))
  return montar(espaco)
}

/**
 * Os ids dos exemplos começam em 11 (os de 1 e 2 eram os da versão de duas partes) ou no
 * `exemplosDesde` do curso: exemplo mudado não reaproveita o id (`ESPEC-MANIFESTO.md`).
 */
const exemploId = (curso: CursoCenaViva, etapa: number) =>
  `${curso.idBase}-0000-4000-8000-${String(etapa + (curso.exemplosDesde ?? 11)).padStart(12, '0')}`

/** As partes da aula, na ordem. As chaves não mudam: o progresso da criança mora nelas. */
export const PARTES = ['conheca-o-jogo', 'primeiro-passo', 'segundo-passo', 'do-seu-jeito'] as const

/** Os blocos usados pelos projetos (a paleta da aula e o `blocos.json`). */
export function blocosDoProjeto(...estados: unknown[]): string[] {
  const tipos = new Set<string>()
  const visitar = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    if ('type' in v && typeof v.type === 'string' && v.type.startsWith('sz_')) tipos.add(v.type)
    for (const filho of Object.values(v)) visitar(filho)
  }
  for (const estado of estados) visitar(estado)
  return [...tipos].sort()
}

const dialogo = (key: string, text: string) => ({
  key,
  content: { kind: 'dialogue', pose: 'speaking', text },
})

/** As aulas do curso: quais passos cada uma tem (`de` até antes de `ate`, base zero). */
export function aulasDoCurso(curso: CursoCenaViva) {
  const aulas = curso.aulas ?? [{ desde: 0, titulo: curso.titulo }]
  return aulas.map(({ desde, titulo }, i) => {
    const ate = aulas[i + 1]?.desde ?? curso.passos.length
    // A parte 1 (conhecer o jogo) abre a primeira aula e não é um passo de montagem.
    const primeira = i ? desde + 2 : 1
    return { numero: i + 1, titulo, de: desde, ate, primeira, ultima: ate + 1 }
  })
}

/** O manifesto de uma aula: conhecer o jogo (só na primeira) e os passos de montagem dela. */
export function manifestoDoCurso(curso: CursoCenaViva, aula = 1) {
  const daAula = aulasDoCurso(curso)[aula - 1]
  if (!daAula) throw Error(`${curso.slug} não tem a aula ${aula}`)
  const { de, ate } = daAula
  const entrega = ate === curso.passos.length
  const chaves = [
    PARTES[0],
    ...curso.passos.map(
      ({ chave }, i) =>
        chave ??
        (i === curso.passos.length - 1 ? PARTES[3] : i < 2 ? PARTES[i + 1]! : `parte-${i + 2}`),
    ),
  ]
  const etapas = etapasDoCurso(curso)
  const inicio = etapas[de]!
  const pronto = etapas.at(-1)!
  const jogo = projetoCenaViva(curso.slug, curso.titulo, curso.jogo)
  const paleta = blocosDoProjeto(...etapas.map((etapa) => etapa.blocksState))
  const clipes = clipesDoCurso(curso.slug)
  if (clipes.length !== curso.passos.length + 1) throw Error(curso.slug)
  const video = (parte: number) => {
    const clipe = clipes[parte - 1]!
    return {
      key: `video-parte-${parte}`,
      plannedVideo: `Título: ${clipe.titulo}\n\n${falaLimpa(clipe.fala)}\n\nVídeo animado em flat 2D (${clipe.id}). O que aparece na tela, fala por fala, está em docs/aulas-interativas/${APP_DA_FAIXA}/producao-flat2d/${curso.slug}.storyboard.md.`,
    }
  }
  const conheca = (parte: number) => {
    const tema = curso.conheca?.[parte]
    return tema ? [{ key: `conheca-${tema}`, content: { kind: 'conheca', tema } }] : []
  }
  const passos = curso.passos.map((passo, i) => {
    const parte = i + 2
    const ultima = parte === curso.passos.length + 1
    return {
      blocos: [...conheca(parte), video(parte), dialogo(`ponte-parte-${parte}`, passo.ponte)],
      secao: (keys: string[]) => ({
        key: chaves[parte - 1]!,
        title: passo.titulo,
        intent: ultima ? 'delivery' : 'application',
        objective: passo.objetivo,
        blockKeys: i === ate - 1 ? [...keys, 'projeto'] : keys,
        workspaceKey: 'projeto',
        externalTool: null,
        pendingMedia: [],
        completion: {
          version: 1,
          blockIds: ultima ? [`video-parte-${parte}`, 'projeto'] : [`video-parte-${parte}`],
          // O id da conferência é único na aula: a parte que repete uma regra dá outro nome a ela.
          projectChecks: passo.objetivos.map((objetivo) => ({
            ...objetivo,
            id: ultima
              ? `${objetivo.id}-no-fim`
              : curso.passos.slice(0, i).some((antes) => antes.objetivos.includes(objetivo))
                ? `${objetivo.id}-de-novo`
                : objetivo.id,
          })),
          ...(ultima ? { submissionUpToDate: true } : {}),
        },
      }),
      exemplos: [
        chaves[parte - 1]!,
        {
          entryExampleId: exemploId(curso, i),
          solutionExampleId: exemploId(curso, i + 1),
        },
      ] as const,
    }
  })
  const abertura = [
    ...conheca(1),
    video(1),
    dialogo('ponte-parte-1', curso.ponteAbertura),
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
          project: jogo,
          stage: { width: 960, height: 600 },
          completion: 'participation',
          targets: [],
        },
      },
    },
  ]
  const manifest = {
    version: 5,
    courseSlug: curso.slug,
    lessonSlug: `aula-${aula}`,
    title: daAula.titulo,
    blocks: [
      ...(aula === 1 ? abertura : []),
      ...passos.slice(de, ate).flatMap((passo) => passo.blocos),
      {
        key: 'projeto',
        content: {
          kind: 'studio',
          purpose: entrega ? 'submission' : 'experiment',
          chain: `${curso.slug}-${curso.palco}`,
          level: 'iniciante-2d',
          allowedModes: ['blocks'],
          allowLevelReveal: false,
          allowBlocks: paleta,
          initialProject: inicio,
          projectExamples: {
            version: 1,
            examples: Object.fromEntries(
              etapas
                .slice(de, ate + 1)
                .map((etapa, i) => [exemploId(curso, de + i), etapa] as const),
            ),
            sections: Object.fromEntries(passos.slice(de, ate).map((passo) => passo.exemplos)),
          },
        },
      },
    ],
    sections: [
      ...(aula === 1
        ? [
            {
              key: PARTES[0],
              title: clipes[0]!.titulo,
              intent: 'explanation',
              objective: `Conhecer o jogo e a ideia da aula. ${curso.ideia}`,
              blockKeys: abertura.map((bloco) => bloco.key),
              workspaceKey: null,
              externalTool: null,
              pendingMedia: [],
              completion: { version: 1, blockIds: ['video-parte-1', 'jogo-pronto'] },
            },
          ]
        : []),
      ...passos.slice(de, ate).map((passo) => passo.secao(passo.blocos.map((bloco) => bloco.key))),
    ],
  }
  return { manifest, etapas, inicio, pronto, jogo, paleta }
}

export function modulosDoCurso(curso: CursoCenaViva): string {
  const [abertura] = clipesDoCurso(curso.slug)
  return `# ${curso.titulo}

**Título do curso:** ${curso.titulo}

**Descrição curta:** ${curso.descricaoCurta}

**Descrição longa:** ${curso.descricaoLonga}

## Módulo 1 · ${curso.titulo}

**Resumo:** ${curso.oQueFaz}. Blocos novos: ${curso.blocosNovos}.

${aulasDoCurso(curso)
  .map(
    ({ numero, titulo, de, ate }) => `### Aula ${numero}. ${titulo}

${numero === 1 ? `1. ${abertura!.titulo} (vídeo, recado do Zappy e o jogo para experimentar).\n` : ''}${curso.passos
  .slice(de, ate)
  .map(
    (passo, i) =>
      `${de + i + 2}. ${passo.titulo} (vídeo, recado do Zappy e o Estúdio${de + i === curso.passos.length - 1 ? ', com o envio' : ''}).`,
  )
  .join('\n')}
`,
  )
  .join('\n')}
## Notas de produção

- Trilha Criação de Jogos · Faísca, item ${curso.item} (proposta Cena Viva de 06/12/2026). Referência: ${curso.referencia}. Como observar (do guia): ${curso.comoObservar}.
- Faixa e marcações (painel do curso no Admin, ou \`bun scripts/cursos/trilha-por-faixa.ts marcar --ator <seu id>\`): faixa Faísca, área Criação de Jogos, BNCC ${curso.bncc.join(', ')}, competências: ${competenciasDoCurso(curso)}.
- Extensão inicial: Cena Viva, palco ${curso.palco.toUpperCase()}. A aula usa o editor no jeito da faixa Faísca, que a plataforma liga para a faixa (C7b, na staging desde 08/12/2026).
- Gerado por \`docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts\`; não editar os arquivos gerados à mão.
`
}

const POR_EXTENSO = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']
/** “Aula 1 · O caminho do gato (partes 1 a 3). Aula 2 · …”, igual no README e no roteiro. */
export const divisaoDoCurso = (curso: CursoCenaViva) =>
  aulasDoCurso(curso)
    .map(
      ({ numero, titulo, primeira, ultima }) =>
        `Aula ${numero} · ${titulo} (${primeira === ultima ? `parte ${primeira}` : `partes ${primeira} ${ultima - primeira === 1 ? 'e' : 'a'} ${ultima}`}).`,
    )
    .join(' ')

export function readmeDoCurso(curso: CursoCenaViva, paleta: string[]): string {
  const aulas = aulasDoCurso(curso)
  const varias = aulas.length > 1
  const partes = POR_EXTENSO[curso.passos.length + 1]!
  const quantasAulas = POR_EXTENSO[aulas.length]!
  const clipes = clipesDoCurso(curso.slug)
  const temas = Object.entries(curso.conheca ?? {})
  return `# ${curso.titulo}

Trilha **Criação de Jogos · Faísca**, item ${curso.item}. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | ${curso.oQueFaz} |
| A ideia | ${curso.ideia} |
| Blocos novos | ${curso.blocosNovos} |
| Referência | ${curso.referencia} |
| Como observar (do guia) | ${curso.comoObservar} |
| Longe da tela | ${curso.foraDaTela} |
| BNCC (marcações do curso) | ${curso.bncc.join(', ')} |
| Competências socioemocionais | ${competenciasDoCurso(curso)} |
| Palco | ${curso.palco.toUpperCase()} |

## ${varias ? `${quantasAulas.charAt(0).toUpperCase()}${quantasAulas.slice(1)} aulas em ${partes} partes` : `As ${partes} partes`}

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. ${clipes[0]!.titulo} | \`${clipes[0]!.id}\` | ${curso.jogoPronto.instrucoes} |
${curso.passos.map((passo, i) => `| ${i + 2}. ${passo.titulo} | \`${clipes[i + 1]!.id}\` | ${passo.objetivo} |`).join('\n')}

${varias ? `${divisaoDoCurso(curso)} A primeira aula começa com a mesa vazia. As outras continuam o mesmo projeto; se a criança não tiver o dela, ele já vem como a aula anterior terminou. Só a última parte pede envio.` : 'O projeto é o mesmo nas partes 2, 3 e 4.'} Cada parte termina com um resultado no palco.${temas.length ? ` O bloco "Conheça a aula" entra na parte ${temas.map(([parte, tema]) => `${parte} (tema ${tema})`).join(' e na parte ')}.` : ''}

## O que está pronto

- \`modulos.md\`: o cadastro do curso e do módulo.
${varias ? `- ${aulas.map(({ numero }) => `\`aula-${numero}.manifesto.json\``).join(', ')}: as aulas` : '- `aula-1.manifesto.json`: a aula'}, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- \`blocos.json\`: os blocos que o curso libera (${paleta.join(', ')}).
- \`${curso.slug}-inicio.szproject.json\` e \`${curso.slug}.szproject.json\`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/${curso.slug}.md) e [storyboard](../producao-flat2d/${curso.slug}.storyboard.md) dos ${curso.passos.length + 1} vídeos.

## Para publicar

- Produzir os ${curso.passos.length + 1} vídeos em flat 2D e trocar no Admin (\`docs/operations/cursos-passo-a-passo.md\`).
- As marcações do curso e o lugar na trilha, em cada ambiente: \`bun scripts/cursos/trilha-por-faixa.ts\`
  com \`--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json\` (passos \`marcar\` e \`trilha\`).
- O ensaio com crianças da faixa num tablet de verdade.
`
}
