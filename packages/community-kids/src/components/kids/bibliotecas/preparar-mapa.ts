import { prepararMapa } from './antecipar-desenho'
import { mapaDaEtapa } from './etapa-com-mapa'

export { prepararMapa }

export function prepararEtapa(
  atividades: Parameters<typeof mapaDaEtapa>[0],
  momento: 'janela' | 'abrir' = 'abrir',
) {
  const mapa = mapaDaEtapa(atividades)
  if (mapa) prepararMapa(mapa.desenho, momento)
}
