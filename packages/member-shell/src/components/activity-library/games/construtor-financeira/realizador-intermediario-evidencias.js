import { ALVOS_RI } from './realizador-intermediario-casos'

// O servidor recebe a máscara dos dois registros. O texto fica apenas na aba.
export function mountEvidence({
  DIARIO,
  $,
  ico,
  current,
  experimentVI,
  logbook,
  save,
  silence,
  announceRead,
  caseFor,
  safeV,
  feedback,
  forwardMsg,
  resetReason,
}) {
  const vd = $('library')
  function pairsOf(entry) {
    entry.pairs ??= [[], []]
    return entry.pairs
  }
  function retain(line) {
    const e = logbook(),
      a = pairsOf(e)[+!!current().bonus]
    if (!a.includes(line)) {
      if (a.length === 2) a.shift()
      a.push(line)
      save()
    }
    announceRead(
      a.length === 2
        ? 'Duas condições registradas. Agora você pode justificar.'
        : 'Registro salvo. Selecione a outra condição.',
    )
  }
  function comparePanel() {
    const e = logbook(),
      d = $('library'),
      sets = pairsOf(e)
    if (!sets.some((t) => t.length)) return
    const section = document.createElement('section')
    section.className = 'savedCase bothRI'
    for (const i of [+!!current().bonus, +!current().bonus]) {
      if (!sets[i].length) continue
      const group = document.createElement('details')
      group.open = i === +!!current().bonus
      group.innerHTML =
        '<summary>Cenário ' +
        (i + 1) +
        ' · ' +
        sets[i].length +
        ' de 2 registros</summary><b>' +
        safeV(caseFor(current().n, !!i).ask) +
        '</b>'
      sets[i].forEach((line, j) => {
        const row = document.createElement('p')
        row.textContent = line
        const del = document.createElement('button')
        del.type = 'button'
        del.textContent = 'Excluir'
        del.setAttribute('aria-label', 'Excluir registro ' + (j + 1) + ' do cenário ' + (i + 1))
        del.onclick = () => {
          const saved = sets[i].splice(j, 1)[0]
          save()
          row.textContent = 'Registro removido. '
          const undo = document.createElement('button')
          undo.type = 'button'
          undo.textContent = 'Desfazer'
          const redo = () => {
            section.remove()
            comparePanel()
            ;(d.querySelector('.bothRI summary') || $('hyp')).focus()
          }
          undo.onclick = () => {
            sets[i].splice(j, 0, saved)
            save()
            redo()
          }
          group.querySelectorAll('button').forEach((b) => {
            b.disabled = true
          })
          group.querySelector('summary').textContent =
            'Cenário ' + (i + 1) + ' · ' + sets[i].length + ' de 2 registros'
          const ok = document.createElement('button')
          ok.type = 'button'
          ok.textContent = 'Pronto'
          ok.onclick = redo
          row.append(undo, ok)
          undo.focus()
        }
        row.append(del)
        group.append(row)
      })
      section.append(group)
    }
    d.querySelector('.journal').prepend(section)
  }

  // Índices da condição de referência e da mudança investigada em cada cenário: os dos casos próprios do
  // Realizador (revisão de 22/12/2026, realizador-intermediario-casos.js).
  const targetsRI = ALVOS_RI
  function planRI() {
    const { n } = current()
    const e = logbook(),
      other = Number(!!current().bonus),
      t = experimentVI()
    if (t) {
      const [label, items, initial, format, result, calc] = t
      let goal = targetsRI[n][other]
      if (goal === initial) goal = initial === 0 ? 1 : 0
      return {
        label,
        slots: [initial, goal],
        names: [initial, goal].map((i) => format(items[i])),
        result,
        output: (i) => calc(items[i]),
        current: () => +$('trialRange').value,
        read: (i) => label + ' · ' + format(items[i]) + ' → ' + result + ' · ' + calc(items[i]),
      }
    }
    const info = current().sources
    return {
      label: info[0],
      slots: [0, 1],
      names: info.slice(1, 3),
      result: 'O que muda',
      output: (i) => info[i + 3],
      current: () => e.probe?.[0] || 0,
      read: (i) => info[1 + i] + ' · ' + info[3 + i],
    }
  }
  function testsRI() {
    const e = logbook()
    return pairsOf(e)[+!!current().bonus]
  }
  function proofRI() {
    const p = planRI(),
      list = testsRI()
    return p.slots.map((i) => list.includes(p.read(i)))
  }
  function readyRI() {
    return current().r === 2 && proofRI().every(Boolean)
  }
  function gateRI() {
    const { r, phase, demo } = current()
    return r === 2 && phase === 'why' && !demo && !readyRI()
  }
  function requestRI() {
    const p = planRI(),
      flags = proofRI()
    return (
      'Compare ' +
      p.names[0] +
      ' e ' +
      p.names[1] +
      '. ' +
      (flags.every(Boolean)
        ? `Os dois registros estão no ${DIARIO}.`
        : flags.some(Boolean)
          ? 'Falta registrar ' + p.names[flags.indexOf(false)] + '.'
          : 'Registre as duas condições para decidir.')
    )
  }
  function proofSide() {
    const p = planRI(),
      flags = proofRI()
    return (
      '<div class="riMini"><b>Cenário ' +
      (current().bonus ? 2 : 1) +
      ' · ' +
      p.label +
      '</b>' +
      p.names
        .map(
          (v, i) =>
            '<span class="' +
            (flags[i] ? 'got' : '') +
            '">' +
            (flags[i] ? '✓ ' : '○ ') +
            v +
            '</span>',
        )
        .join('') +
      '</div><small>Abra a comparação e registre as duas condições.</small>'
    )
  }
  function briefRI() {
    const p = planRI()
    return (
      '<div class="riBrief"><b>' +
      p.label +
      (experimentVI() ? ' → ' + p.result : '') +
      '</b>' +
      p.slots
        .map(
          (v, i) =>
            '<div><strong>' + p.names[i] + '</strong><span>' + p.output(v) + '</span></div>',
        )
        .join('') +
      '</div>'
    )
  }
  function hookRI() {
    const p = planRI(),
      button = vd.querySelector('[data-do=capture]'),
      exit = vd.querySelector('[data-do=close]')
    const guide = document.createElement('div')
    guide.className = 'riCompare'
    guide.innerHTML =
      '<div><small></small>' +
      p.names.map((name, i) => '<button type="button" data-trial="' + i + '"></button>').join('') +
      '</div><p role="status"></p>'
    vd.querySelector('.wordActions').before(guide)
    const keys = [...guide.querySelectorAll('button')]
    function update() {
      const flags = proofRI(),
        at = p.current(),
        slot = p.slots.indexOf(at),
        ready = flags.every(Boolean)
      keys.forEach((b, i) => {
        b.innerText = (flags[i] ? '✓ ' : '') + p.names[i]
        b.setAttribute('aria-pressed', slot === i)
        b.classList.toggle('got', flags[i])
      })
      const novo = slot >= 0 && !flags[slot]
      button.innerHTML =
        ico('BookOpen') +
        ' ' +
        (slot < 0
          ? 'Registrar'
          : flags[slot]
            ? 'Registrado'
            : 'Registrar ' + (flags.filter(Boolean).length + 1) + '/2')
      button.classList.toggle('primary', novo)
      exit.textContent = ready && current().phase === 'why' ? 'Justificar' : 'Voltar ao caso'
      exit.classList.toggle('primary', ready)
      const need = flags.indexOf(false)
      guide.querySelector('small').textContent =
        'CENÁRIO ' + (current().bonus ? 2 : 1) + ' · ' + flags.filter(Boolean).length + ' DE 2'
      guide.dataset.saved = flags.filter(Boolean).length
      keys.forEach((b, i) => {
        b.setAttribute('aria-label', p.names[i] + (flags[i] ? ' · registrado' : ' · visualizar'))
        b.classList.toggle('nextRI', slot !== i && need === i && (slot < 0 || flags[slot]))
      })
      guide.querySelector('p').textContent = ready
        ? 'Registros completos. Compare os resultados.'
        : slot < 0 || flags[slot]
          ? 'Toque em “' + p.names[need] + '” para ver o resultado.'
          : 'Confira o resultado de “' + p.names[slot] + '” e toque em Registrar.'
    }
    keys.forEach((b, i) => {
      b.onclick = () => {
        silence()
        if ($('trialRange')) {
          $('trialRange').value = p.slots[i]
          $('trialRange').oninput()
        } else vd.querySelector('[data-source="0-' + p.slots[i] + '"]').click()
        update()
      }
    })
    button.onclick = () => {
      const slot = p.slots.indexOf(p.current())
      if (slot < 0 || proofRI()[slot]) {
        const falta = proofRI().indexOf(false)
        guide.querySelector('p').textContent =
          falta < 0
            ? `Os dois registros já estão no ${DIARIO}. Toque em “Justificar”.`
            : (slot < 0
                ? 'Esse valor não é uma das duas condições. '
                : '“' + p.names[slot] + `” já está no ${DIARIO}. `) +
              'Toque em “' +
              p.names[falta] +
              '”.'
      } else {
        silence()
        retain(p.read(p.current()))
        update()
        const next = readyRI() ? exit : keys[proofRI().indexOf(false)]
        next.focus({ preventScroll: true })
        next.scrollIntoView({ block: 'nearest' })
      }
    }
    vd.oninput = update
    for (const node of vd.querySelectorAll('[data-source],#more,#fewer,[data-do=resetTry]')) {
      const was = node.onclick
      node.onclick = () => {
        was()
        update()
      }
    }
    update()
  }
  function finishRI() {
    const { r, phase, demo } = current()
    vd.oninput = null
    if ($('play').hidden || demo || r !== 2 || phase !== 'why') return
    if (gateRI() !== !!$('check')?.hasAttribute('data-pair')) {
      resetReason()
      save()
      feedback(forwardMsg(), 'ok')
    }
  }

  function mask() {
    const [first, second] = proofRI()
    return Number(first) + 2 * Number(second)
  }
  function restore(bits) {
    const pair = pairsOf(logbook())[0]
    const p = planRI()
    for (const i of [0, 1]) {
      const value = p.read(p.slots[i])
      if (bits & (1 << i) && !pair.includes(value)) pair.push(value)
    }
  }
  return {
    mask,
    restore,
    comparePanel,
    readyRI,
    gateRI,
    requestRI,
    proofSide,
    briefRI,
    hookRI,
    finishRI,
  }
}
