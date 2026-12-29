// A fala do Zappy nos jogos de Computação, igual nas sete faixas. É um balão só: a pergunta da
// rodada fica sempre na primeira linha e o recado (dica, erro, acerto, aviso) vai embaixo.
// A `tela.ts` coloca este arquivo antes do jogo de cada nível.
const fala = (() => {
  const FEITA = '✓ '
  const tipos = { yes: 'certa', pass: 'certa', oops: 'quase', error: 'quase', tip: 'dica' }
  const lugares = [
    'Falta escolher o que vai na posição 1.',
    'Falta escolher o que vai na posição 2.',
    'Falta escolher o que vai na posição 3.',
    'Falta escolher o que vai na posição 4.',
    'Falta escolher o que vai na posição 5.',
    'Falta escolher o que vai na posição 6.',
    'Falta escolher o que vai na posição 7.',
  ]
  // O recado pode vir em partes ("Falta escolher:" + o nome da coisa), que a voz lê uma a uma.
  function escrito(partes) {
    const t = []
      .concat(partes ?? '')
      .filter(Boolean)
      .join(' ')
    return Array.isArray(partes) && t && !/[.!?…]$/.test(t) ? t + '.' : t
  }
  // O mesmo engano, na mesma rodada, não repete a frase: primeiro o que aconteceu, depois a dica
  // e, por fim, o exemplo com outro caso.
  let rodada = '',
    vistos = {}
  function engano(qual, texto, ...ajudas) {
    if (rodada !== qual) {
      rodada = qual
      vistos = {}
    }
    const chave = escrito(texto)
    const vez = vistos[chave] ?? 0
    vistos[chave] = vez + 1
    const degraus = [
      texto,
      ...ajudas
        .filter((t) => t && escrito(t) !== chave)
        .map((t) => ['Ainda não.', ...[].concat(t)]),
    ]
    if (degraus.length === 1) degraus.push(['Ainda não.', ...[].concat(texto)])
    return degraus[vez % degraus.length]
  }
  const semMarca = (t) => (t.startsWith(FEITA) ? t.slice(FEITA.length) : t)
  /** As perguntas da rodada (uma ou duas) e, à parte, o recado de agora com o tipo dele. */
  function partes(perguntas, recado, tom) {
    const linhas = [].concat(perguntas)
    const texto = escrito(recado)
    const novo = texto && !linhas.some((t) => semMarca(t) === texto)
    const tipo = (novo && tipos[tom]) || undefined
    // Acertou: quem jogar de novo recomeça do primeiro recado.
    if (tipo === 'certa') rodada = ''
    return { pergunta: linhas.join('<br>'), resposta: novo ? { tipo, texto } : null }
  }
  /** O balão em texto, de quem ainda não usa a moldura. */
  function balao(perguntas, recado, tom) {
    const { pergunta, resposta } = partes(perguntas, recado, tom)
    return (
      '<span>' +
      pergunta +
      (resposta ? '<br>' : '') +
      '<span role="status"' +
      (resposta?.tipo ? ' data-resposta="' + resposta.tipo + '"' : '') +
      '>' +
      (resposta?.texto ?? '') +
      '</span></span>'
    )
  }
  /** O que o "Ouvir" lê, na ordem e sem repetir. */
  const ler = (...textos) => [
    ...new Set(
      textos
        .flat(3)
        .filter(Boolean)
        .map((t) => semMarca(String(t))),
    ),
  ]
  // Só o que é resposta: mover, tirar, trocar de aba e recomeçar ficam de fora.
  const resposta =
    /^(pick|mark|add|set|bucket|select|toggle|forecast|part|audience|import|dye|guess|line|stamp|theme|which|why|write|item|home|model|unit|access|copy|box|ticket|to|town|work|file|field|truth|sort|device|pair|pause|keys|tablet):/
  /** As alternativas à vista, com o nome do grupo antes. O que não é texto do jogo a voz pula. */
  function opcoes(area, comandos = resposta) {
    if (!area) return []
    const lidas = []
    const partes = '[role=group][aria-label],.field>b,.question>b,button[data-go]'
    for (const el of area.querySelectorAll(partes)) {
      if (el.tagName === 'B') lidas.push(el.textContent)
      else if (el.tagName !== 'BUTTON') lidas.push(el.getAttribute('aria-label'))
      else if (comandos.test(el.dataset.go))
        lidas.push(
          el.dataset.voice ||
            // Na pergunta com título, o nome acessível junta os dois; a voz lê um de cada vez.
            (!el.closest('.question') && el.getAttribute('aria-label')) ||
            el.textContent,
        )
    }
    return lidas
  }
  const pedir = (nome) =>
    !nome
      ? ['Falta escolher uma resposta.']
      : [
          /^(Escolha|Apresente|Proponha|Responda|Marque|Complete|Toque|Selecione|Defina) /.test(
            nome,
          )
            ? 'Falta fazer isto:'
            : nome.endsWith('?')
              ? 'Falta responder:'
              : nome.endsWith('…')
                ? 'Falta completar:'
                : 'Falta escolher:',
          nome,
        ]
  /** O primeiro grupo sem resposta, pelo nome que está na tela. `feito(n)` diz se o grupo n já tem. */
  function grupo(area, feito) {
    for (const b of area?.querySelectorAll('button[data-go]') ?? []) {
      const [acao, n, k] = b.dataset.go.split(':')
      if (k === undefined || !['pick', 'delta'].includes(acao) || feito(+n)) continue
      const caixa = b.closest('[role=group],.field,.group')
      const nome = caixa?.getAttribute('aria-label') || caixa?.querySelector('b')?.textContent
      if (nome) return acao === 'delta' ? ['Falta ajustar:', nome] : pedir(nome)
    }
    return pedir()
  }
  return {
    partes,
    balao,
    engano,
    escrito,
    /** Acertou: quem jogar de novo recomeça do primeiro recado. */
    acertou() {
      rodada = ''
    },
    ler,
    opcoes,
    pedir,
    grupo,
    feita: (t) => FEITA + t,
    lugar: (n) => lugares[n] ?? 'Falta preencher uma posição.',
  }
})()
