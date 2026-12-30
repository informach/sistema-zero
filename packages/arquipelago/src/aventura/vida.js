const bichos = ['duck', 'squirrel', 'bunny', 'deer', 'panda', 'sheep']
const rastros = [
  ['Segue a mãe por entre os juncos.', 'Procura comida sob a água.', 'Volta para a margem.'],
  ['Sobe para o primeiro galho.', 'Procura uma noz no alto.', 'Esconde a noz perto da raiz.'],
  ['Sai aos pulos da toca.', 'Procura trevos.', 'Se encolhe sob as folhas.'],
  ['Percorre a clareira.', 'Abaixa a cabeça para pastar.', 'Escuta o caminho de volta.'],
  ['Caminha devagar.', 'Mastiga perto da sombra.', 'Descansa na sombra.'],
  ['Segue a trilha do rebanho.', 'Pasta perto da toalha.', 'Volta para perto dos amigos.'],
]
const horarios = ['Manhã', 'Tarde', 'Noite']
const lugares = ['À esquerda', 'Ao centro', 'À direita']
export function observar({ id, e, d, botao, linha }) {
  if (!e.concluido && !e.revendo && !d.visitasCampo) return
  linha(
    ...horarios.map((nome, i) =>
      botao(
        'rotina' + i,
        nome + (d.visitasCampo & (1 << i) ? ' ✓' : ''),
        () => {
          if (e.revendo) e.concluido = true
          d.rotina = i
          d.visitasCampo |= 1 << i
          e.tempo = 0
          e.rodar = true
          e.recado =
            rastros[id - 12][i] +
            (d.visitasCampo === 7 ? ' Diário completo! Escolha um local de descanso.' : '')
        },
        i === d.rotina,
      ),
    ),
  )
  if (d.visitasCampo === 7)
    linha(
      ...lugares.map((l, i) =>
        botao(
          'abrigo' + i,
          l,
          () => {
            if (e.revendo) e.concluido = true
            d.abrigo = i
            d.rotina = 2
            e.tempo = 0
            e.rodar = true
            e.recado = 'Abrigo · ' + l.toLowerCase() + '. Estreie para manter este lugar no Bosque.'
          },
          d.abrigo === i,
          'house',
        ),
      ),
    )
}
export function criarRotina(id, grupo, obj) {
  if (id < 12 || id > 17) return
  const modelo = bichos[id - 12],
    animais = grupo.children.filter((o) => o.name === modelo)
  const casa = obj(
    id === 16 ? 'parasol' : id === 12 ? 'grass' : 'bush',
    0,
    0,
    -3,
    id === 16 ? 2.6 : 1.48,
  )
  const comida = obj(id === 13 ? 'mush' : 'leaf', 2, 0.08, -1, 0.67)
  return (d, t, a, publicado, reduzir) => {
    const mostrar = !!d.visitasCampo && (a ? a.concluido || a.revendo : publicado)
    casa.visible = comida.visible = mostrar
    if (!mostrar) return
    const etapa = a || reduzir ? d.rotina : Math.floor((t + id * 2) / 12) % 3
    const lado = (d.abrigo - 1) * 3.5
    casa.position.x = lado
    comida.visible = etapa === 1
    animais.forEach((o, j) => {
      const passo = reduzir ? 0.76 : (1 - Math.cos(t * 0.64 - j * 0.31)) / 2
      const f = etapa === 0 ? passo : etapa === 1 ? 0.86 : 1 - Math.min(1, (a ? t : t % 12) / 4)
      const x = etapa === 2 ? lado + (3 - lado) * f : -3 + 6 * f
      const salto =
        id === 14 ? 0.62 * Math.abs(Math.sin(t * 4)) : id === 13 ? Math.sin(f * Math.PI) * 2.4 : 0
      o.visible = true
      o.position.set(
        x + (j ? (j % 2 ? 0.93 : -0.93) : 0),
        0.1 + salto,
        etapa === 2 ? -2 + f : -1 + j * 0.77,
      )
      o.rotation.y = etapa === 0 ? Math.sign(Math.sin(t * 0.64)) * 1.24 : etapa === 2 ? -0.42 : 0.5
      o.rotation.x = etapa === 1 ? 0.3 + 0.19 * Math.sin(t * 3) : 0
    })
  }
}
export function festa({ linha, botao, d, mudar }) {
  for (const [k, nomes] of [
    ['plateia', ['Famílias', 'Amigos do bosque', 'Todos']],
    ['intervalo', ['3 s', '4 s', '6 s']],
    ['finale', ['Chuva de luz', 'Onda', 'Constelação']],
  ]) {
    linha(
      nomes.map((nome, i) =>
        botao(
          k + i,
          nome,
          () => {
            mudar(k, i)
            d.ensaio = 0
          },
          d[k] === i,
        ),
      ),
    )
  }
}
export function arquibancada(obj, bloco, marca) {
  const visitantes = ['capi', 'bunny', 'sheep', 'panda', 'deer', 'duck'].map((nome, j) => {
    const x = ((j % 3) - 1) * 2.5,
      z = j < 3 ? 5 : 7
    bloco(x, 0.25, z, 2.5, 0.5, 1.6, 0xdf995b)
    return obj(nome, x, 0.5, z, 1.65, Math.PI)
  })
  const luzes = Array.from({ length: 12 }, (_, i) => marca(0, 0, 0, i % 3, 0.55))
  return (d, t, tocando, reduzir, ato, final) => {
    visitantes.forEach((m, i) => {
      m.visible = d.plateia === 2 || Math.floor(i / 3) === d.plateia
      m.position.y =
        0.5 + (tocando && !reduzir && i % 3 === ato ? 0.5 * Math.abs(Math.sin(t * 5)) : 0)
      m.rotation.y = Math.PI + (ato - 1) * 0.58
    })
    luzes.forEach((m, i) => {
      m.visible = tocando && (reduzir || final)
      const a = (i * Math.PI) / 6
      if (d.finale === 0) m.position.set(i - 5.5, 3 + ((i * 7 + 10 - ((t * 2) % 10)) % 10), 1)
      if (d.finale === 1) m.position.set(i - 5.5, 6 + 2 * Math.sin(i * 0.8 + t * 2), 0)
      if (d.finale === 2) m.position.set(5 * Math.cos(a), 7 + 5 * Math.sin(a), 0)
    })
  }
}
