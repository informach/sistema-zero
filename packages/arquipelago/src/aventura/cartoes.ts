import * as T from 'three'
import { desenho, emblemas, type Plano, percurso, rotaRio, sequencia, tem, valor } from './autoria'
import type { Pagina } from './contratos'
import { locais } from './expedicoes'
import { pincel2D } from './recursos/canvas'
import retratos from './retratos.json'

// Apenas o projeto viaja com o perfil. A mesma ilustração é refeita no álbum e nas paredes.
const cores = ['#215cf4', '#ffb61b', '#fe5477', '#24bc96', '#7143e1']
const animais: (keyof typeof retratos)[] = ['duck', 'squirrel', 'bunny', 'deer', 'panda', 'sheep']
const cor = (k: number) => cores[k % 5]!
const cache = new Map<string, string>()
function pintar(id: number, d: Plano) {
  const tela = document.createElement('canvas')
  tela.width = 400
  tela.height = 220
  const c = pincel2D(tela)
  function caixa(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    col: string | CanvasGradient,
  ) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = col
    c.fill()
  }
  function bola(x: number, y: number, r: number, col: string) {
    caixa(x - r, y - r, 2 * r, 2 * r, r, col)
  }
  function linha(x: number, y: number, u: number, v: number, l: number, col: string) {
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.lineWidth = l
    c.strokeStyle = col
    c.stroke()
  }
  function bandeira(x: number, y: number, k: number) {
    linha(x, y, x, y - 46, 5, '#733f37')
    caixa(x, y - 48, 34, 23, 5, cor(k))
    bola(x + 16, y - 37, 6, 'white')
  }
  const noite = [1, 2, 9, 10, 19, 22].includes(id) || d.rotina === 2
  const agua = [0, 1, 2, 12, 18, 19].includes(id)
  const fundo = c.createLinearGradient(0, 0, 0, 205)
  fundo.addColorStop(0, noite ? '#26205e' : d.rotina === 1 ? '#ffa25e' : '#67cffa')
  fundo.addColorStop(1, noite ? '#9667ce' : '#fff4b2')
  caixa(0, 0, 400, 220, 0, fundo)
  bola(334, 42, 24, '#fff2a1')
  if (noite) for (let i = 1; i < 25; i++) bola((i * 71) % 399, (i * 43) % 90, 2, '#fff5cb')
  for (let i = -1; i < 7; i++)
    bola(71 * i, 188 + 21 * Math.sin(i * 4), 87, noite ? '#484391' : i % 2 ? '#4bb795' : '#288f85')
  caixa(0, 138, 400, 82, 0, agua ? (noite ? '#225796' : '#35b4db') : noite ? '#465daa' : '#8eda72')
  if (agua)
    for (let i = 1; i < 25; i++) caixa((i * 47) % 400, 143 + ((i * 31) % 75), 26, 4, 2, '#a1fff788')
  const p = [0, 1, 2]
  if (id === 0) {
    for (let j = 0; j < 42; j++) {
      const k = j / 42
      bola(29 + k * 348, 127 - 10 * rotaRio(d, k), 6, '#fff6c5')
    }
    const y = 127 - 10 * rotaRio(d, 0.5)
    c.beginPath()
    c.moveTo(152, y - 9)
    c.lineTo(251, y - 9)
    c.lineTo(227, y + 17)
    c.lineTo(173, y + 17)
    c.fillStyle = cor(valor(d, 'luz') + 1)
    c.fill()
    c.beginPath()
    c.moveTo(198, y - 11)
    c.lineTo(198, y - 59)
    c.lineTo(237, y - 11)
    c.fillStyle = 'white'
    c.fill()
    bandeira(66, 94, valor(d, 'sinal'))
    for (const x of [103, 280]) {
      linha(x, 166, x, 65, 7, '#6c4860')
      for (const i of [0, 1]) {
        const h = i === 0 ? 146 : 67
        if (valor(d, 'luz') === 2 || valor(d, 'luz') === i) bola(x, h, 20, '#fff29288')
        bola(x, h, 11, valor(d, 'luz') === 2 || valor(d, 'luz') === i ? '#fff5b3' : '#465081')
      }
    }
  } else if (id === 1 || id === 2 || id === 14 || id === 20) {
    for (const j of p) {
      const x = 88 + 112 * j
      const coberto = tem(d.folhas ?? d.baixo ?? d.telhado ?? 0, j)
      linha(x, 147, x, 88, 7, '#a56333')
      if (!noite || coberto) caixa(x - 44, 74, 88, 25, 14, coberto ? '#84ea56' : '#298568')
      if (noite) {
        const acesa = id === 1 ? !coberto : tem(d.alto ?? 0, j)
        bola(x, 78, 31, acesa ? '#ffe49366' : '#172858')
        bola(x, 78, 16, acesa ? '#ffe883' : '#948ad2')
      }
      if (id === 20) bola(x, 135, 12, cor(j))
    }
  } else if (id === 3) {
    const x = 152 + valor(d, 'vento') * 38,
      y = 90 - valor(d, 'altura') * 18
    linha(56, 180, x, y, 3, 'white')
    for (let i = 0; i <= valor(d, 'cauda') + 1; i++)
      bola(x + 7 * Math.sin(i * 4), y + 55 + i * 13, 6, cor(i))
    c.save()
    c.translate(x, y)
    c.rotate(0.785)
    caixa(-36, -36, 72, 72, 7, cor(valor(d, 'pano')))
    caixa(-32, -32, 32, 32, 3, '#fffada')
    caixa(0, 0, 32, 32, 3, '#fffada')
    c.restore()
  } else if (id === 4 || id === 21) {
    const pts = percurso(id, d)
    for (const [j, o] of pts.entries()) {
      const x = 200 + 29 * (o.x - locais[id]!.x),
        y = 187 + (o.z - pts[0]!.z) * 5 - o.h * 12
      plataforma(x, y, j)
      if (j === 6) bandeira(x, y, valor(d, 'vento'))
    }
    function plataforma(x: number, y: number, j: number) {
      caixa(x - 33, y, 66, 22, 8, '#673b47')
      caixa(x - 33, y - 5, 66, 18, 8, cor(j))
    }
  } else if (id === 5 || id === 13) {
    for (const x of [67, 321]) {
      caixa(x, 84, 21, 98, 6, '#885230')
      bola(x, 72, 47, '#17937a')
    }
    for (const j of p)
      if (tem(valor(d, 'tabuas'), j))
        caixa(
          84 + 78 * j,
          134 - valor(d, 'altura') * 17 + Math.sin(j * 1.58) * valor(d, 'cipo') * 5,
          75,
          18,
          6,
          '#ffc47c',
        )
  } else if (id === 6 || id === 7 || id === 8) {
    for (const j of p) {
      const x = 44 + 111 * j,
        k =
          id === 8
            ? [valor(d, 'bancaA'), valor(d, 'bancaB'), valor(d, 'bancaC')][j]!
            : id === 7
              ? (valor(d, 'tema') + j) % 3
              : valor(d, 'semente')
      caixa(x, 118, 91, 61, 7, '#ae6138')
      caixa(x + 8, 110, 75, 46, 3, '#ffebae')
      if (id === 6) {
        if (tem(valor(d, 'calha'), j))
          linha(x + 46, 52, x + 46, 106, 9, tem(valor(d, 'fluxo'), j) ? '#1d86fc' : '#846459')
        if (tem(valor(d, 'agua'), j)) {
          bola(x + 24, 110, 20, '#2eab54')
          bola(x + 60, 110, 20, '#318951')
        }
      } else {
        for (let i = 0; i < 5; i++) caixa(x - 5 + i * 20, 86, 21, 30, 6, i % 2 ? '#fff8dd' : cor(k))
      }
      bola(x + 45, 135, 13, cor(k + 1))
    }
    if (id === 7) {
      bandeira(65 + 110 * valor(d, 'entrada'), 80, 0)
      bandeira(89 + 110 * valor(d, 'saida'), 80, 2)
    }
  } else if (id === 9 || id === 22) {
    for (const j of p) {
      const x = 92 + j * 80,
        y = j === 1 ? 53 : 83
      caixa(x, y, 67, 179 - y, 7, '#ffca8c')
      caixa(x - 5, y, 77, 20, 4, cor(valor(d, 'molde')))
      caixa(x + 22, y + 36, 22, 40, 11, j === valor(d, 'angulo') ? '#fff7a1' : '#432d71')
    }
  } else if (id === 10 || id === 11) {
    const ordem =
      id === 10 ? sequencia(d) : [valor(d, 'quadro0'), valor(d, 'quadro1'), valor(d, 'quadro2')]
    for (const [j, k] of ordem.entries()) {
      const x = 92 + j * 106
      if (id === 11) {
        caixa(x - 47, 72, 94, 81, 5, '#fff4d3')
        caixa(x - 41, 78, 82, 69, 3, cor(k))
        if (tem(valor(d, 'versoes'), j)) bandeira(x - 25, 73, 1)
      } else {
        bola(x, 107, 50, cor(k))
        bola(x, 107, 39, '#342b76')
        for (let i = 0; i < 8; i++)
          bola(x + 45 * Math.sin(0.785 * i), 107 + 45 * Math.cos(0.785 * i), 6, 'white')
      }
      c.fillStyle = 'white'
      c.font = 'bold 28px sans-serif'
      c.textAlign = 'center'
      c.fillText(String(k + 1), x, 121)
    }
  } else if (id === 18) {
    for (const j of [0, 1]) {
      const x = 120 + j * 162
      bola(x, 137, 57, '#8296a3')
      if (tem(valor(d, 'molhado'), j)) {
        bola(x, 144, 22, '#263d70')
        for (let k = 0; k < j + 3; k++) bola(x + 21 * (k - 1 - j / 2), 109, 9, '#263d70')
      }
    }
  } else if (id === 19) {
    for (const x of [193, 207 + 54 * (valor(d, 'angulo') - 1)]) {
      caixa(x - 69, 55, 138, 130, 62, '#c48c62')
      caixa(x - 53, 71, 106, 115, 53, '#415390')
    }
    bola(207 + 54 * (valor(d, 'angulo') - 1), 121, 26, '#fff19c')
  }
  const animal = animais[id - 12]
  if (animal) {
    const x = 70 + valor(d, 'abrigo') * 110
    caixa(x - 44, 119, 90, 47, 22, '#166454')
    for (const j of p)
      bola(41, 44 + j * 26, 9, tem(valor(d, 'visitasCampo'), j) ? '#fff7ab' : '#35527c')
  }
  emblemas(id, d).forEach((k, j) => {
    bola(159 + j * 41, 201, 13, 'white')
    bola(159 + j * 41, 201, 9, cor(k))
  })
  return tela
}
export function miniatura(id: number, d: Plano) {
  const chave = id + JSON.stringify(d)
  if (!cache.has(chave)) {
    if (cache.size >= 48) cache.delete(cache.keys().next().value!)
    cache.set(chave, pintar(id, d).toDataURL('image/webp', 0.9))
  }
  const animal = animais[id - 12]
  return (
    '<span class="postal"><img alt="" src="' +
    cache.get(chave) +
    '">' +
    (animal ? '<img alt="" src="' + retratos[animal] + '">' : '') +
    '</span>'
  )
}
export function moldura(grupo: T.Object3D, x: number, y: number, z: number, w: number, angulo = 0) {
  const tela = document.createElement('canvas')
  tela.width = 400
  tela.height = 220
  const mapa = new T.CanvasTexture(tela)
  mapa.colorSpace = T.SRGBColorSpace
  const quadro = new T.Mesh(
    new T.PlaneGeometry(w, w * 0.55),
    new T.MeshBasicMaterial({ map: mapa }),
  )
  quadro.position.set(x, y, z)
  quadro.rotation.y = angulo
  grupo.add(quadro)
  quadro.visible = false
  let anterior: Pagina | undefined | null,
    ultima: HTMLImageElement | null,
    versao: string | undefined
  return (pg: Pagina | null | undefined, k: 'atual' | 'primeira' = 'atual') => {
    quadro.visible = !!pg?.[k]
    if (!pg || !quadro.visible || (pg === anterior && k === versao)) return
    anterior = pg
    versao = k
    const ctx = pincel2D(tela),
      id = pg.id
    ctx.drawImage(pintar(id, desenho(id, 'construtor', pg[k], pg.desenhos?.[k])), 0, 0)
    mapa.needsUpdate = true
    ultima = null
    const animal = animais[id - 12]
    if (animal) {
      const img = new Image()
      ultima = img
      img.onload = () => {
        if (img === ultima) {
          ctx.drawImage(img, 120, 37, 160, 160)
          mapa.needsUpdate = true
        }
      }
      img.src = retratos[animal]
    }
  }
}
