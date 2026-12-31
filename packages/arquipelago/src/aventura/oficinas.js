import { pista, revisar, tem } from './autoria'
import { feira } from './feira'
import { campo } from './oficinas/campo'
import { cena } from './oficinas/cena'
import { jardim } from './oficinas/jardim'
import { luz } from './oficinas/luz'
import { vento } from './oficinas/vento'
import { festa, observar } from './vida'

// As ações da oficina também são as ações acessíveis pelo teclado. Cada clique
// altera o próprio modelo da cena. Só a estreia substitui a versão publicada.
export function oficina(e, contexto) {
  const { id, d, n } = e
  const linhas = [],
    acoes = new Map()
  function botao(chave, nome, acao, selecionado = false, icone = '', principal = false) {
    acoes.set(chave, acao)
    return { chave, nome, selecionado, icone, principal }
  }
  function linha(...itens) {
    linhas.push(itens.flat().filter(Boolean))
  }
  const mudar = (k, v) =>
    revisar(e, () => {
      d[k] = v
      if (pista(id)) {
        d.ensaio = 0
        e.rastro = []
        e.inverterVento = false
      }
    })
  const escolher = (k, nomes, funcao) =>
    nomes.map((nome, i) =>
      botao(
        k + i,
        nome,
        () => {
          mudar(k, i)
          funcao?.(i)
        },
        d[k] === i,
      ),
    )
  const bits = (k, nomes) =>
    nomes.map((nome, i) => botao(k + i, nome, () => mudar(k, d[k] ^ (1 << i)), tem(d[k], i)))
  const testar = (nome, acao, icone = 'play') => botao('testar', nome, acao, false, icone, true)
  const estado = { ...contexto, botao, linha, mudar, escolher, bits, testar, e, d, n, id }
  const instrucoes =
    id <= 2
      ? luz(estado)
      : id <= 5 || id === 13 || id === 21
        ? vento(estado)
        : id <= 8
          ? id === 8
            ? feira(estado)
            : jardim(estado)
          : id <= 11 || id === 22
            ? cena(estado)
            : campo(estado)
  if (!instrucoes) throw RangeError('Oficina sem instruções')
  const [convite, ajuda] = instrucoes
  if (id >= 12 && id <= 17) {
    if (e.campo) {
      linhas.length = 0
      acoes.clear()
    }
    observar(estado)
  }
  if (id === 10) festa(estado)
  return { linhas, acoes, convite, ajuda }
}
