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

/* ── jeito-aparencia-regra (Aula 1) ───────────────────────────────────────────────────────────── */
export const aparenciaEnter: SceneAction = { type: 'jeito-aparencia-enter' }
export const aparenciaAcertar: SceneAction = { type: 'jeito-aparencia-acertar' }
export const aparenciaBatida: SceneAction = { type: 'jeito-aparencia-batida' }
export const aparenciaRecomecar: SceneAction = { type: 'jeito-aparencia-recomecar' }
export const aparenciaCaixa: SceneAction = { type: 'jeito-aparencia-caixa', on: true }
export const aparenciaSemCaixa: SceneAction = { type: 'jeito-aparencia-caixa', on: false }
export const naveFalcao: SceneAction = { type: 'jeito-aparencia-nave', nave: 'falcao' }
export const naveArraia: SceneAction = { type: 'jeito-aparencia-nave', nave: 'arraia' }
export const naveCometa: SceneAction = { type: 'jeito-aparencia-nave', nave: 'cometa' }
export const cenarioNebulosa: SceneAction = { type: 'jeito-aparencia-cenario', cenario: 'nebulosa' }
export const tituloRota: SceneAction = {
  type: 'jeito-aparencia-titulo',
  titulo: 'ROTA DO MEU JEITO',
}
export const tituloOriginal: SceneAction = {
  type: 'jeito-aparencia-titulo',
  titulo: 'NAVE CONTRA ASTEROIDES',
}
export const meta5: SceneAction = { type: 'jeito-aparencia-meta', meta: 5 }
export const meta10: SceneAction = { type: 'jeito-aparencia-meta', meta: 10 }
export const meta20: SceneAction = { type: 'jeito-aparencia-meta', meta: 20 }
const acertos = (n: number): SceneAction[] => Array.from({ length: n }, () => aparenciaAcertar)

/* ── jeito-versao-publicada (Aula 8) ──────────────────────────────────────────────────────────── */
export const publicar: SceneAction = { type: 'jeito-publicada-publicar' }
export const fraseNova: SceneAction = {
  type: 'jeito-publicada-frase',
  frase: 'Voei com a minha nave do meu jeito!',
}
export const fraseOriginal: SceneAction = {
  type: 'jeito-publicada-frase',
  frase: 'Boa viagem, comandante!',
}
export const publicadaEnter: SceneAction = { type: 'jeito-publicada-enter' }
export const publicadaAcertar: SceneAction = { type: 'jeito-publicada-acertar' }
export const publicadaBatida: SceneAction = { type: 'jeito-publicada-batida' }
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
export const pararPreviaDaPedra: SceneAction = { type: 'jeito-camadas-previa', on: false }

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
  // Jogar com a Falcão e com a Arraia; a caixa em duas naves; o título novo e o Enter; a meta 5
  // até a vitória.
  'jeito-aparencia-regra': [
    aparenciaEnter,
    aparenciaAcertar,
    naveArraia,
    aparenciaAcertar,
    aparenciaCaixa,
    naveCometa,
    aparenciaRecomecar,
    tituloRota,
    aparenciaEnter,
    meta5,
    ...acertos(5),
  ],
  // Publicar, mudar a frase, publicar de novo e a partida inteira (fim de jogo e recomeço).
  'jeito-versao-publicada': [
    publicar,
    fraseNova,
    publicar,
    publicadaEnter,
    publicadaBatida,
    publicadaBatida,
    publicadaBatida,
    publicadaEnter,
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
  // Na ordem do Zappy, trocando o cenário no meio (aparência que não é meta).
  'jeito-aparencia-regra': [
    aparenciaEnter,
    aparenciaAcertar,
    naveArraia,
    cenarioNebulosa,
    aparenciaBatida,
    aparenciaCaixa,
    naveFalcao,
    aparenciaRecomecar,
    tituloRota,
    aparenciaEnter,
    meta10,
    ...acertos(10),
  ],
  // Na ordem do Zappy, com a vitória de 20 acertos no teste da partida.
  'jeito-versao-publicada': [
    publicar,
    fraseNova,
    publicar,
    publicadaEnter,
    ...Array.from({ length: 20 }, () => publicadaAcertar),
    publicadaEnter,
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
    pararPreviaDaPedra,
    quadro2Inteira,
    reproduzir,
  ],
  // ⭐ A próxima cena `jeito-*` AQUI.
}
