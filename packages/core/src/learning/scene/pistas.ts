import type { SceneId } from './actions'
import { porCenaDoJeito } from './jeito'

/**
 * A META a que cada degrau da escada de pistas do modelo SERVE.
 *
 * ⭐⭐ Full review de experiência do conjunto (16/09/2026, M1). A caixa da pista é viva, mas o degrau
 * era fixo: `hints[0]` e `hints[1]` falam, quase sempre, da PRIMEIRA meta. A criança que pediu a pista
 * cedo e fez o gesto continuava lendo "Aperte o botão da borda." com a borda já à vista (`stage-size`),
 * e "Mexa só no x" com x e y descobertos (`coordinates`), justo na primeira aula. Os consertos das
 * ondas A e B tinham posto atalhos pela meta que falta em 15 cenas; nas outras 30 a escada seguia cega.
 *
 * Aqui cada degrau diz a que meta ele serve, e `degrau` (evaluate) PULA o degrau cuja meta já caiu, nos
 * três níveis: o nível N é o N-ésimo degrau que ainda faz sentido. Sem nenhum, a escada cai no PEDIDO
 * da meta que falta (o mesmo gesto do "Conferir").
 *
 * - `['a']`: o degrau serve à meta `a`, e some quando ela cai;
 * - `['a', 'b']`: serve às duas (uma observação que vale para as duas), e só some quando AS DUAS caem;
 * - `{ algumaDe: ['a', 'b'] }`: o degrau é um passo que QUALQUER uma delas já prova feito (tocar em
 *   "Criar Dino" na `world`: tanto `hidden` quanto `visible` só caem com o Dino criado).
 *
 * ⚠️ `Record<SceneId, …>` com três degraus: cena nova sem a tabela não compila, e o teste
 * (`pistas.test.ts`) confere que toda meta citada existe no modelo.
 * ⚠️ A escada de CAMADAS da `layers` (`LAYERS_CAMADAS.hints`) tem os mesmos degraus e as mesmas metas.
 */
export type PistaMeta = readonly string[] | { readonly algumaDe: readonly string[] }

export const PISTA_DA_META: Record<SceneId, readonly [PistaMeta, PistaMeta, PistaMeta]> = {
  'island-3d': [['other-view'], ['same-place'], ['same-place']],
  'once-vs-always': [
    ['once'],
    ['always', 'on-event', 'lives-loop'],
    ['both', 'key-fires', 'flood'],
  ],
  'fixed-vs-read': [['same-spot'], ['follows'], ['box-marks']],
  'collision-pair': [['whole-group'], ['just-the-pair'], ['others-stay']],
  invincibility: [['no-shield'], ['window'], ['expires']],
  'number-line': [['colder'], ['greater'], ['stops', 'silent']],

  'copy-vs-original': [['exported'], ['imported'], ['independent']],

  coordinates: [['right'], ['down'], ['origin']],
  'screen-reader': [['heard-empty'], ['says-goal'], ['says-control']],
  'stage-size': [['border-on'], ['resized'], ['target']],
  'draw-loop': [['frozen'], ['trail'], ['moving']],

  world: [['hidden', 'visible'], { algumaDe: ['hidden', 'visible'] }, ['hidden', 'visible']],
  layers: [['front'], ['front'], ['front']],
  gravity: [['floating'], ['landed'], ['floating', 'landed']],
  impulse: [['first-height', 'other-height'], ['other-height'], ['other-height']],
  'jump-sound': [['false-sound'], ['silent-jump'], ['every-jump']],
  spawn: [['every-frame'], ['every-frame', 'with-timer'], ['with-timer']],
  cleanup: [['invisible-stored'], ['invisible-stored'], ['rule-removes']],
  'game-state': [['outside'], ['waiting', 'playing'], ['waiting', 'playing']],
  controls: [['missing-touch'], ['start-tap'], ['start-tap', 'start-key']],
  'touch-response': [['no-response'], ['responds'], ['no-response', 'responds']],
  'found-counter': [['first-find'], ['second-find', 'no-find'], ['back-to-zero']],
  'collect-and-remember': [
    ['collected-without-memory'],
    ['collected-with-memory'],
    ['remembered-after-leaving', 'reset-after-remembering'],
  ],
  'lighthouse-key': [
    ['locked-without-key'],
    ['opened-with-key'],
    ['locked-without-key', 'opened-with-key'],
  ],
  'coin-counter': [['each-adds'], ['no-double', 'kept'], ['below-goal', 'compare-rules']],
  'two-pieces': [['none-closed'], ['one-closed', 'both-open'], ['any-order', 'and-vs-or']],
  'timed-bridge': [
    ['closed-start', 'lever-opens'],
    ['in-time', 'rises-alone'],
    ['pull-again', 'timer-place'],
  ],
  'symbol-sequence': [
    ['step-moves', 'right-order'],
    ['out-of-turn', 'middle-start'],
    ['restart-works', 'count-vs-order'],
  ],
  'lighthouse-position': [
    ['mover-horizontal'],
    ['mover-vertical'],
    ['mover-horizontal', 'mover-vertical'],
  ],
  // ⚠️ A escada é a da missão de fábrica (o andar). Os casos da velocidade e do limite são missões
  // RESTRITAS: lá o player mostra o pedido da meta que falta (`missaoRestrita`), e não esta escada.
  'lighthouse-walk': [
    ['still-without-arrow'],
    ['still-without-arrow', 'moves-each-frame'],
    ['still-without-arrow', 'moves-each-frame'],
  ],
  restart: [
    ['ended', 'screen-only'],
    ['clean-track'],
    ['screen-only', 'clean-track', 'back-to-menu'],
  ],
  hitbox: [['contact'], ['area-contrast'], ['too-small']],
  score: [
    ['score-runaway', 'score-idle-wrong'],
    ['score-start', 'score-waiting', 'score-playing', 'score-end', 'score-kept'],
    [
      'score-runaway',
      'score-idle-wrong',
      'score-start',
      'score-waiting',
      'score-playing',
      'score-end',
      'score-kept',
    ],
  ],
  lives: [['points-stay'], ['life-lost', 'points-stay'], ['over']],
  random: [['positions'], ['positions', 'velocities'], ['repeat', 'velocities']],
  acceleration: [['old-speed'], ['base-limit'], ['variation-limit']],
  velocity: [['moves'], ['moves'], ['left']],

  variable: [
    ['stored', 'changed-hidden'],
    ['changed-hidden', 'shown'],
    ['changed-hidden', 'shown'],
  ],

  'score-goal': [
    ['igual-conta', 'maior-pula'],
    ['igual-conta', 'maior-pula', 'placa-fixa'],
    ['igual-conta', 'maior-pula', 'placa-fixa'],
  ],
  'timed-shield': [
    ['hit-costs', 'shield-protects'],
    ['hit-costs', 'shield-protects', 'shield-ends'],
    ['hit-costs', 'shield-protects', 'shield-ends', 'shield-renews'],
  ],
  'spread-shot': [
    ['single-one', 'triple-stacked'],
    ['triple-stacked', 'triple-spread', 'deviation-matters'],
    ['single-one', 'triple-stacked', 'triple-spread', 'deviation-matters'],
  ],
  'enemy-fire': [
    ['fixed-origin', 'enemy-origin'],
    ['fixed-origin', 'enemy-origin', 'shot-hurts', 'restart-clears'],
    ['fixed-origin', 'enemy-origin', 'shot-hurts', 'restart-clears'],
  ],
  'boss-health': [
    ['one-not-enough', 'count-down'],
    ['falls-at-zero', 'falls-once'],
    ['one-not-enough', 'count-down', 'falls-at-zero', 'falls-once'],
  ],
  'weapon-swap': [
    ['locked', 'unlocked-swap'],
    ['unlocked-swap', 'shot-follows', 'new-match-laser'],
    ['locked', 'unlocked-swap', 'shot-follows', 'new-match-laser'],
  ],
  // ⭐ As cenas `jeito-*` (O Jogo do Meu Jeito, 29/11/2026): as pistas moram no arquivo da cena.
  ...porCenaDoJeito((c) => c.pistas),
}

/** As metas que um degrau cita, na ordem em que foram escritas. */
export function metasDaPista(meta: PistaMeta): readonly string[] {
  return 'algumaDe' in meta ? meta.algumaDe : meta
}

/** O degrau já foi cumprido com estas descobertas? */
export function pistaCumprida(meta: PistaMeta, descobertas: readonly string[]): boolean {
  if ('algumaDe' in meta) return meta.algumaDe.some((m) => descobertas.includes(m))
  return meta.length > 0 && meta.every((m) => descobertas.includes(m))
}
