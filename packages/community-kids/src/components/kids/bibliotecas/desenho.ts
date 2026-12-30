import type { DesenhoDaEtapa } from './etapa-com-mapa'
import { MAPAS, type MapaDesenhado } from './mapas'
import { moduloDeComputacao } from './mapas/modulo-de-computacao'

export type Desenho = { desenho: MapaDesenhado }

/** Só arte pública, uma chave por faixa, matéria e nível. Nunca armazena histórico ou acesso. */
const desenhos = new Map<string, Promise<Desenho>>()

export function lerDesenho({ faixa, materia, nivel }: DesenhoDaEtapa): Promise<Desenho> {
  const chave = [faixa, materia, nivel].join('/')
  const atual = desenhos.get(chave)
  if (atual) return atual
  const carregar = MAPAS[faixa][materia]
  const abrir = () => (materia === 'computacao' ? moduloDeComputacao(faixa, carregar) : carregar())
  // Uma interrupção ao baixar a arte não deve tirar a criança do mapa. A antecipação
  // e a tela compartilham uma única repetição. Nenhum pedido de progresso é repetido.
  const pedido = abrir()
    .catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return abrir()
    })
    .then(({ default: niveis }) => ({ desenho: niveis[nivel] }))
  desenhos.set(chave, pedido)
  // Uma falha antecipada não pode impedir uma nova leitura no mapa ou em "Tentar de novo".
  void pedido.catch(() => desenhos.delete(chave))
  return pedido
}
