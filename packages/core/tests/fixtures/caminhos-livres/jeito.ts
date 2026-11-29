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

/* ── jeito-pixel-grade (Aula 2) ───────────────────────────────────────────────────────────────── */
export const espelhoLigado: SceneAction = { type: 'jeito-pixel-espelho', on: true }
export const espelhoDesligado: SceneAction = { type: 'jeito-pixel-espelho', on: false }
export const pintarAsa: SceneAction = { type: 'jeito-pixel-pintar' }
export const limparGrade: SceneAction = { type: 'jeito-pixel-limpar' }
export const abrirBuraco: SceneAction = { type: 'jeito-pixel-borda', buraco: true }
export const fecharBuraco: SceneAction = { type: 'jeito-pixel-borda', buraco: false }
export const baldeDeTinta: SceneAction = { type: 'jeito-pixel-balde' }
export const tamanhoDoJogo: SceneAction = { type: 'jeito-pixel-tamanho', tamanho: 'jogo' }
export const tamanhoDoDesenho: SceneAction = { type: 'jeito-pixel-tamanho', tamanho: 'desenho' }

/* ── jeito-quadros (Aula 3) ───────────────────────────────────────────────────────────────────── */
export const quadrosIguais: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'igual' }
export const mudarSoOFogo: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'fogo' }
export const mudarANaveInteira: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'corpo' }
export const tocarPrevia: SceneAction = { type: 'jeito-quadros-tocar', on: true }
export const pararPrevia: SceneAction = { type: 'jeito-quadros-tocar', on: false }
export const fps4: SceneAction = { type: 'jeito-quadros-fps', fps: 4 }
export const fps8: SceneAction = { type: 'jeito-quadros-fps', fps: 8 }
export const fps16: SceneAction = { type: 'jeito-quadros-fps', fps: 16 }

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
  // O espelho e a asa, o balde na forma fechada, o buraco e o balde de novo, e o tamanho do jogo.
  'jeito-pixel-grade': [
    espelhoLigado,
    pintarAsa,
    baldeDeTinta,
    abrirBuraco,
    baldeDeTinta,
    tamanhoDoJogo,
  ],
  // A Prévia com os quadros iguais, o fogo e a nave inteira com ela tocando, e a velocidade dobrada.
  'jeito-quadros': [tocarPrevia, mudarSoOFogo, mudarANaveInteira, fps16],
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
  // Na ordem do Zappy, com uma asa pintada SEM o espelho antes (a cópia aparece ao ligar e pintar).
  'jeito-pixel-grade': [
    pintarAsa,
    espelhoLigado,
    pintarAsa,
    baldeDeTinta,
    abrirBuraco,
    baldeDeTinta,
    tamanhoDoJogo,
  ],
  // Na ordem do Zappy, parando a Prévia entre os testes e trocando a velocidade com o fogo tocando.
  'jeito-quadros': [
    tocarPrevia,
    pararPrevia,
    mudarSoOFogo,
    tocarPrevia,
    mudarANaveInteira,
    mudarSoOFogo,
    fps16,
  ],
  // ⭐ A próxima cena `jeito-*` AQUI.
}
