/**
 * As CAMADAS do Pinta do Construtor (proposta "Pinta e Molda para o Construtor", 17/12/2026,
 * prancha 2 do canvas): até seis, com nome digitado, olho, cadeado, Subir, Descer e Tirar.
 *
 * A camada é um GRUPO: o `id` dela é o `groupId` das formas que ela guarda, o mesmo em todos os
 * quadros de todas as animações. O nome e o cadeado moram em `asset.vectorLayers` (formato novo,
 * `PintaVectorLayer`; a ORDEM da lista é a das camadas, do fundo para a frente). O olho é o
 * `hidden` das formas (some de todo export, como a parte do Explorador).
 *
 * ⭐ Desenhos sem `vectorLayers` (os antigos, ou os de outras faixas) mostram uma linha por grupo
 * que já existe, com o nome "Camada N" pedindo um nome. A lista só é GRAVADA quando a criança age
 * nas camadas (nome, olho, cadeado, ordem, tirar, nova): abrir um desenho não muda o arquivo.
 *
 * Toda ação vale para TODOS os quadros de TODAS as animações e devolve UM desenho novo (um commit,
 * um desfazer), no molde do `withAnimation` de `animation/frames.ts`. Devolve o MESMO desenho
 * quando nada muda (é como a tela sabe que a ação foi recusada). Só dados e funções puras.
 */
import type {
  PintaVectorLayer,
  VectorBackgroundAsset,
  VectorFrame,
  VectorSpriteAsset,
} from '../../../core/project'
import type { VectorShape } from '../../../vector/model'

/** O canvas: até seis camadas ("Nova" desliga na sexta). */
export const CAMADAS_MAX = 6
/** O campo do nome (o `maxlength` do canvas). */
export const NOME_CAMADA_MAX = 16

export type DesenhoComCamadas = VectorSpriteAsset | VectorBackgroundAsset

export function temCamadas(asset: { kind: string }): asset is DesenhoComCamadas {
  return asset.kind === 'vector-sprite' || asset.kind === 'vector-background'
}

/** Uma linha do painel. */
export interface CamadaVista {
  id: string
  name: string
  /** Travada: o cadeado da lista ou todas as formas dela trancadas. */
  locked: boolean
  /** Escondida: tem formas e todas estão escondidas. */
  hidden: boolean
  /** O nome ainda é o automático ("Camada 3"): o Conferir pede um nome. */
  semNome: boolean
  /** Já está em `vectorLayers` (senão é um grupo que o desenho trouxe). */
  guardada: boolean
  /** Inventor (17/12/2026): o grupo de camadas a que ela pertence (só quando há). */
  groupId?: string
}

const NOME_AUTOMATICO = /^Camada \d+$/

export function nomeAutomatico(numero: number): string {
  return `Camada ${numero}`
}

export function nomeEhAutomatico(nome: string): boolean {
  return NOME_AUTOMATICO.test(nome.trim())
}

/** Todos os quadros do desenho: o cenário tem um; o personagem, os de todas as animações. */
export function quadrosDoDesenho(asset: DesenhoComCamadas): VectorFrame[] {
  if (asset.kind === 'vector-background') return [asset.shapes]
  return asset.animations.flatMap((animation) => animation.frames as VectorFrame[])
}

/**
 * Aplica `update` em cada quadro de cada animação. Devolve o MESMO desenho quando nenhum quadro
 * mudou (por referência) e só troca as animações tocadas.
 */
export function emTodosOsQuadros<A extends DesenhoComCamadas>(
  asset: A,
  update: (shapes: VectorFrame) => VectorFrame,
): A {
  if (asset.kind === 'vector-background') {
    const shapes = update(asset.shapes)
    return shapes === asset.shapes ? asset : ({ ...asset, shapes } as A)
  }
  let mudou = false
  const animations = asset.animations.map((animation) => {
    let tocou = false
    const frames = animation.frames.map((frame) => {
      const next = update(frame as VectorFrame)
      if (next !== frame) tocou = true
      return next
    })
    if (!tocou) return animation
    mudou = true
    return { ...animation, frames }
  })
  return mudou ? ({ ...asset, animations } as A) : asset
}

function formasDoGrupo(asset: DesenhoComCamadas, id: string): VectorShape[] {
  return quadrosDoDesenho(asset).flatMap((frame) => frame.filter((shape) => shape.groupId === id))
}

/** Os grupos do desenho na ordem em que aparecem (do fundo para a frente, quadro a quadro). */
function gruposDoDesenho(asset: DesenhoComCamadas): string[] {
  const vistos: string[] = []
  for (const frame of quadrosDoDesenho(asset))
    for (const shape of frame)
      if (shape.groupId && !vistos.includes(shape.groupId)) vistos.push(shape.groupId)
  return vistos
}

/**
 * As linhas do painel, do fundo para a frente: as camadas guardadas, na ordem delas, e depois os
 * grupos que o desenho tem e a lista não conhece (o desenho antigo, uma cópia), com o nome
 * automático "Camada N".
 */
export function camadasDoDesenho(asset: DesenhoComCamadas): CamadaVista[] {
  const guardadas = asset.vectorLayers ?? []
  const ids = new Set(guardadas.map((layer) => layer.id))
  const linhas: Array<PintaVectorLayer & { guardada: boolean }> = guardadas.map((layer) => ({
    ...layer,
    guardada: true,
  }))
  for (const grupo of gruposDoDesenho(asset)) {
    if (ids.has(grupo)) continue
    linhas.push({ id: grupo, name: nomeAutomatico(linhas.length + 1), guardada: false })
  }
  return linhas.map((layer) => {
    const formas = formasDoGrupo(asset, layer.id)
    return {
      id: layer.id,
      name: layer.name,
      locked:
        layer.locked === true ||
        (formas.length > 0 && formas.every((shape) => shape.locked === true)),
      hidden: formas.length > 0 && formas.every((shape) => shape.hidden === true),
      semNome: nomeEhAutomatico(layer.name),
      guardada: layer.guardada,
      ...(layer.groupId ? { groupId: layer.groupId } : {}),
    }
  })
}

/** A lista que vai para o arquivo, a partir das linhas do painel. */
export function paraGravar(linhas: readonly CamadaVista[]): PintaVectorLayer[] {
  return linhas.map(({ id, name, locked, groupId }) => ({
    id,
    name,
    ...(locked ? { locked: true } : {}),
    ...(groupId ? { groupId } : {}),
  }))
}

export type AcaoNasCamadas =
  /** `grupo` (Inventor): a camada nova já nasce no grupo. */
  | { tipo: 'nova'; id: string; nome?: string; grupo?: string }
  | { tipo: 'nome'; id: string; nome: string }
  | { tipo: 'olho'; id: string }
  | { tipo: 'cadeado'; id: string }
  /** `1` sobe (vai para a frente), `-1` desce (vai para trás). */
  | { tipo: 'ordem'; id: string; passo: 1 | -1 }
  | { tipo: 'tirar'; id: string }

function semChave(shape: VectorShape, chave: 'hidden' | 'locked'): VectorShape {
  if (shape[chave] !== true) return shape
  if (chave === 'hidden') {
    const { hidden: _hidden, ...resto } = shape
    return resto as VectorShape
  }
  const { locked: _locked, ...resto } = shape
  return resto as VectorShape
}

function marcarGrupo(
  frame: VectorFrame,
  id: string,
  chave: 'hidden' | 'locked',
  ligar: boolean,
): VectorFrame {
  let mudou = false
  const next = frame.map((shape) => {
    if (shape.groupId !== id) return shape
    if (ligar) {
      if (shape[chave] === true) return shape
      mudou = true
      return { ...shape, [chave]: true } as VectorShape
    }
    const sem = semChave(shape, chave)
    if (sem !== shape) mudou = true
    return sem
  })
  return mudou ? next : frame
}

/**
 * Reordena um quadro pela ordem das camadas: as posições ocupadas por formas de camada são
 * "vagas", preenchidas pelas mesmas formas ordenadas pela camada (estável dentro de cada uma). As
 * formas soltas, sem camada, ficam onde estavam.
 */
export function ordenarQuadro(frame: VectorFrame, ordem: readonly string[]): VectorFrame {
  const posicao = new Map(ordem.map((id, index) => [id, index]))
  const vagas: number[] = []
  const formas: VectorShape[] = []
  frame.forEach((shape, index) => {
    if (shape.groupId !== undefined && posicao.has(shape.groupId)) {
      vagas.push(index)
      formas.push(shape)
    }
  })
  const ordenadas = formas
    .map((shape, index) => ({ shape, index }))
    .sort(
      (a, b) =>
        (posicao.get(a.shape.groupId as string) ?? 0) -
          (posicao.get(b.shape.groupId as string) ?? 0) || a.index - b.index,
    )
    .map((item) => item.shape)
  if (ordenadas.every((shape, index) => shape === formas[index])) return frame
  const next = [...frame]
  vagas.forEach((vaga, index) => {
    next[vaga] = ordenadas[index] as VectorShape
  })
  return next
}

/**
 * Aplica uma ação nas camadas, em todos os quadros, num desenho novo (um commit). Devolve o MESMO
 * desenho quando a ação não se aplica: camada que não existe, nome vazio ou igual, sétima camada,
 * subir a de cima, tirar a travada ou a única. `max` é o teto da tela (6 no Construtor, 12 no
 * Inventor).
 */
export function acaoNasCamadas<A extends DesenhoComCamadas>(
  asset: A,
  acao: AcaoNasCamadas,
  max: number = CAMADAS_MAX,
): A {
  const linhas = camadasDoDesenho(asset)
  const index = linhas.findIndex((linha) => linha.id === acao.id)

  if (acao.tipo === 'nova') {
    if (index !== -1 || linhas.length >= max) return asset
    const nome = (acao.nome ?? '').trim().slice(0, NOME_CAMADA_MAX)
    const nova: CamadaVista = {
      id: acao.id,
      name: nome || nomeAutomatico(linhas.length + 1),
      locked: false,
      hidden: false,
      semNome: !nome,
      guardada: true,
      ...(acao.grupo ? { groupId: acao.grupo } : {}),
    }
    // A nova entra em cima de todas (na frente), como no canvas.
    return { ...asset, vectorLayers: paraGravar([...linhas, nova]) }
  }

  const linha = linhas[index]
  if (!linha) return asset

  if (acao.tipo === 'nome') {
    const nome = acao.nome.trim().slice(0, NOME_CAMADA_MAX)
    if (!nome || (nome === linha.name && linha.guardada)) return asset
    return {
      ...asset,
      vectorLayers: paraGravar(
        linhas.map((item) => (item.id === linha.id ? { ...item, name: nome } : item)),
      ),
    }
  }

  if (acao.tipo === 'olho') {
    const esconder = !linha.hidden
    const next = emTodosOsQuadros(asset, (frame) =>
      marcarGrupo(frame, linha.id, 'hidden', esconder),
    )
    // Camada vazia: não há o que esconder.
    if (next === asset) return asset
    return { ...next, vectorLayers: paraGravar(linhas) }
  }

  if (acao.tipo === 'cadeado') {
    const travar = !linha.locked
    const next = emTodosOsQuadros(asset, (frame) => marcarGrupo(frame, linha.id, 'locked', travar))
    return {
      ...next,
      vectorLayers: paraGravar(
        linhas.map((item) => (item.id === linha.id ? { ...item, locked: travar } : item)),
      ),
    }
  }

  if (acao.tipo === 'ordem') {
    const alvo = index + acao.passo
    if (alvo < 0 || alvo >= linhas.length) return asset
    const novas = [...linhas]
    novas[index] = linhas[alvo] as CamadaVista
    novas[alvo] = linha
    const ordem = novas.map((item) => item.id)
    const next = emTodosOsQuadros(asset, (frame) => ordenarQuadro(frame, ordem))
    return { ...next, vectorLayers: paraGravar(novas) }
  }

  // Tirar: a travada não sai (destrave antes, como no pixel) e a única fica.
  if (linha.locked || linhas.length <= 1) return asset
  const next = emTodosOsQuadros(asset, (frame) =>
    frame.some((shape) => shape.groupId === linha.id)
      ? frame.filter((shape) => shape.groupId !== linha.id)
      : frame,
  )
  return { ...next, vectorLayers: paraGravar(linhas.filter((item) => item.id !== linha.id)) }
}
