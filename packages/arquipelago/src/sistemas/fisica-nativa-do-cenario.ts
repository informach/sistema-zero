import { transformacaoNativa, transformarFundacao } from '../geometria/transformacao'

export { transformacaoNativa }

import type { PerfilDoCenario } from './perfil-de-cenario'

/** Reutiliza as dimensões dos troncos e fundações do piloto existente. */
export function prepararFisicaNativa(perfil: Pick<PerfilDoCenario, 'fisicas'>) {
  const troncos = [],
    fundacoes = [],
    externos = new Set<string>()
  for (const f of perfil.fisicas) {
    if (f.tipo === 'nenhuma') externos.add(f.entidade)
    if (f.tipo !== 'tronco' && !f.fundacao) continue
    const t = transformacaoNativa(f.matriz)
    if (f.tipo === 'tronco') {
      if (Math.abs(t.escala.x - t.escala.z) > 1e-6)
        throw Error('O tronco nativo precisa de escala horizontal uniforme.')
      externos.add(f.entidade)
      troncos.push({
        id: f.entidade,
        posicao: t.posicao.toArray(),
        giro: t.giro,
        meiaAltura: 0.9 * t.escala.y,
        raio: (f.raioDoTronco ?? 0.23) * t.escala.x,
      })
    }
    if (f.fundacao) {
      const { centro, metade } = transformarFundacao(f.fundacao, f.matriz, t.escala)
      fundacoes.push({
        id: f.entidade,
        centro: centro.toArray(),
        metade: metade.toArray(),
        giro: t.giro,
      })
    }
  }
  return { troncos, fundacoes, externos }
}
