/**
 * As mutações dos gabaritos de "O Jogo do Meu Jeito": o que cada uma muda no código do jogo e os
 * objetivos que ela precisa derrubar, separados em objetivos de JOGO (conferidos no executor de
 * verdade por `meu-jeito-objetivos-navegador.ts`) e de BLOCOS (conferidos no teste,
 * `meu-jeito-projeto.test.ts`, refazendo os blocos a partir do código mudado).
 *
 * As mutações mexem no `script.js` GERADO do gabarito (o que o Estúdio roda), por isso casam com
 * expressões regulares e reprovam quando não acham o trecho. `arte` troca o desenho que a vaga pôs
 * no jogo (o desenho enviado com um quadro só).
 */
import type { ProjectAsset } from '../../../packages/studio/src/core/project'
import { arteDeUmQuadro } from './meu-jeito-arte'
import type { JeitoAula } from './meu-jeito-criterios'
import { JEITO_GABARITO } from './meu-jeito-projeto'

export type MutacaoJeito = {
  aplicar: (js: string) => string
  /** Troca as imagens do projeto (sem o campo, ficam as do gabarito). */
  arte?: (assets: ProjectAsset[]) => ProjectAsset[]
  /** Os objetivos que rodam o jogo e devem reprovar. */
  jogo: string[]
  /** Os objetivos de blocos que devem reprovar. */
  blocos: string[]
}

const trocar =
  (de: RegExp, para: string) =>
  (js: string): string => {
    const novo = js.replace(de, para)
    if (novo === js) throw new Error(`Mutação não aplicada: ${de}`)
    return novo
  }
const tirar = (de: RegExp) => trocar(de, '')
const emSequencia =
  (...passos: ((js: string) => string)[]) =>
  (js: string) =>
    passos.reduce((s, passo) => passo(s), js)

const m = {
  cenarioOriginal: trocar(/setBackdrop\("cenario-nebulosa"\)/, 'setBackdrop("cenario-aurora")'),
  tituloOriginal: trocar(/"ROTA DO MEU JEITO"/, '"NAVE CONTRA ASTEROIDES"'),
  /** A nave volta à imagem de fábrica. */
  semTrocaNave: trocar(/(createSprite\(\{[^}]*image: )"minha-nave"/, '$1"nave-falcao-azul"'),
  semCaixaNave: tirar(/\n\s*SZGame2D\.setHitboxScale\(nave, 75\);/),
  semFolhaNave: tirar(/\n\s*const folhaNave = SZGame2D\.loadSpriteSheet\([^)]*\);/),
  quadroErradoNave: trocar(
    /loadSpriteSheet\("minha-nave", 32, 32\)/,
    'loadSpriteSheet("minha-nave", 64, 64)',
  ),
  semAnimarNave: tirar(/\n\s*SZGame2D\.setAnimation\(nave, folhaNave, [^)]*\);/),
  semFolhaPedra: tirar(/\n\s*const folhaPedra = SZGame2D\.loadSpriteSheet\([^)]*\);/),
  quadroErradoPedra: trocar(
    /loadSpriteSheet\("minha-pedra", 64, 64\)/,
    'loadSpriteSheet("minha-pedra", 32, 32)',
  ),
  semTrocaPedra: trocar(
    /(spawn\(asteroides, \{[^}]*image: )"minha-pedra"/,
    '$1"asteroide-rocha-lunar"',
  ),
  semNomePedra: trocar(/const pedra = (SZGame2D\.spawn\(asteroides)/, '$1'),
  semAnimarPedra: tirar(/\n\s*SZGame2D\.setAnimation\(pedra, folhaPedra, [^)]*\);/),
  semCaixaPedra: tirar(/\n\s*SZGame2D\.setHitboxScale\(pedra, 100\);/),
  caixaPedra75: trocar(/setHitboxScale\(pedra, 100\)/, 'setHitboxScale(pedra, 75)'),
  /** O relógio das pedras sem a guarda da partida: elas nascem na tela de início. */
  semGuardaRelogio: trocar(
    /(everySeconds\("cada", 1\.5\)\) \{\n\s*)if \(SZGame2D\.sceneIs\("jogando"\)\)/,
    '$1if (true)',
  ),
  /** O Espaço sem a guarda da partida: dispara na tela de início. */
  semGuardaEspaco: trocar(
    /(onKey\("Space", \(\) => \{\n\s*)if \(SZGame2D\.sceneIs\("jogando"\)\)/,
    '$1if (true)',
  ),
  fraseOriginal: trocar(/"Voei com a minha nave do meu jeito!"/, '"Boa viagem, comandante!"'),
  /** A descrição antiga, inteira. */
  descricaoOriginal: trocar(
    /setStageDescription\("Rota do Meu Jeito\.[^"]*"\)/,
    `setStageDescription(${JSON.stringify(JEITO_GABARITO.descricaoOriginal)})`,
  ),
  /** Reescrita, mas ainda com o nome antigo do jogo no meio: vale. */
  descricaoCitaONome: trocar(
    /setStageDescription\("Rota do Meu Jeito\./,
    'setStageDescription("Rota do Meu Jeito, a minha nave contra asteroides.',
  ),
  /** A descrição antiga com uma frase a mais no fim: ainda é a antiga, inteira. */
  descricaoOriginalMaisUmaFrase: trocar(
    /setStageDescription\("Rota do Meu Jeito\.[^"]*"\)/,
    `setStageDescription(${JSON.stringify(`${JEITO_GABARITO.descricaoOriginal} Eu desenhei a nave.`)})`,
  ),
  /** Animar até o quadro 2 (quem desenhou três quadros e escolheu a animação): vale. */
  naveAteQuadro2: trocar(
    /setAnimation\(nave, folhaNave, 0, 1,/,
    'setAnimation(nave, folhaNave, 0, 2,',
  ),
  naveAteQuadro0: trocar(
    /setAnimation\(nave, folhaNave, 0, 1,/,
    'setAnimation(nave, folhaNave, 0, 0,',
  ),
  pedraAteQuadro3: trocar(
    /setAnimation\(pedra, folhaPedra, 0, 1,/,
    'setAnimation(pedra, folhaPedra, 0, 3,',
  ),
  pedraAteQuadro0: trocar(
    /setAnimation\(pedra, folhaPedra, 0, 1,/,
    'setAnimation(pedra, folhaPedra, 0, 0,',
  ),
}

/** O desenho enviado com um quadro só, no lugar do de dois. */
const umQuadro =
  (desenho: 'nave' | 'pedra') =>
  (assets: ProjectAsset[]): ProjectAsset[] => {
    const novo = arteDeUmQuadro(desenho)
    if (!assets.some((a) => a.name === novo.name)) throw new Error(`Sem a arte ${novo.name}`)
    return assets.map((a) => (a.name === novo.name ? novo : a))
  }
const naveDeUmQuadro: MutacaoJeito = {
  aplicar: (js) => js,
  arte: umQuadro('nave'),
  jogo: ['nave-dois-quadros'],
  blocos: [],
}
const pedraDeUmQuadro: MutacaoJeito = {
  aplicar: (js) => js,
  arte: umQuadro('pedra'),
  jogo: ['pedra-dois-quadros'],
  blocos: [],
}

const correto: MutacaoJeito = { aplicar: (js) => js, jogo: [], blocos: [] }

/** Por parte (`aula/secao`), os cenários: `correto` (o gabarito) e as mutações. */
export const JEITO_MUTACOES: Record<string, Record<string, MutacaoJeito>> = {
  '1/cenario': {
    correto,
    'cenario-original': { aplicar: m.cenarioOriginal, jogo: [], blocos: ['cenario-novo'] },
    'sem-guarda-espaco': { aplicar: m.semGuardaEspaco, jogo: ['abertura-protegida'], blocos: [] },
  },
  '1/titulo': {
    correto,
    'titulo-original': { aplicar: m.tituloOriginal, jogo: [], blocos: ['titulo-trocado'] },
    'sem-guarda-espaco': { aplicar: m.semGuardaEspaco, jogo: ['abertura-protegida'], blocos: [] },
  },
  '6/trocar-nave': {
    correto,
    'sem-troca': {
      aplicar: m.semTrocaNave,
      jogo: ['nave-mostra-meu-desenho'],
      blocos: ['nave-com-meu-desenho'],
    },
    'sem-caixa-75': { aplicar: m.semCaixaNave, jogo: [], blocos: ['caixa-da-nave'] },
  },
  '6/folha-nave': {
    correto,
    'sem-folha': { aplicar: m.semFolhaNave, jogo: ['nave-dois-quadros'], blocos: ['folha-nave'] },
    'quadro-errado': { aplicar: m.quadroErradoNave, jogo: [], blocos: ['folha-nave'] },
    'um-quadro': naveDeUmQuadro,
    // quem já animou a nave nesta parte não reprova (a animação apaga o nome da imagem)
    'ja-animada': {
      aplicar: trocar(
        /(const folhaNave = SZGame2D\.loadSpriteSheet\([^)]*\);)/,
        '$1\nSZGame2D.setAnimation(nave, folhaNave, 0, 1, 8);',
      ),
      jogo: [],
      blocos: [],
    },
  },
  '6/animar-nave': {
    correto,
    'sem-troca': { aplicar: m.semTrocaNave, jogo: [], blocos: ['nave-com-meu-desenho'] },
    'sem-folha': {
      aplicar: emSequencia(m.semFolhaNave, m.semAnimarNave),
      jogo: ['nave-animada', 'nave-dois-quadros'],
      blocos: ['folha-nave', 'animar-nave'],
    },
    'quadro-errado': {
      aplicar: m.quadroErradoNave,
      jogo: ['nave-animada'],
      blocos: ['folha-nave', 'animar-nave'],
    },
    'sem-animar': { aplicar: m.semAnimarNave, jogo: ['nave-animada'], blocos: ['animar-nave'] },
    'sem-caixa-75': { aplicar: m.semCaixaNave, jogo: ['nave-animada'], blocos: ['caixa-da-nave'] },
    'sem-guarda-espaco': { aplicar: m.semGuardaEspaco, jogo: ['abertura-protegida'], blocos: [] },
    'um-quadro': naveDeUmQuadro,
    'ate-o-quadro-2': { aplicar: m.naveAteQuadro2, jogo: [], blocos: [] },
    'ate-o-quadro-0': { aplicar: m.naveAteQuadro0, jogo: [], blocos: ['animar-nave'] },
  },
  '7/folha-pedra': {
    correto,
    'sem-folha': {
      aplicar: m.semFolhaPedra,
      jogo: ['folha-da-pedra-no-jogo', 'pedra-dois-quadros'],
      blocos: ['folha-pedra'],
    },
    'quadro-errado': {
      aplicar: m.quadroErradoPedra,
      jogo: ['folha-da-pedra-no-jogo'],
      blocos: ['folha-pedra'],
    },
    'um-quadro': pedraDeUmQuadro,
  },
  '7/trocar-pedra': {
    correto,
    'sem-troca': { aplicar: m.semTrocaPedra, jogo: [], blocos: ['pedra-com-meu-desenho'] },
    'sem-nome': { aplicar: m.semNomePedra, jogo: [], blocos: ['pedra-com-meu-desenho'] },
    'sem-guarda': {
      aplicar: m.semGuardaRelogio,
      jogo: ['abertura-sem-pedras'],
      blocos: ['pedra-com-meu-desenho'],
    },
  },
  '7/animar-pedra': {
    correto,
    'sem-animar': { aplicar: m.semAnimarPedra, jogo: [], blocos: ['animar-pedra'] },
    'ate-o-quadro-3': { aplicar: m.pedraAteQuadro3, jogo: [], blocos: [] },
    'ate-o-quadro-0': { aplicar: m.pedraAteQuadro0, jogo: [], blocos: ['animar-pedra'] },
    'sem-guarda': {
      aplicar: m.semGuardaRelogio,
      jogo: ['abertura-sem-pedras'],
      blocos: ['pedra-com-meu-desenho', 'animar-pedra'],
    },
  },
  '7/caixa-pedra': {
    correto,
    'sem-troca': {
      aplicar: m.semTrocaPedra,
      jogo: [],
      blocos: ['pedra-com-meu-desenho', 'animar-pedra', 'caixa-pedra'],
    },
    'sem-folha': {
      aplicar: emSequencia(m.semFolhaPedra, m.semAnimarPedra),
      jogo: ['folha-da-pedra-no-jogo', 'pedra-dois-quadros'],
      blocos: ['folha-pedra', 'animar-pedra'],
    },
    'quadro-errado': {
      aplicar: m.quadroErradoPedra,
      jogo: ['folha-da-pedra-no-jogo'],
      blocos: ['folha-pedra'],
    },
    'um-quadro': pedraDeUmQuadro,
    'sem-animar': { aplicar: m.semAnimarPedra, jogo: [], blocos: ['animar-pedra'] },
    'sem-caixa-100': { aplicar: m.semCaixaPedra, jogo: [], blocos: ['caixa-pedra'] },
    'caixa-75': { aplicar: m.caixaPedra75, jogo: [], blocos: ['caixa-pedra'] },
    'sem-guarda': {
      aplicar: m.semGuardaRelogio,
      jogo: ['abertura-sem-pedras'],
      blocos: ['pedra-com-meu-desenho', 'animar-pedra', 'caixa-pedra'],
    },
    'sem-animar-nave': {
      aplicar: m.semAnimarNave,
      jogo: ['nave-animada'],
      blocos: ['animar-nave'],
    },
  },
  '8/descricao': {
    correto,
    'descricao-original': {
      aplicar: m.descricaoOriginal,
      jogo: [],
      // a descrição antiga também fala de nave e de asteroides: quem reprova é a troca
      blocos: ['descricao-nova'],
    },
    'original-mais-uma-frase': {
      aplicar: m.descricaoOriginalMaisUmaFrase,
      jogo: [],
      blocos: ['descricao-nova'],
    },
    // reescrever e ainda citar o nome antigo vale: só a descrição antiga inteira reprova
    'cita-o-nome-antigo': { aplicar: m.descricaoCitaONome, jogo: [], blocos: [] },
  },
  '8/teste-completo': {
    correto,
    'frase-original': { aplicar: m.fraseOriginal, jogo: [], blocos: ['frase-trocada'] },
    'sem-caixa-100': { aplicar: m.semCaixaPedra, jogo: [], blocos: ['caixa-pedra'] },
    'sem-guarda': {
      aplicar: m.semGuardaRelogio,
      jogo: ['abertura-sem-pedras'],
      blocos: ['caixa-pedra', 'animar-pedra'],
    },
    'sem-guarda-espaco': { aplicar: m.semGuardaEspaco, jogo: ['abertura-protegida'], blocos: [] },
    'sem-animar-nave': {
      aplicar: m.semAnimarNave,
      jogo: ['nave-animada'],
      blocos: ['animar-nave'],
    },
    'sem-troca-nave': {
      aplicar: m.semTrocaNave,
      jogo: [],
      blocos: ['nave-com-meu-desenho'],
    },
    'sem-folha-pedra': {
      aplicar: emSequencia(m.semFolhaPedra, m.semAnimarPedra),
      jogo: ['folha-da-pedra-no-jogo'],
      blocos: ['animar-pedra', 'folha-pedra'],
    },
    'quadro-errado-pedra': {
      aplicar: m.quadroErradoPedra,
      jogo: ['folha-da-pedra-no-jogo'],
      blocos: ['folha-pedra'],
    },
  },
}

export const chaveDaSecao = (aula: JeitoAula, secao: string) => `${aula}/${secao}`
