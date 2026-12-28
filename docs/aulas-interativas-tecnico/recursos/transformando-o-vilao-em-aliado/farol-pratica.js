function familia() {
  const teste = state.painel7 === 1
  return (
    '<div class="op">' +
    b('painel7', 0, 'Nosso combinado', !teste) +
    b('painel7', 1, 'Luz do farol', teste) +
    '</div>' +
    (teste ? laboratorio() : card())
  )
}
function laboratorio() {
  const { lance = 0, chega = 0, sai = 0 } = state
  const pos = [3, 4, 0][lance]
  const acesa = chega === 0 && (lance === 1 || (lance === 2 && sai === 0))
  const regra = (key, value, when, labels) =>
    '<fieldset><legend>' +
    when +
    '</legend><div class="op">' +
    labels.map((s, i) => b(key, i, s, i === value)).join('') +
    '</div></fieldset>'
  const ajuda =
    lance === 0
      ? 'O barco tá no 3. Quando ele chegar ao 4, o que você acha que vai acontecer?'
      : lance === 1
        ? acesa
          ? 'Acendeu! E quando ele voltar pro cais?'
          : 'O barco chegou e a luz ficou apagada. Que ordem ele recebeu na chegada?'
        : chega === 1
          ? 'A janela ficou apagada o tempo todo. Confira a primeira instrução e tente de novo.'
          : acesa
            ? 'O barco saiu, mas a luz ficou acesa. O que faltou pedir pro farol fazer na volta?'
            : 'Acendeu na chegada e apagou na saída. Que tal deixar seu filho escolher outra instrução e prever o que vai mudar?'
  return (
    '<p>O desafio é deixar a luz acesa só enquanto o barco estiver no 4. Teste as ordens do Dedé.</p>' +
    farol(pos, acesa) +
    note(
      'Barco no ' + pos + ' • Luz ' + (acesa ? 'acesa' : 'apagada'),
      ajuda,
      lance === 2 && chega === 0 && !acesa ? 'nota' : 'fala',
    ) +
    '<div class="op">' +
    b(
      'lance',
      0,
      ['Chegar ao farol', 'Voltar pro cais', 'Testar de novo'][lance],
      undefined,
      false,
      'acao',
    ) +
    '</div>' +
    regra('chega', chega, 'Ao chegar ao farol', ['Acender', 'Deixar como está']) +
    regra('sai', sai, 'Ao voltar pro cais', ['Deixar como está', 'Apagar']) +
    '<p>Se você mudar uma ordem, o barco volta ao 3 e a luz começa apagada.</p>'
  )
}
