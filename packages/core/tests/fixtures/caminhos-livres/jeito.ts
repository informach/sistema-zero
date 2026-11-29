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

/* ── jeito-vetor-formas (Aula 4) ──────────────────────────────────────────────────────────────── */
export const ponto2: SceneAction = { type: 'jeito-vetor-ponto', ponto: 2 }
export const ponto3: SceneAction = { type: 'jeito-vetor-ponto', ponto: 3 }
export const pontoDaPonta: SceneAction = { type: 'jeito-vetor-ponto', ponto: 1 }
export const emCurva: SceneAction = { type: 'jeito-vetor-curva', on: true }
export const emReta: SceneAction = { type: 'jeito-vetor-curva', on: false }
export const abrirCaminho: SceneAction = { type: 'jeito-vetor-caminho', aberto: true }
export const fecharCaminho: SceneAction = { type: 'jeito-vetor-caminho', aberto: false }
export const preenchimentoMarrom: SceneAction = { type: 'jeito-vetor-preenchimento', cor: 'marrom' }
export const preenchimentoSemCor: SceneAction = {
  type: 'jeito-vetor-preenchimento',
  cor: 'sem-cor',
}
export const contornoSemCor: SceneAction = { type: 'jeito-vetor-contorno', cor: 'sem-cor' }
export const contornoLaranja: SceneAction = { type: 'jeito-vetor-contorno', cor: 'laranja' }
export const tamanho48: SceneAction = { type: 'jeito-vetor-tamanho', tamanho: 48 }
export const tamanho128: SceneAction = { type: 'jeito-vetor-tamanho', tamanho: 128 }
export const tamanho192: SceneAction = { type: 'jeito-vetor-tamanho', tamanho: 192 }

/* ── jeito-camadas (Aula 5) ───────────────────────────────────────────────────────────────────── */
export const escolherChama: SceneAction = { type: 'jeito-camadas-escolher', forma: 'chama' }
export const escolherCrateras: SceneAction = { type: 'jeito-camadas-escolher', forma: 'crateras' }
export const escolherPedra: SceneAction = { type: 'jeito-camadas-escolher', forma: 'pedra' }
export const paraAFrente: SceneAction = { type: 'jeito-camadas-frente' }
export const paraOFundo: SceneAction = { type: 'jeito-camadas-fundo' }
export const quadro2Nada: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'nada' }
export const quadro2Detalhes: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'detalhes' }
export const quadro2Inteira: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'inteira' }
export const reproduzir: SceneAction = { type: 'jeito-camadas-previa', on: true }
export const pararPrevia: SceneAction = { type: 'jeito-camadas-previa', on: false }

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
  // O ponto 2 em curva, o caminho aberto e fechado, as duas cores e a pedra ampliada.
  'jeito-vetor-formas': [
    ponto2,
    emCurva,
    abrirCaminho,
    fecharCaminho,
    preenchimentoMarrom,
    contornoSemCor,
    tamanho128,
  ],
  // A pedra na frente, a chama no fundo e o quadro 2 com os detalhes e com a pedra inteira.
  'jeito-camadas': [
    escolherPedra,
    paraAFrente,
    escolherChama,
    paraOFundo,
    quadro2Detalhes,
    reproduzir,
    quadro2Inteira,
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
  // Na ordem do Zappy, com o Contorno trocado antes do Preenchimento e a Prévia parada no meio.
  'jeito-vetor-formas': [
    ponto3,
    emCurva,
    abrirCaminho,
    fecharCaminho,
    contornoSemCor,
    preenchimentoMarrom,
    tamanho192,
  ],
  'jeito-camadas': [
    escolherPedra,
    paraAFrente,
    escolherChama,
    paraOFundo,
    quadro2Detalhes,
    reproduzir,
    pararPrevia,
    quadro2Inteira,
    reproduzir,
  ],
  // ⭐ A próxima cena `jeito-*` AQUI.
}
