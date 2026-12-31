import type { Oficina } from './autoria'
import type { Objeto } from './contratos'
import type { Habitat, Investigacao } from './habitats'
import { flutuar, investigar, montarHabitat } from './habitats'
import type { Painel } from './oficinas/painel'
import type { Ferramentas, Marca, Molde } from './palcos/pecas'

const bichos = ['duck', 'squirrel', 'bunny', 'deer', 'panda', 'sheep']
export const rastros = [
  ['Segue a mãe por entre os juncos.', 'Procura comida sob a água.', 'Volta para a margem.'],
  ['Sobe para o primeiro galho.', 'Procura uma noz no alto.', 'Esconde a noz perto da raiz.'],
  ['Sai aos pulos da toca.', 'Procura trevos.', 'Se encolhe sob as folhas.'],
  ['Percorre a clareira.', 'Abaixa a cabeça para pastar.', 'Escuta o caminho de volta.'],
  ['Caminha devagar.', 'Mastiga perto da sombra.', 'Descansa na sombra.'],
  ['Segue a trilha do rebanho.', 'Pasta perto da toalha.', 'Volta para perto dos amigos.'],
]
const horarios = ['Manhã', 'Tarde', 'Noite']
const lugares = ['À esquerda', 'Ao centro', 'À direita']
export function observar({ id, e, d, n, botao, linha }: Investigacao) {
  if (!e.concluido && !e.revendo && !e.campo) return
  if (d.visitasCampo === 7) investigar({ id, e, d, n, linha, botao })
  if (e.campo) return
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
            rastros[id - 12]![i] +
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
export function criarRotina(id: number, grupo: Objeto, obj: Ferramentas['obj']) {
  if (id < 12 || id > 17) return
  const modelo = bichos[id - 12]!,
    animais = grupo.children.filter((o) => o.name === modelo)
  // Cada oficina movimenta seus próprios modelos. Restauramos a pose antes do próximo ensaio.
  const poses = animais.map((o) => ({ p: o.position.clone(), r: o.rotation.clone() }))
  const habitat = montarHabitat(id, obj)
  const casa = obj(
    ['grass', 'bush', 'leaf', 'bush', 'flowers', 'bush'][id - 12]!,
    0,
    0,
    -3,
    id === 16 ? 0.44 : 1.52,
  )
  const comida = obj(id === 13 ? 'mush' : 'leaf', 2, 0.08, -1, 0.67)
  const cascas = id === 13 ? [0, 1, 2].map(() => obj('stone', 0, 0, 0, 0.14)) : []
  const amigos = id === 17 ? [-1, 1].map(() => obj('sheep', 0, 0, 0, 0.94)) : []
  let entrou = false
  function rotina(d: Habitat, t: number, a: Oficina | null, publicado: boolean, reduzir: boolean) {
    const mostrar = a ? !!d.visitasCampo && (a.concluido || a.revendo || a.campo) : publicado
    casa.visible = !!mostrar
    comida.visible = false
    for (const m of [...cascas, ...amigos]) m.visible = !!mostrar
    if (!mostrar) {
      habitat(null, null, 0, 0)
      return
    }
    entrou = true
    const tempo = reduzir ? 8 : a ? a.tempo : (t + id * 2) % 36
    const etapa = a || reduzir ? d.rotina : Math.floor(tempo / 12)
    const fase = a ? tempo : tempo % 12
    const andar = Math.min(1, fase / 6)
    const f = andar * andar * (3 - 2 * andar)
    const lado = (d.abrigo - 1) * 3.5
    const topo = 1.33 + ('altura' in d ? d.altura : 0) * 1.82
    const falha = habitat(d, a, tempo, topo)
    const osc = reduzir ? 0 : Math.sin(tempo * 3.5)
    const pasto = etapa === 1,
      noite = etapa === 2
    casa.position.x = lado
    casa.position.z = id === 13 ? -2 : id === 16 ? -3.2 : -2.65
    if (id === 12) {
      flutuar(casa, lado, -1.5, tempo)
      casa.position.y -= 0.3
    }
    if (id === 14) casa.position.y = 0.01
    comida.visible = pasto
    const alvo =
      id === 13
        ? 3.7
        : id === 14
          ? 2.8
          : id === 16
            ? d.protecao
              ? 3.2
              : (('sombra' in d ? d.sombra : 1) - 1) * 3
            : id === 17
              ? 2.37
              : id === 15
                ? 0.65
                : 2
    const fundo = id === 13 ? 0 : id === 14 ? 0 : id === 17 ? -2.45 : -1
    comida.position.set(alvo + 0.38, id === 13 ? topo : 0.12, fundo + 0.45)
    if (id === 12) flutuar(comida, alvo + 0.44, fundo + 0.55, tempo)
    cascas.forEach(
      (o, i) =>
        void o.position.set(3.6 + i * 0.18, topo * (1 - ((tempo * 0.42 + i / 3) % 1)), 1.79),
    )
    amigos.forEach(
      (o, i) => void o.position.set((noite ? lado : alvo) + (i ? 0.95 : -0.96), 0.09, -3.51),
    )
    animais.forEach((o, j) => {
      o.visible = true
      const mov = etapa === 0 || noite
      const u = Math.max(0, Math.min(1, (f - 0.07 * j) / (1 - 0.07 * j)))
      const volta = noite ? u : 0
      let x = pasto ? alvo : noite ? alvo + (lado - alvo) * volta : lado + (alvo - lado) * u
      let z = fundo + (-2 - fundo) * (noite ? volta : pasto ? 0 : 1 - u)
      let y = 0.12
      const salto = mov && !reduzir && fase < 6 ? Math.abs(Math.sin(Math.PI * 6 * andar)) : 0
      if (id === 12) {
        x -= j * 0.72
        z += (j % 2 ? 0.55 : -0.17) + 0.6 * Math.sin(x * 1.4)
        y += osc * 0.045
      } else if (id === 13) {
        // Sobe pelo cipó antes de pisar na ponte e desce pelo tronco direito.
        const ponte = Math.max(0, (u - 0.25) / 0.75)
        if (!etapa) {
          const subir = Math.min(1, u / 0.19)
          x = lado + (-4 - lado) * subir + 7.7 * ponte
          z = -2 + 2 * Math.max(0, Math.min(1, (u - 0.19) / 0.06))
          y = 0.12 + (topo - 0.12) * subir
        } else if (noite) {
          x =
            u < 0.36
              ? alvo + 0.9 * Math.sin((Math.PI * u) / 0.36)
              : alvo + ((lado - alvo) * (u - 0.36)) / 0.64
          z = -2 * Math.min(1, u / 0.36)
          y = 0.12 + (topo - 0.12) * Math.max(0, 1 - u / 0.36)
        } else y = topo
        y += 0.23 * salto
      } else if (id === 14) {
        if (!etapa)
          x =
            lado +
            (-3.9 - lado) * Math.min(1, u * 4) +
            (3.9 + alvo) * Math.max(0, (u - 0.25) / 0.75)
        x += j ? -0.6 : 0.55
        z =
          (noite ? 1.59 - 3.59 * u : pasto ? 1.59 : -2 + 3.59 * Math.min(1, u * 4)) +
          (j ? 0.45 : -0.3)
        y += salto * 0.56
      } else if (id === 15) {
        z += Math.sin(f * Math.PI) * 1.7
      } else if (id === 16) {
        z += 0.6
      } else {
        // O caminho contorna o piquenique por fora da toalha.
        if (!etapa) {
          x =
            lado +
            (-3.9 - lado) * Math.min(1, u * 4) +
            (3.9 + alvo) * Math.max(0, (u - 0.25) / 0.75)
          z = -2.45 - 1.1 * Math.sin(Math.PI * u)
        }
        if (noite) z = -2.45
      }
      const parado = falha && f > 0.46
      if (falha) {
        const volta = Math.max(0, (f - 0.46) / 0.54)
        if (id === 12) {
          x = lado + (1 - lado) * Math.sin(f * Math.PI) - 0.76 * j
          z += 1.4 * volta
        }
        if (id === 13) {
          if (d.manejo === 1) x = Math.min(-1.38, x)
          else if (f > 0.75) {
            y = 0.12 + (topo - 0.12) * (1 - f) * 4
            x = 4.1
          }
        }
        if (id === 14 && (d.manejo === 0 || j)) x = Math.min(x, d.manejo === 0 ? 1.52 : -3.12)
        if (id === 15) z -= d.manejo === 2 ? volta * 2.05 : 0
        if (id === 16) x = -3.2 + 0.32 * osc
        if (id === 17) {
          x = Math.min(x, -0.91) - volta * (d.manejo === 2 ? 2.66 : 0)
          z += 1.25 * volta
        }
      }
      // Recalcula o desvio após a mudança do habitat, também no trajeto de volta.
      if (id === 15) {
        const margem = Math.min(Math.abs(x - 4), Math.abs(x + 4))
        if (margem < 2.5) z = Math.min(z, 0.18 + 0.25 * margem * margem)
      }
      if (id === 16 && Math.abs(x) < 1.45) z = Math.max(z, -0.76 - 0.28 * x * x)
      if (id === 12) flutuar(o, x, z, reduzir ? 0 : tempo)
      else o.position.set(x, y, z)
      const giro = noite
        ? lado - alvo
        : id === 13 && !etapa && f < 0.25
          ? -4 - lado
          : !etapa && (id === 14 || id === 17)
            ? f < 0.25
              ? -4 - lado
              : 1
            : alvo - lado
      o.rotation.y = parado
        ? id === 12 || id === 17
          ? -1.52
          : 0.32
        : pasto
          ? 0.42
          : Math.sign(giro) * 1.23
      o.rotation.x = parado ? -0.12 : pasto ? 0.23 + 0.14 * osc : !mov || fase >= 6 ? 0.05 * osc : 0
      o.rotation.z = salto * 0.055
    })
  }
  rotina.restaurar = () => {
    if (!entrou) return
    animais.forEach((o, i) => {
      o.position.copy(poses[i]!.p)
      o.rotation.copy(poses[i]!.r)
    })
    entrou = false
  }
  return rotina
}
export function festa({ linha, botao, d, mudar }: Painel<10>) {
  for (const [k, nomes] of [
    ['plateia', ['Famílias', 'Amigos do bosque', 'Todos']],
    ['intervalo', ['3 s', '4 s', '6 s']],
    ['finale', ['Chuva de luz', 'Onda', 'Constelação']],
  ] as const) {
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
export function arquibancada(obj: Ferramentas['obj'], bloco: Ferramentas['bloco'], marca: Marca) {
  const visitantes = ['capi', 'bunny', 'sheep', 'panda', 'deer', 'duck'].map((nome, j) => {
    const x = ((j % 3) - 1) * 2.5,
      z = j < 3 ? 5 : 7
    bloco(x, 0.25, z, 2.5, 0.5, 1.6, 0xdf995b)
    return obj(nome, x, 0.5, z, 1.65, Math.PI)
  })
  const luzes = Array.from({ length: 12 }, (_, i) => marca(0, 0, 0, i % 3, 0.55))
  return (
    d: Molde<10>,
    t: number,
    tocando: boolean,
    reduzir: boolean | undefined,
    ato: number,
    final: boolean,
  ) => {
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
