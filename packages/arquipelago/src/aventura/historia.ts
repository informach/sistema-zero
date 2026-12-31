import { desenhos, tintas } from './cenariosSinais'
import type { Diario, Linha, Menu, Modal, Painel } from './interface/tipos'
import { ponteAberta } from './jornada'
import { ajustar, igual, ligados, lugares, modelo, preparar, proximo } from './sinais'

const cores = ['Azul', 'Violeta', 'Rosa', 'Verde']
const icones = ['sun', 'flower-2', 'moon', 'star']
const pistas = [
  'Na areia, junto à Praia',
  'Entre o Pomar e o Mirante',
  'Perto do Acampamento',
  'A leste da Vila Cogumelo',
]
const ajuda = {
  faisca: 'Toque no botão com a mão.',
  explorador: 'Iguale as bolinhas. Cada toque acrescenta uma.',
  construtor: 'Faça os três números ficarem iguais aos do modelo.',
  inventor: 'Depois de 3, a contagem volta a 1. Corrija as três peças.',
  arquiteto: 'O papel está virado. Leia o desenho da direita para a esquerda.',
  visionario: 'Cada peça também muda a vizinha da direita. A última muda sozinha.',
  realizador: 'Cada peça também muda a próxima. A última muda a primeira.',
}
const posicoes = ['esquerda', 'meio', 'direita']
const bolinhas = (n: number) => '●'.repeat(n)
const trecho = (texto: string) => '<p>' + texto + '</p>'
export function historia({
  g,
  livro,
  sinais,
  faixa,
  b,
  go,
  modal,
  visit,
  registrar,
  renderHUD,
  toast,
}: Diario & {
  modal: Modal
  visit: (ilha: number, destino: number) => void
  registrar: () => void
  renderHUD: () => void
  toast: (texto: string) => void
}) {
  let dica = false
  let bandeira = { simbolo: 0, cor: 0 }
  const prontos = () => sinais.acesos.length === 4 && ponteAberta(g)
  const achado = (i: number) => sinais.lembrancas.includes(i)
  const titulo = (i: number) => lugares[i]!.nome
  const fim = (i: number) => {
    const s = sinais.lugares[i]
    return !!s && igual(s.valores, modelo(i, s.variacao))
  }
  function menu(id: string, i: number, row: Linha): Menu | undefined {
    const desfecho = sinais.lembrancas.length === 4 && livro.paginas.length === 6
    if (id === 'sinais')
      return [
        'Os sinais da Íris',
        trecho(
          '“O Cinza apagou meu desenho. Quatro amigos guardaram pedaços dele. Você consegue juntar os sinais?”',
        ) +
          lugares
            .map((l, k) => {
              if (k >= 2 && !ponteAberta(g))
                return row('missaoCapi', l.nome, 'Abra a ponte com a Capi', 'lock-keyhole')
              const sub = fim(k)
                ? achado(k)
                  ? 'Ler lembrança'
                  : 'Buscar ' + l.bicho.toLowerCase()
                : sinais.lugares[k]
                  ? 'Continuar o rascunho'
                  : pistas[k]!
              return row('irSinal:' + k, l.nome, sub, l.icone, fim(k) && achado(k))
            })
            .join('') +
          (prontos()
            ? row(
                'irBandeira',
                'Uma bandeira para as ilhas',
                sinais.bandeira ? 'Rever o final no Farol' : 'Leve os quatro sinais ao Farol',
                'flag',
              )
            : trecho(sinais.acesos.length + ' de 4 sinais restaurados')) +
          (sinais.bandeira && desfecho
            ? row('cartaFinal', 'A carta inteira', 'Uma última surpresa da Íris', 'gift')
            : trecho(
                sinais.lembrancas.length +
                  ' de 4 lembranças · ' +
                  livro.paginas.length +
                  ' de 6 páginas',
              )) +
          row('paginas', 'Livro Dourado', 'Ver as pistas das páginas', 'book-open'),
      ]
    if (id === 'iniciarSinal' && i >= 0) {
      const l = lugares[i]!
      if (fim(i))
        return [
          titulo(i),
          trecho(l.encontro) +
            (achado(i)
              ? row('lerLembranca:' + i, l.bicho, 'Ler a lembrança', 'heart')
              : trecho(l.pista) + go('irBicho:' + i, 'Procurar', 'footprints')) +
            (prontos() ? row('irBandeira', 'O Farol', 'Criar sua bandeira', 'flag') : '') +
            row('sinais', 'Os sinais da Íris', 'Continuar a história', 'book-open') +
            row(
              'novoSinal',
              'Outro desenho',
              'Manter as descobertas e tentar de novo',
              'rotate-ccw',
            ),
        ]
      const f = sinais.lugares[i]?.faixa ?? faixa
      return [
        titulo(i),
        trecho(l.inicio) +
          trecho(ajuda[f]) +
          go('montarSinal', sinais.lugares[i] ? 'Continuar' : 'Começar', l.icone) +
          row('sinais', 'Os sinais da Íris', 'Abrir o diário', 'book-open'),
      ]
    }
    if (id === 'lembranca' && i >= 0 && achado(i))
      return [
        lugares[i]!.bicho,
        trecho(lugares[i]!.memoria) +
          trecho(sinais.lembrancas.length + ' de 4 lembranças') +
          go('sinais', 'Continuar a história', 'book-open'),
      ]
    if (id === 'bandeira' && prontos())
      return [
        'A bandeira das ilhas',
        trecho(
          'Íris abriu o livro no Farol. Os quatro desenhos eram pedaços de uma bandeira! O centro está em branco. “Deixei esse lugar para você.”',
        ) +
          '<div class="escolhaSinal">' +
          desenhos
            .map((nome, j) =>
              b(
                'desenho:' + j,
                nome,
                icones[j],
                bandeira.simbolo === j ? 'selected' : '',
                'aria-pressed="' + (bandeira.simbolo === j) + '"',
              ),
            )
            .join('') +
          '</div><div class="escolhaSinal">' +
          cores
            .map((nome, j) =>
              b(
                'tinta:' + j,
                '<i style="background:#' +
                  tintas[j]!.toString(16).padStart(6, '0') +
                  '"></i>' +
                  nome,
                '',
                bandeira.cor === j ? 'selected' : '',
                'aria-pressed="' + (bandeira.cor === j) + '"',
              ),
            )
            .join('') +
          '</div>' +
          go('hastear', 'Hastear a bandeira', 'flag'),
      ]
    if (id === 'cartaFinal' && desfecho && sinais.bandeira)
      return [
        'A carta inteira',
        trecho(
          'Atrás das seis páginas, quatro desenhos se encaixam. Uma estrela, uma seta, uma lua furada e um guarda-chuva. É o primeiro mapa das ilhas!',
        ) +
          trecho(
            '“Eu quis apagar cada risco que saiu diferente. Quanto mais eu apagava, mais o Cinza crescia. Você guardou até os meus enganos. Agora dá para ver como inventei este lugar.”',
          ) +
          trecho('Com carinho, Íris') +
          go('close', 'Voltar às ilhas', 'heart'),
      ]
  }
  function painel(i: number): Painel {
    const s = sinais.lugares[i],
      l = lugares[i]!
    if (!s || fim(i))
      return [
        l.nome,
        !s ? 'Uma pista da Íris!' : achado(i) ? 'Lembrança encontrada.' : l.pista,
        go('iniciarSinal', !s ? 'Investigar' : 'Ver história', l.icone) +
          (s && !achado(i) ? b('irBicho:' + i, 'Procurar', 'footprints') : ''),
      ]
    const f = s.faixa
    const alvo = modelo(i, s.variacao)
    const simples = f === 'faisca' || f === 'explorador'
    const guiar = dica || f === 'faisca'
    const certo = proximo(s, i)
    const espelho = f === 'arquiteto' && !dica
    const padrao = (espelho ? [...alvo].reverse() : alvo)
      .map((n) => (simples ? bolinhas(n) : n))
      .join('　')
    const controles = s.valores
      .map((n, j) => {
        const nome =
          posicoes[j] +
          ', ' +
          n +
          ' de 3. ' +
          (guiar && certo === j ? 'Toque aqui. ' : '') +
          'Avançar ' +
          ligados(f, j)
            .map((k) => posicoes[k])
            .join(' e ')
        return b(
          'rodar:' + j,
          '<strong>' + (simples ? bolinhas(n) : n) + '</strong>',
          guiar && certo === j ? 'hand' : n === alvo[j] ? 'check' : 'rotate-cw',
          guiar && certo === j ? 'primary' : n === alvo[j] ? 'selected' : '',
          'aria-label="' + nome + '"',
        )
      })
      .join('')
    return [
      (espelho ? 'Espelho' : l.objeto[0]!.toUpperCase() + l.objeto.slice(1)) + ' · ' + padrao,
      guiar ? 'Toque no botão com a mão.' : ajuda[f],
      controles +
        (f === 'faisca' ? '' : b('dicaSinal', dica ? 'Ocultar' : 'Dica', 'lightbulb')) +
        b('iniciarSinal', '', 'book-open', 'square', 'aria-label="Ver história"'),
    ]
  }
  function acao(id: string, v: string | undefined, i: number, perto: number, local: string) {
    const k = Number(v)
    if (id === 'sinais') modal(id)
    else if (id === 'irSinal' && lugares[k]) {
      if (k >= 2 && !ponteAberta(g)) return true
      dica = false
      visit(k >> 1, 13 + (k % 2))
    } else if (id === 'irBicho' && lugares[k] && sinais.acesos.includes(k)) {
      visit(k >> 1, lugares[k].visita)
      toast(lugares[k].pista)
    } else if (id === 'iniciarSinal' && i >= 0) modal(id)
    else if ((id === 'montarSinal' || id === 'novoSinal') && i >= 0) {
      preparar(sinais, i, faixa, id === 'novoSinal' && fim(i))
      dica = false
      visit(i >> 1, 13 + (i % 2))
      registrar()
    } else if (id === 'rodar' && i >= 0) {
      const pronto = ajustar(sinais, i, k)
      registrar()
      if (pronto) {
        dica = false
        toast('Sinal restaurado! Procure a nova pista.')
      }
    } else if (id === 'dicaSinal' && i >= 0) {
      dica = !dica
      renderHUD()
    } else if (id === 'guardarLembranca' && perto >= 0) {
      if (!achado(perto)) {
        sinais.lembrancas.push(perto)
        registrar()
      }
      modal('lembranca')
    } else if (id === 'lerLembranca' && lugares[k] && achado(k)) modal('lembranca', null, k)
    else if (id === 'irBandeira' && prontos()) visit(0, 8)
    else if (id === 'cartaFinal' && prontos()) modal(id)
    else if (
      local === '0:8' &&
      prontos() &&
      ['bandeira', 'desenho', 'tinta', 'hastear'].includes(id)
    ) {
      if (id === 'bandeira') bandeira = { ...(sinais.bandeira ?? { simbolo: 0, cor: 0 }) }
      if (id === 'desenho' && desenhos[k]) bandeira.simbolo = k
      if (id === 'tinta' && cores[k]) bandeira.cor = k
      if (id === 'hastear') {
        sinais.bandeira = { ...bandeira }
        registrar()
        toast('A bandeira chegou às duas casas!')
      } else modal('bandeira', id === 'bandeira' ? null : id + ':' + k)
    } else return false
    return true
  }
  return {
    menu,
    painel,
    acao,
    limparDica() {
      dica = false
    },
  }
}
