/**
 * A trilha "Criação de Jogos · Explorador" (7 e 8 anos), oito cursos na Cena Viva (23/12/2026).
 *
 * Três decisões da coordenação mandam no desenho:
 * 1. a trilha serve a quem começa hoje, sem saber nada: todo bloco é apresentado, a mesa vem vazia e
 *    os conceitos da Faísca aparecem inteiros (o teste confere que nenhum bloco dela ficou de fora);
 * 2. quem veio da Faísca encontra ideia nova: os dois primeiros cursos são primeiros passos, e do
 *    terceiro em diante todo curso traz bloco que a Faísca não usa (`novidade`; o teste confere);
 * 3. o quiz é ilustrado: programa desenhado, uma figura por resposta e a cena rodando depois.
 *
 * Os projetos saem do código da Cena Viva pelo mesmo caminho da Faísca (`projetoCenaViva`). As falas
 * e as cenas dos vídeos moram em `faixa-explorador-cena-viva-videos.ts`.
 */
import type { CenaResultStep } from '../../../packages/core/src/learning/cena-viva-result'
import type { CenaVivaPredictionStage } from '../../../packages/core/src/learning/scene/cena-viva-previsao'
import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  type SocioemotionalSkill,
} from '../../../packages/core/src/socioemotional'
import {
  PERGUNTAS_DESENHADAS,
  urlDaResposta,
  urlDoPrograma,
} from '../../../packages/member-shell/src/lib/figuras-cena-viva'
import { clipesDoCurso } from './faixa-explorador-cena-viva-videos'
import {
  ARQUIVO_DA_TRILHA,
  blocosDoProjeto,
  type Objetivo as ObjetivoDaFaisca,
  projetoCenaViva,
} from './faixa-faisca-cena-viva'
import { falaLimpa } from './faixa-faisca-cena-viva-videos'

export { ARQUIVO_DA_TRILHA, blocosDoProjeto }
export const APP_DA_FAIXA = 'explorador/criacao-de-jogos'

/** `optional`: o desafio extra, para quem já tem prática. Nunca segura a aula. */
export type Objetivo = ObjetivoDaFaisca & { optional?: true }

export interface PassoDaAula {
  titulo: string
  objetivo: string
  /** O recado do Zappy na página, com o botão Ouvir. */
  ponte: string
  depois: string
  objetivos: Objetivo[]
  livre?: true
  /** O quiz ilustrado que vem logo depois desta parte, em seção própria. */
  quiz?: QuizIlustrado
}
interface QuizIlustrado {
  /** A pergunta desenhada (`figuras-cena-viva.ts`). */
  desenho: string
  titulo: string
  fala: string
  pergunta: string
  explicacao: string
  palco: CenaVivaPredictionStage
}
export interface CursoExplorador {
  /** O lugar na trilha (1 a 8). */
  item: number
  slug: string
  titulo: string
  descricaoCurta: string
  descricaoLonga: string
  oQueFaz: string
  ideia: string
  blocosNovos: string
  /** O que é novo para quem fez a trilha da Faísca. */
  novidade: string
  referencia: string
  bncc: readonly string[]
  competencias: readonly SocioemotionalSkill[]
  comoObservar: string
  foraDaTela: string
  palco: '2d' | '3d'
  idBase: string
  inicio: string
  jogo: string
  jogoPronto: { titulo: string; instrucoes: string }
  ponteAbertura: string
  /** A parte do Pinta, antes do Estúdio (só no último curso). */
  desenho?: { titulo: string; objetivo: string; ponte: string }
  passos: readonly PassoDaAula[]
  aulas: readonly { desde: number; titulo: string }[]
}

// ── o código da cena ─────────────────────────────────────────────────────────────────────────
type Ator = readonly [quem: string, coluna: number, linha: number]
/** O personagem da criança mora nos materiais do projeto; os outros são arte pronta. */
const HEROI = 'meu-heroi'
const nome = (quem: string) => (quem === HEROI ? HEROI : `pronta:${quem}`)
const quando = (evento: string, quem: string, com: string[], corpo: string[]) =>
  `    {\n      quando: "${evento}",\n      quem: "${nome(quem)}",\n      com: [${com.map((c) => `"${c}"`).join(', ')}],\n      fazer: function (eu) {\n${corpo.map((c) => `        ${c}`).join('\n')}\n      },\n    },`
const cena = (palco: '2d' | '3d', cenario: string, atores: readonly Ator[], roteiros: string[]) =>
  `SZCenaViva.cena({\n  palco: "${palco}",\n  inicio: "pronta:${cenario}",\n  elenco: [\n${atores
    .map(([q, c, l]) => `    { quem: "${nome(q)}", coluna: ${c}, linha: ${l} },`)
    .join('\n')}\n  ],\n  roteiros: [\n${roteiros.join('\n')}\n  ],\n});\n`
const comecar = (quem: string, ...corpo: string[]) => quando('comecar', quem, [], corpo)
const tocar = (quem: string, ...corpo: string[]) => quando('tocar', quem, [], corpo)
const encostar = (quem: string, em: string, ...corpo: string[]) =>
  quando('encostar', quem, [nome(em)], corpo)
const juntar3 = (quem: string, ...corpo: string[]) => quando('juntar', quem, ['3'], corpo)
const dentro = (abre: string, corpo: string[]) => [abre, ...corpo.map((l) => `  ${l}`), '});']
const repetir = (vezes: string, ...corpo: string[]) =>
  dentro(`eu.repetir(${vezes}, function () {`, corpo)
const se = (condicao: string, ...corpo: string[]) =>
  dentro(`eu.se("${condicao}", function () {`, corpo)
const repetirAte = (condicao: string, ...corpo: string[]) =>
  dentro(`eu.repetirAte("${condicao}", function () {`, corpo)
const andar = (seta: string, casas: number) => `eu.andar("${seta}", ${casas});`

// ── o que o Estúdio confere ──────────────────────────────────────────────────────────────────
type RegraDeBloco = Omit<Extract<Objetivo['rule'], { type: 'usesBlock' }>, 'type'>
const bloco = (id: string, label: string, hint: string, rule: RegraDeBloco): Objetivo => ({
  id,
  label,
  hint,
  rule: { type: 'usesBlock', ...rule },
})
const naBandeira = (
  id: string,
  label: string,
  hint: string,
  ...start: CenaResultStep[]
): Objetivo => ({ id, label, hint, rule: { type: 'cenaVivaResult', start } })
const noToque = (
  id: string,
  quem: string,
  label: string,
  hint: string,
  ...steps: CenaResultStep[]
): Objetivo => ({
  id,
  label,
  hint,
  rule: { type: 'cenaVivaResult', tap: { who: nome(quem), steps } },
})
const extra = (objetivo: Objetivo): Objetivo => ({ ...objetivo, optional: true })

const COMECAR = 'sz_frame_cv_comecar'
const TOCAR = 'sz_frame_cv_tocar'
const VERIFICAR = 'Toque em Verificar projeto.'
const ENVIAR = 'Quando ficar do seu jeito, toque em Enviar meu projeto e, depois, em Enviar.'

// ── 1. O robô explorador ─────────────────────────────────────────────────────────────────────
const trilhaDoRobo = (passos?: string[], foguete: Ator = ['foguete', 4, 2]) =>
  cena(
    '2d',
    'floresta',
    [['robo', 0, 2], ['cachorro', 2, 2], foguete],
    passos ? [comecar('robo', ...passos)] : [],
  )
const ROBO = {
  sobe: bloco(
    'sobe-primeiro',
    'O robô anda para cima.',
    'Toque na seta do Andar e escolha a que aponta para cima.',
    { blockType: 'sz_cv_andar', withinBlock: COMECAR, fields: { SETA: 'cima' } },
  ),
  lado: naBandeira(
    'em-cima-do-foguete',
    'O robô passou por cima do cachorro e parou em cima do foguete.',
    'Conte as casas até ficar em cima do foguete: 1, 2, 3, 4. Depois, toque no número do segundo Andar e escolha o 4.',
    { does: 'stop', who: 'pronta:robo', near: 'pronta:foguete', columns: 0 },
  ),
  chega: naBandeira(
    'chega-ao-foguete',
    'O robô chegou ao foguete.',
    'Olhe onde o robô parou. Para que lado falta andar? Confira a seta do último Andar.',
    { does: 'meet', who: 'pronta:robo', near: 'pronta:foguete' },
  ),
  chegaDoSeuJeito: naBandeira(
    'chega-na-casa-escolhida',
    'O robô chegou ao foguete.',
    'Veja onde o robô parou. Falta subir ou descer? Mude a seta e o número do último Andar. Se travar, volte ao exemplo: foguete ao lado do cachorro, à direita. Suba 1, ande 3 para a direita e desça 1.',
    { does: 'meet', who: 'pronta:robo', near: 'pronta:foguete' },
  ),
  som: naBandeira(
    'som-da-chegada',
    'A chegada faz um som.',
    'O Som mora na gaveta rosa, a da música. Ele fica embaixo do último Andar.',
    { does: 'meet', who: 'pronta:robo', near: 'pronta:foguete' },
    { does: 'sound', who: 'pronta:robo', when: 'comecar' },
  ),
  pulo: extra(
    naBandeira(
      'pulo-da-chegada',
      'O robô comemora com um pulo.',
      'O Pular mora na gaveta azul, a da seta. Ele fica no fim do programa.',
      { does: 'meet', who: 'pronta:robo', near: 'pronta:foguete' },
      { does: 'jump', who: 'pronta:robo', when: 'comecar' },
    ),
  ),
}

// ── 2. Cadê o pássaro? ───────────────────────────────────────────────────────────────────────
const cade = (...roteiros: string[]) =>
  cena(
    '2d',
    'floresta',
    [
      ['cachorro', 1, 2],
      ['passaro', 4, 2],
    ],
    roteiros,
  )
const late = tocar('cachorro', 'eu.som("bicho");')
const pula = tocar('passaro', 'eu.pular();')
const CADE = {
  late: noToque(
    'cachorro-responde',
    'cachorro',
    'O cachorro faz um som quando você toca nele.',
    'Escolha o cachorro embaixo do palco. Ponha o Ao tocar e, embaixo, o Som.',
    { does: 'sound', who: 'pronta:cachorro', when: 'tocar' },
  ),
  pula: noToque(
    'passaro-responde',
    'passaro',
    'O pássaro pula quando você toca nele.',
    'Escolha o pássaro embaixo do palco. Ele precisa do Ao tocar dele, com o Pular embaixo.',
    { does: 'jump', who: 'pronta:passaro', when: 'tocar' },
  ),
  some: naBandeira(
    'passaro-some',
    'O pássaro some quando o jogo começa.',
    'Confira se o Começar tem o pássaro. Toque no olho do Aparecer e escolha o olho riscado.',
    { does: 'hide', who: 'pronta:passaro', when: 'comecar' },
  ),
  volta: naBandeira(
    'passaro-volta',
    'O pássaro some, espera e aparece.',
    'No Começar do pássaro, coloque Sumir, Esperar e outro Aparecer com o olho aberto, nessa ordem.',
    { does: 'hide', who: 'pronta:passaro', when: 'comecar' },
    { does: 'return-after-wait', who: 'pronta:passaro', when: 'comecar' },
  ),
  cara: noToque(
    'passaro-faz-carinha',
    'passaro',
    'O pássaro pula e muda de carinha.',
    'Toque no Pular do pássaro. Depois, abra a gaveta roxa, a da carinha, e toque na Carinha.',
    { does: 'jump', who: 'pronta:passaro', when: 'tocar' },
    { does: 'face', who: 'pronta:passaro', when: 'tocar' },
  ),
  outroLugar: extra(
    naBandeira(
      'aparece-em-outro-lugar',
      'O pássaro aparece em outro lugar.',
      'Segure o Andar pelas pegadas. Arraste até encaixar entre o Esperar e o último Aparecer.',
      { does: 'hide', who: 'pronta:passaro', when: 'comecar' },
      { does: 'walk', who: 'pronta:passaro', when: 'comecar' },
      { does: 'return-after-wait', who: 'pronta:passaro', when: 'comecar' },
      { does: 'return-elsewhere', who: 'pronta:passaro', when: 'comecar' },
    ),
  ),
}

// ── 3. O peixe vai e volta ───────────────────────────────────────────────────────────────────
const lagoa = (...corpo: string[]) =>
  cena('2d', 'lagoa', [['peixe', 1, 2]], corpo.length ? [comecar('peixe', ...corpo)] : [])
const REPETIR = 'sz_cv_repetir'
const vaiVirandoEVolta = [andar('direita', 1), 'eu.virar();', andar('esquerda', 1), 'eu.virar();']
const notas = ['eu.nota("do");', 'eu.nota("sol");']
const PEIXE = {
  repete: bloco(
    'andar-dentro-do-repetir',
    'O Andar está dentro do Repetir.',
    'Ponha o Começar, depois o Repetir e, por último, o Andar. O Andar entra sozinho no Repetir.',
    { blockType: 'sz_cv_andar', withinBlock: REPETIR },
  ),
  anda: naBandeira(
    'anda-de-novo',
    'O peixe anda, e anda de novo.',
    'Aperte Rodar e conte. O peixe precisa andar mais de uma vez.',
    { does: 'walk', who: 'pronta:peixe', when: 'comecar', times: 2 },
  ),
  volta: bloco(
    'vai-e-volta',
    'A ida e a volta estão dentro do Repetir.',
    'O segundo Andar ficou do lado de fora? Leve com o dedo para dentro do Repetir. A seta dele aponta para a esquerda.',
    {
      blockType: 'sz_cv_andar',
      withinBlock: REPETIR,
      fields: { SETA: 'direita' },
      beforePattern: { blockType: 'sz_cv_andar', fields: { SETA: 'esquerda' } },
    },
  ),
  vira: bloco(
    'vira-antes-de-voltar',
    'O peixe vira antes de voltar.',
    'Dentro do Repetir, a ordem é: Andar, Virar, Andar, Virar.',
    {
      blockType: 'sz_cv_andar',
      withinBlock: REPETIR,
      fields: { SETA: 'direita' },
      beforePattern: {
        blockType: 'sz_cv_virar',
        beforePattern: {
          blockType: 'sz_cv_andar',
          fields: { SETA: 'esquerda' },
          beforePattern: { blockType: 'sz_cv_virar' },
        },
      },
    },
  ),
  musica: bloco(
    'musica-do-fim',
    'Os dois sinos tocam depois do Repetir.',
    'Deixe os dois Tocar embaixo do Repetir, do lado de fora. Se faltar um, abra a gaveta rosa e toque no Tocar.',
    {
      blockType: REPETIR,
      withinBlock: COMECAR,
      beforePattern: { blockType: 'sz_cv_nota', beforeBlock: 'sz_cv_nota' },
    },
  ),
  duasNotas: naBandeira(
    'duas-notas',
    'A música tem duas notas.',
    'Falta uma nota. Ponha outro Tocar no fim do programa e escolha outro sino.',
    { does: 'note', who: 'pronta:peixe', when: 'comecar', times: 2 },
  ),
  pose: extra(
    bloco(
      'troca-de-pose',
      'O peixe troca de pose enquanto nada.',
      'O Trocar pose mora na gaveta roxa, a da carinha. Leve para dentro do Repetir e escolha o segundo desenho.',
      { blockType: 'sz_cv_desenho', withinBlock: REPETIR, fields: { QUADRO: '2' } },
    ),
  ),
}

// ── 4. Guarda-estrelas ───────────────────────────────────────────────────────────────────────
const placar = (...roteiros: string[]) =>
  cena(
    '2d',
    'praia',
    [
      ['gato', 1, 2],
      ['estrela', 3, 1],
      ['passaro', 5, 1],
    ],
    roteiros,
  )
const JUNTAR = 'sz_frame_cv_juntar'
const maisUma = tocar('estrela', 'eu.acrescentarEstrelas(1);')
const menosUma = tocar('passaro', 'eu.retirarEstrelas(1);')
const comecaComUma = comecar('gato', 'eu.iniciarEstrelas(1);')
const festaDasTres = juntar3('gato', 'eu.som("palma");')
const tresEAcabou = juntar3('gato', 'eu.som("palma");', 'eu.fim();')
const PLACAR = {
  mais: bloco(
    'estrela-aumenta',
    'O toque na estrela dá uma estrela.',
    'Escolha a estrela embaixo do palco. Ponha o Ao tocar e, embaixo, o Mais estrelas com o número 1.',
    {
      blockType: TOCAR,
      fields: { QUEM: nome('estrela') },
      beforePattern: {
        blockType: 'sz_cv_acrescentar_estrelas',
        fields: { N: '1' },
      },
    },
  ),
  menos: bloco(
    'passaro-diminui',
    'O toque no pássaro diminui o placar.',
    'Escolha o pássaro embaixo do palco. Ele precisa do Ao tocar dele, com o Menos estrelas embaixo. Deixe o número 1.',
    {
      blockType: TOCAR,
      fields: { QUEM: nome('passaro') },
      beforePattern: {
        blockType: 'sz_cv_retirar_estrelas',
        fields: { N: '1' },
      },
    },
  ),
  comeco: bloco(
    'placar-comeca-com',
    'O placar já começa com estrela.',
    'Escolha o gato. Ponha o Começar e o Começar com. Troque o número para uma estrela.',
    {
      blockType: COMECAR,
      fields: { QUEM: nome('gato') },
      beforePattern: {
        blockType: 'sz_cv_iniciar_estrelas',
        fields: { N: '1' },
      },
    },
  ),
  festa: bloco(
    'festa-das-tres',
    'Com três estrelas, a festa começa.',
    'O Juntar mora na gaveta amarela, a da bandeira. Ponha o Som embaixo dele.',
    {
      blockType: JUNTAR,
      fields: { QUEM: nome('gato'), N: '3' },
      beforeBlock: 'sz_cv_som',
    },
  ),
  fim: bloco(
    'tres-e-acabou',
    'Com três estrelas, o jogo acaba.',
    'O Fim mora na gaveta verde, a da estrela. Ele fica embaixo do Som do gato.',
    {
      blockType: JUNTAR,
      fields: { QUEM: nome('gato'), N: '3' },
      beforePattern: { blockType: 'sz_cv_som', beforeBlock: 'sz_cv_fim' },
    },
  ),
  meta: bloco(
    'meta-de-tres',
    'A meta do jogo é três.',
    'Toque no número do Juntar e escolha três.',
    { blockType: JUNTAR, fields: { QUEM: nome('gato'), N: '3' } },
  ),
  perdaLivre: bloco(
    'perda-escolhida',
    'O pássaro tira estrelas.',
    'Confira se o Menos estrelas está no Ao tocar do pássaro.',
    {
      blockType: TOCAR,
      fields: { QUEM: nome('passaro') },
      beforeBlock: 'sz_cv_retirar_estrelas',
    },
  ),
  inicioLivre: bloco(
    'inicio-escolhido',
    'O gato dá uma ou duas estrelas no começo.',
    'No Começar com do gato, escolha 1 ou 2. Com 3 o placar já estaria cheio.',
    {
      blockType: COMECAR,
      fields: { QUEM: nome('gato') },
      beforePattern: {
        blockType: 'sz_cv_iniciar_estrelas',
        fieldOptions: { N: ['1', '2'] },
      },
    },
  ),
  recomeca: extra(
    bloco(
      'gato-recomeca',
      'O toque no gato devolve o placar do começo.',
      'Escolha o gato. O bloco Estrelas do começo fica embaixo do Ao tocar dele.',
      {
        blockType: TOCAR,
        fields: { QUEM: nome('gato') },
        beforeBlock: 'sz_cv_reiniciar_estrelas',
      },
    ),
  ),
}

// ── 5. Decola, foguete! ──────────────────────────────────────────────────────────────────────
const noite = (...roteiros: string[]) =>
  cena(
    '2d',
    'noite',
    [
      ['lampada', 1, 1],
      ['foguete', 4, 3],
      ['passaro', 2, 3],
    ],
    roteiros,
  )
const apaga = comecar('lampada', 'eu.luz("apagar");')
const acende = tocar('lampada', 'eu.luz("acender");')
const gostaDaLuz = quando('acender', 'passaro', [], ['eu.cara("feliz");'])
const soComLuz = se('luz-acesa', andar('cima', 3))
const chamaALuz = comecar('passaro', ...repetirAte('luz-acesa', 'eu.pular();'))
const decolagem = (livre = false) =>
  bloco(
    livre ? 'altura-escolhida' : 'foguete-so-com-luz',
    livre
      ? 'O foguete só sobe se a luz está acesa.'
      : 'Com a luz acesa, o foguete sobe três casas.',
    livre
      ? 'No Ao tocar do foguete, ponha o Andar para cima dentro do Se com a lâmpada acesa.'
      : 'No Ao tocar do foguete, ponha o Se com a lâmpada acesa. Dentro dele, escolha a seta para cima e o 3 no Andar.',
    {
      blockType: TOCAR,
      fields: { QUEM: nome('foguete') },
      beforePattern: {
        blockType: 'sz_cv_se',
        fields: { COND: 'luz-acesa' },
        inputBlocks: {
          FAZER: {
            blockType: 'sz_cv_andar',
            fields: livre ? { SETA: 'cima' } : { SETA: 'cima', CASAS: '3' },
          },
        },
      },
    },
  )
const FOGUETE = {
  escuro: naBandeira(
    'comeca-no-escuro',
    'O jogo começa no escuro.',
    'O Acender mora na gaveta roxa, a da carinha. Toque na lâmpada do bloco e escolha a apagada.',
    { does: 'light-off', who: 'pronta:lampada', when: 'comecar' },
  ),
  luz: noToque(
    'toque-acende',
    'lampada',
    'O toque na lâmpada acende a luz.',
    'Ponha o Ao tocar da lâmpada. Embaixo dele, o Acender com a lâmpada acesa.',
    { does: 'light-on', when: 'tocar' },
  ),
  feliz: noToque(
    'passaro-feliz-no-claro',
    'lampada',
    'O pássaro muda de carinha quando a luz acende.',
    'Escolha o pássaro. Ponha o Ao acender, da gaveta amarela, e a Carinha embaixo.',
    { does: 'light-on' },
    { does: 'face', who: 'pronta:passaro', when: 'acender' },
  ),
  se: decolagem(),
  alturaLivre: decolagem(true),
  ate: bloco(
    'repete-ate-a-luz',
    'O pássaro pula até a luz acender.',
    'Escolha o pássaro. No Começar dele, ponha o Repetir até, com a lâmpada acesa e o Pular dentro.',
    {
      blockType: COMECAR,
      fields: { QUEM: nome('passaro') },
      beforePattern: {
        blockType: 'sz_cv_repetir_ate',
        fields: { COND: 'luz-acesa' },
        inputBlocks: { FAZER: { blockType: 'sz_cv_pular' } },
      },
    },
  ),
  pulando: naBandeira(
    'pulando-no-escuro',
    'No escuro, o pássaro pula sem parar.',
    'O pássaro parou logo? O jogo precisa começar com a luz apagada.',
    { does: 'jump', who: 'pronta:passaro', when: 'comecar', times: 3 },
  ),
  avisa: extra(
    bloco(
      'foguete-avisa-no-escuro',
      'No escuro, o foguete avisa com um som.',
      'Ponha outro Se embaixo do primeiro. Escolha a lâmpada apagada e ponha um Som dentro.',
      {
        blockType: TOCAR,
        fields: { QUEM: nome('foguete') },
        beforePattern: {
          blockType: 'sz_cv_se',
          fields: { COND: 'luz-apagada' },
          inputBlocks: { FAZER: { blockType: 'sz_cv_som' } },
        },
      },
    ),
  ),
}

// ── 6. O resgate do sapo ─────────────────────────────────────────────────────────────────────
const resgate = (...roteiros: string[]) =>
  cena(
    '2d',
    'lagoa',
    [
      // O Ir até mostra os dois na mesma casa. O sapo pula sem ficar atrás do robô.
      ['robo', 5, 2],
      ['sapo', 1, 2],
    ],
    roteiros,
  )
const pedeAjuda = tocar('sapo', 'eu.som("bicho");', 'eu.enviarSinal("coracao");')
const responde = quando('sinal', 'robo', ['coracao'], ['eu.som("sino");'])
const vaiAjudar = quando(
  'sinal',
  'robo',
  ['coracao'],
  ['eu.som("sino");', 'eu.irAte("pronta:sapo");'],
)
const encontro = encostar('robo', 'sapo', 'eu.som("palma");')
const trocaDeLugar = encostar(
  'robo',
  'sapo',
  'eu.som("palma");',
  'eu.mudarCena("pronta:floresta");',
)
const festaDoSapo = quando('cena', 'sapo', ['pronta:floresta'], ['eu.pular();'])
const palmaDoRobo = quando('cena', 'robo', ['pronta:floresta'], ['eu.som("palma");'])
const RESGATE = {
  som: noToque(
    'sapo-chama',
    'sapo',
    'O sapo faz um som quando você toca nele.',
    'Escolha o sapo. Ponha o Ao tocar e, embaixo, o Som.',
    { does: 'sound', who: 'pronta:sapo', when: 'tocar' },
  ),
  envia: bloco(
    'sapo-envia-coracao',
    'O sapo envia um coração.',
    'No Ao tocar do sapo, coloque o Enviar depois do Som. Toque no sol e escolha o coração.',
    {
      blockType: TOCAR,
      fields: { QUEM: nome('sapo') },
      beforePattern: {
        blockType: 'sz_cv_som',
        beforePattern: { blockType: 'sz_cv_enviar_sinal', fields: { SINAL: 'coracao' } },
      },
    },
  ),
  recebe: noToque(
    'robo-responde',
    'sapo',
    'O robô recebe o coração e faz um som.',
    'Escolha o robô. No Receber dele, escolha o coração. Embaixo, ponha o Som.',
    { does: 'sound', who: 'pronta:robo', when: 'sinal' },
  ),
  encontro: noToque(
    'som-do-encontro',
    'sapo',
    'No encontro dos dois, um som toca.',
    'Escolha o robô. Ponha o Encostar e escolha o sapo na segunda figura. Embaixo, ponha o Som.',
    { does: 'sound', who: 'pronta:robo', when: 'encostar' },
  ),
  chega: noToque(
    'robo-chega',
    'sapo',
    'O robô recebe o coração e vai até o sapo.',
    'Os dois precisam do coração: o Enviar do sapo e o Receber do robô. No Ir até, escolha o sapo.',
    { does: 'walk', who: 'pronta:robo', when: 'sinal' },
    { does: 'meet', who: 'pronta:robo', near: 'pronta:sapo' },
  ),
  muda: bloco(
    'muda-para-a-floresta',
    'O encontro leva os dois para a floresta.',
    'No Encostar do robô com o sapo, coloque Mudar cena depois do Som e escolha a floresta.',
    {
      blockType: 'sz_frame_cv_encostar',
      fields: { QUEM: nome('robo'), EM: nome('sapo') },
      beforePattern: {
        blockType: 'sz_cv_som',
        beforePattern: { blockType: 'sz_cv_mudar_cena', fields: { CENA: nome('floresta') } },
      },
    },
  ),
  festa: noToque(
    'festa-na-floresta',
    'sapo',
    'Na floresta, o sapo comemora.',
    'Escolha o sapo. Ponha o Na cena, troque para a floresta e ponha o Pular embaixo.',
    { does: 'meet', who: 'pronta:robo', near: 'pronta:sapo' },
    { does: 'jump', who: 'pronta:sapo', when: 'cena' },
  ),
  palma: extra(
    noToque(
      'robo-comemora',
      'sapo',
      'O robô também comemora na floresta.',
      'Escolha o robô. Ele precisa do Na cena dele, com a floresta e um Som embaixo.',
      { does: 'sound', who: 'pronta:robo', when: 'cena' },
    ),
  ),
}

// ── 7. O foguete na mesa 3D ──────────────────────────────────────────────────────────────────
const mesa = (roteiros: string[] = [], estrela: Ator = ['estrela', 4, 2]) =>
  cena('3d', 'noite', [['foguete', 0, 2], ['cachorro', 2, 2], estrela], roteiros)
const voo = [andar('subir', 2), andar('direita', 4), andar('descer', 2)]
const ganhou = encostar('foguete', 'estrela', 'eu.estrela();', 'eu.som("palma");', 'eu.fim();')
const MESA = {
  sobe: bloco(
    'foguete-sobe',
    'O foguete sobe duas alturas.',
    'No Começar do foguete, ponha o Andar com a seta de subir e escolha o número 2.',
    {
      blockType: COMECAR,
      fields: { QUEM: nome('foguete') },
      beforePattern: { blockType: 'sz_cv_andar', fields: { SETA: 'subir', CASAS: '2' } },
    },
  ),
  noAlto: naBandeira(
    'duas-alturas',
    'O foguete fica no alto, acima da casa de onde saiu.',
    'Por enquanto, suba duas alturas sem andar para os lados.',
    { does: 'stop', who: nome('foguete'), near: nome('estrela'), columns: -4, rows: 0, levels: 2 },
  ),
  passa: naBandeira(
    'passa-por-cima',
    'O foguete passou por cima do cachorro e parou em cima da estrela.',
    'Depois de subir duas alturas, ande quatro casas para a direita. Deixe o pouso para a próxima parte.',
    { does: 'stop', who: 'pronta:foguete', near: 'pronta:estrela', columns: 0, rows: 0, levels: 2 },
  ),
  pousa: naBandeira(
    'pousa-na-estrela',
    'O foguete pousou na estrela.',
    'Quantas alturas ele subiu? Ele precisa descer a mesma quantidade e parar na estrela.',
    { does: 'meet', who: 'pronta:foguete', near: 'pronta:estrela' },
    { does: 'stop', who: 'pronta:foguete', near: 'pronta:estrela', columns: 0, rows: 0, levels: 0 },
  ),
  ganha: naBandeira(
    'ganha-e-termina',
    'Encostou na estrela, ganhou e o jogo acabou.',
    'Embaixo do Encostar do foguete com a estrela, coloque Ganhar estrela, Som e Fim, nessa ordem.',
    { does: 'star', who: nome('foguete'), when: 'encostar' },
    { does: 'sound', who: nome('foguete'), when: 'encostar' },
    { does: 'finish', who: nome('foguete'), when: 'encostar' },
  ),
  conta: extra(
    bloco(
      'contagem-da-subida',
      'O sino toca antes de o foguete subir.',
      'O Tocar mora na gaveta rosa, a da música. Ele fica entre o Começar e o primeiro Andar.',
      {
        blockType: COMECAR,
        fields: { QUEM: nome('foguete') },
        beforePattern: {
          blockType: 'sz_cv_nota',
          beforePattern: { blockType: 'sz_cv_andar', fields: { SETA: 'subir' } },
        },
      },
    ),
  ),
}

// ── 8. Meu jogo de explorador ────────────────────────────────────────────────────────────────
const meuJogo = (roteiros: string[] = [], cenario = 'floresta') =>
  cena(
    '2d',
    cenario,
    [
      [HEROI, 0, 2],
      ['estrela', 1, 2],
    ],
    roteiros,
  )
const programasDaEstrela = (quem: string) => [
  tocar(quem, andar('direita', 1)),
  encostar('estrela', quem, 'eu.estrela();', andar('direita', 2)),
  juntar3(quem, 'eu.cara("feliz");', 'eu.som("palma");', 'eu.fim();'),
]
const [heroiAnda, estrelaFoge, vitoria] = programasDaEstrela(HEROI) as [string, string, string]
/** O mesmo jogo com um personagem da casa no papel do desenho. */
const jogoDaEstrela = (quem: string) =>
  cena(
    '2d',
    'floresta',
    [
      [quem, 0, 2],
      ['estrela', 1, 2],
    ],
    programasDaEstrela(quem),
  )
const MEU = {
  passo: bloco(
    'um-passo-por-toque',
    'Cada toque faz o seu personagem andar uma casa para a direita.',
    'Embaixo do Ao tocar do seu personagem, deixe o Andar com a seta para a direita e o número 1.',
    {
      blockType: TOCAR,
      fields: { QUEM: HEROI },
      beforePattern: { blockType: 'sz_cv_andar', fields: { SETA: 'direita', CASAS: '1' } },
    },
  ),
  foge: bloco(
    'foge-duas-casas',
    'A estrela dá o ponto e foge duas casas para a direita.',
    'No Encostar da estrela com o seu desenho, ponha Ganhar estrela e depois Andar para a direita com o número 2.',
    {
      blockType: 'sz_frame_cv_encostar',
      fields: { QUEM: nome('estrela'), EM: HEROI },
      beforePattern: {
        blockType: 'sz_cv_estrela',
        beforePattern: { blockType: 'sz_cv_andar', fields: { SETA: 'direita', CASAS: '2' } },
      },
    },
  ),
  anda: noToque(
    'heroi-anda',
    HEROI,
    'O seu personagem anda quando você toca nele.',
    'Escolha o seu personagem embaixo do palco. Ponha o Ao tocar e o Andar.',
    { does: 'walk', who: HEROI, when: 'tocar' },
  ),
  ganha: noToque(
    'ganha-e-foge',
    HEROI,
    'Encostou, ganhou uma estrela, e a estrela fugiu.',
    'Escolha a estrela. No Encostar dela, escolha o seu personagem. Embaixo: Ganhar estrela e Andar.',
    { does: 'meet', who: HEROI, near: 'pronta:estrela' },
    { does: 'star', who: 'pronta:estrela', when: 'encostar' },
    { does: 'walk', who: 'pronta:estrela', when: 'encostar' },
  ),
  fim: bloco(
    'fim-com-tres',
    'Com três estrelas, o jogo termina.',
    'No Juntar do seu personagem, escolha 3. Embaixo, coloque Carinha, Som e Fim, nessa ordem.',
    {
      blockType: JUNTAR,
      fields: { QUEM: HEROI, N: '3' },
      beforePattern: {
        blockType: 'sz_cv_cara',
        beforePattern: { blockType: 'sz_cv_som', beforeBlock: 'sz_cv_fim' },
      },
    },
  ),
  meta: bloco(
    'tres-estrelas',
    'A meta é três estrelas.',
    'Toque no número do Juntar e escolha três.',
    { blockType: JUNTAR, fields: { QUEM: HEROI, N: '3' } },
  ),
  cresce: extra(
    bloco(
      'estrela-muda-de-tamanho',
      'A estrela muda de tamanho quando foge.',
      'O Crescer mora na gaveta roxa, a da carinha. Ele fica embaixo do Encostar da estrela.',
      {
        blockType: 'sz_frame_cv_encostar',
        fields: { QUEM: nome('estrela'), EM: HEROI },
        beforePattern: { blockType: 'sz_cv_tamanho', fields: { TAM: 'crescer' } },
      },
    ),
  ),
}

export const CURSOS: readonly CursoExplorador[] = [
  {
    item: 1,
    slug: 'o-robo-explorador',
    titulo: 'O robô explorador',
    descricaoCurta: 'Planeje um caminho e leve o robô até o foguete.',
    descricaoLonga:
      'Um cachorro está bem no meio do caminho. A criança planeja um desvio, dá uma ordem de cada vez ao robô e confere onde ele para. No fim, muda o foguete de lugar e conserta o caminho.',
    oQueFaz: 'Monta um caminho com três ordens e leva o robô até o foguete',
    ideia: 'Um programa é uma lista de ordens. O robô faz uma por vez, de cima para baixo.',
    blocosNovos: 'Começar, Andar (seta e número), Som',
    novidade:
      'Primeiros passos. A novidade é planejar um desvio, prever onde o robô para e consertar o caminho.',
    referencia: 'Guia do Explorador: sequência, posição e direção, previsão e depuração guiada',
    bncc: ['EF02CO02', 'EF02MA12', 'EF03MA12'],
    competencias: ['persistir-diante-do-erro', 'rever-uma-decisao'],
    comoObservar: 'antes de rodar, a criança aponta onde acha que o robô vai parar',
    foraDaTela:
      'Um adulto vira robô e só anda quando ouve uma ordem. A criança o leva até a porta desviando de uma cadeira.',
    palco: '2d',
    idBase: 'ceb00001',
    inicio: trilhaDoRobo(),
    jogo: trilhaDoRobo([
      andar('cima', 1),
      andar('direita', 4),
      andar('baixo', 1),
      'eu.som("palma");',
    ]),
    jogoPronto: {
      titulo: 'O caminho do robô',
      instrucoes: 'Toque na bandeira verde. Por onde o robô passa para não esbarrar no cachorro?',
    },
    ponteAbertura: 'Toque na bandeira verde. Siga o robô com o dedo. Por onde ele passa?',
    aulas: [{ desde: 0, titulo: 'O robô explorador' }],
    passos: [
      {
        titulo: 'A primeira ordem',
        objetivo: 'Pôr o Começar e o Andar e fazer o robô subir uma casa.',
        ponte: `Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta azul, a da seta, toque no Andar. Toque na seta do bloco e escolha a que aponta para cima. Aperte Rodar. O robô subiu uma casa? ${VERIFICAR}`,
        depois: trilhaDoRobo([andar('cima', 1)]),
        objetivos: [ROBO.sobe],
        quiz: {
          desenho: 'robo',
          titulo: 'Antes de rodar: onde o robô para?',
          fala: 'Olhe as setas e os números do programa. Siga o caminho com o dedo e escolha uma figura.',
          pergunta: 'O robô vai fazer este programa. Onde ele para?',
          explicacao:
            'Primeiro, uma casa para cima. Depois, duas casas para a direita. Ele parou em cima do cachorro.',
          palco: {
            cenario: 'floresta',
            elenco: [
              { quem: 'robo', coluna: 0, linha: 2 },
              { quem: 'cachorro', coluna: 2, linha: 2 },
              { quem: 'foguete', coluna: 4, linha: 2 },
            ],
          },
        },
      },
      {
        titulo: 'Por cima do cachorro',
        objetivo: 'Pôr outro Andar e escolher quantas casas faltam para ficar em cima do foguete.',
        ponte: `Na gaveta azul, a da seta, toque no Andar. Conte as casas até ficar em cima do foguete: 1, 2, 3, 4. Toque no número do segundo bloco e escolha o 4. Aperte Rodar. Ele parou em cima do foguete? ${VERIFICAR}`,
        depois: trilhaDoRobo([andar('cima', 1), andar('direita', 4)]),
        objetivos: [ROBO.sobe, ROBO.lado],
      },
      {
        titulo: 'A chegada',
        objetivo: 'Descer até o foguete e fazer um som na chegada.',
        ponte: `Na gaveta azul, a da seta, toque no Andar. Toque na seta do último bloco e escolha a que aponta para baixo. Na gaveta rosa, a da música, toque no Som. Aperte Rodar. O robô chegou, e o som tocou? ${VERIFICAR}`,
        depois: trilhaDoRobo([
          andar('cima', 1),
          andar('direita', 4),
          andar('baixo', 1),
          'eu.som("palma");',
        ]),
        objetivos: [ROBO.sobe, ROBO.chega, ROBO.som],
      },
      {
        titulo: 'O caminho do seu jeito',
        livre: true,
        objetivo: 'Mudar o foguete de lugar, consertar o caminho e enviar.',
        ponte: `Toque em Começo. Arraste o foguete para outra casa livre. Para fazer como no vídeo, coloque o foguete logo à direita do cachorro. Aperte Rodar. Se o robô passar do foguete, diminua o número do segundo Andar. Teste de novo. ${ENVIAR}`,
        depois: trilhaDoRobo(
          [
            andar('cima', 1),
            andar('direita', 3),
            andar('baixo', 1),
            'eu.som("palma");',
            'eu.pular();',
          ],
          ['foguete', 3, 2],
        ),
        objetivos: [ROBO.chegaDoSeuJeito, ROBO.som, ROBO.pulo],
      },
    ],
  },
  {
    item: 2,
    slug: 'cade-o-passaro',
    titulo: 'Cadê o pássaro?',
    descricaoCurta: 'Faça um esconde-esconde em que cada um responde de um jeito.',
    descricaoLonga:
      'O cachorro faz um som quando alguém toca nele. O pássaro pula. Depois, o pássaro some, espera e aparece de novo. A criança descobre que cada personagem tem o seu programa.',
    oQueFaz: 'Monta dois programas de toque e um esconde-esconde',
    ideia: 'Cada personagem tem o seu programa. O toque em um não mexe no outro.',
    blocosNovos: 'Ao tocar, Pular, Aparecer (sumir), Esperar, Carinha',
    novidade: 'Primeiros passos, com dois blocos que a Faísca não usa: Aparecer e Esperar.',
    referencia: 'Guia do Explorador: evento e comando, dois controles com respostas diferentes',
    bncc: ['EF02CO02', 'EF03CO06', 'EF15AR26'],
    competencias: ['esperar-a-vez', 'reconhecer-o-que-sente'],
    comoObservar: 'a criança escolhe o personagem antes de pôr o bloco e diz quem vai responder',
    foraDaTela:
      'Combinem dois sinais: uma palma faz um pular, duas palmas fazem o outro rodar. Quem bate a palma tenta confundir.',
    palco: '2d',
    idBase: 'ceb00002',
    inicio: cade(),
    jogo: cade(
      late,
      pula,
      comecar('passaro', 'eu.mostrar("sumir");', 'eu.esperar(1);', 'eu.mostrar("aparecer");'),
    ),
    jogoPronto: {
      titulo: 'O esconde-esconde',
      instrucoes:
        'Toque na bandeira verde. O pássaro sumiu! Quando ele voltar, toque nele e no cachorro.',
    },
    ponteAbertura:
      'Toque na bandeira verde e espere o pássaro voltar. Depois, toque nos dois. Eles fazem a mesma coisa?',
    aulas: [
      { desde: 0, titulo: 'Cada um responde do seu jeito' },
      { desde: 2, titulo: 'O esconde-esconde' },
    ],
    passos: [
      {
        titulo: 'O cachorro responde',
        objetivo: 'Fazer o cachorro soltar um som quando alguém toca nele.',
        ponte: `Escolha o cachorro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta rosa, a da música, toque no Som. Toque na figura dele e escolha o som que você quiser. Aperte Rodar. Toque no cachorro. Ele fez o som? ${VERIFICAR}`,
        depois: cade(late),
        objetivos: [CADE.late],
      },
      {
        titulo: 'O pássaro também responde',
        objetivo: 'Dar ao pássaro um programa só dele.',
        ponte: `Escolha o pássaro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta azul, a da seta, toque no Pular. Aperte Rodar. Toque no pássaro e, depois, no cachorro. Cada um respondeu do seu jeito? ${VERIFICAR}`,
        depois: cade(late, pula),
        objetivos: [CADE.late, CADE.pula],
        quiz: {
          desenho: 'toque',
          titulo: 'Antes de rodar: quem responde?',
          fala: 'Olhe de quem é cada programa. Imagine o seu dedo tocando no cachorro e escolha uma figura.',
          pergunta: 'Você toca no cachorro. O que acontece?',
          explicacao:
            'Só o cachorro respondeu. O pássaro também tem um Ao tocar, mas ele espera o toque nele.',
          palco: {
            cenario: 'floresta',
            elenco: [
              { quem: 'cachorro', coluna: 1, linha: 2 },
              { quem: 'passaro', coluna: 4, linha: 2 },
            ],
          },
        },
      },
      {
        titulo: 'O pássaro some',
        objetivo: 'Fazer o pássaro sumir quando o jogo começa.',
        ponte: `Escolha o pássaro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta roxa, a da carinha, toque no Aparecer. Toque no olho do bloco e escolha o olho riscado. Aperte Rodar. O pássaro sumiu? ${VERIFICAR}`,
        depois: cade(late, pula, comecar('passaro', 'eu.mostrar("sumir");')),
        objetivos: [CADE.late, CADE.some],
      },
      {
        titulo: 'E aparece de novo',
        objetivo: 'Pôr o Esperar e outro Aparecer para o pássaro voltar.',
        ponte: `Toque no bloco Sumir, lá na mesa. Na gaveta laranja, a das setas que dão a volta, toque no Esperar. Na gaveta roxa, a da carinha, toque no Aparecer. Aperte Rodar. O pássaro sumiu e voltou? ${VERIFICAR}`,
        depois: cade(
          late,
          pula,
          comecar('passaro', 'eu.mostrar("sumir");', 'eu.esperar(1);', 'eu.mostrar("aparecer");'),
        ),
        objetivos: [CADE.late, CADE.pula, CADE.volta],
      },
      {
        titulo: 'O susto do seu jeito',
        objetivo: 'Escolher a carinha do pássaro e quanto tempo ele some. Depois, enviar.',
        ponte: `Toque no Pular do pássaro, lá na mesa. Na gaveta roxa, a da carinha, toque na Carinha. Toque no rostinho do bloco e escolha a carinha que você quiser. Aperte Rodar. Espere o pássaro voltar e toque nele. ${ENVIAR}`,
        depois: cade(
          late,
          tocar('passaro', 'eu.pular();', 'eu.cara("surpreso");'),
          comecar(
            'passaro',
            'eu.mostrar("sumir");',
            'eu.esperar(3);',
            andar('esquerda', 1),
            'eu.mostrar("aparecer");',
          ),
        ),
        objetivos: [CADE.late, CADE.volta, CADE.cara, CADE.outroLugar],
      },
    ],
  },
  {
    item: 3,
    slug: 'o-peixe-vai-e-volta',
    titulo: 'O peixe vai e volta',
    descricaoCurta: 'Monte um nado que se repete e termina com música.',
    descricaoLonga:
      'O peixe nada para lá e para cá. A criança põe a ida, a volta e a virada dentro do Repetir, descobre o que fica do lado de fora e cria a música do final.',
    oQueFaz: 'Monta um grupo de passos que se repete e uma música que toca uma vez',
    ideia: 'O que está dentro do Repetir acontece de novo. O que está fora acontece uma vez.',
    blocosNovos: 'Repetir, Virar, Tocar (nota), Trocar pose',
    novidade:
      'Um grupo de quatro passos na ordem certa dentro do Repetir, a virada do personagem e a troca de pose.',
    referencia: 'Guia do Explorador: repetição contada, grupos iguais, animação com poses',
    bncc: ['EF02CO02', 'EF02MA10', 'EF03MA07', 'EF15AR26'],
    competencias: ['persistir-diante-do-erro', 'rever-uma-decisao'],
    comoObservar: 'a criança mostra com o dedo o que está dentro e o que está fora do Repetir',
    foraDaTela:
      'Inventem uma dança de quatro passos. Repitam três vezes e batam uma palma só no final.',
    palco: '2d',
    idBase: 'ceb00003',
    inicio: lagoa(),
    jogo: lagoa(...repetir('2', ...vaiVirandoEVolta), ...notas),
    jogoPronto: {
      titulo: 'O nado do peixe',
      instrucoes:
        'Toque na bandeira verde. Quantas vezes o peixe vai e volta? E a música, quantas vezes toca?',
    },
    ponteAbertura: 'Toque na bandeira verde. Conte nos dedos: quantas vezes o peixe vai e volta?',
    aulas: [
      { desde: 0, titulo: 'De novo e de novo' },
      { desde: 2, titulo: 'O nado e a música' },
    ],
    passos: [
      {
        titulo: 'O bloco que repete',
        objetivo: 'Pôr um Andar dentro do Repetir e contar as casas.',
        ponte: `Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta laranja, a das setas que dão a volta, toque no Repetir. Na gaveta azul, a da seta, toque no Andar. Aperte Rodar. Conte as casas. O peixe andou duas? ${VERIFICAR}`,
        depois: lagoa(...repetir('2', andar('direita', 1))),
        objetivos: [PEIXE.repete, PEIXE.anda],
        quiz: {
          desenho: 'peixe',
          titulo: 'Antes de rodar: quantas casas?',
          fala: 'O número do Repetir mudou para três. Conte com os dedos e escolha uma figura.',
          pergunta: 'O peixe vai fazer este programa. Até onde ele nada?',
          explicacao: 'O Andar anda uma casa. O Repetir faz isso três vezes: um, dois, três.',
          palco: { cenario: 'lagoa', elenco: [{ quem: 'peixe', coluna: 1, linha: 2 }] },
        },
      },
      {
        titulo: 'Vai e volta',
        objetivo: 'Levar a volta para dentro do Repetir.',
        ponte: `Na gaveta azul, a da seta, toque no Andar. Toque na seta dele e escolha a que aponta para a esquerda. Aperte Rodar. Agora, leve esse Andar com o dedo para dentro do Repetir, embaixo do outro. Rode de novo. O peixe foi e voltou duas vezes? ${VERIFICAR}`,
        depois: lagoa(...repetir('2', andar('direita', 1), andar('esquerda', 1))),
        objetivos: [PEIXE.repete, PEIXE.volta],
      },
      {
        titulo: 'A virada',
        objetivo: 'Pôr um Virar depois de cada Andar.',
        ponte: `Na gaveta roxa, a da carinha, toque no Virar. Leve o Virar com o dedo para baixo do primeiro Andar. Abra a gaveta roxa de novo e toque em outro Virar. Leve este para baixo do segundo Andar. Aperte Rodar. O peixe se vira antes de voltar? ${VERIFICAR}`,
        depois: lagoa(...repetir('2', ...vaiVirandoEVolta)),
        objetivos: [PEIXE.repete, PEIXE.volta, PEIXE.vira],
      },
      {
        titulo: 'A música do final',
        objetivo: 'Tocar duas notas depois que o Repetir termina.',
        ponte: `Na gaveta rosa, a da música, toque no Tocar. Abra a gaveta rosa de novo e toque em outro Tocar. Toque no segundo sino e escolha outra cor. Aperte Rodar. A música tocou só no final? ${VERIFICAR}`,
        depois: lagoa(...repetir('2', ...vaiVirandoEVolta), ...notas),
        objetivos: [PEIXE.vira, PEIXE.musica, PEIXE.duasNotas],
      },
      {
        titulo: 'O nado do seu jeito',
        livre: true,
        objetivo: 'Mudar o tamanho do nado ou a música e enviar.',
        ponte: `Escolha uma coisa para mudar: o número do Repetir, o número de um Andar ou a cor de um sino. Mude só ela. Aperte Rodar. O que ficou diferente? ${ENVIAR}`,
        depois: lagoa(
          ...repetir(
            '3',
            'eu.desenho(2);',
            andar('direita', 2),
            'eu.virar();',
            'eu.desenho(1);',
            andar('esquerda', 2),
            'eu.virar();',
          ),
          ...notas,
        ),
        objetivos: [PEIXE.vira, PEIXE.musica, PEIXE.duasNotas, PEIXE.pose],
      },
    ],
  },
  {
    item: 4,
    slug: 'guarda-estrelas',
    titulo: 'Guarda-estrelas',
    descricaoCurta: 'Crie um placar que sobe, desce e tem uma meta.',
    descricaoLonga:
      'Toque na estrela e o placar sobe. Toque no pássaro e ele desce. A criança escolhe com quantas estrelas o jogo começa e o que acontece quando chega a três.',
    oQueFaz: 'Monta um placar que ganha, perde e termina em três',
    ideia: 'O placar guarda um número. Cada regra do jogo muda esse número.',
    blocosNovos: 'Mais estrelas, Menos estrelas, Começar com, Juntar, Fim',
    novidade:
      'Na Faísca o placar só subia. Aqui ele também desce, começa com um valor escolhido e pode voltar ao começo.',
    referencia: 'Guia do Explorador: pontos, regra e resultado, reinício',
    bncc: ['EF02MA06', 'EF03MA06', 'EF03CO01', 'EF15LP05'],
    competencias: ['rever-uma-decisao', 'considerar-o-outro'],
    comoObservar: 'antes do toque, a criança diz com quantas estrelas o placar vai ficar',
    foraDaTela:
      'Joguem com três tampinhas: cada acerto ganha uma, cada erro devolve uma. Combinem antes com quantas começar.',
    palco: '2d',
    // A festa e o fim viraram duas partes. Os IDs publicados são imutáveis.
    idBase: 'ceb10004',
    inicio: placar(),
    // Aqui o placar abre vazio: começar com uma estrela é a regra que a criança escolhe na aula 2.
    jogo: placar(maisUma, menosUma, tresEAcabou),
    jogoPronto: {
      titulo: 'O placar das estrelas',
      instrucoes:
        'Toque na bandeira verde. Toque na estrela e no pássaro. Consegue encher o placar?',
    },
    ponteAbertura: 'Toque na bandeira verde. Quem faz o placar subir? Quem faz descer?',
    aulas: [
      { desde: 0, titulo: 'O placar sobe e desce' },
      { desde: 2, titulo: 'O começo e a meta' },
    ],
    passos: [
      {
        titulo: 'Mais uma estrela',
        objetivo: 'Fazer o placar subir quando alguém toca na estrela.',
        ponte: `Escolha a estrela, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta verde, a da estrela, toque no Mais estrelas. Aperte Rodar. Toque na estrela do palco. O placar ganhou uma? ${VERIFICAR}`,
        depois: placar(maisUma),
        objetivos: [PLACAR.mais],
      },
      {
        titulo: 'O pássaro pega uma',
        objetivo: 'Fazer o placar descer quando alguém toca no pássaro.',
        ponte: `Escolha o pássaro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta verde, a da estrela, toque no Menos estrelas. Aperte Rodar. Toque duas vezes na estrela do palco e, depois, no pássaro. O placar perdeu uma? ${VERIFICAR}`,
        depois: placar(maisUma, menosUma),
        objetivos: [PLACAR.mais, PLACAR.menos],
      },
      {
        titulo: 'O placar do começo',
        objetivo: 'Escolher com quantas estrelas o jogo começa.',
        ponte: `Escolha o gato, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta verde, a da estrela, toque no Começar com. Toque no número dele e escolha o 1. Aperte Rodar. O placar já começou com uma estrela? ${VERIFICAR}`,
        depois: placar(maisUma, menosUma, comecaComUma),
        objetivos: [PLACAR.mais, PLACAR.menos, PLACAR.comeco],
        quiz: {
          desenho: 'placar',
          titulo: 'Antes de tocar: quantas estrelas?',
          fala: 'O placar começa com uma estrela. Conte o que o toque faz e escolha um placar.',
          pergunta: 'Você toca na estrela uma vez. Como fica o placar?',
          explicacao:
            'O jogo começou com uma estrela. O toque deu mais uma. Uma mais uma são duas.',
          palco: {
            cenario: 'praia',
            elenco: [
              { quem: 'gato', coluna: 1, linha: 2 },
              { quem: 'estrela', coluna: 3, linha: 1 },
            ],
            estrelas: 1,
          },
        },
      },
      {
        titulo: 'A festa das três',
        objetivo: 'Fazer a festa começar quando o placar chega a três.',
        ponte: `Escolha o gato, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Juntar. Toque no número dele e escolha o 3. Na gaveta rosa, a da música, toque no Som. Aperte Rodar. Toque na estrela do palco até encher o placar. A festa começou? ${VERIFICAR}`,
        depois: placar(maisUma, menosUma, comecaComUma, festaDasTres),
        objetivos: [PLACAR.mais, PLACAR.menos, PLACAR.comeco, PLACAR.meta, PLACAR.festa],
      },
      {
        titulo: 'Três e acabou',
        objetivo: 'Terminar o jogo depois da festa.',
        ponte: `Toque no Som do gato, lá na mesa. Na gaveta verde, a da estrela, toque no Fim. Aperte Rodar. Toque na estrela do palco até encher o placar. O jogo acabou depois da festa? ${VERIFICAR}`,
        depois: placar(maisUma, menosUma, comecaComUma, tresEAcabou),
        objetivos: [
          PLACAR.mais,
          PLACAR.menos,
          PLACAR.comeco,
          PLACAR.meta,
          PLACAR.festa,
          PLACAR.fim,
        ],
      },
      {
        titulo: 'As suas regras',
        livre: true,
        objetivo: 'Mudar uma regra do placar e enviar.',
        ponte: `Escolha uma regra do placar e mude o número dela. Aperte Rodar. Jogue até o fim. Ficou mais fácil ou mais difícil? ${ENVIAR}`,
        depois: placar(
          tocar('estrela', 'eu.acrescentarEstrelas(1);'),
          tocar('passaro', 'eu.retirarEstrelas(2);'),
          comecaComUma,
          tresEAcabou,
          tocar('gato', 'eu.reiniciarEstrelas();'),
        ),
        objetivos: [
          PLACAR.mais,
          PLACAR.perdaLivre,
          PLACAR.inicioLivre,
          PLACAR.meta,
          PLACAR.fim,
          PLACAR.recomeca,
        ],
      },
    ],
  },
  {
    item: 5,
    slug: 'decola-foguete',
    titulo: 'Decola, foguete!',
    descricaoCurta: 'Ensine o foguete a olhar a luz antes de subir.',
    descricaoLonga:
      'Está escuro e o foguete não pode decolar. A criança acende a lâmpada, ensina o foguete a fazer uma pergunta antes de subir e faz o pássaro pular até a luz chegar.',
    oQueFaz: 'Programa um foguete que só sobe com a luz acesa',
    ideia: 'O programa pode fazer uma pergunta. Se a resposta é sim, ele faz o que está dentro.',
    blocosNovos: 'Acender, Ao acender, Se, Repetir até',
    novidade: 'As duas primeiras decisões do programa: Se e Repetir até.',
    referencia: 'Guia do Explorador: condição simples com figura, repetição com condição',
    bncc: ['EF03CO01', 'EF03CO02', 'EF15AR26'],
    competencias: ['esperar-a-vez', 'persistir-diante-do-erro'],
    comoObservar:
      'a criança diz o que acontece nos dois casos: com a luz acesa e com a luz apagada',
    foraDaTela:
      'Brinquem de guarda: a pessoa só passa se estiver com uma coisa azul. Troquem a pergunta a cada rodada.',
    palco: '2d',
    idBase: 'ceb00005',
    inicio: noite(),
    jogo: noite(apaga, acende, gostaDaLuz, tocar('foguete', ...soComLuz), chamaALuz),
    jogoPronto: {
      titulo: 'O foguete e a luz',
      instrucoes:
        'Toque na bandeira verde. Toque no foguete. Depois, toque na lâmpada e no foguete de novo.',
    },
    ponteAbertura:
      'Toque na bandeira verde e no foguete. Ele ficou parado? Toque na lâmpada e depois no foguete outra vez. O que mudou?',
    aulas: [
      { desde: 0, titulo: 'A luz acende' },
      { desde: 3, titulo: 'O foguete decide' },
    ],
    passos: [
      {
        titulo: 'Começa no escuro',
        objetivo: 'Apagar a luz quando o jogo começa.',
        ponte: `Escolha a lâmpada, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta roxa, a da carinha, toque no Acender. Toque na lâmpada do bloco e escolha a apagada. Aperte Rodar. Ficou tudo escuro? ${VERIFICAR}`,
        depois: noite(apaga),
        objetivos: [FOGUETE.escuro],
      },
      {
        titulo: 'O toque que acende',
        objetivo: 'Acender a luz com um toque na lâmpada.',
        ponte: `Escolha a lâmpada, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta roxa, a da carinha, toque no Acender. Aperte Rodar. Toque na lâmpada do palco. A luz acendeu? ${VERIFICAR}`,
        depois: noite(apaga, acende),
        objetivos: [FOGUETE.escuro, FOGUETE.luz],
      },
      {
        titulo: 'O pássaro percebe',
        objetivo: 'Fazer o pássaro mudar de carinha quando a luz acende.',
        ponte: `Escolha o pássaro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao acender. Na gaveta roxa, a da carinha, toque na Carinha. Aperte Rodar. Toque na lâmpada do palco. O rosto do pássaro mudou? ${VERIFICAR}`,
        depois: noite(apaga, acende, gostaDaLuz),
        objetivos: [FOGUETE.escuro, FOGUETE.luz, FOGUETE.feliz],
      },
      {
        titulo: 'A pergunta do foguete',
        objetivo: 'Usar o Se para o foguete subir só com a luz acesa.',
        ponte: `Escolha o foguete, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta laranja, a das setas que dão a volta, toque no Se. Na gaveta azul, a da seta, toque no Andar. Toque na seta dele e escolha a que aponta para cima. Toque no número e escolha o 3. Aperte Rodar. Toque na lâmpada e, depois, no foguete. Ele subiu? ${VERIFICAR}`,
        depois: noite(apaga, acende, gostaDaLuz, tocar('foguete', ...soComLuz)),
        objetivos: [FOGUETE.escuro, FOGUETE.luz, FOGUETE.feliz, FOGUETE.se],
        quiz: {
          desenho: 'foguete',
          titulo: 'Antes de tocar: ele sobe?',
          fala: 'A lâmpada está apagada. Olhe a figura do Se e escolha o que acontece.',
          pergunta: 'A luz está apagada e você toca no foguete. O que ele faz?',
          explicacao:
            'O Se perguntou: a luz está acesa? A resposta foi não. O Andar que está dentro dele não aconteceu.',
          palco: {
            cenario: 'noite',
            elenco: [
              { quem: 'lampada', coluna: 1, linha: 1 },
              { quem: 'foguete', coluna: 4, linha: 3 },
              { quem: 'passaro', coluna: 2, linha: 3 },
            ],
            escuro: true,
          },
        },
      },
      {
        titulo: 'Pula até a luz acender',
        objetivo: 'Usar o Repetir até para o pássaro pular enquanto está escuro.',
        ponte: `Escolha o pássaro, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta laranja, a das setas que dão a volta, toque no Repetir até. Na gaveta azul, a da seta, toque no Pular. Aperte Rodar. Toque na lâmpada do palco. O pássaro parou de pular? ${VERIFICAR}`,
        depois: noite(apaga, acende, gostaDaLuz, tocar('foguete', ...soComLuz), chamaALuz),
        objetivos: [
          FOGUETE.escuro,
          FOGUETE.luz,
          FOGUETE.feliz,
          FOGUETE.se,
          FOGUETE.ate,
          FOGUETE.pulando,
        ],
      },
      {
        titulo: 'A decolagem do seu jeito',
        livre: true,
        objetivo: 'Mudar uma coisa na decolagem e enviar.',
        ponte: `Mude a altura do foguete ou a carinha do pássaro. Aperte Rodar. Toque na lâmpada e no foguete. O que ficou diferente? ${ENVIAR}`,
        depois: noite(
          apaga,
          acende,
          gostaDaLuz,
          tocar('foguete', ...soComLuz, ...se('luz-apagada', 'eu.som("sino");')),
          chamaALuz,
        ),
        objetivos: [
          FOGUETE.escuro,
          FOGUETE.luz,
          FOGUETE.feliz,
          FOGUETE.alturaLivre,
          FOGUETE.ate,
          FOGUETE.pulando,
          FOGUETE.avisa,
        ],
      },
    ],
  },
  {
    item: 6,
    slug: 'o-resgate-do-sapo',
    titulo: 'O resgate do sapo',
    descricaoCurta: 'Faça um personagem chamar o outro e mudar de lugar.',
    descricaoLonga:
      'O sapo pede ajuda e um coração chega até o robô. O robô vai buscar o sapo e os dois aparecem na floresta. A criança monta a história em pedaços pequenos.',
    oQueFaz: 'Monta uma história em que um personagem chama o outro e a cena muda',
    ideia: 'Um personagem pode avisar o outro. Uma história grande é feita de pedaços pequenos.',
    blocosNovos: 'Enviar, Receber, Ir até, Encostar, Mudar cena, Na cena',
    novidade: 'Mensagens entre personagens e um jogo com dois lugares.',
    referencia: 'Guia do Explorador: decomposição, dois personagens que combinam ações',
    bncc: ['EF03CO03', 'EF03CO08', 'EF15LP13', 'EF12LP05'],
    competencias: ['pedir-ajuda', 'considerar-o-outro'],
    comoObservar: 'a criança conta a história em ordem: chamar, ir, encontrar, comemorar',
    foraDaTela:
      'Desenhem a história em quatro quadradinhos: chamar, ir, encontrar e comemorar. Contem apontando.',
    palco: '2d',
    // Cada parte tem um bloco novo só, e os exemplos mudaram. Os IDs publicados são imutáveis.
    idBase: 'ceb20006',
    inicio: resgate(),
    jogo: resgate(pedeAjuda, vaiAjudar, trocaDeLugar, festaDoSapo),
    jogoPronto: {
      titulo: 'O pedido de ajuda',
      instrucoes:
        'Toque na bandeira verde e, depois, no sapo. O que o robô faz? Para onde os dois vão?',
    },
    ponteAbertura:
      'Toque na bandeira verde e toque no sapo. Você não tocou no robô. Por que será que ele foi?',
    aulas: [
      { desde: 0, titulo: 'O coração que chama' },
      { desde: 3, titulo: 'A volta para a floresta' },
    ],
    passos: [
      {
        titulo: 'O sapo pede ajuda',
        objetivo: 'Fazer o sapo soltar um som e enviar um coração.',
        ponte: `Escolha o sapo, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta rosa, a da música, toque no Som. Toque na palma e escolha o som. Na gaveta verde, a da estrela, toque no Enviar. Toque no sol do bloco e escolha o coração. Aperte Rodar. Toque no sapo do palco. Ele fez o som e mandou o coração? ${VERIFICAR}`,
        depois: resgate(pedeAjuda),
        objetivos: [RESGATE.som, RESGATE.envia],
      },
      {
        titulo: 'O robô recebe o coração',
        objetivo: 'Fazer o robô responder com um som quando o coração chega.',
        ponte: `Escolha o robô, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Receber. Toque no sol do bloco e escolha o coração. Na gaveta rosa, a da música, toque no Som. Toque na palma e escolha o som. Aperte Rodar. Toque só no sapo do palco. O robô respondeu? ${VERIFICAR}`,
        depois: resgate(pedeAjuda, responde),
        objetivos: [RESGATE.som, RESGATE.envia, RESGATE.recebe],
        quiz: {
          desenho: 'sinal',
          titulo: 'Antes de montar: quem vai andar?',
          fala: 'O sapo envia um coração. O bloco do alvo, o Ir até, leva o personagem até alguém. Veja quem espera o coração e escolha uma figura.',
          pergunta: 'Você toca no sapo. Quem sai do lugar?',
          explicacao:
            'O sapo enviou o coração. O robô esperava um coração, recebeu e foi até o sapo.',
          palco: {
            cenario: 'lagoa',
            elenco: [
              { quem: 'sapo', coluna: 1, linha: 2 },
              { quem: 'robo', coluna: 5, linha: 2 },
            ],
          },
        },
      },
      {
        titulo: 'O robô vai até o sapo',
        objetivo: 'Fazer o robô ir até o sapo depois de receber o coração.',
        ponte: `Toque no Som do robô, lá na mesa. Na gaveta azul, a da seta, toque no Ir até. Toque na figura dele e escolha o sapo. Aperte Rodar. Toque no sapo do palco. O robô foi até ele? ${VERIFICAR}`,
        depois: resgate(pedeAjuda, vaiAjudar),
        objetivos: [RESGATE.envia, RESGATE.recebe, RESGATE.chega],
      },
      {
        titulo: 'O encontro',
        objetivo: 'Tocar um som quando o robô encosta no sapo.',
        ponte: `Escolha o robô, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Encostar. Toque na segunda figura dele e escolha o sapo. Na gaveta rosa, a da música, toque no Som. Aperte Rodar. Toque no sapo do palco. O som tocou no encontro? ${VERIFICAR}`,
        depois: resgate(pedeAjuda, vaiAjudar, encontro),
        objetivos: [RESGATE.chega, RESGATE.encontro],
      },
      {
        titulo: 'Outro lugar',
        objetivo: 'Mudar para a floresta quando o robô encosta no sapo.',
        ponte: `Toque no Som do Encostar, lá na mesa. Na gaveta verde, a da estrela, toque no Mudar cena. Toque na figura do lugar e escolha a floresta. Aperte Rodar. Toque no sapo do palco. Os dois foram para a floresta? ${VERIFICAR}`,
        depois: resgate(pedeAjuda, vaiAjudar, trocaDeLugar),
        objetivos: [RESGATE.chega, RESGATE.encontro, RESGATE.muda],
      },
      {
        titulo: 'A festa na floresta',
        objetivo: 'Fazer o sapo comemorar quando a floresta aparece.',
        ponte: `Escolha o sapo, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Na cena. Toque na figura do lugar e escolha a floresta. Na gaveta azul, a da seta, toque no Pular. Aperte Rodar. Toque no sapo do palco. Ele pulou na floresta? ${VERIFICAR}`,
        depois: resgate(pedeAjuda, vaiAjudar, trocaDeLugar, festaDoSapo),
        objetivos: [RESGATE.chega, RESGATE.muda, RESGATE.festa],
      },
      {
        titulo: 'O final do seu jeito',
        livre: true,
        objetivo: 'Mudar um pedaço da história e enviar.',
        ponte: `Escolha uma coisa para mudar no final: uma carinha, um som ou mais um pulo. Mude só ela. Aperte Rodar. Toque no sapo e veja a história inteira. ${ENVIAR}`,
        depois: resgate(
          pedeAjuda,
          vaiAjudar,
          trocaDeLugar,
          quando('cena', 'sapo', ['pronta:floresta'], ['eu.pular();', 'eu.cara("feliz");']),
          palmaDoRobo,
        ),
        objetivos: [RESGATE.chega, RESGATE.muda, RESGATE.festa, RESGATE.palma],
      },
    ],
  },
  {
    item: 7,
    slug: 'o-foguete-na-mesa-3d',
    titulo: 'O foguete na mesa 3D',
    descricaoCurta: 'Voe por cima de um obstáculo e pouse na estrela.',
    descricaoLonga:
      'Na mesa 3D, o foguete anda para os lados, para a frente, para trás e também para o alto. A criança passa por cima do cachorro, pousa na estrela e termina o jogo.',
    oQueFaz: 'Monta um voo na mesa 3D que sobe, atravessa e pousa',
    ideia: 'Na mesa 3D existe a altura. Para pousar, o foguete desce o mesmo tanto que subiu.',
    blocosNovos: 'as setas de subir e descer, frente e trás; Ganhar estrela',
    novidade: 'A altura. Na mesa da Faísca, os personagens andavam só no chão.',
    referencia: 'Guia do Explorador: posição e direção, 3D com apoio, regra e encerramento',
    bncc: ['EF03MA12', 'EF02MA12', 'EF02CO02'],
    competencias: ['persistir-diante-do-erro', 'pedir-ajuda'],
    comoObservar: 'a criança usa as palavras em cima, embaixo, frente e trás para explicar o voo',
    foraDaTela:
      'Ponham uma caixa na mesa e façam um brinquedo voar por cima dela. Contem quantas mãos ele sobe e desce.',
    palco: '3d',
    idBase: 'ceb00007',
    inicio: mesa(),
    jogo: mesa([comecar('foguete', ...voo), ganhou]),
    jogoPronto: {
      titulo: 'O voo sobre a mesa',
      instrucoes: 'Toque na bandeira verde. Por onde o foguete passa para chegar à estrela?',
    },
    ponteAbertura: 'Toque na bandeira verde. Siga o foguete com o dedo. Ele encosta no cachorro?',
    aulas: [
      { desde: 0, titulo: 'O voo' },
      { desde: 3, titulo: 'A missão completa' },
    ],
    passos: [
      {
        titulo: 'Sobe!',
        objetivo: 'Fazer o foguete subir duas alturas.',
        ponte: `Escolha o foguete, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Começar. Na gaveta azul, a da seta, toque no Andar. Toque na seta dele e escolha a de subir, a do risquinho embaixo. Toque no número e escolha o 2. Aperte Rodar. O foguete subiu? ${VERIFICAR}`,
        depois: mesa([comecar('foguete', voo[0]!)]),
        objetivos: [MESA.sobe, MESA.noAlto],
      },
      {
        titulo: 'Por cima do cachorro',
        objetivo: 'Voar até ficar em cima da estrela.',
        ponte: `Na gaveta azul, a da seta, toque no Andar. Toque em Começo, o botão branco com a setinha que volta. Conte as casas do foguete até a estrela: 1, 2, 3, 4. Toque no número do segundo bloco e escolha o 4. Aperte Rodar. O foguete parou em cima da estrela? ${VERIFICAR}`,
        depois: mesa([comecar('foguete', voo[0]!, voo[1]!)]),
        objetivos: [MESA.sobe, MESA.passa],
      },
      {
        titulo: 'O pouso',
        objetivo: 'Descer até encostar na estrela.',
        ponte: `Na gaveta azul, a da seta, toque no Andar. Toque na seta do último bloco e escolha a de descer. Toque no número dele e escolha o 2. Aperte Rodar. O foguete pousou na estrela? ${VERIFICAR}`,
        depois: mesa([comecar('foguete', ...voo)]),
        objetivos: [MESA.sobe, MESA.pousa],
      },
      {
        titulo: 'Encostou, ganhou',
        objetivo: 'Ganhar a estrela, tocar um som e terminar o jogo.',
        ponte: `Escolha o foguete, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Encostar. Na gaveta verde, a da estrela, toque no Ganhar estrela. Na gaveta rosa, a da música, toque no Som. Abra a gaveta verde de novo e toque no Fim. Aperte Rodar. O placar ganhou uma estrela no pouso? ${VERIFICAR}`,
        depois: mesa([comecar('foguete', ...voo), ganhou]),
        objetivos: [MESA.pousa, MESA.ganha],
      },
      {
        titulo: 'A missão do seu jeito',
        livre: true,
        objetivo: 'Mudar a estrela de lugar, consertar o voo e enviar.',
        ponte: `Toque em Começo, o botão branco com a setinha que volta. Arraste a estrela em linha reta até outra casa livre. Aperte Rodar. Se ele não chegar, toque num Andar, lá na mesa. Na gaveta azul, a da seta, toque em mais um Andar. Escolha a seta e, se precisar, mude o número dele. Rode de novo. ${ENVIAR}`,
        depois: mesa(
          [
            comecar('foguete', 'eu.nota("do");', voo[0]!, voo[1]!, voo[2]!, andar('baixo', 1)),
            ganhou,
          ],
          ['estrela', 4, 3],
        ),
        objetivos: [MESA.pousa, MESA.ganha, MESA.conta],
      },
    ],
  },
  {
    item: 8,
    slug: 'meu-jogo-de-explorador',
    titulo: 'Meu jogo de explorador',
    descricaoCurta: 'Desenhe um personagem e faça um jogo completo com ele.',
    descricaoLonga:
      'A criança desenha um personagem no Pinta e joga com ele. A estrela foge a cada encontro, o placar conta e o jogo termina com três. No fim, ela melhora o jogo com uma mudança e um teste.',
    oQueFaz: 'Desenha o personagem e monta um jogo de alcançar a estrela',
    ideia: 'Um jogo tem personagem, uma regra e um final. Para melhorar, mude uma coisa e teste.',
    blocosNovos: 'Crescer; os outros já apareceram na trilha e são explicados de novo',
    novidade: 'O próprio desenho dentro do jogo e a melhoria com uma mudança e um teste.',
    referencia: 'Guia do Explorador: jogo curto com uma regra e um encerramento, depuração guiada',
    bncc: ['EF03CO03', 'EF03CO08', 'EF15AR04', 'EF15AR26'],
    competencias: ['rever-uma-decisao', 'reconhecer-o-que-sente'],
    comoObservar: 'a criança explica a regra do jogo para outra pessoa antes de mostrar',
    foraDaTela:
      'Mostrem o jogo a alguém sem explicar nada. Depois, perguntem o que a pessoa entendeu da regra.',
    palco: '2d',
    idBase: 'ceb00008',
    inicio: meuJogo(),
    // O robô faz o papel do desenho, que a criança ainda não fez.
    jogo: jogoDaEstrela('robo'),
    jogoPronto: {
      titulo: 'A estrela que foge',
      instrucoes:
        'Toque na bandeira verde e vá tocando no robô. O que a estrela faz quando ele chega?',
    },
    ponteAbertura: 'Toque na bandeira verde e vá tocando no robô. Quando será que o jogo termina?',
    desenho: {
      titulo: 'O seu personagem',
      objetivo: 'Desenhar no Pinta o personagem que vai entrar no jogo.',
      ponte:
        'Toque em Formas e escolha uma para o corpo. Toque no meio da folha. Use Maior para o corpo ocupar boa parte da folha. Toque no Balde, escolha uma cor e toque dentro da forma. Lá em cima, toque em Carinhas. Escolha um rosto, arraste para o meio do corpo e toque em Pronto na janela. Toque em Enviar meu desenho e confirme em Enviar.',
    },
    aulas: [
      { desde: 0, titulo: 'O seu personagem' },
      { desde: 1, titulo: 'A regra e o final' },
    ],
    passos: [
      {
        titulo: 'O desenho entra no jogo',
        objetivo: 'Fazer o seu personagem andar uma casa a cada toque.',
        ponte: `Escolha o seu personagem, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Ao tocar. Na gaveta azul, a da seta, toque no Andar. Aperte Rodar. Toque no seu desenho, lá no palco. Ele andou uma casa? ${VERIFICAR}`,
        depois: meuJogo([heroiAnda]),
        objetivos: [MEU.anda, MEU.passo],
      },
      {
        titulo: 'A estrela foge',
        objetivo: 'Ganhar uma estrela no encontro e fazer a estrela fugir.',
        ponte: `Escolha a estrela, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Encostar. Toque na segunda figura dele e escolha o seu personagem. Na gaveta verde, a da estrela, toque no Ganhar estrela. Na gaveta azul, a da seta, toque no Andar. Toque no número e escolha o 2. Aperte Rodar. Toque no seu personagem até ele encostar. A estrela fugiu? ${VERIFICAR}`,
        depois: meuJogo([heroiAnda, estrelaFoge]),
        objetivos: [MEU.anda, MEU.passo, MEU.ganha, MEU.foge],
      },
      {
        titulo: 'O final do jogo',
        objetivo: 'Comemorar e terminar o jogo com três estrelas.',
        ponte: `Escolha o seu personagem, embaixo do palco. Na gaveta amarela, a da bandeira, toque no Juntar. Toque no número dele e escolha o 3. Na gaveta roxa, a da carinha, toque na Carinha. Na gaveta rosa, a da música, toque no Som. Na gaveta verde, a da estrela, toque no Fim. Aperte Rodar. Jogue até juntar três estrelas. Teve festa, e o jogo terminou? ${VERIFICAR}`,
        depois: meuJogo([heroiAnda, estrelaFoge, vitoria]),
        objetivos: [MEU.passo, MEU.ganha, MEU.foge, MEU.meta, MEU.fim],
      },
      {
        titulo: 'Uma mudança, um teste',
        livre: true,
        objetivo: 'Melhorar o jogo com uma mudança, testar e enviar.',
        ponte: `Escolha uma coisa para melhorar: o cenário, o som da festa ou a carinha. Mude só ela. Aperte Rodar. Jogue até o final. Funcionou? ${ENVIAR}`,
        depois: meuJogo(
          [
            heroiAnda,
            encostar(
              'estrela',
              HEROI,
              'eu.estrela();',
              andar('direita', 2),
              'eu.tamanho("crescer");',
            ),
            vitoria,
          ],
          'praia',
        ),
        objetivos: [MEU.passo, MEU.ganha, MEU.foge, MEU.meta, MEU.fim, MEU.cresce],
      },
    ],
  },
]

export function trilhaDaFaixa() {
  return {
    versao: 1,
    publico: 'kids',
    faixa: 'explorador',
    area: 'criacao-de-jogos',
    nome: 'Criação de Jogos',
    objetivo:
      'Criar jogos curtos com uma regra e um final: planejar caminhos, repetir grupos de passos, contar pontos, decidir com uma pergunta, fazer personagens conversarem e usar a altura na mesa 3D.',
    metas: [
      'Planejar um caminho e consertar o que não deu certo',
      'Dar a cada personagem uma resposta diferente',
      'Repetir um grupo de passos na ordem certa',
      'Criar um placar que sobe, desce e tem uma meta',
      'Fazer o programa decidir com uma pergunta',
      'Fazer um personagem avisar o outro e mudar a cena',
      'Voar e pousar na mesa 3D',
      'Fazer um jogo completo com o próprio desenho',
    ],
    cursos: CURSOS.map((curso) => ({
      slug: curso.slug,
      titulo: curso.titulo,
      bncc: [...curso.bncc],
      competencias: [...curso.competencias],
    })),
  }
}

// ── os projetos ──────────────────────────────────────────────────────────────────────────────
/**
 * O lugar do desenho da criança, até o Pinta entregar o dela: um contorno tracejado, para ninguém
 * confundir com um personagem pronto. A aula do Pinta troca a imagem (`artSlots`, `replace`).
 */
const lugarDoHeroi = {
  id: 'meu-heroi-lugar',
  name: HEROI,
  kind: 'image' as const,
  source: 'upload' as const,
  dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><circle cx="128" cy="88" r="58" fill="#ffffff" stroke="#2f6fe0" stroke-width="10" stroke-dasharray="22 16"/><path d="M44 236c0-54 36-84 84-84s84 30 84 84z" fill="#ffffff" stroke="#2f6fe0" stroke-width="10" stroke-dasharray="22 16" stroke-linejoin="round"/></svg>',
  )}`,
  width: 256,
  height: 256,
}

type Projeto = ReturnType<typeof projetoCenaViva>
const projeto = (curso: CursoExplorador, id: string, source: string): Projeto => {
  const pronto = projetoCenaViva(id, curso.titulo, source)
  return source.includes(`"${HEROI}"`)
    ? ({ ...pronto, assets: [lugarDoHeroi] } as unknown as Projeto)
    : pronto
}

/** O que a criança recebe e o que ela tem depois de cada parte, na ordem. */
export function etapasDoCurso(curso: CursoExplorador): Projeto[] {
  return [curso.inicio, ...curso.passos.map((p) => p.depois)].map((source, etapa) =>
    projeto(curso, etapa ? `${curso.slug}-etapa-${etapa}` : `${curso.slug}-inicio`, source),
  )
}

// Os exemplos publicados são imutáveis. Fixe a revisão por etapa para que
// adicionar um passo ao fim do curso não troque a identidade do passo anterior.
const REVISOES_POR_ETAPA: Record<string, Record<number, string>> = {
  ceb00001: { 4: 'ceb10001' },
  ceb00007: { 4: 'ceb20007', 5: 'ceb20007' },
}
const exemploId = (curso: CursoExplorador, etapa: number) => {
  const base = REVISOES_POR_ETAPA[curso.idBase]?.[etapa] ?? curso.idBase
  return `${base}-0000-4000-8000-${String(etapa + 11).padStart(12, '0')}`
}

/** O número da parte (e do vídeo) de um passo: a parte 1 é conhecer o jogo; a 2 pode ser o Pinta. */
export const parteDoPasso = (curso: CursoExplorador, passo: number) =>
  passo + 2 + (curso.desenho ? 1 : 0)

export function aulasDoCurso(curso: CursoExplorador) {
  return curso.aulas.map(({ desde, titulo }, i) => {
    const ate = curso.aulas[i + 1]?.desde ?? curso.passos.length
    return {
      numero: i + 1,
      titulo,
      de: desde,
      ate,
      primeira: i ? parteDoPasso(curso, desde) : 1,
      ultima: parteDoPasso(curso, ate - 1),
    }
  })
}

/** O recado do passo. */
export const ponteDoPasso = (curso: CursoExplorador, passo: number) => curso.passos[passo]!.ponte

const dialogo = (key: string, text: string) => ({
  key,
  content: { kind: 'dialogue', pose: 'speaking', text },
})

/** O quiz ilustrado: o programa desenhado na pergunta e uma figura do palco em cada resposta. */
export function quizIlustrado(quiz: QuizIlustrado) {
  const desenhada = PERGUNTAS_DESENHADAS.find(({ id }) => id === quiz.desenho)
  if (!desenhada) throw Error(`Pergunta sem desenho: ${quiz.desenho}`)
  return {
    kind: 'quiz',
    passingScore: 100,
    questions: [
      {
        id: `previsao-${quiz.desenho}`,
        predictionScene: 'cena-viva',
        predictionStage: quiz.palco,
        prompt: `${quiz.pergunta}\n\n![${desenhada.programa.fala}](${urlDoPrograma(desenhada.id)})`,
        choices: desenhada.respostas.map(({ id, texto }) => ({
          id,
          label: `![${texto}](${urlDaResposta(desenhada.id, id)})`,
        })),
        correctChoiceIds: [desenhada.certa],
        explanation: quiz.explicacao,
      },
    ],
  }
}

const chaveDoPasso = (curso: CursoExplorador, i: number) =>
  i === curso.passos.length - 1 ? 'do-seu-jeito' : `passo-${i + 1}`

const secao = (dados: {
  key: string
  title: string
  intent: 'explanation' | 'application' | 'delivery' | 'closing'
  objective: string
  blockKeys: string[]
  workspaceKey?: string
  completion: Record<string, unknown>
}) => ({
  key: dados.key,
  title: dados.title,
  intent: dados.intent,
  objective: dados.objective,
  blockKeys: dados.blockKeys,
  workspaceKey: dados.workspaceKey ?? null,
  externalTool: null,
  pendingMedia: [],
  completion: { version: 1, ...dados.completion },
})

/** O manifesto de uma aula do curso. */
export function manifestoDoCurso(curso: CursoExplorador, aula = 1) {
  const daAula = aulasDoCurso(curso)[aula - 1]
  if (!daAula) throw Error(`${curso.slug} não tem a aula ${aula}`)
  const { de, ate } = daAula
  const entrega = ate === curso.passos.length
  const etapas = etapasDoCurso(curso)
  const inicio = etapas[de]!
  const pronto = etapas.at(-1)!
  const jogo = projeto(curso, curso.slug, curso.jogo)
  const paleta = blocosDoProjeto(...etapas.map((etapa) => etapa.blocksState))
  const clipes = clipesDoCurso(curso.slug)
  const partes = parteDoPasso(curso, curso.passos.length - 1)
  if (clipes.length !== partes)
    throw Error(`${curso.slug}: ${clipes.length} vídeos, ${partes} partes`)
  const video = (parte: number) => {
    const clipe = clipes[parte - 1]!
    return {
      key: `video-parte-${parte}`,
      plannedVideo: `Título: ${clipe.titulo}\n\n${falaLimpa(clipe.fala)}\n\nVídeo animado em flat 2D (${clipe.id}). O que aparece na tela, fala por fala, está em docs/aulas-interativas/${APP_DA_FAIXA}/producao-flat2d/${curso.slug}.storyboard.md.`,
    }
  }
  type BlocoDoManifesto = { key: string; content?: unknown; plannedVideo?: string }
  const blocos: BlocoDoManifesto[] = []
  const secoes: ReturnType<typeof secao>[] = []
  const exemplos: Record<string, { entryExampleId: string; solutionExampleId: string }> = {}
  const chaves = (lista: BlocoDoManifesto[]) => {
    blocos.push(...lista)
    return lista.map(({ key }) => key)
  }

  if (aula === 1) {
    secoes.push(
      secao({
        key: 'conheca-o-jogo',
        title: clipes[0]!.titulo,
        intent: 'explanation',
        objective: `Conhecer o jogo e a ideia da aula. ${curso.ideia}`,
        blockKeys: chaves([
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
        ]),
        completion: { blockIds: ['video-parte-1', 'jogo-pronto'] },
      }),
    )
    if (curso.desenho)
      secoes.push(
        secao({
          key: 'desenhar',
          title: curso.desenho.titulo,
          intent: 'delivery',
          objective: curso.desenho.objetivo,
          workspaceKey: 'desenho',
          blockKeys: chaves([
            video(2),
            dialogo('ponte-parte-2', curso.desenho.ponte),
            {
              key: 'desenho',
              content: {
                kind: 'pinta',
                purpose: 'submission',
                initialAsset: {
                  id: 'meu-heroi-desenho',
                  kind: 'vector-sprite',
                  name: HEROI,
                  createdAt: 0,
                  updatedAt: 0,
                  frameWidth: 64,
                  frameHeight: 64,
                  animations: [{ id: 'parado', name: 'parado', fps: 8, loop: true, frames: [[]] }],
                },
                allowTools: ['select', 'ellipse', 'rect', 'brush', 'fill', 'eraser', 'fit'],
                artSlot: { name: 'heroi-da-crianca', replaces: HEROI },
              },
            },
          ]),
          completion: { blockIds: ['video-parte-2', 'desenho'], submissionUpToDate: true },
        }),
      )
  }

  curso.passos.slice(de, ate).forEach((passo, j) => {
    const i = de + j
    const parte = parteDoPasso(curso, i)
    const ultima = i === curso.passos.length - 1
    const chave = chaveDoPasso(curso, i)
    const lista = [
      video(parte),
      dialogo(`ponte-parte-${parte}`, ponteDoPasso(curso, i)),
      // O Estúdio é um só na aula: entra na última parte e fica aberto em todas (`workspaceKey`).
      ...(i === ate - 1
        ? [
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
                ...(curso.desenho
                  ? { artSlots: [{ name: 'heroi-da-crianca', mode: 'replace' }] }
                  : {}),
                projectExamples: {
                  version: 1,
                  examples: Object.fromEntries(
                    etapas.slice(de, ate + 1).map((etapa, n) => [exemploId(curso, de + n), etapa]),
                  ),
                  sections: exemplos,
                },
              },
            },
          ]
        : []),
    ]
    exemplos[chave] = {
      entryExampleId: exemploId(curso, i),
      solutionExampleId: exemploId(curso, i + 1),
    }
    secoes.push(
      secao({
        key: chave,
        title: passo.titulo,
        // A aula do desenho termina testando no Estúdio o personagem já entregue no Pinta.
        // O jogo continua na aula seguinte, onde a criança faz a entrega final do projeto.
        intent: ultima
          ? 'delivery'
          : curso.desenho && aula === 1 && i === ate - 1
            ? 'closing'
            : 'application',
        objective: passo.objetivo,
        blockKeys: chaves(lista),
        workspaceKey: 'projeto',
        completion: {
          blockIds: ultima ? [`video-parte-${parte}`, 'projeto'] : [`video-parte-${parte}`],
          // O id é único na aula: a parte que confere de novo leva o número dela.
          projectChecks: passo.objetivos.map((objetivo) => ({
            ...objetivo,
            id: curso.passos.slice(0, i).some((antes) => antes.objetivos.includes(objetivo))
              ? `${objetivo.id}-parte-${parte}`
              : objetivo.id,
          })),
          ...(ultima ? { submissionUpToDate: true } : {}),
        },
      }),
    )
    if (passo.quiz)
      secoes.push(
        secao({
          key: 'antes-de-rodar',
          title: passo.quiz.titulo,
          intent: 'explanation',
          objective: 'Prever o que o programa faz e comparar com o que acontece.',
          blockKeys: chaves([
            dialogo('ponte-previsao', passo.quiz.fala),
            { key: 'previsao', content: quizIlustrado(passo.quiz) },
          ]),
          completion: { blockIds: ['previsao'] },
        }),
      )
  })

  const manifest = {
    version: 5,
    courseSlug: curso.slug,
    lessonSlug: `aula-${aula}`,
    title: daAula.titulo,
    blocks: blocos,
    sections: secoes,
  }
  return { manifest, etapas, inicio, pronto, jogo, paleta }
}

// ── os textos do curso ───────────────────────────────────────────────────────────────────────
const competenciasDoCurso = (curso: CursoExplorador) =>
  curso.competencias.map((c) => SOCIOEMOTIONAL_SKILL_DEFINITIONS[c].label).join(', ')

/** As partes da aula em palavras, na ordem em que a criança as encontra. */
export function partesDaAula(curso: CursoExplorador, aula: number) {
  const { de, ate } = aulasDoCurso(curso)[aula - 1]!
  const clipes = clipesDoCurso(curso.slug)
  return [
    ...(aula === 1
      ? [
          {
            titulo: clipes[0]!.titulo,
            video: clipes[0]!.id,
            faz: curso.jogoPronto.instrucoes,
            tem: 'vídeo, recado do Zappy e o jogo para experimentar',
          },
          ...(curso.desenho
            ? [
                {
                  titulo: curso.desenho.titulo,
                  video: clipes[1]!.id,
                  faz: curso.desenho.objetivo,
                  tem: 'vídeo, recado do Zappy e o Pinta',
                },
              ]
            : []),
        ]
      : []),
    ...curso.passos.slice(de, ate).flatMap((passo, j) => {
      const i = de + j
      return [
        {
          titulo: passo.titulo,
          video: clipes[parteDoPasso(curso, i) - 1]!.id,
          faz: passo.objetivo,
          tem: `vídeo, recado do Zappy e o Estúdio${i === curso.passos.length - 1 ? ', com o envio' : ''}`,
        },
        ...(passo.quiz
          ? [
              {
                titulo: passo.quiz.titulo,
                video: null,
                faz: `Prever: ${passo.quiz.pergunta}`,
                tem: 'quiz ilustrado',
              },
            ]
          : []),
      ]
    }),
  ]
}

const extraDoCurso = (curso: CursoExplorador) =>
  curso.passos.flatMap((p) => p.objetivos.filter((o) => o.optional)).map((o) => o.label)

export function modulosDoCurso(curso: CursoExplorador): string {
  return `# ${curso.titulo}

**Título do curso:** ${curso.titulo}

**Descrição curta:** ${curso.descricaoCurta}

**Descrição longa:** ${curso.descricaoLonga}

## Módulo 1 · ${curso.titulo}

**Resumo:** ${curso.oQueFaz}. Blocos novos: ${curso.blocosNovos}.

${aulasDoCurso(curso)
  .map(
    ({ numero, titulo }) => `### Aula ${numero}. ${titulo}

${partesDaAula(curso, numero)
  .map((parte, i) => `${i + 1}. ${parte.titulo} (${parte.tem}).`)
  .join('\n')}
`,
  )
  .join('\n')}
## Notas de produção

- Trilha Criação de Jogos · Explorador, item ${curso.item}. Referência: ${curso.referencia}. Como observar: ${curso.comoObservar}.
- Para quem veio da Faísca: ${curso.novidade}
- Desafio extra, sem obrigação: ${extraDoCurso(curso).join(' ')}
- Faixa e marcações (painel do curso no Admin, ou \`bun scripts/cursos/trilha-por-faixa.ts marcar --ator <seu id>\`): faixa Explorador, área Criação de Jogos, BNCC ${curso.bncc.join(', ')}, competências: ${competenciasDoCurso(curso)}.
- Extensão inicial: Cena Viva, palco ${curso.palco.toUpperCase()}, no editor da faixa Explorador.
- Gerado por \`docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts\`; não editar os arquivos gerados à mão.
`
}

export const divisaoDoCurso = (curso: CursoExplorador) =>
  aulasDoCurso(curso)
    .map(
      ({ numero, titulo, primeira, ultima }) =>
        `Aula ${numero} · ${titulo} (${primeira === ultima ? `vídeo ${primeira}` : `vídeos ${primeira} ${ultima - primeira === 1 ? 'e' : 'a'} ${ultima}`}).`,
    )
    .join(' ')

export function readmeDoCurso(curso: CursoExplorador, paleta: string[]): string {
  const aulas = aulasDoCurso(curso)
  const clipes = clipesDoCurso(curso.slug)
  const quiz = curso.passos.find((p) => p.quiz)?.quiz
  return `# ${curso.titulo}

Trilha **Criação de Jogos · Explorador**, item ${curso.item} de ${CURSOS.length}. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | ${curso.oQueFaz} |
| A ideia | ${curso.ideia} |
| Blocos novos | ${curso.blocosNovos} |
| Novo para quem veio da Faísca | ${curso.novidade} |
| Desafio extra (opcional) | ${extraDoCurso(curso).join(' ')} |
| Referência | ${curso.referencia} |
| Como observar | ${curso.comoObservar} |
| Longe da tela | ${curso.foraDaTela} |
| BNCC (marcações do curso) | ${curso.bncc.join(', ')} |
| Competências socioemocionais | ${competenciasDoCurso(curso)} |
| Palco | ${curso.palco.toUpperCase()} |

${aulas
  .map(
    ({ numero, titulo }) => `## Aula ${numero} · ${titulo}

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
${partesDaAula(curso, numero)
  .map(
    (parte, i) =>
      `| ${i + 1}. ${parte.titulo} | ${parte.video ? `\`${parte.video}\`` : 'quiz ilustrado'} | ${parte.faz} |`,
  )
  .join('\n')}
`,
  )
  .join('\n')}
A mesa começa vazia: só os personagens e o cenário vêm prontos.${aulas.length > 1 ? ' A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou.' : ''} Só a última parte pede o envio do jogo.${quiz ? ' No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.' : ''}

## O que está pronto

- \`modulos.md\`: o cadastro do curso e do módulo.
- ${aulas.map(({ numero }) => `\`aula-${numero}.manifesto.json\``).join(' e ')}: ${aulas.length > 1 ? 'as aulas' : 'a aula'}, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- \`blocos.json\`: os blocos que o curso libera (${paleta.join(', ')}).
- \`${curso.slug}-inicio.szproject.json\` e \`${curso.slug}.szproject.json\`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/${curso.slug}.md) e [storyboard](../producao-flat2d/${curso.slug}.storyboard.md) dos ${clipes.length} vídeos.

## Para publicar

- Produzir os ${clipes.length} vídeos em flat 2D e trocar no Admin (\`docs/operations/cursos-passo-a-passo.md\`).
- As marcações do curso e o lugar na trilha, em cada ambiente: \`bun scripts/cursos/trilha-por-faixa.ts\` com \`--trilha docs/aulas-interativas/${APP_DA_FAIXA}/trilha.json\` (passos \`marcar\` e \`trilha\`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.
`
}
