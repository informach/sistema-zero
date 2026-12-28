import { nivelDeComputacao } from '../computacao/catalogo'
import { lerDesenho } from './desenho'
import { type DesenhoDaEtapa, mapaDaEtapa } from './etapa-com-mapa'

/** Apenas os módulos estáticos desta etapa, em paralelo com as leituras autorizadas do mapa. */
export function prepararMapa(desenho: DesenhoDaEtapa) {
  void lerDesenho(desenho)
  const { faixa, materia } = desenho
  if (materia === 'computacao') {
    const nivel = nivelDeComputacao(faixa, desenho.nivel)
    if (nivel)
      void import('../computacao/mapa')
        .then(({ anteciparTela }) => anteciparTela(nivel))
        .catch(() => undefined)
  } else if (faixa === 'explorador' && materia === 'financas')
    void import('./mapa-da-vila').catch(() => undefined)
  else if (faixa !== 'faisca' && faixa !== 'explorador') {
    if (materia === 'matematica')
      void import('../construtor/matematica/mapa').catch(() => undefined)
    else void import('./mapa-das-financas').catch(() => undefined)
  }
}

export function prepararEtapa(atividades: Parameters<typeof mapaDaEtapa>[0]) {
  const mapa = mapaDaEtapa(atividades)
  if (mapa) prepararMapa(mapa.desenho)
  return mapa?.adiantarAcesso ?? false
}
