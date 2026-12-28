import { nivelDeComputacao } from '../computacao/catalogo'
import { anteciparTela } from '../computacao/tela'
import { lerDesenho } from './desenho'
import { type DesenhoDaEtapa, mapaDaEtapa } from './etapa-com-mapa'

// Usar a mesma importação na janela, no clique e na montagem. Uma única divisão de código.
export const carregarMapaComputacao = () =>
  import('../computacao/mapa').then((m) => m.MapaComputacao)

/** Apenas os módulos estáticos desta etapa, em paralelo com as leituras autorizadas do mapa. */
export function prepararMapa(desenho: DesenhoDaEtapa, momento: 'janela' | 'abrir' = 'abrir') {
  void lerDesenho(desenho)
  const { faixa, materia } = desenho
  if (materia === 'computacao') {
    const nivel = nivelDeComputacao(faixa, desenho.nivel)
    if (nivel) {
      void carregarMapaComputacao().catch(() => undefined)
      if (momento === 'abrir') anteciparTela(nivel)
    }
  } else if (faixa === 'explorador' && materia === 'financas')
    void import('./mapa-da-vila').catch(() => undefined)
  else if (faixa !== 'faisca' && faixa !== 'explorador') {
    if (materia === 'matematica')
      void import('../construtor/matematica/mapa').catch(() => undefined)
    else void import('./mapa-das-financas').catch(() => undefined)
  }
}

export function prepararEtapa(
  atividades: Parameters<typeof mapaDaEtapa>[0],
  momento: 'janela' | 'abrir' = 'abrir',
) {
  const mapa = mapaDaEtapa(atividades)
  if (mapa) prepararMapa(mapa.desenho, momento)
  return mapa?.adiantarAcesso ?? false
}
