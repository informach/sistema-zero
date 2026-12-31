import { estagio, type Semente } from '@sistemazero/arquipelago-contracts'
import { useCallback } from 'react'
import { type Controle, ultimaEntrada } from '../controles/controle'
import { lojaDaConstrucao, PAINEL_DE_CONSTRUIR } from '../estado/construcao'
import { type Rastro, useJogo } from '../estado/contexto'
import type { EstadoDoJogo, LojaDoJogo } from '../estado/loja'
import { casaMoradaStore, PAINEL_DA_MORADA } from '../estado/morada'
import { type EstadoDosPassos, lojaDosPassos, PAINEL_DOS_PASSOS } from '../estado/primeiros-passos'
import type { RegistroDeInterativos } from '../mundo/interativos'
import { entradaDaObra, frenteDaEntrada } from '../sistemas/construcao/entrada'
import { LOTE_DA_CASA_GRANDE } from '../sistemas/construcao/lote'
import type { Dica } from '../sistemas/dicas'
import { primeiroPedido } from '../sistemas/primeiro-pedido'
import type { Entrada, Guia, Leitura, Passo } from '../sistemas/primeiros-passos'

/** O jeito de jogar da vez: o último dispositivo que pediu algo; antes disso, o aparelho. */
export function qualEntrada(toque: boolean, controle: Controle): Entrada {
  const u = ultimaEntrada(controle)
  if (u === 'gamepad') return 'controle'
  if (u === 'teclado') return 'teclado'
  if (u === 'toque') return 'toque'
  return toque ? 'toque' : 'teclado'
}

/** A planta da horta (a primeira semente plantada), para a fala dizer qual cresce. */
export function sementeDaHorta(s: EstadoDoJogo): Semente | null {
  return s.salvamento.horta.find((c) => c.semente)?.semente ?? null
}

/** O que a regra precisa saber, lido do jogo agora. */
export function lerJogo(
  s: EstadoDoJogo,
  p: EstadoDosPassos,
  rastro: Rastro,
  controle: Controle,
  construindo: boolean,
  agora: number,
  geladeiraNaMorada = false,
): Leitura {
  const salv = s.salvamento
  const obra = salv.construcao.casa
  const b = p.base
  return {
    portaNova: salv.casa.portaNova,
    pedido: primeiroPedido(salv, agora)?.etapa ?? null,
    temGeladeira: Boolean(salv.projetos.geladeira),
    geladeiraPosta: geladeiraNaMorada || (obra?.objetos.some((o) => o.id === 'geladeira') ?? false),
    construindo,
    menuAberto: s.menuAberto,
    alvo: s.alvo?.id ?? null,
    andou: b ? Math.hypot(rastro.x - b.x, rastro.z - b.z) : 0,
    girou: b ? b.girou : 0,
    pulou: b ? controle.pulos - b.pulos : 0,
    obra: p.obra,
  }
}

/** Para onde o Zappy voa: o interativo do lugar que a fala mostra. */
export function pontoDoGuia(
  guia: Guia,
  s: EstadoDoJogo,
  interativos: RegistroDeInterativos,
  agora: number,
): { x: number; z: number } | null {
  const de = (id: string) => {
    const it = interativos.get(id)
    return it ? { x: it.x, z: it.z } : null
  }
  if (guia === 'porta' || guia === 'casa') {
    // Na casa construída a porta nova sai de cena: o Zappy aponta a porta de entrada da obra.
    const obra = s.salvamento.construcao.casa
    const e = obra ? entradaDaObra(obra, LOTE_DA_CASA_GRANDE) : null
    return e ? frenteDaEntrada(e, 0.6) : de('porta-nova')
  }
  if (guia === 'geladeira') return de('objeto-geladeira')
  for (const c of s.salvamento.horta) {
    const f = estagio(c, agora, s.salvamento.projetos.geladeira?.ganhoEm ?? null)
    const serve =
      guia === 'canteiro-vazio'
        ? f === 'vazio'
        : guia === 'canteiro-maduro'
          ? f === 'maduro'
          : f !== 'vazio' && f !== 'maduro'
    if (serve) return de(`canteiro-${c.id}`)
  }
  return null
}

/** Nada por cima do jogo que esconda a fala (ela volta sozinha depois). */
function semNadaPorCima(s: EstadoDoJogo): boolean {
  return (
    !s.visita &&
    !s.acesso.somenteLeitura &&
    !s.tempoPausado &&
    !s.tempoAcabou &&
    !s.ferramentaAberta &&
    s.resultado === null &&
    s.corrida === null &&
    s.modo !== 'balao' &&
    s.modo !== 'barco' &&
    !s.menuAberto
  )
}

/**
 * A casa Morada (01/12/2026): o Construir dela é o painel `casa-morada` em edição, e a geladeira
 * está posta quando uma peça da casa tem a função `objeto:geladeira`.
 */
export function lerMorada(
  loja: LojaDoJogo,
  plataforma: Parameters<typeof casaMoradaStore>[1],
): { construindo: boolean; geladeira: boolean } {
  const casa = casaMoradaStore(loja, plataforma).getState()
  return {
    construindo: loja.getState().painelAberto === PAINEL_DA_MORADA && casa.open && casa.editing,
    geladeira: casa.house?.instances.some((i) => i.behavior === 'objeto:geladeira') ?? false,
  }
}

export function cartaoDoPassoPodeAparecer(s: EstadoDoJogo, passo: Passo, l: Leitura): boolean {
  if (!semNadaPorCima(s)) return false
  const painel = s.painelAberto
  if (
    painel !== null &&
    painel !== PAINEL_DE_CONSTRUIR &&
    painel !== PAINEL_DOS_PASSOS &&
    painel !== PAINEL_DA_MORADA
  )
    return false
  return passo.esperar ? passo.esperar(l) : true
}

export function cartaoDaDicaPodeAparecer(s: EstadoDoJogo, dica: Dica): boolean {
  if (!semNadaPorCima(s)) return false
  const painel = s.painelAberto
  if (painel === null || painel === PAINEL_DE_CONSTRUIR) return true
  return Boolean(dica.sobrePainel && painel.startsWith('quadro:'))
}

/** Lê o jogo agora, para os botões (fechar, escolher, começar) que mudam o tutorial. */
export function useLeitura(): () => Leitura {
  const { loja, plataforma, rastro, controle } = useJogo()
  return useCallback(() => {
    const s = loja.getState()
    const morada = lerMorada(loja, plataforma)
    const construindo =
      morada.construindo ||
      (s.painelAberto === PAINEL_DE_CONSTRUIR && lojaDaConstrucao(loja).getState().onde === 'casa')
    return lerJogo(
      s,
      lojaDosPassos(loja, plataforma).getState(),
      rastro,
      controle,
      construindo,
      Date.now(),
      morada.geladeira,
    )
  }, [loja, plataforma, rastro, controle])
}
