import { type Oficina, pista, revisar, tem, valor } from './autoria'
import { feira } from './feira'
import { campo } from './oficinas/campo'
import { cena } from './oficinas/cena'
import type { Controles, Opcao } from './oficinas/controles'
import { jardim } from './oficinas/jardim'
import { luz } from './oficinas/luz'
import type { Contexto } from './oficinas/painel'
import { vento } from './oficinas/vento'
import { festa, observar } from './vida'

// As ações da oficina também são as ações acessíveis pelo teclado. Cada clique
// altera o próprio modelo da cena. Só a estreia substitui a versão publicada.
export function oficina(e: Oficina, contexto: Contexto) {
  const { id, d } = e
  const linhas: Opcao[][] = [],
    acoes = new Map<string, () => void>()
  function botao(
    chave: string,
    nome: string,
    acao: () => void,
    selecionado = false,
    icone = '',
    principal = false,
  ) {
    acoes.set(chave, acao)
    return { chave, nome, selecionado, icone, principal }
  }
  function linha(...itens: Parameters<Controles['linha']>) {
    linhas.push(itens.flat().filter((item): item is Opcao => !!item))
  }
  const mudar = (k: string, v: number) =>
    revisar(e, (plano) => {
      plano[k] = v
      if (pista(id)) {
        plano.ensaio = 0
        e.rastro = []
        e.inverterVento = false
      }
    })
  const escolher = (k: string, nomes: string[], funcao?: (i: number) => void) =>
    nomes.map((nome, i) =>
      botao(
        k + i,
        nome,
        () => {
          mudar(k, i)
          funcao?.(i)
        },
        valor(d, k) === i,
      ),
    )
  const bits = (k: string, nomes: string[]) =>
    nomes.map((nome, i) =>
      botao(k + i, nome, () => mudar(k, valor(d, k) ^ (1 << i)), tem(valor(d, k), i)),
    )
  const testar = (nome: string, acao: () => void, icone = 'play') =>
    botao('testar', nome, acao, false, icone, true)
  const estado = { ...contexto, botao, linha, mudar, escolher, bits, testar, e, ...e }
  function renderizar() {
    switch (estado.id) {
      case 0:
      case 1:
      case 2:
        return luz(estado)
      case 3:
      case 4:
      case 5:
      case 13:
      case 21:
        return vento(estado)
      case 6:
      case 7:
        return jardim(estado)
      case 8:
        return feira(estado)
      case 9:
      case 10:
      case 11:
      case 22:
        return cena(estado)
      case 12:
      case 14:
      case 15:
      case 16:
      case 17:
      case 18:
      case 19:
      case 20:
        return campo(estado)
      default:
        return estado satisfies never
    }
  }
  const instrucoes = renderizar()
  if (!instrucoes) throw RangeError('Oficina sem instruções')
  const [convite, ajuda] = instrucoes
  if (
    estado.id === 12 ||
    estado.id === 13 ||
    estado.id === 14 ||
    estado.id === 15 ||
    estado.id === 16 ||
    estado.id === 17
  ) {
    if (e.campo) {
      linhas.length = 0
      acoes.clear()
    }
    observar(estado)
  }
  if (estado.id === 10) festa(estado)
  return { linhas, acoes, convite, ajuda }
}
