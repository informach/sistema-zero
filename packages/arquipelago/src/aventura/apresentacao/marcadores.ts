import { type Camera, Vector3 } from 'three'
import type { Consulta, Terreno } from '../contratos'

/** Os elementos vivem tanto quanto a sessão. Projeções não retêm a posição do avatar. */
export function marcadores(buscar: Consulta, land: Terreno, orientar?: (cam: Camera) => void) {
  const pin = buscar('#pin'),
    indicador = buscar('#passageiro'),
    compass = buscar('#finder')
  const ponto = new Vector3()
  function mostrar(no: HTMLElement, mostrar: boolean) {
    if (no.hidden === mostrar) no.hidden = !mostrar
  }
  function posicionar(no: HTMLElement) {
    const left = (ponto.x + 1) * 50 + '%',
      top = (1 - ponto.y) * 50 + '%'
    if (no.style.left !== left) no.style.left = left
    if (no.style.top !== top) no.style.top = top
  }
  return {
    passageiro(fixa: boolean, posicao: Vector3, cam: Camera, altura: number) {
      mostrar(indicador, fixa)
      if (!fixa) return
      ponto.copy(posicao)
      ponto.y += 1.7
      ponto.project(cam)
      const abaixo = ((1 - ponto.y) * altura) / 2 < 109
      indicador.classList.toggle('abaixo', abaixo)
      if (abaixo) ponto.copy(posicao).project(cam)
      posicionar(indicador)
    },
    destino(ativo: boolean, cam: Camera) {
      orientar?.(cam)
      if (ativo) ponto.set(10, land(10, 26) + 3.8, 26).project(cam)
      const visivel = ativo && ponto.z < 1 && Math.abs(ponto.x) < 0.96 && Math.abs(ponto.y) < 0.76
      mostrar(pin, visivel)
      if (visivel) posicionar(pin)
    },
    bussola(angulo?: number, distancia?: number) {
      mostrar(compass, angulo !== undefined)
      if (angulo === undefined || distancia === undefined) return
      const seta = compass.firstElementChild,
        texto = compass.lastChild
      if (seta instanceof HTMLElement || seta instanceof SVGElement)
        seta.style.transform = 'rotate(' + angulo + 'rad)'
      const legenda = 'Baú · ' + Math.round(distancia) + ' m'
      if (texto && texto.textContent !== legenda) texto.textContent = legenda
    },
  }
}
