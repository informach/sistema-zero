import type { Plano } from './autoria'
import type { Adicionar, Cubo, Objeto, Pagina, Ponto, Shape, Terreno } from './contratos'
import type { Cena } from './palcos/pecas'

type Foco = { id: number; d?: Plano; bandeira?: number; programa?: object }
type Animar = (t: number, ativo: Foco | null) => void

import * as T from 'three'
import { centroDoRio } from './aguas'
import { rotaRio, tem } from './autoria'
import { moldura } from './cartoes'
import { locais } from './expedicoes'

// O destino continua com sua interação original. O vínculo acrescenta a
// próxima pista no local certo e não altera a ordem da missão da Capi.
export const vinculos = [
  [8, 2, 10, 6, 4, 0, 2, 6, 11, 9, 0, 3, 4, 2, 3, 0],
  [11, 12, 19, 14, 15, 13, 18, 1, 1, 19, 17, 16, 21, 1, 20],
]
export const bilhetes: Partial<Record<string, string>> = {
  '0:0': 'A placa da casa guarda a curva do rio. O que vai expor no quintal?',
  '0:1': 'Íris desenhou duas margens nesta praça. O alto pode brilhar sem acordar Búzio.',
  '0:4': 'O cata-vento tem a cor da sua pipa. Veja para onde o vento empurra o salto.',
  '0:5': 'A dobra no barquinho aponta para a passarela. Siga a estrela pela margem.',
  '0:6': 'Siga as pedrinhas até a tartaruga. Deixe a luz de baixo apagada para ela descansar.',
  '0:7': 'O pomar manda uma cesta. Instale as calhas para preparar a próxima colheita.',
  '0:10': 'A mesma estrela aparece na outra margem. O mapa parece estar de cabeça para baixo.',
  '0:11': 'Do mirante, siga as fitas. A última está presa entre duas copas.',
  '1:0': 'As pegadas das ruínas aparecem aqui. Exponha as descobertas do diário.',
  '1:1': 'Escolha seu equipamento de campo. A luneta fica no banco. O visor fica nos juncos.',
  '1:6': 'A bandeira é de casa. Já as pegadas seguem até o arco a oeste.',
  '1:7': 'A Capi viu uma pegada no claro e outra na sombra. Qual levou ao lago?',
  '1:8': 'O filhote escolheu o abrigo de luz baixa. Por onde o sapo vai passar?',
  '1:9': 'As pedras têm a forma da lua. Procure o segundo arco junto ao banco.',
  '1:12': 'A marca de água indica o caminho baixo. A folha alta indica o cipó.',
}
export function comporCaminhos(i: number, put: Adicionar) {
  function trilha(pontos: [number, number][], modelo: string, altura: number, passo: number) {
    for (let j = 1; j < pontos.length; j++) {
      const [ax, az] = pontos[j - 1]!,
        [bx, bz] = pontos[j]!
      const qtd = Math.ceil(Math.hypot(bx - ax, bz - az) / passo)
      for (let k = 0; k < qtd; k++) {
        const f = k / qtd,
          lado = k % 2 ? 1 : -1
        const x = ax + (bx - ax) * f + lado * 0.22,
          z = az + (bz - az) * f
        put(
          modelo,
          x,
          z,
          altura * (1 + (k % 3) * 0.07),
          Math.atan2(bx - ax, bz - az) + lado * 0.19,
          0,
          -altura * 0.16,
          48,
        )
      }
    }
  }
  if (i === 0) {
    // Orlas assimétricas deixam livre o eixo a pé e a vista de quem chega do Farol.
    for (const [x, z, cor] of [
      [5, 29, 'tulip'],
      [21, 29, 'daisy'],
      [32, 24, 'sunflower'],
      [43, 36, 'tulip'],
    ] as const) {
      put('lampiao', x, z, 1.5, 0.32, 0.32, 0, 74)
      for (let j = 0; j < 9; j++)
        put(
          j % 3 ? cor : 'grass',
          x + Math.cos(j * 2.4) * (1 + j * 0.11),
          z - 1 + Math.sin(j * 2.4) * 0.98,
          0.45 + (j % 4) * 0.12,
          j,
          0,
          0,
          42,
        )
    }
    for (const [x, z] of [
      [-167, -72],
      [-163, -45],
      [-155, 23],
      [-139, 58],
      [-118, 113],
    ] as const) {
      put('girassois', x, z, 1.44, 0.22, 0, 0, 64)
      put('pipa', x - 1.8, z - 1.4, 2.52, -0.42, 0, 1.68, 95)
    }
    for (let j = 0; j < 4; j++) {
      const x = 107 - j * 9,
        z = -47 + j * 10
      put('bush', x, z, 1.47, 0.43, 0, 0, 73)
      put('daisy', x + 1.55, z + 1, 0.87, 0.12, 0, 0, 52)
      put('sunflower', x - 1.4, z - 0.2, 1.77, -0.32, 0, 0, 63)
    }
    trilha(
      [
        [120, 131],
        [127, 119],
        [134, 115],
        [136, 109],
      ],
      'stone',
      0.14,
      1.28,
    )
    put('tartaruga', 136, 109, 0.84, 0.44)
    trilha(
      [
        [185, 24],
        [175, 17],
        [153, -5],
        [131, -46],
        [113, -71],
      ],
      'stone',
      0.26,
      3.1,
    )
    trilha(
      [
        [114, -65],
        [106, -54],
        [93, -31],
        [70, -14],
      ],
      'daisy',
      0.45,
      2.4,
    )
    for (let j = 0; j < 19; j++) {
      const z = 160 + j * 1.9
      const x = centroDoRio(z) + 12.2
      if (Math.abs(z - 186) < 5) continue
      put(j % 3 ? 'grass' : 'stone', x, z, j % 3 ? 0.62 : 0.32, j, 0, 0, 52)
      put('stone', x + 2.22, z, 0.16, -j)
    }
    for (const [x, z] of [
      [-24, 62],
      [-161, -111],
      [-176, -78],
      [-173, -42],
      [-141, 53],
      [-127, 91],
      [-113, 124],
    ] as const)
      put('rodaVento', x, z, 1.8, 0.34)
  } else {
    // Duas voltas lentas entre os marcos. A mesma folha indica a via das copas e a de chão.
    trilha(
      [
        [121, -35],
        [137, -18],
        [153, -11],
        [172, 8],
        [198, 11],
        [213, 3],
      ],
      'leaf',
      0.39,
      3.75,
    )
    trilha(
      [
        [119, -29],
        [133, 7],
        [141, 39],
        [151, 67],
      ],
      'daisy',
      0.55,
      3.95,
    )
    trilha(
      [
        [-113, 45],
        [-128, 25],
        [-147, -19],
        [-161, -44],
        [-162, -88],
        [-149, -117],
      ],
      'mush',
      0.56,
      4.7,
    )
    for (const [x, z] of [
      [146, -21],
      [175, -3],
      [196, 21],
      [165, 49],
      [-134, 26],
      [-158, -17],
      [-169, -82],
      [-157, -116],
    ] as const) {
      const l = x > 0 ? 1 : -1
      put(l > 0 ? 'oak' : 'pine2', x, z, 10.8, l, 0.13, -0.16, 128)
      put(
        l > 0 ? 'cipo' : 'lanterna',
        x + 1.61 * l,
        z + 1.55,
        l > 0 ? 4.33 : 2.28,
        l,
        0,
        l > 0 ? 1.37 : 0,
        85,
      )
      put('bichoPedra', x - 2.65 * l, z + 1.15, 1.98, l * 0.7, 0.6, 0, 77)
      for (let j = 0; j < 8; j++) {
        const a = j * 2.39
        put(
          j % 3 === 0 ? 'mush' : l > 0 ? 'leaf' : 'grass',
          x + Math.cos(a) * 3.1,
          z + Math.sin(a) * 2.6,
          0.68 + (j % 3) * 0.28,
          j,
          0,
          0,
          54,
        )
      }
    }
    for (const [x, z] of [
      [-115, 32],
      [-165, -62],
      [151, 18],
      [196, 6],
    ] as const) {
      put('bench', x, z, 1.52, x < 0 ? 0.81 : -0.69, 0.74, 0, 82)
      put('lampiao', x + 2.12, z - 0.3, 1.11, 0.26, 0.44, 0, 60)
    }
    trilha(
      [
        [-128, -58],
        [-117, -48],
        [-110, -36],
      ],
      'stone',
      0.18,
      1.92,
    )
    trilha(
      [
        [-208, -28],
        [-202, -17],
        [-197, -5],
      ],
      'stone',
      0.14,
      1.53,
    )
    trilha(
      [
        [92, -154],
        [96, -151],
        [103, -158],
        [116, -150],
      ],
      'tulip',
      0.39,
      1.72,
    )
    trilha(
      [
        [208, -3],
        [214, 1],
        [222, 1],
        [228, -3],
      ],
      'leaf',
      0.44,
      1.5,
    )
    for (let j = 0; j < 8; j++) put('grass', -120 + j * 0.93, -56 + Math.sin(j) * 1.4, 1.15, j)
    for (const [x, z] of [
      [181, 23],
      [212, 2],
      [223, -3],
      [159, 51],
    ] as const)
      put('leaf', x, z, 1.67, 1.25, 0, 4.1, 74)
  }
}

// As pequenas maquetes usam os parâmetros da edição escolhida no Diário.
export function ecos({
  scene,
  land,
  porId,
  emblema,
  shape,
  cube,
  luz,
}: {
  scene: Objeto
  land: Terreno
  porId: (Pagina | undefined)[]
  emblema: Cena['emblema']
  shape: Shape
  cube: Cubo
  luz: Cena['luz']
}) {
  const areas: (Ponto & { obj: T.Group; atualizar: Animar })[] = []
  const preparar = (x: number, z: number, criar: (o: T.Group) => Animar) => {
    const obj = new T.Group()
    obj.position.set(x, land(x, z), z)
    scene.add(obj)
    const atualizar = criar(obj)
    areas.push({ obj, x, z, atualizar })
  }
  const p = (id: number) => porId[id]
  for (const [x, z] of [
    [-16, 62],
    [10, -13],
    [22, 25],
    [-86, -737],
    [-143, -833],
  ] as const) {
    preparar(x, z, (o) => {
      const pontos = Array.from({ length: 13 }, () => luz(o, 0, 0, 0, 0.15))
      const placa = cube(o, 0, 2, 0, 4, 2.85, 0.13, 0x16386c)
      const poste = cube(o, 0, 0.68, 0, 0.16, 1.3, 0.14, 0x883a28)
      return () => {
        const d = p(0)?.desenhos?.atual
        placa.visible = poste.visible = !!d
        pontos.forEach((m, i) => {
          m.visible = !!d
          if (d) m.position.set(rotaRio(d, i / 12) * 0.46, 1 + i / 6, 0.2)
        })
      }
    })
  }
  // A fita escolhida na oficina atravessa as quatro vistas, do mirante ao salto.
  for (const [x, z] of [
    [-137, 75],
    [-151, -119],
    [-175, -30],
    [-114, 146],
  ] as const)
    preparar(x, z, (o) => {
      const poste = cube(o, 0, 2, 2, 0.14, 4, 0.14, 0x7b3d25)
      const fita = [0x175bfa, 0xffbf24, 0xf35685].map((c) => cube(o, 0, 4, 2, 3.7, 0.6, 0.12, c))
      return (t) => {
        const d = p(3)?.desenhos?.atual
        poste.visible = !!d
        fita.forEach((m, i) => {
          m.visible = d?.pano === i
          if (d) {
            m.rotation.z = 0.21 * ((d.vento ?? 1) - 1) + Math.sin(t) * 0.09
            m.position.x = d.vento === 0 ? -1.8 : 1.8
            m.scale.x = 1 + (d.cauda ?? 0) * 0.2
          }
        })
      }
    })
  for (const [x, z] of [
    [-13, 60],
    [-13, -630],
  ] as const) {
    preparar(x, z, (o) => {
      const molduras = [-1, 0, 1].map((i) => {
        const grupo = new T.Group()
        o.add(grupo)
        const a = i * 3.82
        cube(grupo, a, 3.16, 0, 3.71, 2.38, 0.17, 0x954b23)
        cube(grupo, a, 3.16, 0.11, 3.54, 2.19, 0.1, 0xffedc8)
        cube(grupo, a, 1, 0, 0.22, 2.08, 0.21, 0x8d542c)
        const atualizar = moldura(grupo, a, 3.16, 0.18, 3.38)
        return (pg: Pagina | undefined | null, k: 'primeira' | 'atual') => {
          grupo.visible = !!pg?.[k]
          atualizar(pg, k)
        }
      })
      return (_, ativo) => {
        const d: Plano | undefined = ativo?.id === 11 ? ativo.d : p(11)?.desenhos?.atual
        molduras.forEach(
          (f, j) =>
            void f(
              d && tem(d.ensaio ?? 0, j) ? p(d['quadro' + j] ?? -1) : null,
              d && tem(d.versoes ?? 0, j) ? 'primeira' : 'atual',
            ),
        )
      }
    })
  }
  preparar(-8, -639, (o) => {
    const cabana = moldura(o, 0, 2, 0, 3.12)
    const placa = cube(o, 0, 2, -0.11, 3.4, 2, 0.17, 0x82441b)
    const pe = cube(o, 0, 0.6, -0.12, 0.15, 1.2, 0.15, 0x82441b)
    const rastro = Array.from({ length: 6 }, (_, i) =>
      emblema(o, (i - 3) * 0.84, 1.72, 0, i % 2 ? 0 : 2, 0.36),
    )
    return () => {
      cabana(p(18))
      placa.visible = pe.visible = !!p(18)?.atual
      for (const m of rastro) {
        m.visible = !!p(18)?.atual
        m.position.y = 3.6
      }
    }
  })
  preparar(-10, -831, (o) => {
    const cobertura = [-1, 0, 1].map((k) => shape('leaf', k * 1.87, 2.3, 0, 1.85, k * 0.73, o))
    const brotos = [-1, 1].map((k) => shape('tulip', k * 1.9, 0.05, 0.57, 1.05, k, o))
    return () => {
      const plano = p(20)?.desenhos?.atual
      cobertura.forEach((m, i) => {
        m.visible = !!plano && tem(plano.telhado ?? 0, i)
      })
      for (const b of brotos) b.visible = !!plano
    }
  })
  // A trilha de sombra usa a mesma curva da carta molhada e as folhas da criança.
  for (let j = 0; j < 7; j++) {
    const f = j / 6,
      x = -72 - 18 * f + Math.sin(f * Math.PI * 2) * 7,
      z = -660 - 75 * f
    preparar(x, z, (o) => {
      const sombra = shape('leaf', 0, 2.46, 0, 1.65, 0.6, o)
      const marcas = [-1, 1].map((k) => shape('leaf', k * 0.21, 0.07, k * 0.45, 0.35, k * 0.72, o))
      const sapo = j === 6 ? shape('sapo', 0, 0, 0, 0.69, 0, o) : null
      return (t) => {
        const vale = p(1)?.desenhos?.atual
        const traco = vale?.tracoIris ?? 0
        const caminho = traco > 0
        sombra.visible = caminho && tem(vale?.folhas ?? 0, j % 3)
        if (!caminho) {
          for (const o of marcas) o.visible = false
          if (sapo) sapo.visible = false
          return
        }
        const dx = (traco - 2) * Math.sin(f * Math.PI) * 3.2
        sombra.position.x = dx
        sombra.position.y = land(x + dx, z) - o.position.y + 2.46
        marcas.forEach((m, i) => {
          m.visible = true
          m.position.x = dx + (i ? -0.24 : 0.24)
          m.position.y = land(x + m.position.x, z + m.position.z) - o.position.y + 0.07
        })
        if (sapo) {
          sapo.visible = true
          const sx = Math.sin(t * 0.8) * 1.6
          sapo.position.set(
            sx,
            land(x + sx, z) - o.position.y + 0.32 * Math.abs(Math.sin(t * 3.2)),
            0,
          )
          sapo.rotation.y = Math.cos(t * 0.8) * 1.31
        }
      }
    })
  }
  for (const [x, z] of [
    [185, 24],
    [153, -5],
    [131, -46],
    [113, -71],
    [112, -99],
    [68, 25],
  ] as const) {
    preparar(x, z, (o) => {
      const sinal = [0, 1, 2].map((k) =>
        emblema(o, 0, z === -99 ? 17 : 3, z === -99 ? 3 : 0, k, 1.07),
      )
      const reflexo = luz(o, 0, 4.34, 0, 0.32)
      return (t) => {
        const sol = p(9)?.desenhos?.atual
        reflexo.visible = !!(sol || p(10)?.atual)
        sinal.forEach((m, j) => {
          m.visible = sol?.molde === j
        })
        reflexo.scale.setScalar(1 + 0.22 * Math.sin(t * 2))
      }
    })
  }
  // A arquibancada é atravessável. Cada bicho chega após o registro do seu habitat.
  preparar(13, 38, (o) => {
    const bichos = ['duck', 'squirrel', 'bunny', 'deer', 'panda', 'sheep'].map((k, i) =>
      shape(k, (i - 2.5) * 1.74, 0, 0, i === 3 ? 1.55 : 1.03, Math.PI, o),
    )
    return (t) =>
      bichos.forEach((m, i) => {
        m.visible = !!p(12 + i)?.desenhos?.atual?.protecao
        const a = i + t * 1.5
        m.position.z = 1.2 - 0.17 * Math.cos(a)
        m.position.y =
          land(13 + m.position.x, 38 + m.position.z) -
          o.position.y +
          (i === 2 ? 0.28 * Math.max(0, Math.sin(a)) : 0)
        m.rotation.y = Math.PI + 0.15 * Math.sin(a)
      })
  })
  preparar(24, 34, (o) => {
    const convidados = ['sapo', 'bunny', 'sheep'].map((v) => shape(v, 0, 0.03, 0, 1, 0, o))
    const luzes = Array.from({ length: 6 }, (_, i) =>
      luz(o, ((i % 3) - 1) * 3, i < 3 ? 1 : 3, i < 3 ? 1 : -1, 0.29),
    )
    return (t) => {
      const d = p(2)?.desenhos?.atual
      luzes.forEach((m, i) => {
        m.visible = !!d && tem((i < 3 ? d.baixo : d.alto) ?? 0, i % 3)
      })
      convidados.forEach((m, i) => {
        m.visible = !!d
        m.position.x = 4 * Math.sin(t * 0.52 + i)
        m.position.z = Math.cos(t * 0.52 + i) * 1.3
        m.rotation.y = t * 0.52 + i
      })
    }
  })
  return (u: Ponto, t: number, ativo: Foco | null) => {
    for (const a of areas) {
      a.obj.visible = ativo
        ? ativo.programa
          ? a.x === 13 && a.z === 38
          : ativo.id === 11 && !!ativo.bandeira
        : (a.x - u.x) ** 2 + (a.z - u.z) ** 2 < 70 ** 2
      if (a.obj.visible) a.atualizar(t, ativo)
    }
  }
}
