/**
 * Os nomes e o desenho do mundo da aventura do Jogo 2D Avançado na partida (MP-35), sem o índice
 * do Core: o compilador (`game2dAdvancedCampaign.ts`) escreve as regras com eles, e a ponte da tela
 * (`game2dAdvancedRuntimeBridge.ts`), que vai ao editor, acha a fase e a posição com eles.
 */
/** Prefixo reservado às definições, ações, campos e fases que a aventura cria. */
export const CAMPAIGN_RULE_PREFIX = 'aventura-'
export const CAMPAIGN_HERO_DEFINITION = 'aventura-heroi'
export const CAMPAIGN_MOVE_ACTION = 'aventura-andar'
export const CAMPAIGN_COIN_DEFINITION = 'aventura-moeda'
export const CAMPAIGN_GEM_DEFINITION = 'aventura-gema'
export const CAMPAIGN_PLATFORM_DEFINITION = 'aventura-plataforma'
/** O bloco de prêmio (`?`): sólido; a cabeçada dá uma moeda e ele some. */
export const CAMPAIGN_PRIZE_DEFINITION = 'aventura-premio'
/** O tijolo (`B`) que a cabeçada quebra quando o herói está forte (só com poder na aventura). */
export const CAMPAIGN_BRICK_DEFINITION = 'aventura-tijolo'
/** O poder: o cogumelo deixa o herói forte, a estrela, invencível. */
export const CAMPAIGN_POWER_DEFINITION = 'aventura-poder'
/**
 * Os inimigos da campanha (MP-35, parte 2): uma definição por tipo, cada uma com o controle do
 * kernel que anda como a campanha (`tiles2d.rs`).
 */
export const CAMPAIGN_ENEMY_DEFINITIONS = Object.freeze({
  walker: 'aventura-inimigo',
  spiky: 'aventura-espinhoso',
  shell: 'aventura-casco',
  flyer: 'aventura-voador',
  boss: 'aventura-guardiao',
} as const)
export type CampaignEnemyKind = keyof typeof CAMPAIGN_ENEMY_DEFINITIONS
/** Há guardião vivo na fase: a saída que pede o guardião derrotado olha este valor. */
export const CAMPAIGN_BOSS_ALIVE_GLOBAL = 'aventura-guardiao-vivo'
/** Os gatilhos da fase (uma definição por tamanho: `aventura-gatilho-1`, …). */
export const CAMPAIGN_TRIGGER_DEFINITION = 'aventura-gatilho'
export const CAMPAIGN_TRIGGER_FIRED = 'disparado'
/** A posição do gatilho na lista de todos os gatilhos das fases, na ordem do projeto (de 1). */
export const CAMPAIGN_TRIGGER_NUMBER = 'numero'
/** O número do último gatilho disparado: cada mudança chega às telas, que avisam o projeto. */
export const CAMPAIGN_TRIGGERS_GLOBAL = 'aventura-gatilhos'
/**
 * Os avisos da campanha ao projeto (`onCampaignEvent`) que a partida decide (MP-35): cada aviso é
 * um número neste valor compartilhado; cada escrita chega a todas as telas, e cada tela avisa o
 * projeto pela porta nativa (`campaign.notify`). Os gatilhos seguem em `aventura-gatilhos`.
 */
export const CAMPAIGN_NOTICES_GLOBAL = 'aventura-avisos'
/** O número do aviso que o guardião dá ao sair do mundo derrotado (a ponte o lê na réplica). */
export const CAMPAIGN_NOTICE_FIELD = 'aviso'
/** O ponto de retorno avisa uma vez por entrada na fase (a campanha o desliga ao ser tocado). */
export const CAMPAIGN_CHECKPOINT_TOUCHED = 'tocado'
/**
 * O tipo de cada aviso: `número = tipo + 8 × detalhe`. O detalhe dos avisos de um personagem é
 * `fase × 128 + posição dele na lista da fase` (a fase aceita até 128 personagens); o do bloco, a
 * posição dele entre os blocos que a cabeçada tira, fase a fase, linha a linha; o da fase, `fase ×
 * 4 + motivo` (`CAMPAIGN_STAGE_REASONS`); o do fim, 1 com a jornada completa.
 */
export const CAMPAIGN_NOTICE_KINDS = Object.freeze({
  coleta: 1,
  bloco: 2,
  checkpoint: 3,
  fase: 4,
  fim: 5,
  guardiao: 6,
  'saida-bloqueada': 7,
} as const)
export type CampaignNoticeKind = keyof typeof CAMPAIGN_NOTICE_KINDS
export const CAMPAIGN_NOTICE_BASE = 8
export const CAMPAIGN_STAGE_ENTITY_SLOTS = 128
/** Os motivos de `proLoadStage`, na ordem do detalhe do aviso `fase`. */
export const CAMPAIGN_STAGE_REASONS = Object.freeze(['start', 'next', 'go', 'warp'] as const)
/** O maior número de aviso: 16 fases × 128 personagens, ou 16 × 128 blocos. */
export const CAMPAIGN_NOTICE_MAX =
  CAMPAIGN_NOTICE_BASE * 16 * CAMPAIGN_STAGE_ENTITY_SLOTS + CAMPAIGN_NOTICE_BASE - 1
export function campaignNotice(kind: CampaignNoticeKind, detail: number): number {
  return CAMPAIGN_NOTICE_KINDS[kind] + CAMPAIGN_NOTICE_BASE * detail
}
export const CAMPAIGN_COINS_GLOBAL = 'aventura-moedas'
export const CAMPAIGN_GEMS_GLOBAL = 'aventura-gemas'
/** O herói volta aqui (o começo da fase ou o último ponto de retorno que ele tocou). */
export const CAMPAIGN_RETURN_X = 'retorno-x'
export const CAMPAIGN_RETURN_Y = 'retorno-y'
export const CAMPAIGN_TAKEN_FIELD = 'pego'
/** A forma do herói (0 pequeno, 1 forte, 2 invencível), como `heroForm()` da campanha. */
export const CAMPAIGN_FORM_FIELD = 'forma'
/** O tick até o qual o herói não se machuca (o pisca do dano e a estrela da campanha). */
export const CAMPAIGN_SHIELD_FIELD = 'protegido-ate'
/** O poder é a estrela (invencível) e não o cogumelo (forte). */
export const CAMPAIGN_STAR_FIELD = 'estrela'
/** As cores do herói em cada forma (`drawCampaign`), da forma 1 em diante. */
export const CAMPAIGN_FORM_COLORS: readonly string[] = Object.freeze(['', '#ff5b55', '#ff77d5'])

/**
 * Os blocos que o kernel tira da fase (cabeçada): a tela desenha a peça do cenário enquanto a
 * réplica do bloco existe e troca por vazio quando ela some.
 */
export const CAMPAIGN_TILE_BLOCKS: Readonly<Record<string, '?' | 'B'>> = Object.freeze({
  [CAMPAIGN_PRIZE_DEFINITION]: '?',
  [CAMPAIGN_BRICK_DEFINITION]: 'B',
})

/** As zonas das peças (água, escada, plataforma de passar por baixo, espinhos), por prefixo. */
export const CAMPAIGN_ZONE_PREFIXES = Object.freeze({
  '~': 'aventura-agua-',
  H: 'aventura-escada-',
  '=': 'aventura-fina-',
  '^': 'aventura-espinho-',
} as const)

/** A fase das regras de cada fase da aventura (a posição na ordem em que a criança definiu). */
export const campaignPhaseId = (index: number) => `${CAMPAIGN_RULE_PREFIX}fase-${index + 1}`

/**
 * A distância, em tiles, entre o começo de duas fases no mundo do kernel: a fase mais larga (512)
 * mais o vão da queda mais longa (a fase mais alta, 512) cabem dentro dela, e a tela acha a fase
 * pelo número, sem nenhum dado a mais (`campaignStageOffset`).
 */
export const CAMPAIGN_STAGE_STRIDE = 600
export const campaignStageOffset = (index: number) => index * CAMPAIGN_STAGE_STRIDE
/** A posição da fase na aventura a partir do id da fase das regras; -1 se não for da aventura. */
export function campaignStageIndex(phaseId: string): number {
  const match = /^aventura-fase-([1-9][0-9]?)$/.exec(phaseId)
  return match ? Number(match[1]) - 1 : -1
}

/** A margem à esquerda de uma fase que ainda é dela (quem sai pela esquerda e cai). */
const LEFT_MARGIN = 50

/**
 * A fase de uma posição do kernel (o começo da fase menos a margem, até o começo da seguinte):
 * a fase mais larga e o vão dela (no máximo 547 tiles) cabem antes da margem da seguinte.
 */
export function campaignStageOfX(x: number): number {
  return Math.floor((x + LEFT_MARGIN) / CAMPAIGN_STAGE_STRIDE)
}

/**
 * As definições que a aventura cria e a tela não desenha como réplica: o chão, os espinhos, a
 * água, a escada, a plataforma de passar por baixo e os blocos são do cenário da fase; os gatilhos
 * não aparecem.
 */
export function isCampaignScenery(definitionId: string): boolean {
  return (
    definitionId.startsWith('map-') ||
    definitionId.startsWith(`${CAMPAIGN_TRIGGER_DEFINITION}-`) ||
    Object.values(CAMPAIGN_ZONE_PREFIXES).some((prefix) => definitionId.startsWith(prefix)) ||
    definitionId in CAMPAIGN_TILE_BLOCKS
  )
}

/** Aparência das definições da aventura na tela da partida (as cores da campanha). */
export const CAMPAIGN_APPEARANCE: Readonly<
  Record<
    string,
    { readonly color: string; readonly hiddenWhen?: string; readonly defeatNotice?: string }
  >
> = Object.freeze({
  [CAMPAIGN_COIN_DEFINITION]: { color: '#ffd84a', hiddenWhen: `field.${CAMPAIGN_TAKEN_FIELD}` },
  [CAMPAIGN_GEM_DEFINITION]: { color: '#66f5ff', hiddenWhen: `field.${CAMPAIGN_TAKEN_FIELD}` },
  [CAMPAIGN_PLATFORM_DEFINITION]: { color: '#c7925b' },
  [CAMPAIGN_POWER_DEFINITION]: { color: '#ff4d55', hiddenWhen: `field.${CAMPAIGN_TAKEN_FIELD}` },
  // Os inimigos com as cores de `proDrawEntity`; o derrotado sai do mundo (a réplica some).
  [CAMPAIGN_ENEMY_DEFINITIONS.walker]: { color: '#7a4c2a' },
  [CAMPAIGN_ENEMY_DEFINITIONS.spiky]: { color: '#cf4454' },
  [CAMPAIGN_ENEMY_DEFINITIONS.shell]: { color: '#7a4c2a' },
  [CAMPAIGN_ENEMY_DEFINITIONS.flyer]: { color: '#5b73d6' },
  // O guardião derrotado avisa o projeto (`guardiao`) com o número que leva no campo.
  [CAMPAIGN_ENEMY_DEFINITIONS.boss]: {
    color: '#8e3b9c',
    defeatNotice: `field.${CAMPAIGN_NOTICE_FIELD}`,
  },
  'aventura-retorno': { color: '#55e37b' },
  'aventura-saida': { color: '#63f5ad' },
  'aventura-saida-secreta': { color: '#b96cff' },
})
