import type { Casa } from './construcao/catalogo'
import type { Botao, Cubo, Faixa, Objeto, Shape } from './contratos'
import type { Avancar } from './interface/tipos'

interface Vaso {
  idx: number
  x: number
  z: number
  a: number
  objetos: Objeto[]
  calha: Objeto
  base: Objeto
  cano: Objeto
  porta: Objeto
  plantas: Objeto[]
  gotas?: Objeto[]
  codigo?: number
}
interface Rega {
  molhados?: number[]
  fim?: number
}

import { niveis } from './expedicoes'
import { plantas } from './jornada'

// Um vaso guarda a cultura (0, muda 1..3, pronta 4..6), calha e comporta.
// A cesta é a do livro. Restaurar a planta de uma casa nunca replica uma colheita.
const CALHA = 8,
  PORTA = 16
export function situacao(codigo = 0) {
  const s = codigo & 7
  return {
    especie: s ? (s - 1) % 3 : -1,
    pronta: s > 3,
    calha: !!(codigo & CALHA),
    aberta: !!(codigo & PORTA),
  }
}
export function distribuir(
  vasos: number[],
  indice: number,
  acao: string,
  escolha: number,
  quantidade: number,
  colheitas: [number, number, number],
  bonus: boolean,
) {
  const proxima = vasos.slice(),
    cesta: [number, number, number] = [...colheitas],
    molhados: number[] = []
  while (proxima.length < quantidade) proxima.push(0)
  const atual = proxima[indice]!,
    v = situacao(atual)
  if (!Number.isInteger(indice) || indice < 0 || indice >= quantidade) return
  let texto = ''
  const aguar = (i: number) => {
    const vaso = situacao(proxima[i]!)
    if (vaso.especie < 0 || vaso.pronta) return
    proxima[i]! += 3
    molhados.push(i)
  }
  switch (acao) {
    case 'semear':
      if (v.especie >= 0 || !plantas[escolha]) return
      proxima[indice]! += escolha + 1
      texto = 'Você plantou ' + plantas[escolha] + '. Agora falta água.'
      break
    case 'calha':
      proxima[indice]! ^= CALHA
      break
    case 'porta':
      proxima[indice]! ^= PORTA
      break
    case 'regar':
      aguar(indice)
      break
    case 'agua':
      for (let i = 0; i < quantidade; i++)
        if ((proxima[i]! & (CALHA | PORTA)) === (CALHA | PORTA)) aguar(i)
      if (!molhados.length) texto = 'Encaixe uma calha e abra a comporta de um vaso com muda.'
      break
    case 'colher': {
      if (!v.pronta) return
      const ganha = Math.min(99 - cesta[v.especie]!, bonus ? 2 : 1)
      if (!ganha)
        return { vasos, cesta, molhados, texto: 'Cesta cheia. A planta continua no vaso.' }
      cesta[v.especie]! += ganha
      proxima[indice]! &= CALHA | PORTA
      texto = ganha + ' × ' + plantas[v.especie] + ' na cesta do café, da feira e do piquenique.'
      break
    }
    default:
      return
  }
  if (molhados.length)
    texto = 'Água nos vasos ' + molhados.map((i) => i + 1).join(', ') + '. Já pode colher.'
  return { vasos: proxima, cesta, molhados, texto }
}
export function reordenar<T>(antes: T[], codigos: number[], novos: T[]) {
  const livres = new Set(codigos.map((_, i) => i))
  const ordem = novos.map((v) => antes.indexOf(v))
  for (const i of ordem) livres.delete(i)
  const reserva = Array.from(livres)
    .map((i) => codigos[i]!)
    .filter(Boolean)
  return [...ordem.map((i) => (i < 0 ? (reserva.shift() ?? 0) : (codigos[i] ?? 0))), ...reserva]
}
export function montarVasos(decor: Casa['decor'], group: Objeto, shape: Shape, cube: Cubo) {
  const locais: Vaso[] = []
  for (const [idx, [tipo, x, z, dir]] of decor.entries()) {
    if (tipo !== 'pot') continue
    const a = (dir * Math.PI) / 2,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const parte = (r: number, h: number, w: number, alt: number, d: number, cor: number) =>
      cube(group, x + dx * r, h, z + dz * r, w, alt, d, cor, a)
    const calha = parte(-0.22, 1.73, 0.16, 0.12, 0.54, 0xab603b)
    const base = parte(-0.44, 1.23, 0.13, 1, 0.13, 0x8d5941)
    const cano = parte(-0.22, 1.8, 0.1, 0.05, 0.52, 0x129fe3)
    const porta = parte(-0.19, 1.87, 0.28, 0.29, 0.08, 0xffbc26)
    const objetos = [calha, base, cano, porta]
    for (const o of objetos) o.userData.decorIndex = idx
    locais.push({ idx, x, z, a, objetos, calha, base, cano, porta, plantas: [] })
  }
  function atualizar(codigos: number[]) {
    locais.forEach((v, i) => {
      const { especie, pronta, calha, aberta } = situacao(codigos[i])
      v.calha.visible = v.base.visible = v.porta.visible = calha
      v.cano.visible = calha && aberta
      v.porta.position.y = aberta ? 1.99 : 1.87
      if (v.codigo === codigos[i]) return
      v.codigo = codigos[i]
      for (const item of v.plantas ?? []) item.removeFromParent()
      v.plantas = []
      function criar(modelo: string, x: number, y: number, z: number, h: number) {
        const o = shape(modelo, v.x + x, y, v.z + z, h, v.a, group)
        o.userData.decorIndex = v.idx
        v.plantas.push(o)
        return o
      }
      if (especie < 0) return
      if (!pronta) criar('grass', 0, 0.82, 0, 0.52)
      else if (especie === 0) {
        const cenoura = criar('cenoura', 0, 1.03, 0, 0.16)
        cenoura.rotation.order = 'YXZ'
        cenoura.rotation.z = Math.PI / 2
        criar('grass', 0, 1.26, 0, 0.41)
      } else if (especie === 1) {
        criar('bush', 0, 0.79, 0, 0.54)
        for (let j = 0; j < 4; j++)
          criar(
            'berry',
            Math.sin(j * 1.57) * 0.27,
            1.11 + 0.07 * (j % 2),
            Math.cos(j * 1.57) * 0.27,
            0.24,
          )
      } else criar('folhas', 0, 0.81, 0, 0.63)
    })
  }
  function animar(t: number, uso: Rega | null, reduzir: boolean) {
    for (const [i, v] of locais.entries()) {
      const molhado = uso?.molhados?.includes(i) && t < (uso.fim ?? 0)
      if (molhado && !v.gotas)
        v.gotas = [0, 1, 2].map(() => {
          const o = cube(group, v.x, 1.6, v.z, 0.072, 0.15, 0.072, 0x04b8ff)
          o.userData.decorIndex = v.idx
          return o
        })
      v.gotas?.forEach((o, j) => {
        o.visible = !!molhado
        if (molhado) o.position.y = 1.65 - 0.59 * ((j / 3 + (reduzir ? 0 : t * 1.4)) % 1)
      })
    }
  }
  return { locais, atualizar, animar }
}
export function painelEstufa(
  { vaso: i = 0, texto }: { vaso?: number; texto?: string },
  codigos: number[],
  cesta: number[],
  total: number,
  faixa: Faixa,
  b: Botao,
  go: Avancar,
) {
  const v = situacao(codigos[i])
  const planta =
    v.especie < 0 ? 'Terra livre' : plantas[v.especie] + (v.pronta ? ' · pronta' : ' · muda')
  const botao = (id: string, nome: string, icone: string, ligado?: boolean) =>
    b(
      'vaso-' + id,
      nome,
      icone,
      ligado ? 'selected' : '',
      ligado == null ? '' : 'aria-pressed="' + ligado + '"',
    )
  const dica = [
    'Escolha uma semente e depois toque em Regar à mão.',
    'A água passa pela calha com a porta aberta.',
    'Abra só as comportas dos vasos com mudas.',
    'O que acontece se faltar uma calha?',
    'Regue dois vasos e mantenha um seco.',
    'Compare o caminho da água pelos três vasos.',
    'Planeje uma cesta para o café e outra para a feira.',
  ][niveis[faixa]]
  const cultivo =
    v.especie < 0
      ? plantas.map((n, j) => botao('semear:' + j, 'Plantar ' + n, 'sprout')).join('')
      : v.pronta
        ? go('vaso-colher', 'Colher', 'apple')
        : botao('regar', 'Regar à mão', 'waves')
  return (
    '<div class="linhaVaso">' +
    (total > 1 ? botao('anterior', 'Anterior', 'arrow-left') : '') +
    '<h2>Vaso ' +
    (i + 1) +
    ' · ' +
    planta +
    '</h2>' +
    (total > 1 ? botao('proximo', 'Próximo', 'arrow-right') : '') +
    botao('sair', 'Voltar', 'door-open') +
    '</div>' +
    '<p role="status">' +
    (texto || dica) +
    '</p><div class="linhaVaso">' +
    cultivo +
    '</div><div class="linhaVaso">' +
    botao('calha', v.calha ? 'Tirar calha' : 'Encaixar calha', 'hammer', v.calha) +
    botao(
      'porta',
      v.aberta ? 'Fechar comporta' : 'Abrir comporta',
      'sliders-horizontal',
      v.aberta,
    ) +
    go('vaso-agua', 'Soltar água', 'waves') +
    '</div><small>Cesta · ' +
    plantas.map((n, j) => cesta[j] + ' × ' + n).join(' · ') +
    '</small>'
  )
}
