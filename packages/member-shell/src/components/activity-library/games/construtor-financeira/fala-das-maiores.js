// A fala do Zappy no Arquiteto, no Visionário e no Realizador (25/12/2026). A pergunta fica no alto do
// balão do começo ao fim. Na rodada de duas perguntas, a parte feita vira a linha com ✓. A dica, o quase
// e o certo vêm embaixo dela, sem tomar o seu lugar. É o mesmo jeito do Construtor e do Inventor.
const emLista = (itens) =>
  itens.length < 2 ? itens.join('') : itens.slice(0, -1).join(', ') + ' e ' + itens.at(-1)
const letra = (i) => String.fromCharCode(65 + i)
// Entre aspas, sem dobrar as que o texto já traz.
const citar = (t) => '“' + String(t).replace(/^“([^“”]*)”$/, '$1') + '”'
// O valor inteiro fica na mesma linha: "R$ 306", "US$ 40", "R$ 170 mil".
const naMesmaLinha = (t) =>
  String(t ?? '')
    .replaceAll('$ ', '$\u00a0')
    .replace(/(\d) (?=(?:mil|milhão|milhões|bilhão|bilhões)(?![a-zà-ú]))/g, '$1\u00a0')
// Para a voz, o texto volta a ter o espaço comum: a fala é a mesma de antes.
export const paraVoz = (t) => String(t).replaceAll('\u00a0', ' ')

// Todo texto que chega à tela passa por aqui, venha da mesa, do Caderno, do teste ou da resposta do
// servidor. A troca acontece antes de a tela ser pintada. Os dados da rodada continuam como estavam.
export function manterValoresInteiros(raiz, sinal) {
  const arrumar = (no) => {
    if (no.nodeType === 3) {
      const inteiro = naMesmaLinha(no.data)
      if (inteiro !== no.data && no.parentNode?.localName !== 'textarea') no.data = inteiro
    } else for (const filho of no.childNodes) arrumar(filho)
  }
  const observador = new MutationObserver((mudancas) => {
    for (const { type, target, addedNodes } of mudancas)
      if (type === 'characterData') arrumar(target)
      else for (const no of addedNodes) arrumar(no)
  })
  arrumar(raiz)
  observador.observe(raiz, { childList: true, characterData: true, subtree: true })
  sinal.addEventListener('abort', () => observador.disconnect())
}

// O que a pessoa fez na primeira parte, com os dados da mesa dela. Quem diz se está certo é o servidor.
export function parteFeita(m, S) {
  if (m.kind === 'lab')
    return (
      'Você montou ' +
      emLista(m.controls.map((c, i) => c.label + ': ' + c.show(c.values[S[i]]))) +
      '.'
    )
  if (m.kind === 'pair') {
    const fichas = S.map((i) => '“' + m.visual.cards[i][1] + '”')
    return fichas.every((t) => t === fichas[0])
      ? 'Você escolheu ' + fichas[0] + ' nas duas situações.'
      : 'Você escolheu ' + emLista(fichas) + '.'
  }
  const frases = S.flatMap((v, i) => (v ? [letra(i)] : []))
  return 'Você marcou as frases ' + emLista(frases) + '.'
}

// O que ainda falta para conferir a primeira parte, com o nome da coisa. Vazio quando está pronta.
export function faltaNaMesa(m, S) {
  if (m.kind === 'link' && S.includes(-1)) {
    const livre = S.indexOf(-1) + 1
    return S.length === 1
      ? 'Falta escolher uma ficha para o bilhete.'
      : 'Falta o bilhete ' + livre + '. Toque na ficha e depois no bilhete.'
  }
  if (m.kind === 'pair' && S.includes(-1))
    return 'Falta escolher a ficha desta situação: ' + citar(m.visual.rows[S.indexOf(-1)])
  if (m.kind === 'review') {
    const marcadas = S.filter(Boolean).length
    if (!marcadas) return 'Falta marcar duas frases que combinem com o caso.'
    if (marcadas === 1) return 'Falta marcar mais uma frase. São duas.'
    if (marcadas > 2) return 'Você marcou as três. Retire a que não combina com o caso.'
  }
  if (m.kind === 'lab' && S.every((v, i) => v === m.init[i]))
    return 'Falta ajustar ' + emLista(m.controls.map((c) => citar(c.label))) + '.'
  return ''
}

// A dica da primeira parte. Nas fichas, aponta o próximo bilhete ou a próxima situação, sem listar o que
// está escrito em cada ficha: isso entregava a resposta.
export function pistaDaMesa(m, S, marcas = []) {
  const marcada = marcas.find((t) => /^(bilhete|linha)-/.test(t))
  const i = marcada ? Number(marcada.split('-')[1]) : Math.max(0, S.indexOf(-1))
  if (m.kind === 'link')
    return (
      'O bilhete ' + (i + 1) + ' diz: ' + citar(m.facts[i]) + ' Procure a ficha que fala disso.'
    )
  if (m.kind === 'pair')
    return (
      'Leia esta situação: ' +
      citar(m.visual.rows[i]) +
      ' Depois leia o que está escrito embaixo do nome de cada ficha.'
    )
  return m.h
}

const RECADOS = { ok: 'certa', warn: 'quase', hinting: 'dica' }

export function montarFala(agora) {
  // O que o Zappy já disse e as respostas já testadas nesta rodada: errar de novo não repete a frase.
  const ditos = new Set(),
    testadas = new Set()
  let erros = 0
  // A primeira frase que ainda não apareceu. Depois de todas, volta à primeira.
  const novaFrase = (frases) => {
    const lista = [...new Set(frases.filter(Boolean))]
    if (lista.every((t) => ditos.has(t))) for (const t of lista) ditos.delete(t)
    const frase = lista.find((t) => !ditos.has(t)) || ''
    ditos.add(frase)
    return frase
  }
  const segunda = () => {
    const { m, phase, reason } = agora()
    return !!m.proof && (phase === 'why' || (phase === 'win' && reason >= 0))
  }
  const pergunta = () => {
    const { m } = agora()
    return segunda() ? m.ask : m.q
  }
  const feito = () => {
    const { m, S, bonus } = agora()
    return segunda() && !bonus ? parteFeita(m, S) : ''
  }
  const recado = () => {
    const { m, phase, msg } = agora()
    // No acerto sem segunda pergunta, o balão traz o porquê da rodada, e não um elogio genérico.
    return phase === 'win' ? (segunda() ? m.why : m.conclusion || m.success) : msg
  }
  const marca = () => {
    const { phase, tone } = agora()
    return phase === 'win' ? 'certa' : tone === 'ok' ? 'dica' : RECADOS[tone] || 'dica'
  }
  return {
    segunda,
    pergunta,
    recado,
    partes: () => [feito(), pergunta(), recado()].filter(Boolean),
    // Para o leitor de tela: o recado novo, ou a pergunta que acabou de chegar.
    anuncio: () => recado() || [feito(), pergunta()].filter(Boolean).join(' '),
    /** As três partes do balão, para a tela da biblioteca. */
    noQuadro() {
      const aviso = recado()
      return {
        feito: naMesmaLinha(feito()),
        pergunta: naMesmaLinha(pergunta()),
        resposta: aviso ? { tipo: marca(), texto: naMesmaLinha(aviso) } : null,
      }
    },
    balao() {
      const { field } = agora(),
        antes = feito(),
        aviso = recado()
      return (
        '<div>' +
        (antes ? '<small>' + (field ? '' : '✓ ') + naMesmaLinha(antes) + '</small>' : '') +
        '<div>' +
        naMesmaLinha(pergunta()) +
        '</div>' +
        (aviso
          ? '<div role="status" aria-live="off" data-resposta="' +
            marca() +
            '">' +
            (marca() === 'certa' ? '✓ ' : '') +
            naMesmaLinha(aviso) +
            '</div>'
          : '') +
        '</div>'
      )
    },
    limpar() {
      ditos.clear()
      testadas.clear()
      erros = 0
    },
    novaFrase,
    errosNaMesa: () => erros,
    // Errou a primeira parte. Primeiro só o engano; do segundo erro em diante, também o próximo passo.
    erroNaMesa(engano, passo, pistas = []) {
      erros += 1
      const inteiro = passo ? engano + ' ' + passo : engano
      return novaFrase(erros < 2 ? [engano, inteiro, ...pistas] : [inteiro, ...pistas, engano])
    },
    jaTestada: (i) => testadas.has(i),
    // Errou a segunda pergunta. Primeiro só o engano daquela resposta; no segundo erro, também a pista.
    erroNaSegunda(i, engano, pista) {
      testadas.add(i)
      if (testadas.size < 2) {
        ditos.add(engano)
        return engano
      }
      const repetido = ditos.has(engano)
      const proxima =
        !pista || ditos.has(pista) || engano.endsWith(pista)
          ? 'Sobrou uma resposta. Leia por que ela combina com o caso.'
          : pista
      ditos.add(engano)
      ditos.add(proxima)
      return repetido ? proxima : engano + ' ' + proxima
    },
  }
}

// Na tela do acerto, a lição começa repetindo a resposta que já está no balão. Fica só o que ela soma.
function semRepetir(licao, resposta) {
  if (!licao || !resposta || !licao.startsWith(resposta)) return licao
  return licao.slice(resposta.length).trim() || licao
}

// O texto do painel no acerto. Quando a lição já está inteira no balão, o painel mostra a ideia do tema.
export function painelDoAcerto(m, segunda, tema) {
  if (!segunda || m.conclusion === m.success || m.conclusion === m.why) return tema
  return semRepetir(m.conclusion, m.why) || m.why
}
