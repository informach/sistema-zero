/**
 * As CAMADAS EM GRUPOS do Pinta do Inventor (17/12/2026, prancha 2 do canvas "Pinta e Molda para
 * o Inventor"). Puro, sem React.
 *
 * A camada continua sendo a do Construtor (`camadas.ts`): um GRUPO de formas (`groupId` das formas
 * = `PintaVectorLayer.id`), o nome e o cadeado em `vectorLayers`, a ordem da lista = do fundo para
 * a frente. O Inventor junta camadas em grupos com nome (`vectorLayerGroups`, até 8): a camada diz
 * a que grupo pertence (`PintaVectorLayer.groupId`). O olho e o cadeado do grupo também marcam as
 * formas das camadas dele (`hidden`/`locked`), que é o que o palco e as exportações leem; mostrar o
 * grupo mostra todas as camadas dele.
 *
 * Toda ação vale para TODOS os quadros de TODAS as animações e devolve UM desenho novo (um commit,
 * um desfazer); o MESMO desenho quando nada muda (a tela sabe que a ação foi recusada).
 */
import type { PintaVectorLayerGroup } from '../../../core/project'
import { PINTA_VECTOR_LAYER_LIMITS } from '../../../core/projectConfig'
import type { VectorShape } from '../../../vector/model'
import {
  type AcaoNasCamadas,
  acaoNasCamadas,
  type CamadaVista,
  camadasDoDesenho,
  type DesenhoComCamadas,
  emTodosOsQuadros,
  ordenarQuadro,
  paraGravar,
} from './camadas'

/** O teto da tela do Inventor: 12 camadas (o leitor) e 8 grupos. */
export const INVENTOR_CAMADAS_MAX = PINTA_VECTOR_LAYER_LIMITS.maxLayers
export const INVENTOR_GRUPOS_MAX = PINTA_VECTOR_LAYER_LIMITS.maxGroups
/** O campo do nome do grupo e da camada no Inventor. */
export const INVENTOR_NOME_MAX = 24

export interface GrupoVista {
  id: string
  name: string
  hidden: boolean
  locked: boolean
  /** As camadas do grupo, da frente para o fundo. */
  camadas: CamadaVista[]
}

/** Uma linha do painel, da frente para o fundo: um grupo (com as camadas) ou uma camada solta. */
export type LinhaDoInventor =
  | { tipo: 'grupo'; grupo: GrupoVista }
  | { tipo: 'camada'; camada: CamadaVista }

export function gruposDoDesenho(asset: DesenhoComCamadas): PintaVectorLayerGroup[] {
  return asset.vectorLayerGroups ?? []
}

/**
 * As linhas do painel, da FRENTE para o fundo: cada grupo aparece no lugar da sua camada mais da
 * frente, com as camadas dele; a camada sem grupo aparece sozinha. Grupo sem camada vai no fim.
 */
export function linhasDoInventor(asset: DesenhoComCamadas): LinhaDoInventor[] {
  const camadas = camadasDoDesenho(asset)
  const grupos = gruposDoDesenho(asset)
  const linhas: LinhaDoInventor[] = []
  const vistos = new Set<string>()
  for (const camada of [...camadas].reverse()) {
    const grupo = camada.groupId ? grupos.find((item) => item.id === camada.groupId) : undefined
    if (!grupo) {
      linhas.push({ tipo: 'camada', camada })
      continue
    }
    if (vistos.has(grupo.id)) continue
    vistos.add(grupo.id)
    linhas.push({ tipo: 'grupo', grupo: grupoVista(grupo, camadas) })
  }
  for (const grupo of grupos)
    if (!vistos.has(grupo.id)) linhas.push({ tipo: 'grupo', grupo: grupoVista(grupo, camadas) })
  return linhas
}

function grupoVista(grupo: PintaVectorLayerGroup, camadas: readonly CamadaVista[]): GrupoVista {
  const doGrupo = camadas.filter((camada) => camada.groupId === grupo.id).reverse()
  return {
    id: grupo.id,
    name: grupo.name,
    hidden: grupo.hidden === true || (doGrupo.length > 0 && doGrupo.every((c) => c.hidden)),
    locked: grupo.locked === true,
    camadas: doGrupo,
  }
}

/** O grupo da camada (ou `null`, solta). */
export function grupoDaCamada(asset: DesenhoComCamadas, camadaId: string): GrupoVista | null {
  const camada = camadasDoDesenho(asset).find((item) => item.id === camadaId)
  if (!camada?.groupId) return null
  for (const linha of linhasDoInventor(asset))
    if (linha.tipo === 'grupo' && linha.grupo.id === camada.groupId) return linha.grupo
  return null
}

export type AcaoNoInventor =
  | AcaoNasCamadas
  /** Novo grupo levando a camada escolhida (sai do grupo de antes). */
  | { tipo: 'novoGrupo'; camada: string; grupo: string; nome: string }
  | { tipo: 'nomeGrupo'; grupo: string; nome: string }
  | { tipo: 'olhoGrupo'; grupo: string }
  | { tipo: 'cadeadoGrupo'; grupo: string }
  /** `-1` vai para a frente (sobe na lista), `1` vai para trás (desce). */
  | { tipo: 'ordemGrupo'; grupo: string; passo: 1 | -1 }
  | { tipo: 'ordemCamada'; camada: string; passo: 1 | -1 }

function marcarCamadas(
  frame: readonly VectorShape[],
  ids: ReadonlySet<string>,
  chave: 'hidden' | 'locked',
  ligar: boolean,
): VectorShape[] {
  let mudou = false
  const next = frame.map((shape) => {
    if (!shape.groupId || !ids.has(shape.groupId)) return shape
    if (ligar) {
      if (shape[chave] === true) return shape
      mudou = true
      return { ...shape, [chave]: true } as VectorShape
    }
    if (shape[chave] !== true) return shape
    mudou = true
    const copia = { ...shape } as Record<string, unknown>
    delete copia[chave]
    return copia as unknown as VectorShape
  })
  return mudou ? next : (frame as VectorShape[])
}

/** A ordem nova das camadas (do fundo para a frente) em todos os quadros, num desenho novo. */
function reordenar<A extends DesenhoComCamadas>(
  asset: A,
  linhas: readonly CamadaVista[],
  grupos: readonly PintaVectorLayerGroup[],
): A {
  const ordem = linhas.map((linha) => linha.id)
  const next = emTodosOsQuadros(asset, (frame) => ordenarQuadro(frame, ordem))
  return { ...next, vectorLayers: paraGravar(linhas), vectorLayerGroups: [...grupos] }
}

function comGrupos<A extends DesenhoComCamadas>(
  asset: A,
  grupos: readonly PintaVectorLayerGroup[],
): A {
  const { vectorLayerGroups: _old, ...rest } = asset
  return (grupos.length ? { ...rest, vectorLayerGroups: [...grupos] } : rest) as A
}

/**
 * Aplica uma ação nas camadas ou nos grupos do Inventor. As ações de camada são as do Construtor
 * (`acaoNasCamadas`) com o teto de 12; as de grupo moram aqui.
 */
export function acaoNoInventor<A extends DesenhoComCamadas>(asset: A, acao: AcaoNoInventor): A {
  const grupos = gruposDoDesenho(asset)
  const camadas = camadasDoDesenho(asset)
  switch (acao.tipo) {
    case 'novoGrupo': {
      if (grupos.length >= INVENTOR_GRUPOS_MAX) return asset
      if (grupos.some((grupo) => grupo.id === acao.grupo)) return asset
      const camada = camadas.find((item) => item.id === acao.camada)
      const nome = acao.nome.trim().slice(0, PINTA_VECTOR_LAYER_LIMITS.maxGroupNameChars)
      if (!camada || !nome) return asset
      // O grupo novo entra logo na frente do grupo de onde a camada saiu (como no canvas).
      const antigo = camada.groupId ? grupos.findIndex((g) => g.id === camada.groupId) : -1
      const novo: PintaVectorLayerGroup = { id: acao.grupo, name: nome }
      const lista = [...grupos]
      lista.splice(antigo === -1 ? lista.length : antigo, 0, novo)
      const linhas = camadas.map((item) =>
        item.id === camada.id ? { ...item, guardada: true, groupId: acao.grupo } : item,
      )
      return { ...asset, vectorLayers: paraGravar(linhas), vectorLayerGroups: lista }
    }
    case 'nomeGrupo': {
      const nome = acao.nome.trim().slice(0, PINTA_VECTOR_LAYER_LIMITS.maxGroupNameChars)
      const grupo = grupos.find((item) => item.id === acao.grupo)
      if (!grupo || !nome || nome === grupo.name) return asset
      return comGrupos(
        asset,
        grupos.map((item) => (item.id === grupo.id ? { ...item, name: nome } : item)),
      )
    }
    case 'olhoGrupo':
    case 'cadeadoGrupo': {
      const grupo = grupos.find((item) => item.id === acao.grupo)
      if (!grupo) return asset
      const chave = acao.tipo === 'olhoGrupo' ? 'hidden' : 'locked'
      const vista = grupoVista(grupo, camadas)
      const ligar = chave === 'hidden' ? !vista.hidden : !vista.locked
      const ids = new Set(vista.camadas.map((camada) => camada.id))
      const next = emTodosOsQuadros(asset, (frame) => marcarCamadas(frame, ids, chave, ligar))
      const novoGrupo: PintaVectorLayerGroup = { id: grupo.id, name: grupo.name }
      const hidden = chave === 'hidden' ? ligar : grupo.hidden === true
      const locked = chave === 'locked' ? ligar : grupo.locked === true
      if (hidden) novoGrupo.hidden = true
      if (locked) novoGrupo.locked = true
      const lista = grupos.map((item) => (item.id === grupo.id ? novoGrupo : item))
      // Destravar o grupo destrava as camadas dele também (o cadeado de cada uma vinha do grupo).
      const linhas =
        chave === 'locked' && !ligar
          ? camadasDoDesenho(next).map((item) =>
              ids.has(item.id) ? { ...item, locked: false, guardada: true } : item,
            )
          : camadasDoDesenho(next)
      return { ...next, vectorLayers: paraGravar(linhas), vectorLayerGroups: lista }
    }
    case 'ordemGrupo': {
      // Os blocos da frente para o fundo: cada grupo junto (as camadas dele seguidas) ou uma solta.
      const blocos = linhasDoInventor(asset)
      const index = blocos.findIndex(
        (linha) => linha.tipo === 'grupo' && linha.grupo.id === acao.grupo,
      )
      const alvo = index + acao.passo
      if (index === -1 || alvo < 0 || alvo >= blocos.length) return asset
      const novos = [...blocos]
      novos[index] = blocos[alvo] as LinhaDoInventor
      novos[alvo] = blocos[index] as LinhaDoInventor
      const frenteParaFundo = novos.flatMap((linha) =>
        linha.tipo === 'grupo' ? linha.grupo.camadas : [linha.camada],
      )
      const linhas = frenteParaFundo.reverse().map((item) => ({ ...item, guardada: true }))
      // A ordem dos grupos na lista acompanha a da tela (da frente para o fundo).
      const ordemDosGrupos = novos.flatMap((linha) =>
        linha.tipo === 'grupo' ? [linha.grupo.id] : [],
      )
      const listaDeGrupos = [...grupos].sort(
        (a, b) => ordemDosGrupos.indexOf(a.id) - ordemDosGrupos.indexOf(b.id),
      )
      return reordenar(asset, linhas, listaDeGrupos)
    }
    case 'ordemCamada': {
      const camada = camadas.find((item) => item.id === acao.camada)
      if (!camada) return asset
      // Dentro do grupo: troca com a vizinha DO MESMO GRUPO (da frente ou de trás). Solta: com a
      // vizinha solta da lista inteira.
      const mesmas = camadas.filter((item) => (item.groupId ?? null) === (camada.groupId ?? null))
      const posicao = mesmas.findIndex((item) => item.id === camada.id)
      // A lista é do fundo para a frente: subir (-1 na tela) é ir para o fim.
      const vizinha = mesmas[posicao - acao.passo]
      if (!vizinha) return asset
      const linhas = camadas.map((item) => ({ ...item, guardada: true }))
      const a = linhas.findIndex((item) => item.id === camada.id)
      const b = linhas.findIndex((item) => item.id === vizinha.id)
      const trocada = linhas[a] as CamadaVista
      linhas[a] = linhas[b] as CamadaVista
      linhas[b] = trocada
      return reordenar(asset, linhas, grupos)
    }
    default:
      return acaoNasCamadas(asset, acao, INVENTOR_CAMADAS_MAX)
  }
}

/** As formas (do quadro) de uma camada ou de um grupo inteiro, visíveis. */
export function formasDoAlvo(
  shapes: readonly VectorShape[],
  camadaIds: readonly string[],
): VectorShape[] {
  const ids = new Set(camadaIds)
  return shapes.filter((shape) => shape.groupId && ids.has(shape.groupId) && shape.hidden !== true)
}
