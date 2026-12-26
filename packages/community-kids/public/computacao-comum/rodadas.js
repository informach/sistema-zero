// As rodadas descritas no roteiro (`telas`): ordenar, separar, testar, escrever e escolher. A `tela.ts` coloca
// este arquivo antes do jogo dos níveis com `telas`. O que muda de um nível para outro, os
// desenhos (`desenhos`), as classes das listas (`listas`) e as peças da tela (`btn`, `block`…), vem
// do `jogos.js` do nível.
const novas = (() => {
  const tem = (i, j) => !!games[i]?.telas && (j === undefined || !!games[i].telas[j])
  const tela = () => games[id].telas[r]
  const estado = () => ({
    list: [],
    picks: [-1, -1, -1],
    itens: (tela().itens ?? []).map(() => -1),
    campos: (tela().campos ?? []).map(() => ''),
    seen: [],
    sel: -1,
    step: 0,
    tested: false,
  })
  /** O rascunho guardado, só com o que cabe na rodada de hoje. */
  function retomar(i, draft) {
    const cabe = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
    const unicos = (xs) => new Set(xs).size === xs.length
    if (draft.s === null) return { r: draft.r, s: null }
    const t = games[i].telas[draft.r],
      v = draft.s ?? {},
      itens = t.itens ?? [],
      campos = v.campos ?? [],
      testes = t.testes?.itens ?? []
    if (![v.list, v.picks, v.itens, v.seen].every(Array.isArray)) return null
    const fichas = v.list.filter((n) => n !== null)
    if (
      v.list.length > (t.ordem?.certa.length ?? 0) ||
      !fichas.every((n) => cabe(n, 0, t.ordem.fichas.length - 1)) ||
      !unicos(fichas) ||
      v.picks.length !== 3 ||
      !v.picks.every((n, k) => cabe(n, -1, (t.grupos?.[k]?.opcoes.length ?? 0) - 1)) ||
      v.itens.length !== itens.length ||
      !v.itens.every((n) => cabe(n, -1, t.destinos.length - 1)) ||
      campos.length !== (t.campos ?? []).length ||
      !campos.every((x) => typeof x === 'string' && x.length <= 200) ||
      !v.seen.every((n) => cabe(n, 0, testes.length - 1)) ||
      !unicos(v.seen) ||
      !cabe(v.sel, -1, Math.max(itens.length, testes.length) - 1)
    )
      return null
    const { list, picks, seen, sel } = v
    return {
      r: draft.r,
      s: {
        list,
        picks,
        itens: v.itens,
        campos,
        seen,
        sel,
        step: 0,
        tested: false,
        helped: v.helped === true,
      },
    }
  }

  const topo = (a, b) => '<div class="sub"><b>' + a + '</b><span>' + b + '</span></div>'
  const caixa = (nome, forma, botoes) =>
    '<div role="group" aria-label="' +
    esc(nome) +
    '" class="' +
    // O grupo do nível e, na lista de uma coluna, a classe dela.
    (listas[2] ?? 'group') +
    (forma ? ' ' + (listas[3] ?? 'wide vertical') : '') +
    '"><b>' +
    nome +
    '</b><div>' +
    botoes.join('') +
    '</div></div>'
  const escolhas = (n, nome, opcoes, forma, marcada, preso) =>
    caixa(
      nome,
      forma,
      opcoes.map((v, i) => choice('pick:' + n + ':' + i, v, marcada === i, '', preso)),
    )
  const cheia = () => !!tela().ordem?.certa.every((_, i) => s.list[i] != null)
  const testado = (t) => !t.testes || s.seen.length === t.testes.itens.length

  function programa({ titulo, vaga, fichas, certa }) {
    return (
      topo(titulo, s.list.filter((x) => x != null).length + ' de ' + certa.length) +
      '<div class="' +
      listas[0] +
      '">' +
      certa
        .map((_, j) => {
          const n = s.list[j],
            posta = n != null,
            k = 'drop:' + j
          return btn(
            k,
            posta ? 'Retirar ' + fichas[n] : 'Posição ' + (j + 1),
            '<b>' + (j + 1) + '</b>' + (posta ? fichas[n] + icon('x') : vaga),
            'slot ' +
              (posta ? 'filled' : 'empty') +
              (bad === k ? ' bad' : '') +
              (busy && s.step === j + 1 ? ' running' : ''),
            !posta,
          )
        })
        .join('') +
      '</div>'
    )
  }
  const escolher = ({ fichas }) =>
    cheia()
      ? note('Toque no item que quiser trocar.', 'minor')
      : '<div class="' +
        listas[1] +
        '">' +
        fichas
          .map((v, n) => (s.list.includes(n) ? '' : btn('add:' + n, v, icon('plus') + v)))
          .join('') +
        '</div>'
  const separar = (t) =>
    caixa(
      t.titulo,
      'wide',
      t.itens.map((nome, i) =>
        btn(
          'item:' + i,
          nome + (t.destinos[s.itens[i]] ? ' · ' + t.destinos[s.itens[i]] : ''),
          nome + (t.destinos[s.itens[i]] ? ' · ' + t.destinos[s.itens[i]] : ''),
          (s.sel === i ? 'on' : '') + (bad === 'item:' + i ? ' bad' : ''),
          false,
          'aria-pressed="' + (s.sel === i) + '" data-voice="' + esc(nome) + '"',
        ),
      ),
    )
  function cena() {
    const t = tela()
    // Um programa comprido ocupa um lado inteiro. O desenho e os blocos ficam no outro.
    if (t.ordem?.ladoALado)
      return block(programa(t.ordem), desenhos[t.desenho](s) + escolher(t.ordem))
    return block(
      desenhos[t.desenho](s) +
        (t.testes
          ? caixa(
              t.testes.titulo,
              t.testes.forma,
              t.testes.itens.map((nome, i) =>
                choice(
                  'set:' + i,
                  nome,
                  s.sel === i,
                  '',
                  false,
                  (s.seen.includes(i) ? icon('check') : '') + nome,
                ),
              ),
            )
          : ''),
      (t.ordem ? programa(t.ordem) + escolher(t.ordem) : '') +
        (t.itens
          ? separar(t) +
            escolhas(
              0,
              s.sel < 0 ? 'Toque em uma ficha' : t.nome,
              t.destinos,
              '',
              s.itens[s.sel],
              s.sel < 0,
            )
          : '') +
        (t.grupos ?? [])
          .map((v, k) => escolhas(k, v.nome, v.opcoes, v.forma, s.picks[k], !testado(t)))
          .join(''),
    )
  }

  function pronta() {
    const t = tela()
    return (
      (!t.ordem || cheia()) &&
      s.itens.every((n) => n >= 0) &&
      s.campos.every((v) => v.trim()) &&
      testado(t) &&
      (t.grupos ?? []).every((_, k) => s.picks[k] >= 0)
    )
  }
  /** Quantas escolhas já foram feitas, e quantas a rodada pede. */
  function contar() {
    const t = tela(),
      grupos = (t.grupos ?? []).map((_, k) => s.picks[k])
    const feitas = [...s.list.filter((n) => n !== null), ...s.itens, ...grupos].filter(
      (n) => n >= 0,
    )
    return [
      feitas.length + s.seen.length + s.campos.filter((v) => v.trim()).length,
      (t.ordem?.certa.length ?? 0) +
        s.itens.length +
        s.campos.length +
        grupos.length +
        (t.testes?.itens.length ?? 0),
    ]
  }
  /** O que falta para o botão da ação, com o nome que está na tela. */
  function falta() {
    const t = tela()
    if (t.ordem) {
      const vaga = s.list.indexOf(null)
      return fala.lugar(vaga < 0 ? s.list.length : vaga)
    }
    if (t.itens) return [t.falta ?? 'Falta escolher o que é:', t.itens[s.itens.indexOf(-1)]]
    if (!testado(t)) return t.testes.falta
    const vazio = s.campos.findIndex((v) => !v.trim())
    if (vazio >= 0) return ['Falta escrever:', t.campos[vazio].nome]
    return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
  }
  function mover(k, a, b) {
    const t = tela()
    if (k === 'set') {
      s.sel = a
      if (!s.seen.includes(a)) s.seen.push(a)
      return
    }
    if (k === 'write') s.campos[a] = b
    if (k === 'item') s.sel = a
    if (k === 'pick' && t.itens) {
      s.itens[s.sel] = b
      const proxima = s.itens.indexOf(-1)
      if (proxima >= 0) s.sel = proxima
    } else if (k === 'pick') s.picks[a] = b
    if (k === 'add') {
      const vaga = s.list.indexOf(null)
      if (vaga < 0) s.list.push(a)
      else s.list[vaga] = a
    }
    if (k === 'drop') {
      s.list[a] = null
      while (s.list.length && s.list.at(-1) == null) s.list.pop()
    }
    s.step = 0
    s.tested = false
  }
  /** Sem acento, sem maiúscula e sem pontuação, com um espaço em volta de cada palavra. */
  const palavras = (v) =>
    ' ' +
    v
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim() +
    ' '
  /**
   * O engano do que a pessoa escreveu, ou nada. No número, vale o valor (`certo`). Na frase, valem as
   * informações que ela precisa trazer (`exige`), com qualquer palavra da lista: `cai*` aceita o
   * começo da palavra. Com `pares`, “terça 8, quarta 12” também é engano: cada nome tem o seu valor.
   */
  function faltou(campo, escrito) {
    if (campo.exige) {
      const frase = palavras(escrito)
      const falha = campo.exige.find(
        ({ tem }) =>
          !tem.some((x) => frase.includes(' ' + (x.endsWith('*') ? x.slice(0, -1) : x + ' '))),
      )
      if (falha || !campo.pares) return falha?.falta
      const achados = frase
        .split(' ')
        .flatMap((palavra) =>
          campo.pares.flatMap(({ nome, valor }, k) =>
            nome.includes(palavra) ? [['nome', k]] : valor.includes(palavra) ? [['valor', k]] : [],
          ),
        )
      const [a, b, c, d] = achados
      const alterna = d && a[0] !== b[0] && b[0] !== c[0] && c[0] !== d[0]
      return alterna && a[1] !== b[1] ? campo.trocado : undefined
    }
    // “1.000” é mil: o ponto de milhar sai antes da conta.
    const cru = escrito
      .replace('−', '-')
      .replace(/[^\d,.-]/g, '')
      .replace(/\.(?=\d{3}(?!\d))/g, '')
    const n = cru ? Number(cru.replace(',', '.')) : NaN
    if (n === campo.certo) return undefined
    if (Number.isNaN(n)) return 'Escreva só o número.'
    return campo.enganos?.[n] ?? (n < campo.certo ? campo.baixo : campo.alto)
  }
  /** O primeiro engano da rodada: a frase e o botão que ela marca. */
  function engano() {
    const t = tela()
    if (t.ordem) {
      const { certa, enganos, intrusos } = t.ordem
      const j = certa.findIndex((v, i) => s.list[i] !== v)
      return j < 0 ? null : [intrusos?.[s.list[j]] ?? enganos[j], 'drop:' + j]
    }
    if (t.itens) {
      const i = t.certa.findIndex((v, n) => s.itens[n] !== v)
      if (i < 0) return null
      s.sel = i
      return [t.enganos[i], 'item:' + i]
    }
    const c = s.campos.findIndex((v, n) => faltou(t.campos[n], v))
    if (c >= 0) return [faltou(t.campos[c], s.campos[c]), 'write:' + c]
    const k = (t.grupos ?? []).findIndex((v, n) => s.picks[n] !== v.certa)
    return k < 0 ? null : [t.grupos[k].enganos[s.picks[k]], 'pick:' + k + ':' + s.picks[k]]
  }
  function conferir() {
    const t = tela()
    const fim = () => {
      const erro = engano()
      if (erro) fail(...erro)
      else win()
    }
    if (!t.passos) return fim()
    // Na ordem, o teste para no primeiro passo fora do lugar: a tela mostra o que a frase conta.
    const parou = t.ordem ? t.ordem.certa.findIndex((v, i) => s.list[i] !== v) : -1
    s.step = 0
    s.tested = false
    animate(
      (i) => (s.step = i + 1),
      parou < 0 ? t.passos : parou + 1,
      () => {
        s.tested = true
        persist()
        fim()
      },
      t.ritmo ?? 520,
    )
  }
  /** Só o nome da alternativa do manifesto vai à conta. */
  function responder(i, j, { list, picks, itens, campos }) {
    const t = games[i].telas[j]
    if (t.ordem) return list.join() === t.ordem.certa.join() ? 'certa' : 'outra'
    if (t.itens) return itens.join() === t.certa.join() ? 'certa' : 'outra'
    const marcadas = (t.grupos ?? []).every((v, k) => picks[k] === v.certa)
    if (t.campos)
      return marcadas && t.campos.every((c, k) => !faltou(c, campos[k])) ? 'certa' : 'outra'
    if (t.grupos.length === 1) return picks[0] < 0 ? 'outra' : 'opcao-' + (picks[0] + 1)
    return marcadas ? 'certa' : 'outra'
  }
  function descrever() {
    const t = tela()
    if (t.ordem) return s.list.map((n) => t.ordem.fichas[n]).join(' → ')
    if (t.itens) return t.itens.map((v, i) => v + ' → ' + t.destinos[s.itens[i]]).join(' · ')
    return [
      ...(t.campos ?? []).map((v, k) => v.nome + ' ' + s.campos[k]),
      ...(t.grupos ?? []).map((v, k) => v.nome + ' ' + v.opcoes[s.picks[k]]),
    ].join(' · ')
  }
  return {
    tem,
    estado,
    retomar,
    cena,
    cheia,
    pronta,
    contar,
    falta,
    mover,
    conferir,
    responder,
    descrever,
    acao: () => tela().acao ?? 'Conferir',
    icone: () =>
      /^(Testar|Executar)$/.test(tela().acao) ? 'play' : tela().acao ? 'send' : 'check',
  }
})()
// Peças de desenho das rodadas novas, sobre as do nível (`svg`, `rect`, `text`, `line`…).
const traco = {
  imagem: (alt, corpo, altura, fundo, classe) =>
    svg('0 0 480 ' + altura, rect(0, 0, 480, altura, 0, fundo) + corpo, classe).replace(
      'aria-hidden="true"',
      'role="img" aria-label="' + esc(alt) + '"',
    ),
  meio: (x, y, t, size, c) =>
    text(x, y, t, size, c).replace('<text ', '<text text-anchor="middle" '),
  seta: (x, y, c = icy) => g(x, y, 1, line('M0 0H26M17 -9L26 0L17 9', c, 6)),
  cartao: (x, y, w, h, c, borda = '#161746') =>
    rect(x, y, w, h, 12, borda) + rect(x + 3, y + 3, w - 6, h - 6, 10, c),
  simbolo: (x, y, k, c = white, z = 1.4) =>
    g(
      x - 12 * z,
      y - 12 * z,
      z,
      '<g fill="none" stroke="' + c + '" stroke-width="2.3">' + icons[k] + '</g>',
    ),
}
