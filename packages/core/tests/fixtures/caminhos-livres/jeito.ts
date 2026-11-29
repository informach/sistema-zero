import type { JeitoSceneId, SceneAction, SceneId } from '../../../src/learning/scene'

/**
 * ⭐ Os caminhos das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026), um par por cena:
 * - `CAMINHOS_DO_JEITO`: o caminho de fábrica (`scenePaths`), que completa as metas na ordem do
 *   catálogo e é o que o `scene-figures.test` do member-shell desenha;
 * - `CAMINHOS_LIVRES_JEITO`: o da exploração livre, na ordem que o Zappy sugere.
 * Cena nova: os gestos dela aqui e uma linha em cada lista (só no fim).
 */

/* ── jeito-folha-quadros (Aula 6) ─────────────────────────────────────────────────────────────── */
export const imagemSimples: SceneAction = { type: 'jeito-folha-simples' }
export const quadro16: SceneAction = { type: 'jeito-folha-carregar', quadro: 16 }
export const quadro32: SceneAction = { type: 'jeito-folha-carregar', quadro: 32 }
export const quadro64: SceneAction = { type: 'jeito-folha-carregar', quadro: 64 }
export const animar: SceneAction = { type: 'jeito-folha-animar', on: true }
export const pararAnimacao: SceneAction = { type: 'jeito-folha-animar', on: false }
export const mostrarCaixa: SceneAction = { type: 'jeito-folha-caixa', on: true }
export const esconderCaixa: SceneAction = { type: 'jeito-folha-caixa', on: false }

/* ── jeito-pedras-animadas (Aula 7) ───────────────────────────────────────────────────────────── */
export const passar6Segundos: SceneAction = { type: 'jeito-pedras-tempo' }
export const nascerA1e5: SceneAction = { type: 'jeito-pedras-nascer', segundos: 1.5 }
export const nascerA3: SceneAction = { type: 'jeito-pedras-nascer', segundos: 3 }
export const pedrasQps4: SceneAction = { type: 'jeito-pedras-qps', qps: 4 }
export const pedrasQps16: SceneAction = { type: 'jeito-pedras-qps', qps: 16 }
export const animarPedras: SceneAction = { type: 'jeito-pedras-animar', on: true }
export const tirarAnimacao: SceneAction = { type: 'jeito-pedras-animar', on: false }
export const caixaMedida: SceneAction = { type: 'jeito-pedras-caixa', caixa: 'medida' }
export const caixaCheia: SceneAction = { type: 'jeito-pedras-caixa', caixa: 'cheia' }
export const mostrarCaixaDaPedra: SceneAction = { type: 'jeito-pedras-mostrar-caixa', on: true }
export const esconderCaixaDaPedra: SceneAction = { type: 'jeito-pedras-mostrar-caixa', on: false }

export const CAMINHOS_DO_JEITO: Record<JeitoSceneId, SceneAction[]> = {
  // A imagem simples, o Quadro 32, o 16, o 32 de novo e Animar, e a caixa em dois desenhos.
  'jeito-folha-quadros': [
    imagemSimples,
    quadro32,
    quadro16,
    quadro32,
    animar,
    mostrarCaixa,
    imagemSimples,
  ],
  // 6 s com 1,5 s e com 3 s; a velocidade 16 com as pedras girando; 6 s animadas e 6 s sem a
  // animação (as mesmas escolhas); a caixa medida e a de 100% à mostra.
  'jeito-pedras-animadas': [
    passar6Segundos,
    nascerA3,
    passar6Segundos,
    pedrasQps16,
    passar6Segundos,
    tirarAnimacao,
    passar6Segundos,
    mostrarCaixaDaPedra,
    caixaCheia,
  ],
  // ⭐ A próxima cena `jeito-*` AQUI.
}

export const CAMINHOS_LIVRES_JEITO: Partial<Record<SceneId, SceneAction[]>> = {
  // Na ordem do Zappy, com a animação ligada ANTES de voltar ao 32 (o fogo passa a pulsar no 32).
  'jeito-folha-quadros': [
    imagemSimples,
    quadro32,
    quadro16,
    animar,
    quadro32,
    mostrarCaixa,
    imagemSimples,
  ],
  // Na ordem do Zappy: a mudança da velocidade conta com as pedras de 3 s girando na tela, e o
  // trecho sem animação compara com o trecho animado das mesmas escolhas (o de depois do 16).
  'jeito-pedras-animadas': [
    passar6Segundos,
    nascerA3,
    passar6Segundos,
    pedrasQps16,
    passar6Segundos,
    tirarAnimacao,
    passar6Segundos,
    mostrarCaixaDaPedra,
    caixaCheia,
  ],
  // ⭐ A próxima cena `jeito-*` AQUI.
}
