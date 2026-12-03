/**
 * Os objetivos dos blocos de Estúdio de "O Jogo do Meu Jeito" (o Verificar projeto de cada parte).
 *
 * As partes de cada aula são cumulativas: a parte seguinte confere o que a anterior já pediu, e o
 * envio de cada aula (`kind: 'delivery'`) soma as regressões do jogo que roda. Os nomes são os do
 * projeto pronto (`folhaNave`, `folhaPedra`, `pedra`), que a aula ensina a escrever.
 *
 * O que o executor real consegue ler (medido com `meu-jeito-objetivos-navegador.ts --sonda`): só
 * as variáveis do topo da partida e as propriedades delas, até quatro nomes, sem índices
 * (`nave.anim.sheet.assetName`, `folhaPedra.frameW`). Por isso:
 * - a imagem da nave é lida em `nave.imageName` só ANTES de animar (o `setAnimation` apaga o nome
 *   da imagem do sprite); depois, em `nave.anim.sheet.assetName`;
 * - a pedra (`const pedra` mora dentro do relógio) e os itens do grupo (`asteroides.items.0` não é
 *   um caminho válido) NÃO são legíveis: a imagem, a animação e a caixa de 100% da pedra são
 *   conferidas pelos blocos; o jogo confere a folha (`folhaPedra.*`), a pedra criada pelo relógio
 *   e a abertura sem pedras;
 * - a imagem da folha é legível (`folhaNave.image.img.naturalWidth`, quatro nomes): a largura
 *   prova que o desenho chegou com pelo menos dois quadros lado a lado (o Pinta põe os quadros de
 *   uma animação numa linha), o que nenhum bloco consegue conferir.
 */
import type {
  ExecutionStep,
  SectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import type {
  ProjectBlockPattern as Pattern,
  SectionProjectCheck,
  SectionStructureRule,
} from '../../../packages/core/src/learning/section-progression'
import { comportamento, esperar, relogio, soNaPartida, valor } from './construtor-poderes-criterios'
import { VAGA_NAVE, VAGA_PEDRA } from './meu-jeito-arte'
import { JEITO_GABARITO, JEITO_REGRAS, type JeitoEtapa } from './meu-jeito-projeto'

/** As partes com bloco de Estúdio, por aula, e a etapa do gabarito de cada uma. */
export const JEITO_SECOES = {
  1: { cenario: 'cenario', titulo: 'titulo' },
  6: { 'trocar-nave': 'nave-imagem', 'folha-nave': 'folha-nave', 'animar-nave': 'nave-animada' },
  7: {
    'folha-pedra': 'folha-pedra',
    'trocar-pedra': 'pedra-imagem',
    'animar-pedra': 'pedra-animada',
    'caixa-pedra': 'caixa-pedra',
  },
  8: { descricao: 'descricao', 'teste-completo': 'final' },
} as const satisfies Record<number, Record<string, JeitoEtapa>>
export type JeitoAula = keyof typeof JEITO_SECOES
export type JeitoSecao<A extends JeitoAula = JeitoAula> = keyof (typeof JEITO_SECOES)[A] & string

/** O envio de cada aula (a última parte de Estúdio). */
export const JEITO_ENVIOS = {
  1: 'titulo',
  6: 'animar-nave',
  7: 'caixa-pedra',
  8: 'teste-completo',
} as const satisfies { [A in JeitoAula]: JeitoSecao<A> }

const p = (
  blockType: string,
  fields?: Record<string, string | number | boolean>,
  extra: Partial<Pattern> = {},
): Pattern => ({ blockType, ...(fields ? { fields } : {}), ...extra })
const check = (
  id: string,
  label: string,
  rule: SectionStructureRule | SectionExecutionRule,
  hint: string,
): SectionProjectCheck => ({ id, label, rule, hint })
const texto = (fieldText: NonNullable<Pattern['fieldText']>[string]) =>
  p('sz_val_text', undefined, { fieldText: { TEXT: fieldText } })
const naCena = (cena: string, corpo: Pattern[]) =>
  p('sz_js_if_else', undefined, {
    inputBlocks: { COND: p('sz_g2d_scene_is', { SCENE: cena }) },
    inputBlocksAll: { THEN: corpo },
  })
const comecar: ExecutionStep[] = [{ action: 'press', key: 'Enter', holdMs: 40 }, esperar(50)]
const DICA_JOGO =
  'Clique no jogo e repita o teste da aula. Confira os blocos e em qual momento cada ação acontece.'

// ---------------------------------------------------------------------------------------------
// Padrões de blocos
// ---------------------------------------------------------------------------------------------
const { nave, pedra, quadros } = JEITO_REGRAS

const naveCriada = (imagem?: string) =>
  p(
    'sz_g2d_create_image_sprite',
    { NAME: 'nave', ...(imagem ? { IMAGE: imagem } : {}) },
    {
      inputs: { W: nave.w, H: nave.h },
    },
  )
const caixaDaNave = p(
  'sz_g2d_set_hitbox_scale',
  { SPRITE: 'nave' },
  { inputs: { PERCENT: nave.caixa } },
)
const folhaDaNave = (extra: Partial<Pattern> = {}) =>
  p(
    'sz_g2d_load_spritesheet',
    { NAME: 'folhaNave', IMAGE: VAGA_NAVE },
    { inputs: { FW: nave.folha, FH: nave.folha }, ...extra },
  )
/**
 * Do quadro 0 até o 1 OU MAIS: quem desenhou mais quadros e escolheu a animação do desenho (o
 * campo preenche os quadros sozinho) também passa. O número é um `sz_val_number` no TO.
 */
const ateOQuadro = {
  TO: p('sz_val_number', undefined, { fieldRanges: { NUM: { min: quadros.ate } } }),
}
const animaNave = p(
  'sz_g2d_animate_sprite',
  { SPRITE: 'nave', SHEET: 'folhaNave' },
  { inputs: { FROM: quadros.de }, inputBlocks: ateOQuadro },
)
const folhaDaPedra = p(
  'sz_g2d_load_spritesheet',
  { NAME: 'folhaPedra', IMAGE: VAGA_PEDRA },
  { inputs: { FW: pedra.folha, FH: pedra.folha } },
)
const pedraNasce = (extra: Partial<Pattern> = {}) =>
  p(
    'sz_g2d_spawn_image_in_group',
    { GROUP: 'asteroides', NAME: 'pedra', IMAGE: VAGA_PEDRA },
    { inputs: { W: pedra.w, H: pedra.h }, ...extra },
  )
const animaPedra = p(
  'sz_g2d_animate_sprite',
  { SPRITE: 'pedra', SHEET: 'folhaPedra' },
  { inputs: { FROM: quadros.de }, inputBlocks: ateOQuadro },
)
const caixaDaPedra = p(
  'sz_g2d_set_hitbox_scale',
  { SPRITE: 'pedra' },
  { inputs: { PERCENT: pedra.caixa } },
)
/** O relógio de 1,5 s com a guarda da partida e, no então, os blocos pedidos. */
const noRelogio = (corpo: Pattern[]): SectionStructureRule => ({
  ...(relogio('2d', 1.5, [soNaPartida('2d', corpo)]) as Extract<
    SectionStructureRule,
    { type: 'usesBlock' }
  >),
  area: 'loops',
})

// ---------------------------------------------------------------------------------------------
// Objetivos de blocos
// ---------------------------------------------------------------------------------------------
const cenarioNovo = check(
  'cenario-novo',
  'Troque o cenário do jogo por um dos outros três.',
  {
    type: 'usesBlock',
    ...p('sz_g2d_set_backdrop', undefined, {
      fieldOptions: { IMAGE: [...JEITO_GABARITO.cenariosPermitidos] },
    }),
    area: 'start',
  },
  'Em Ao iniciar, no bloco Pôr o cenário, escolha outro cenário: órbita, nebulosa ou estação.',
)
const tituloNovo = check(
  'titulo-novo',
  'Escreva o título do seu jogo na tela de início.',
  {
    type: 'usesBlock',
    ...p('sz_g2d_update_each_frame', undefined, {
      inputBlocks: {
        BODY: naCena('inicio', [
          p('sz_g2d_draw_label', undefined, {
            inputs: { X: 400, Y: 182 },
            inputBlocks: { TEXT: texto({ nonBlank: true }) },
          }),
        ]),
      },
    }),
    area: 'loops',
  },
  'Em Se cena inicio, troque o texto do primeiro Escrever (o maior, em y 182). Ele não pode ficar vazio.',
)
const tituloTrocado = check(
  'titulo-trocado',
  'Tire o título antigo, NAVE CONTRA ASTEROIDES.',
  {
    type: 'usesBlock',
    ...p('sz_val_text', { TEXT: JEITO_GABARITO.tituloOriginal }),
    count: 0,
  },
  'O título agora é seu: apague NAVE CONTRA ASTEROIDES e escreva o nome que você escolheu.',
)
const naveComMinhaNave = check(
  'nave-com-meu-desenho',
  'Crie a nave com a imagem minha-nave, do mesmo tamanho: 56 por 64.',
  { type: 'usesBlock', ...naveCriada(VAGA_NAVE), area: 'start' },
  'No Criar sprite nave, clique na imagem e escolha minha-nave. Largura 56 e altura 64 continuam.',
)
const caixaDaNaveFica = check(
  'caixa-da-nave',
  'Conserve a área de colisão de 75% da nave.',
  { type: 'usesBlock', ...caixaDaNave, area: 'start' },
  'O bloco Usar área de colisão de 75% da nave continua em Ao iniciar, logo depois de criar a nave.',
)
const folhaNave = check(
  'folha-nave',
  'Carregue a folha folhaNave da imagem minha-nave, com quadros de 32 por 32.',
  { type: 'usesBlock', ...folhaDaNave(), area: 'start' },
  'Em Ao iniciar, use Carregar folha de quadros: nome folhaNave, imagem minha-nave, 32 e 32 (o tamanho de um quadro do seu desenho).',
)
const animarNave = check(
  'animar-nave',
  'Depois de carregar a folha, anime a nave com folhaNave, do quadro 0 ao 1 (ou mais).',
  {
    type: 'usesBlock',
    ...folhaDaNave({ beforePattern: animaNave }),
    area: 'start',
  },
  'Embaixo da folha, use Animar sprite nave com a folha folhaNave. Escolha a animação do seu desenho, ou escreva do quadro 0 ao 1.',
)
const folhaPedra = check(
  'folha-pedra',
  'Carregue a folha folhaPedra da imagem minha-pedra, com quadros de 64 por 64.',
  { type: 'usesBlock', ...folhaDaPedra, area: 'start' },
  'Em Ao iniciar, use Carregar folha de quadros: nome folhaPedra, imagem minha-pedra, 64 e 64.',
)
const trocarPedra = check(
  'pedra-com-meu-desenho',
  'No relógio de 1,5 segundo, crie cada pedra com o nome pedra e a imagem minha-pedra, em 48 por 48.',
  noRelogio([pedraNasce()]),
  'Dentro de Se jogando, no relógio: escreva pedra no nome do sprite e escolha a imagem minha-pedra. Largura 48 e altura 48 continuam.',
)
const animarPedra = check(
  'animar-pedra',
  'Logo depois de criar a pedra, anime pedra com folhaPedra, do quadro 0 ao 1 (ou mais).',
  noRelogio([pedraNasce({ beforePattern: animaPedra })]),
  'Embaixo do bloco que cria a pedra, no mesmo Se jogando, use Animar sprite pedra com a folha folhaPedra. Escolha a animação do seu desenho, ou escreva do quadro 0 ao 1.',
)
const caixaPedra = check(
  'caixa-pedra',
  'Dê a cada pedra a área de colisão de 100%.',
  noRelogio([pedraNasce({ beforePattern: caixaDaPedra })]),
  'Embaixo da animação, no mesmo Se jogando, use Usar área de colisão de 100% da pedra.',
)
const descricaoDoJogo = check(
  'descricao-do-jogo',
  'Descreva o jogo para leitor de tela, falando da sua nave e das suas pedras.',
  {
    type: 'usesBlock',
    ...p('sz_g2d_set_stage_description', undefined, {
      fieldText: {
        DESCRIPTION: {
          nonBlank: true,
          containsAll: [
            ['nave', 'naves', 'foguete', 'foguetes'],
            [
              'pedra',
              'pedras',
              'asteroide',
              'asteroides',
              'rocha',
              'rochas',
              'meteoro',
              'meteoros',
            ],
          ],
        },
      },
    }),
    area: 'start',
  },
  'Em Descrever o jogo, conte como é o seu jogo: a nave que você desenhou e as pedras que caem.',
)
/**
 * A descrição antiga em pedaços de frases inteiras de até 120 letras (o teto de uma frase do
 * `containsAll`). Todos os grupos precisam aparecer para o padrão casar: só a descrição antiga
 * INTEIRA casa (com pontuação, acento e maiúsculas livres).
 */
function emPedacos(texto: string, limite = 120): string[][] {
  const pedacos: string[] = []
  for (const frase of texto.match(/[^.!?]+[.!?]*/g) ?? []) {
    const ultimo = pedacos.at(-1)
    if (ultimo !== undefined && `${ultimo} ${frase.trim()}`.length <= limite)
      pedacos[pedacos.length - 1] = `${ultimo} ${frase.trim()}`
    else pedacos.push(frase.trim())
  }
  if (pedacos.some((p) => p.length > limite)) throw new Error('Frase longa demais na descrição')
  return pedacos.map((p) => [p])
}
/**
 * Reprova só a descrição antiga inteira: quem reescreveu e ainda cita "nave contra asteroides"
 * passa; quem deixou o texto antigo (mesmo com uma frase a mais), não.
 */
const descricaoTrocada = check(
  'descricao-nova',
  'Troque a descrição antiga, da Nave Contra Asteroides, pela do seu jogo.',
  {
    type: 'usesBlock',
    ...p('sz_g2d_set_stage_description', undefined, {
      fieldText: {
        DESCRIPTION: { nonBlank: true, containsAll: emPedacos(JEITO_GABARITO.descricaoOriginal) },
      },
    }),
    count: 0,
  },
  'A descrição ainda é a antiga, igualzinha. Escreva no lugar dela como é o seu jogo, com o nome que você deu.',
)
const fraseNova = check(
  'frase-da-vitoria',
  'Escreva a sua frase de vitória.',
  {
    type: 'usesBlock',
    ...p('sz_g2d_update_each_frame', undefined, {
      inputBlocks: {
        BODY: naCena('vitoria', [
          p('sz_g2d_draw_label', undefined, {
            inputs: { X: 400, Y: 232 },
            inputBlocks: { TEXT: texto({ nonBlank: true }) },
          }),
        ]),
      },
    }),
    area: 'loops',
  },
  'Em Se cena vitoria, troque o texto do Escrever do meio (em y 232). Ele não pode ficar vazio.',
)
const fraseTrocada = check(
  'frase-trocada',
  'Tire a frase antiga, Boa viagem, comandante!',
  { type: 'usesBlock', ...p('sz_val_text', { TEXT: JEITO_GABARITO.fraseOriginal }), count: 0 },
  'A vitória agora fala do seu jogo: apague Boa viagem, comandante! e escreva a sua frase.',
)

// ---------------------------------------------------------------------------------------------
// Objetivos que rodam o jogo. `afterStep` conta os passos JÁ FEITOS (0 = antes do primeiro).
// ---------------------------------------------------------------------------------------------
const aberturaProtegida = comportamento(
  'abertura-protegida',
  'Antes de Enter, a nave fica parada e o Espaço não dispara.',
  DICA_JOGO,
  [
    { action: 'press', key: 'ArrowRight', holdMs: 240 },
    { action: 'press', key: 'Space', holdMs: 120 },
  ],
  valor('nave.x', 'equals', 372),
  [{ afterStep: 2, expect: valor('tiros.items.length', 'equals', 0) }],
)
const valoresIniciais = comportamento(
  'valores-iniciais',
  'O jogo abre com zero pontos, três vidas e meta 20.',
  DICA_JOGO,
  [esperar(50)],
  valor('pontos', 'equals', 0),
  [
    { afterStep: 0, expect: valor('nave.hp', 'equals', 3) },
    { afterStep: 0, expect: valor('meta', 'equals', 20) },
  ],
)
const voarDireita = comportamento(
  'voar-direita',
  'A nave chega à borda direita e fica dentro da tela.',
  DICA_JOGO,
  [...comecar, { action: 'press', key: 'ArrowRight', holdMs: 3500 }],
  valor('nave.x', 'equals', 744),
)
const umTiroPorToque = comportamento(
  'um-tiro-por-toque',
  'Cada toque em Espaço, na partida, cria um laser.',
  DICA_JOGO,
  [...comecar, { action: 'press', key: 'Space', holdMs: 120 }],
  valor('tiros.items.length', 'equals', 1),
)
const pedraCriada = comportamento(
  'pedra-criada',
  'Durante a partida, o relógio cria uma pedra.',
  DICA_JOGO,
  [...comecar, esperar(1800)],
  valor('asteroides.items.length', 'equals', 1),
)
const aberturaSemPedras = comportamento(
  'abertura-sem-pedras',
  'Antes de Enter, nenhuma pedra nasce.',
  DICA_JOGO,
  [esperar(2200)],
  valor('asteroides.items.length', 'equals', 0),
)
const DICA_DOIS_QUADROS =
  'O desenho precisa dos dois quadros. Volte à Aula %s e confira se o seu desenho tem os dois.'
/** A nave mostra a imagem minha-nave (só antes de animar: a animação apaga o nome da imagem). */
const naveMostraMeuDesenho = comportamento(
  'nave-mostra-meu-desenho',
  'No jogo, a nave aparece com a imagem minha-nave.',
  DICA_JOGO,
  [esperar(50)],
  valor('nave.imageName', 'equals', VAGA_NAVE),
)
/** A nave anima com a folha de minha-nave, em quadros de 32, e a caixa de 75% continua. */
const naveAnimada = comportamento(
  'nave-animada',
  'No jogo, a nave anima com a folha do seu desenho e conserva a caixa de 75%.',
  DICA_JOGO,
  [esperar(50)],
  valor('nave.anim.sheet.assetName', 'equals', VAGA_NAVE),
  [
    { afterStep: 0, expect: valor('nave.anim.sheet.frameW', 'equals', nave.folha) },
    { afterStep: 0, expect: valor('nave._hitboxScale', 'equals', nave.caixa / 100) },
  ],
)
/**
 * A folha da nave tem pelo menos dois quadros: a imagem da vaga tem 64 de largura ou mais (um
 * quadro só daria 32). Lê a imagem que o jogo carregou, depois de ela chegar.
 */
const naveDoisQuadros = comportamento(
  'nave-dois-quadros',
  'O desenho da nave chega ao jogo com os dois quadros.',
  DICA_DOIS_QUADROS.replace('%s', '3'),
  [esperar(50)],
  valor('folhaNave.image.img.naturalWidth', 'atLeast', nave.folha * 2),
)
/** A folha da pedra tem pelo menos dois quadros: 128 de largura ou mais (um quadro só daria 64). */
const pedraDoisQuadros = comportamento(
  'pedra-dois-quadros',
  'O desenho da pedra chega ao jogo com os dois quadros.',
  DICA_DOIS_QUADROS.replace('%s', '5'),
  [esperar(50)],
  valor('folhaPedra.image.img.naturalWidth', 'atLeast', pedra.folha * 2),
)
/** A folha da pedra existe no jogo, com a imagem minha-pedra e quadros de 64. */
const folhaDaPedraNoJogo = comportamento(
  'folha-da-pedra-no-jogo',
  'No jogo, a folha folhaPedra usa minha-pedra com quadros de 64.',
  DICA_JOGO,
  [esperar(50)],
  valor('folhaPedra.assetName', 'equals', VAGA_PEDRA),
  [{ afterStep: 0, expect: valor('folhaPedra.frameW', 'equals', pedra.folha) }],
)

// ---------------------------------------------------------------------------------------------
// As listas por parte
// ---------------------------------------------------------------------------------------------
const LISTAS: { [A in JeitoAula]: Record<JeitoSecao<A>, SectionProjectCheck[]> } = {
  1: {
    cenario: [cenarioNovo, valoresIniciais, aberturaProtegida],
    titulo: [
      cenarioNovo,
      tituloNovo,
      tituloTrocado,
      valoresIniciais,
      aberturaProtegida,
      umTiroPorToque,
      pedraCriada,
    ],
  },
  6: {
    'trocar-nave': [naveComMinhaNave, caixaDaNaveFica, naveMostraMeuDesenho, voarDireita],
    // sem `nave-mostra-meu-desenho`: quem já animou a nave perde o nome da imagem e reprovaria
    'folha-nave': [naveComMinhaNave, caixaDaNaveFica, folhaNave, naveDoisQuadros, voarDireita],
    'animar-nave': [
      naveComMinhaNave,
      caixaDaNaveFica,
      folhaNave,
      animarNave,
      naveAnimada,
      naveDoisQuadros,
      aberturaProtegida,
      voarDireita,
      umTiroPorToque,
      pedraCriada,
    ],
  },
  7: {
    'folha-pedra': [folhaPedra, folhaDaPedraNoJogo, pedraDoisQuadros, naveAnimada],
    'trocar-pedra': [
      folhaPedra,
      trocarPedra,
      folhaDaPedraNoJogo,
      pedraDoisQuadros,
      pedraCriada,
      aberturaSemPedras,
    ],
    'animar-pedra': [
      folhaPedra,
      trocarPedra,
      animarPedra,
      folhaDaPedraNoJogo,
      pedraDoisQuadros,
      pedraCriada,
      aberturaSemPedras,
    ],
    'caixa-pedra': [
      folhaPedra,
      trocarPedra,
      animarPedra,
      caixaPedra,
      animarNave,
      caixaDaNaveFica,
      folhaDaPedraNoJogo,
      pedraDoisQuadros,
      pedraCriada,
      aberturaSemPedras,
      naveAnimada,
      voarDireita,
      umTiroPorToque,
    ],
  },
  8: {
    descricao: [descricaoDoJogo, descricaoTrocada],
    'teste-completo': [
      descricaoDoJogo,
      descricaoTrocada,
      fraseNova,
      fraseTrocada,
      naveComMinhaNave,
      animarNave,
      caixaDaNaveFica,
      folhaPedra,
      caixaPedra,
      animarPedra,
      // oito objetivos de jogo (o teto do executor): os dois quadros ficam com as Aulas 6 e 7
      aberturaProtegida,
      valoresIniciais,
      voarDireita,
      umTiroPorToque,
      pedraCriada,
      naveAnimada,
      folhaDaPedraNoJogo,
      aberturaSemPedras,
    ],
  },
}

/** Os objetivos de uma parte de Estúdio (cópias: quem gera pode mexer à vontade). */
export function jeitoChecks<A extends JeitoAula>(
  aula: A,
  secao: JeitoSecao<A>,
): SectionProjectCheck[] {
  const lista = (LISTAS[aula] as Record<string, SectionProjectCheck[]>)[secao]
  if (!lista) throw new Error(`Parte sem objetivos em O Jogo do Meu Jeito: aula ${aula}, ${secao}`)
  return structuredClone(lista)
}

/** A etapa do gabarito de uma parte. */
export function etapaDaSecao<A extends JeitoAula>(aula: A, secao: JeitoSecao<A>): JeitoEtapa {
  const etapa = (JEITO_SECOES[aula] as Record<string, JeitoEtapa>)[secao]
  if (!etapa) throw new Error(`Parte desconhecida em O Jogo do Meu Jeito: aula ${aula}, ${secao}`)
  return etapa
}

/** Todas as partes de Estúdio, na ordem do curso: `[aula, secao, etapa do gabarito]`. */
export function todasAsSecoesJeito(): [JeitoAula, string, JeitoEtapa][] {
  return (Object.keys(JEITO_SECOES).map(Number) as JeitoAula[]).flatMap((aula) =>
    Object.entries(JEITO_SECOES[aula]).map(
      ([secao, etapa]) => [aula, secao, etapa] as [JeitoAula, string, JeitoEtapa],
    ),
  )
}

/**
 * Os blocos que os projetos do curso usam além dos da Nave final (`nave-2d-completo`): o que a
 * paleta das partes de Estúdio (`allowBlocks`) precisa somar à paleta do jogo pronto.
 */
export const JEITO_BLOCOS_ALEM_DA_NAVE = [
  'sz_g2d_load_spritesheet',
  'sz_g2d_animate_sprite',
  // o sorteio do x das pedras na Nave dos Poderes (o `nave-2d-completo` usa o sorteio genérico)
  'sz_g2d_random_between',
] as const
