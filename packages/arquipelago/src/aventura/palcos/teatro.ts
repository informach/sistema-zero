import * as T from 'three'
import type { Animacao, Cena, Marca, Molde, PontoDeLuz } from './pecas'

import { lista, segmento } from './pecas'

const { sin, cos, PI } = Math
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function teatro(
  { id, x, y, z, bloco, obj, parque }: Cena,
  marca: Marca,
  linhas: (n: number, c: number) => T.Mesh[],
) {
  const espelho = bloco(-3, 2, 1, 2.6, 3, 0.2, 0x81dcff)
  const feixe = linhas(1, 0xffcd25)[0]!
  const piso = parque.piso - y
  const janela = marca(112 - x, piso + 6, -94 - z, 0, 1.1)
  const livro = obj('livro', 102 - x, piso + 1, -102 - z, 1.45)
  const molde = lista(3, (i) => marca(102 - x, piso + 3, -103 - z, i, 0.85))
  // Moldura vazada no próprio eixo entre a luneta e a roda.
  const luneta = new T.Group()
  sombraDaTorre()
  function sombraDaTorre() {
    espelho.parent!.add(luneta)
    const linha = []
    for (let j = 0; j <= 10; j++) {
      const r = j % 2 ? 0.18 : 0.38,
        ang = (PI * j) / 5
      linha.push(new T.Vector3(r * sin(ang), r * cos(ang), 0))
    }
    const trajeto = new T.CatmullRomCurve3(linha)
    const aro = new T.Mesh(
      new T.TubeGeometry(trajeto, 80, 0.024, 5),
      new T.MeshBasicMaterial({ color: 0xffbb17 }),
    )
    luneta.add(aro)
  }
  luneta.position.set(101.65 - x, piso + 11, -104 - z)
  const palco = bloco(112 - x, piso + 0.21, -80 - z, 7, 0.36, 3.4, 0x9b6438)
  const sombras = lista(3, (i) => marca(112 - x, piso + 0.45, -80 - z, i, 1.55))
  for (const o of sombras) o.rotation.x = -PI / 2
  return (d: Molde<9 | 22>, t: number, a?: Animacao | null) => {
    espelho.rotation.y = (d.angulo - 1) * 0.71
    espelho.visible = id === 9 && d.etapa === 0
    feixe.visible = id === 9 && !!a && d.etapa <= 1
    segmento(feixe, -3, 2, 1, 112 - x + (d.angulo - 1) * 55, piso + 6, -94 - z)
    janela.visible = d.etapa === 1
    livro.visible = d.etapa === 2
    molde.forEach((o, i) => {
      o.visible = livro.visible && i === d.molde
    })
    luneta.visible = d.etapa === 3
    luneta.position.x = 101.65 - x + (d.janela - 1) * 0.55
    luneta.rotation.z = (d.torre - 1) * 0.84
    palco.visible = d.etapa === 4
    sombras.forEach((o, i) => {
      o.visible = palco.visible && d.finale === i
    })
  }
}
