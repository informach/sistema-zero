import { descansar } from '../sistemas/descanso'
import type { Necessidades } from '../sistemas/necessidades'
import { comer, passarTempo } from '../sistemas/necessidades'
import type { Casa, furniture, Movel } from './construcao/catalogo'

// Altura da superfície de contato em metros e distância até a borda
// dianteira útil. A origem do clipe do avatar não é o apoio do quadril.
type Acao = 'plantar' | 'sentar' | 'deitar' | 'brincar' | 'comer'
export const moveis: Partial<Record<Movel, [string, Acao, number, number]>> = {
  pot: ['Cultivar', 'plantar', 0, 0],
  bed: ['Dormir', 'deitar', 0.98, 0],
  sofa: ['Sentar', 'sentar', 0.69, 0.55],
  chair: ['Sentar', 'sentar', 0.91, 0.57],
  bench: ['Sentar', 'sentar', 0.55, 0.15],
  stool: ['Sentar', 'sentar', 0.74, 0.25],
  desk: ['Comer à mesa', 'comer', 0, 1.03],
  orchard: ['Colher e comer', 'comer', 0, 1.39],
  bear: ['Dançar com o ursinho', 'brincar', 0, 0.93],
  rodaVento: ['Brincar ao vento', 'brincar', 0, 1.2],
  tent: ['Tirar uma soneca', 'deitar', 0.12, 0.48],
  parasol: ['Descansar à sombra', 'sentar', 0, 0.94],
}
export function cuidar(
  n: Necessidades,
  dt: number,
  jeito: Acao | undefined,
  correndo: boolean,
  brincando: boolean,
) {
  if (jeito === 'deitar' || jeito === 'sentar') return descansar(n, jeito, dt)
  const prox = passarTempo(n, dt, correndo)
  if (jeito === 'plantar' || brincando || jeito === 'brincar')
    prox.diversao = Math.min(100, prox.diversao + dt * (jeito === 'brincar' ? 2 : 0.22))
  return prox
}
export function lanche(n: Necessidades, mesa = false) {
  return comer(n, {
    id: 'lanche',
    nome: 'Lanche',
    emoji: '🍎',
    comida: { fome: mesa ? 55 : 26, energia: mesa ? 12 : 4, diversao: mesa ? 5 : 1 },
  })
}
// Cada bit representa uma necessidade em atenção. Só anunciar novas entradas.
export function alertas(n: Necessidades) {
  return (n.fome <= 20 ? 1 : 0) | (n.energia <= 20 ? 2 : 0) | (n.diversao <= 20 ? 4 : 0)
}

export function aviso(novos: number) {
  if (novos & 1) return 'Com fome? Coma uma fruta para voltar a correr.'
  if (novos & 2) return 'Pouca energia? Sente um pouco para recuperar o fôlego.'
  if (novos & 4) return 'Vamos dançar para recuperar a diversão?'
  return ''
}

export function nivelCuidado(valor: number) {
  // O arredondamento não deve sugerir que a corrida está bloqueada acima de 20.
  return valor > 20 ? Math.max(21, Math.round(valor)) : Math.round(valor)
}

export function indicadores(n: Necessidades) {
  return Object.entries({ fome: 'Alimentação', energia: 'Energia', diversao: 'Diversão' })
    .map(([k, label]) => {
      const v = nivelCuidado(n[k as keyof Necessidades])
      return (
        '<label class="nivelCuidado">' +
        label +
        '<progress max="100" value="' +
        v +
        '"></progress>' +
        v +
        '%</label>'
      )
    })
    .join('')
}
export function menuCuidados(
  row: (id: string, titulo: string, dica: string, icone: string) => string,
  n: Necessidades,
  decor: Casa['decor'],
  catalogo: typeof furniture,
  perto: boolean,
): [string, string] {
  let html =
    indicadores(n) +
    (motivos(n) ? '<p>' + motivos(n) + '</p>' : '') +
    row('lanche', 'Comer uma fruta', 'Há frutas na mochila em todas as ilhas.', 'apple')
  html +=
    row('descansoLivre', 'Sentar aqui', 'Recupere a energia onde estiver.', 'armchair') +
    row('dancaLivre', 'Dançar aqui', 'Uma pausa para se divertir.', 'star')
  if (perto) {
    for (const [j, [id]] of decor.entries()) {
      if (!moveis[id]) continue
      html += row(
        'usarMovel:' + j,
        catalogo[id][1] +
          (id === 'pot' ? ' ' + decor.slice(0, j + 1).filter((v) => v[0] === 'pot').length : ''),
        moveis[id][0],
        id === 'bed' ? 'bed' : id === 'desk' ? 'table' : 'heart',
      )
    }
  } else
    html += row(
      'irCasa',
      'Visitar minha casa',
      'Toque na cama para dormir ou no sofá para sentar.',
      'house',
    )
  return ['Meus cuidados', html + '<p>Brincar no parque, dançar e criar também dão alegria.</p>']
}

export function folego(
  n: Necessidades,
  anterior: { pausa: number; esforco: number },
  segundos: number,
  correndo: boolean,
) {
  const esforco = n.energia <= 20 && correndo && !anterior.pausa ? anterior.esforco + segundos : 0
  const pausa = n.energia > 20 ? 0 : esforco >= 6 ? 3 : Math.max(0, anterior.pausa - segundos)
  return { esforco: pausa ? 0 : esforco, pausa }
}
export function motivos(n: Necessidades, pausa = 0) {
  const avisos = []
  if (n.fome <= 20) avisos.push('Com fome. Coma uma fruta para voltar a correr.')
  if (n.energia <= 20)
    avisos.push(
      pausa
        ? 'Um respiro. A corrida volta em instantes.'
        : 'Pouca energia. Corridas mais curtas. Descanse no sofá ou na cama.',
    )
  if (n.diversao <= 20)
    avisos.push('Mau humor. Brinque para recuperar o alcance no pomar e a colheita extra na horta.')
  return avisos.join(' ')
}
