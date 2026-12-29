import { poseDasCelulas } from './montagem'
import { type DesafioEditorial, ehMalha, type Montagem } from './tipos'
export function solucaoComoMontagem(desafio: DesafioEditorial): Montagem {
  if (ehMalha(desafio)) {
    const plano = desafio.tipo === 'malha-plano'
    return {
      tipo: 'malha',
      poses: Object.fromEntries(
        desafio.pecas.map((peca) => [
          peca.id,
          poseDasCelulas(peca, desafio.solucao[peca.id] ?? [], plano),
        ]),
      ),
    }
  }
  if (desafio.tipo === 'livre-plano') return { tipo: 'livre-plano', poses: { ...desafio.solucao } }
  return { tipo: 'livre-espaco', poses: { ...desafio.solucao } }
}
