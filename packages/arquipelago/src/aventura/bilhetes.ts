import type { Estado, Faixa, Objeto, Ponto, Shape, Terreno } from './contratos'
import { niveis } from './expedicoes'
import type { Cena } from './palcos/pecas'
// Cada marca tem uma irmã na outra ilha. Nenhuma depende da ordem da visita.
export const marcas: [number, number, string, string, string, string, string][] = [
  [
    143,
    112,
    'Concha',
    'tartaruga',
    'Siga as pedras à esquerda de quem olha a praia de frente.',
    'Entre a praia e a curva leste.',
    'Búzio escondeu uma concha para o som do parque não acordar os filhotes.',
  ],
  [
    -159,
    85,
    'Hélice',
    'rodaVento',
    'Procure uma hélice atrás do moinho, do lado do mar.',
    'Onde o vento passa pelo moinho.',
    'Uma hélice traz o pólen do jardim de Íris. Para onde vai o vento?',
  ],
  [
    95,
    -51,
    'Botão de sol',
    'sunflower',
    'Desça do portão do castelo pelas margaridas até o parque.',
    'O caminho florido sai do castelo.',
    'Estrelinha costurou um botão de sol na primeira cortina do teatro.',
  ],
  [
    -119,
    -744,
    'Junco',
    'grass',
    'Saia do lago pelo caminho de pedras que sobe à esquerda.',
    'O rastro molhado a oeste do lago.',
    'Entre os juncos, os patinhos dormem quando ouvem as ondas de casa.',
  ],
  [
    122,
    -847,
    'Flor do vento',
    'tulip',
    'Atravesse o Bosque Rosa pela trilha de tulipas até a última curva.',
    'Além das tulipas do Bosque Rosa.',
    'Há pólen da Faísca nas pétalas. O vento plantou um jardim entre as ilhas.',
  ],
  [
    174,
    -637,
    'Fio de luar',
    'mush',
    'Da árvore do esquilo, procure os cogumelos na direção do mar.',
    'A leste da casa na árvore.',
    'Íris achou a linha que faltava. O desenho bordado é um pão com uma estrela.',
  ],
]
export const dupla = (mask: number, i: number) => (mask & (9 << (i % 3))) === 9 << (i % 3)
export const finais = [
  'A canção das ondas uniu a praia ao lago.',
  'As flores de Íris agora crescem nas duas ilhas.',
  'Uma cortina de estrelas aponta para Vila Doce.',
]
export function caderno(mask: number, faixa: Faixa) {
  return (
    '<h3>Os seis bilhetes de Íris</h3><p>Encontre as marcas a pé. Cada uma tem um par na outra ilha.</p>' +
    marcas
      .map(
        ([, , nome, , dica, enigma, carta], i) =>
          '<p><b>' +
          (i < 3 ? 'Faísca' : 'Bosque') +
          ' · ' +
          nome +
          '</b><br>' +
          (mask & (1 << i) ? carta : niveis[faixa] <= 2 ? dica : enigma) +
          '</p>',
      )
      .join('') +
    finais.map((f, i) => (dupla(mask, i) ? '<p>★ ' + f + '</p>' : '')).join('') +
    (mask === 63
      ? '<p>“Para Íris, do outro lado do mar.” No verso da receita está o nome de Bento.</p>'
      : '')
  )
}
export function trilhasSecretas({
  g,
  painel,
  land,
  shape,
  emblema,
}: {
  g: Estado
  painel: Objeto
  land: Terreno
  shape: Shape
  emblema: Cena['emblema']
}) {
  const cenas = marcas.map(([x, z], i) => {
    const y = land(x, z)
    const marca = emblema(painel, x, y + 2.25, z, i % 3, 0.82)
    const jardim = Array.from({ length: 7 }, (_, j) => {
      const a = (j * Math.PI * 2) / 7,
        dx = x + Math.cos(a) * 2.3,
        dz = z + Math.sin(a) * 2.3
      return shape(['daisy', 'tulip', 'sunflower'][i % 3]!, dx, land(dx, dz), dz, 0.92, a, painel)
    })
    return { x, z, y, marca, jardim }
  })
  return (u: Ponto, t: number, longe: boolean) => {
    const mask = g.mapa?.bilhetes ?? 0
    cenas.forEach(({ x, z, y, marca, jardim }, i) => {
      const perto = longe || (u.x - x) ** 2 + (u.z - z) ** 2 < 80 ** 2
      marca.visible = perto
      if (perto) marca.position.y = y + 2.25 + Math.sin(t * 1.3 + i) * 0.21
      const quantos = dupla(mask, i) ? 7 : mask & (1 << i) ? 3 : 0
      jardim.forEach((o, j) => {
        o.visible = perto && j < quantos
      })
    })
  }
}
