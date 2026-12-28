import type { DesenhoDaEtapa } from './etapa-com-mapa'
import { MAPAS, type MapaDesenhado } from './mapas'

export type Desenho = { desenho: MapaDesenhado; cena?: string }

/** Só arte pública, uma chave por faixa, matéria e nível. Nunca armazena histórico ou acesso. */
const desenhos = new Map<string, Promise<Desenho>>()

export function lerDesenho({ faixa, materia, nivel }: DesenhoDaEtapa): Promise<Desenho> {
  const chave = [faixa, materia, nivel].join('/')
  const atual = desenhos.get(chave)
  if (atual) return atual
  const pedido = MAPAS[faixa][materia]().then(async ({ default: niveis }) => {
    const desenho = niveis[nivel]
    if (!desenho.cena) return { desenho }
    const resposta = await fetch(`/mapas/${desenho.cena}.svg`)
    if (!resposta.ok || resposta.redirected) throw new Error('O mar do mapa não veio.')
    return { desenho, cena: await resposta.text() }
  })
  desenhos.set(chave, pedido)
  // Uma falha antecipada não pode impedir uma nova leitura no mapa ou em "Tentar de novo".
  void pedido.catch(() => desenhos.delete(chave))
  return pedido
}
