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
export const bilhetes = {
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
export function comporCaminhos(i, put) {
  function trilha(pontos, modelo, altura, passo) {
    for (let j = 1; j < pontos.length; j++) {
      const [ax, az] = pontos[j - 1],
        [bx, bz] = pontos[j]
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
    ])
      put('rodaVento', x, z, 1.8, 0.34)
  } else {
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
    ])
      put('leaf', x, z, 1.67, 1.25, 0, 4.1, 74)
  }
}

// As pequenas maquetes usam os parâmetros da edição escolhida no Diário.
export function ecos({ scene, land, porId, emblema, shape, cube, luz }) {
  const areas = []
  const preparar = (x, z, criar) => {
    const obj = new T.Group()
    obj.position.set(x, land(x, z), z)
    scene.add(obj)
    const atualizar = criar(obj)
    areas.push({ obj, x, z, atualizar })
  }
  const p = (id) => porId[id]
  for (const [x, z] of [
    [-16, 62],
    [10, -13],
    [17, 32],
  ]) {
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
  preparar(-137, 75, (o) => {
    const fita = [0x175bfa, 0xffbf24, 0xf35685].map((c) => cube(o, 0, 4, 2, 3.7, 0.6, 0.12, c))
    return (t) => {
      const d = p(3)?.desenhos?.atual
      fita.forEach((m, i) => {
        m.visible = d?.pano === i
        if (d) {
          m.rotation.z = 0.21 * (d.vento - 1) + Math.sin(t) * 0.09
          m.position.x = 1.9 * (d.vento - 1)
        }
      })
    }
  })
  for (const [x, z] of [
    [-13, 60],
    [-13, -630],
  ]) {
    preparar(x, z, (o) => {
      const molduras = [-1, 0, 1].map((i) => {
        const grupo = new T.Group()
        o.add(grupo)
        const a = i * 3.82
        cube(grupo, a, 3.16, 0, 3.71, 2.38, 0.17, 0x954b23)
        cube(grupo, a, 3.16, 0.11, 3.54, 2.19, 0.1, 0xffedc8)
        cube(grupo, a, 1, 0, 0.22, 2.08, 0.21, 0x8d542c)
        const atualizar = moldura(grupo, a, 3.16, 0.18, 3.38)
        return (pg, k) => {
          grupo.visible = !!pg?.[k]
          atualizar(pg, k)
        }
      })
      return (_, ativo) => {
        const d = ativo?.id === 11 ? ativo.d : p(11)?.desenhos?.atual
        molduras.forEach(
          (f, j) =>
            void f(
              d && tem(d.ensaio, j) ? p(d['quadro' + j]) : null,
              d && tem(d.versoes, j) ? 'primeira' : 'atual',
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
    const cobertura = [-1, 1].map((k) => shape('leaf', k * 1.36, 2.3, 0, 2.65, k * 0.73, o))
    return () => {
      for (const m of cobertura) m.visible = !!p(20)?.atual
    }
  })
  preparar(18, 34, (o) => {
    const convidados = ['sapo', 'bunny', 'sheep'].map((v) => shape(v, 0, 0.03, 0, 1, 0, o))
    const luzes = Array.from({ length: 6 }, (_, i) =>
      luz(o, ((i % 3) - 1) * 3, i < 3 ? 1 : 3, i < 3 ? 1 : -1, 0.29),
    )
    return (t) => {
      const d = p(2)?.desenhos?.atual
      luzes.forEach((m, i) => {
        m.visible = !!d && tem(i < 3 ? d.baixo : d.alto, i % 3)
      })
      convidados.forEach((m, i) => {
        m.visible = !!d
        m.position.x = 4 * Math.sin(t * 0.52 + i)
        m.position.z = Math.cos(t * 0.52 + i) * 1.3
        m.rotation.y = t * 0.52 + i
      })
    }
  })
  return (u, t, ativo) => {
    for (const a of areas) {
      a.obj.visible = ativo
        ? ativo.id === 11 && !!ativo.bandeira
        : (a.x - u.x) ** 2 + (a.z - u.z) ** 2 < 70 ** 2
      if (a.obj.visible) a.atualizar(t, ativo)
    }
  }
}
