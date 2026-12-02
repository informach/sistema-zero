/**
 * Os projetos de "O Jogo do Meu Jeito" (curso `o-jogo-do-meu-jeito`, reescrito em 29/11/2026).
 *
 * O jogo é a Nave Contra Asteroides PRONTA, a mesma base dos cinco Poderes (`fonteNavePoder()` e
 * `assetsNavePoder([])` de `construtor-poderes-base.ts`, que este arquivo só lê: os Poderes ficam
 * idênticos). Cada etapa troca um trecho do código do jogo, cumulativamente, por `trocar()`, que
 * reprova a geração quando o trecho some da base (como `fontePatrulhaPoder`):
 *
 * - Aula 1 (bloco de Estúdio, `chain 'o-jogo-do-meu-jeito'`): `nave` → `cenario` → `titulo`;
 * - Aula 6 (a vaga `minha-nave` em `add`): `nave-imagem` → `folha-nave` → `nave-animada`;
 * - Aula 7 (as duas vagas): `folha-pedra` → `pedra-imagem` → `pedra-animada` → `caixa-pedra`;
 * - Aula 8: `descricao` → `final`.
 *
 * A nave é desenhada em 32 × 32 e mostrada em 56 × 64, com a caixa de 75% do jogo base; a pedra é
 * desenhada em 64 × 64 e nasce em 48 × 48, com a caixa de 100% (a mesma caixa de sempre, seja qual
 * for o desenho). Os desenhos chegam pelas vagas; os gabaritos levam a arte de exemplo de
 * `meu-jeito-arte.ts`, e `semArteDaAula()` a tira dos projetos iniciais das Aulas 6 a 8 (uma vaga
 * `add` não pode encontrar uma imagem com o nome dela no jogo).
 */
import { addFrame, renameAnimation } from '../../../packages/pinta/src/animation/frames'
import { pintaAssetToWire } from '../../../packages/pinta/src/assets/wire'
import { createLessonAsset } from '../../../packages/pinta/src/core/newAsset'
import type { ProjectAsset } from '../../../packages/studio/src/core/project'
import { exportFromSource } from './construtor-base-projetos'
import { assetsNavePoder, fonteNavePoder } from './construtor-poderes-base'
import {
  ANIMACAO_NAVE,
  ANIMACAO_PEDRA,
  NAVE_EXEMPLO,
  PEDRA_EXEMPLO,
  QUADRO_NAVE,
  QUADRO_PEDRA,
  QUADROS_POR_SEGUNDO,
  VAGA_NAVE,
  VAGA_PEDRA,
} from './meu-jeito-arte'

export const MEU_JEITO_CURSO = 'o-jogo-do-meu-jeito'
export const MEU_JEITO_CADEIA_ESTUDIO = 'o-jogo-do-meu-jeito'
export const MEU_JEITO_NOME = 'O Jogo do Meu Jeito'

export const JEITO_ETAPAS = [
  'nave',
  'cenario',
  'titulo',
  'nave-imagem',
  'folha-nave',
  'nave-animada',
  'folha-pedra',
  'pedra-imagem',
  'pedra-animada',
  'caixa-pedra',
  'descricao',
  'final',
] as const
export type JeitoEtapa = (typeof JEITO_ETAPAS)[number]

/** Onde cada bloco de Estúdio começa (o projeto inicial) e termina (o gabarito do envio). */
export const JEITO_AULAS_ESTUDIO = {
  1: { inicio: 'nave', fim: 'titulo' },
  6: { inicio: 'titulo', fim: 'nave-animada' },
  7: { inicio: 'nave-animada', fim: 'caixa-pedra' },
  8: { inicio: 'caixa-pedra', fim: 'final' },
} as const satisfies Record<number, { inicio: JeitoEtapa; fim: JeitoEtapa }>

/** As escolhas do gabarito (a criança escolhe as dela; os objetivos aceitam qualquer uma). */
export const JEITO_GABARITO = {
  cenarioOriginal: 'cenario-aurora',
  cenario: 'cenario-nebulosa',
  cenariosPermitidos: ['cenario-orbita', 'cenario-nebulosa', 'cenario-estacao'],
  tituloOriginal: 'NAVE CONTRA ASTEROIDES',
  titulo: 'ROTA DO MEU JEITO',
  fraseOriginal: 'Boa viagem, comandante!',
  frase: 'Voei com a minha nave do meu jeito!',
  descricaoOriginalComeco: 'Nave Contra Asteroides. Enter começa.',
  /** A descrição do palco da Nave, inteira (a etapa `descricao` reprova se a base mudar). */
  descricaoOriginal:
    'Nave Contra Asteroides. Enter começa. Setas esquerda e direita movem a nave. Cada aperto de Espaço dispara um laser. Acerte 20 asteroides antes de perder as três vidas. Asteroides que passam sem bater não tiram vida. Enter, depois do resultado, volta ao início.',
  descricao:
    'Rota do Meu Jeito. A nave que eu desenhei voa entre as pedras que eu desenhei, animadas, com as crateras e as chamas mexendo. Enter começa. Setas esquerda e direita movem a nave. Cada aperto de Espaço dispara um laser. Acerte 20 pedras antes de perder as três vidas. Pedras que passam sem bater não tiram vida. Enter, depois do resultado, volta ao início.',
} as const

/** As regras de tamanho que o curso conserva (a nave e a pedra do jogo base, com as caixas). */
export const JEITO_REGRAS = {
  nave: { w: 56, h: 64, caixa: 75, folha: QUADRO_NAVE },
  pedra: { w: 48, h: 48, caixa: 100, folha: QUADRO_PEDRA },
  quadros: { de: 0, ate: 1, qps: QUADROS_POR_SEGUNDO },
} as const

const trocar = (fonte: string, de: string, para: string) => {
  if (!fonte.includes(de)) throw new Error(`Trecho da Nave não encontrado: ${de.slice(0, 70)}`)
  if (fonte.indexOf(de) !== fonte.lastIndexOf(de))
    throw new Error(`Trecho da Nave repetido: ${de.slice(0, 70)}`)
  return fonte.replace(de, para)
}

const NAVE_CRIADA =
  'const nave = SZGame2D.createSprite({ x: 372, y: 396, w: 56, h: 64, image: "nave-falcao-azul" });'
const CAIXA_NAVE = 'SZGame2D.setHitboxScale(nave, 75);'
const FOLHA_NAVE = `const folhaNave = SZGame2D.loadSpriteSheet("${VAGA_NAVE}", ${QUADRO_NAVE}, ${QUADRO_NAVE});`
const ANIMA_NAVE = `SZGame2D.setAnimation(nave, folhaNave, 0, 1, ${QUADROS_POR_SEGUNDO});`
const FOLHA_PEDRA = `const folhaPedra = SZGame2D.loadSpriteSheet("${VAGA_PEDRA}", ${QUADRO_PEDRA}, ${QUADRO_PEDRA});`
const PEDRA_DE_FABRICA =
  'SZGame2D.spawn(asteroides, { x: SZGame2D.randomBetween(24, 728), y: -52, w: 48, h: 48, image: "asteroide-rocha-lunar", vx: 0, vy: 2 });'
const PEDRA_NOVA = `const pedra = SZGame2D.spawn(asteroides, { x: SZGame2D.randomBetween(24, 728), y: -52, w: 48, h: 48, image: "${VAGA_PEDRA}", vx: 0, vy: 2 });`
/** O recuo das linhas dentro do relógio (a função, o Se cada e o Se jogando). */
const RECUO_RELOGIO = '      '
const ANIMA_PEDRA = `SZGame2D.setAnimation(pedra, folhaPedra, 0, 1, ${QUADROS_POR_SEGUNDO});`
const CAIXA_PEDRA = 'SZGame2D.setHitboxScale(pedra, 100);'

/** O que cada etapa faz no código da etapa anterior. */
const MUDANCAS: Record<Exclude<JeitoEtapa, 'nave'>, (f: string) => string> = {
  cenario: (f) =>
    trocar(
      f,
      `SZGame2D.setBackdrop("${JEITO_GABARITO.cenarioOriginal}");`,
      `SZGame2D.setBackdrop("${JEITO_GABARITO.cenario}");`,
    ),
  titulo: (f) =>
    trocar(
      f,
      `SZGame2D.drawLabel(ctx, "${JEITO_GABARITO.tituloOriginal}", 400, 182,`,
      `SZGame2D.drawLabel(ctx, "${JEITO_GABARITO.titulo}", 400, 182,`,
    ),
  'nave-imagem': (f) =>
    trocar(f, NAVE_CRIADA, NAVE_CRIADA.replace('"nave-falcao-azul"', `"${VAGA_NAVE}"`)),
  'folha-nave': (f) => trocar(f, `${CAIXA_NAVE}\n`, `${CAIXA_NAVE}\n${FOLHA_NAVE}\n`),
  'nave-animada': (f) => trocar(f, `${FOLHA_NAVE}\n`, `${FOLHA_NAVE}\n${ANIMA_NAVE}\n`),
  'folha-pedra': (f) => trocar(f, `${ANIMA_NAVE}\n`, `${ANIMA_NAVE}\n${FOLHA_PEDRA}\n`),
  'pedra-imagem': (f) => trocar(f, PEDRA_DE_FABRICA, PEDRA_NOVA),
  'pedra-animada': (f) =>
    trocar(f, `${PEDRA_NOVA}\n`, `${PEDRA_NOVA}\n${RECUO_RELOGIO}${ANIMA_PEDRA}\n`),
  'caixa-pedra': (f) =>
    trocar(f, `${ANIMA_PEDRA}\n`, `${ANIMA_PEDRA}\n${RECUO_RELOGIO}${CAIXA_PEDRA}\n`),
  descricao: (f) => {
    const original = /SZGame2D\.setStageDescription\(("(?:[^"\\]|\\.)*")\);/.exec(f)?.[1]
    if (original !== JSON.stringify(JEITO_GABARITO.descricaoOriginal))
      throw new Error('A descrição do palco da Nave mudou: ajuste JEITO_GABARITO.descricaoOriginal')
    return trocar(
      f,
      `SZGame2D.setStageDescription(${original});`,
      `SZGame2D.setStageDescription(${JSON.stringify(JEITO_GABARITO.descricao)});`,
    )
  },
  final: (f) =>
    trocar(
      f,
      `SZGame2D.drawLabel(ctx, "${JEITO_GABARITO.fraseOriginal}", 400, 232,`,
      `SZGame2D.drawLabel(ctx, "${JEITO_GABARITO.frase}", 400, 232,`,
    ),
}

const posicao = (etapa: JeitoEtapa) => {
  const i = JEITO_ETAPAS.indexOf(etapa)
  if (i < 0) throw new Error(`Etapa desconhecida de O Jogo do Meu Jeito: ${etapa}`)
  return i
}
/** A etapa `etapa` já chegou em `marco`? */
export const jeitoChegou = (etapa: JeitoEtapa, marco: JeitoEtapa) =>
  posicao(etapa) >= posicao(marco)

/** O código do jogo numa etapa: a Nave dos Poderes com as trocas até ali. */
export function fonteJeito(etapa: JeitoEtapa): string {
  let fonte = fonteNavePoder()
  for (const passo of JEITO_ETAPAS.slice(1, posicao(etapa) + 1))
    fonte = MUDANCAS[passo as Exclude<JeitoEtapa, 'nave'>](fonte)
  return fonte
}

/** As artes de exemplo que o gabarito da etapa leva: a nave desde a troca, a pedra desde a folha. */
export function artesDaEtapa(etapa: JeitoEtapa): ProjectAsset[] {
  return [
    ...(jeitoChegou(etapa, 'nave-imagem') ? [structuredClone(NAVE_EXEMPLO)] : []),
    ...(jeitoChegou(etapa, 'folha-pedra') ? [structuredClone(PEDRA_EXEMPLO)] : []),
  ]
}

/** O projeto montado (com `files`, `ir`, `blocksState` e `assets`). */
export type ProjetoJeito = ReturnType<typeof exportFromSource>

const cache = new Map<string, ProjetoJeito>()

/**
 * O projeto de uma etapa. `arte` (padrão `true`): com a arte de exemplo das vagas que a etapa usa
 * (gabaritos e o jogo pronto); `false`: só as 16 imagens da Nave (o que a aula abre antes de a
 * vaga entrar). Guardado em cache; cada chamada recebe uma cópia.
 */
export function projetoJeito(etapa: JeitoEtapa, opcoes: { arte?: boolean } = {}): ProjetoJeito {
  const arte = opcoes.arte ?? true
  const chave = `${etapa}:${arte ? 'arte' : 'sem-arte'}`
  let projeto = cache.get(chave)
  if (!projeto) {
    projeto = exportFromSource({
      projectId: `meu-jeito-${etapa}`,
      name: MEU_JEITO_NOME,
      extensionId: 'game-2d',
      source: fonteJeito(etapa),
      assets: [...assetsNavePoder([]), ...(arte ? artesDaEtapa(etapa) : [])],
    })
    cache.set(chave, projeto)
  }
  return structuredClone(projeto)
}

/**
 * O projeto sem as imagens que vieram de vagas de arte (`source: 'lesson-art'`): o projeto inicial
 * das Aulas 6 a 8, em que a vaga `add` põe o desenho da criança. Não mexe no projeto recebido.
 */
export function semArteDaAula<P extends { assets?: ProjectAsset[] }>(projeto: P): P {
  const copia = structuredClone(projeto)
  return { ...copia, assets: (copia.assets ?? []).filter((a) => a.source !== 'lesson-art') }
}

/** O projeto inicial do bloco de Estúdio de uma aula (sem a arte das vagas). */
export function projetoInicialJeito(aula: keyof typeof JEITO_AULAS_ESTUDIO): ProjetoJeito {
  return semArteDaAula(projetoJeito(JEITO_AULAS_ESTUDIO[aula].inicio))
}

// ---------------------------------------------------------------------------------------------
// Os desenhos iniciais dos blocos de Pinta
// ---------------------------------------------------------------------------------------------

/** Ids e datas fixos, para o manifesto sair igual a cada geração (a fábrica sorteia os ids). */
const ID_DESENHO = {
  nave: '3e17e170-0000-4000-8000-00000000a000',
  pedra: '3e17e170-0000-4000-8000-00000000b000',
} as const

function desenhoInicial(
  tipo: 'pixel-sprite' | 'vector-sprite',
  quadro: number,
  vaga: string,
  animacao: string,
  ids: string,
): unknown {
  const criado = createLessonAsset(tipo, quadro, vaga)
  if (criado.kind !== tipo) throw new Error(`O desenho ${vaga} deveria ser ${tipo}`)
  const primeira = criado.animations[0]
  if (!primeira || criado.animations.length !== 1)
    throw new Error(`O desenho ${vaga} deveria nascer com uma animação`)
  // Dois quadros (o motor que pulsa, as crateras que mudam) e a animação com o nome do curso.
  let asset = addFrame(criado, primeira.id, 0)
  asset = renameAnimation(asset, primeira.id, animacao)
  const final = asset.animations[0]
  if (asset.animations.length !== 1 || final?.frames.length !== 2 || final.name !== animacao)
    throw new Error(`O desenho ${vaga} não ficou com dois quadros em ${animacao}`)
  const fixo = (i: number) => `${ids.slice(0, -3)}${String(i).padStart(3, '0')}`
  return pintaAssetToWire({
    ...asset,
    ...(asset.kind === 'pixel-sprite'
      ? { layers: asset.layers.map((layer, i) => ({ ...layer, id: fixo(0x100 + i) })) }
      : {}),
    id: ids,
    createdAt: 0,
    updatedAt: 0,
    animations: asset.animations.map((a, i) => ({
      ...a,
      id: fixo(i + 1),
      fps: QUADROS_POR_SEGUNDO,
      loop: true,
    })),
  } as typeof asset)
}

/** O desenho inicial da nave (Aulas 2 e 3): pixel art, quadro 32 × 32, dois quadros em `voando`. */
export function desenhoInicialDaNave(): unknown {
  return desenhoInicial('pixel-sprite', QUADRO_NAVE, VAGA_NAVE, ANIMACAO_NAVE, ID_DESENHO.nave)
}

/** O desenho inicial da pedra (Aulas 4 e 5): vetor, quadro 64 × 64, dois quadros em `chamas`. */
export function desenhoInicialDaPedra(): unknown {
  return desenhoInicial('vector-sprite', QUADRO_PEDRA, VAGA_PEDRA, ANIMACAO_PEDRA, ID_DESENHO.pedra)
}
