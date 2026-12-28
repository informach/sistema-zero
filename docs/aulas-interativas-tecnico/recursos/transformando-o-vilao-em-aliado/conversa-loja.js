function talk() {
  let h =
    '<fieldset><legend>' +
    data.label +
    '</legend>' +
    '<div class="op">' +
    data.cases
      .map((c, i) => ({ c, i }))
      .sort((a, b) => Number(b.i === data.inicial) - Number(a.i === data.inicial))
      .map(({ c, i }) => b('case', i, c[0], state.case === i))
      .join('') +
    '</div>' +
    '</fieldset>'
  const c = data.cases[state.case ?? 0]
  const pick = c[2][state.pick]
  const caso = state.case ?? 0
  const figuras = ['robo', 'coracao', 'relogio', 'caixa']
  h += mini(figuras[caso])
  h +=
    note(c[1], data.ask, 'fala') +
    options(
      'pick',
      c[2].map((a) => a[0]),
      true,
    )
  if (pick) {
    h += note(pick[1], pick[2], 'fala')
    if (pick[3])
      h +=
        '<fieldset><legend>Como você continua?</legend>' +
        options(
          'next',
          pick[3].map((a) => a[0]),
          true,
        ) +
        '</fieldset>'
    if (pick[3]?.[state.next]) h += note('E depois?', pick[3][state.next][1])
  }
  return h
}
