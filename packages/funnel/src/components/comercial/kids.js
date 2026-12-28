;(() => {
  const root = document.getElementById('szfam'),
    find = (s) => root.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s))
  const { ages } = {
    ages: [
      ['5–6', 'Faísca'],
      ['7–8', 'Explorador'],
      ['9–10', 'Construtor'],
      ['11–12', 'Inventor'],
      ['13–14', 'Arquiteto'],
      ['15–17', 'Visionário'],
      ['18–24', 'Realizador'],
    ],
  }
  find('.year').textContent = String(new Date().getFullYear())
  const dlg = find('dialog'),
    inside = find('#inside'),
    menu = find('nav'),
    burger = find('#toggle')
  const go = (id) => {
    const el = id === 'topo' ? root : find('#' + id)
    if (el) {
      if (root.classList.contains('framed'))
        root.scrollTop =
          el === root
            ? 0
            : root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top
      else el.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
  }
  if (window.self !== window.top && document.getElementById('sz-run')) root.classList.add('framed')
  function openCard(key) {
    const idx = Number(key.at(-1)),
      wide =
        key === 'trilha' ||
        key.startsWith('zoom') ||
        key.startsWith('kid') ||
        key === 'parent' ||
        key.startsWith('follow')
    let title = '',
      body = '',
      sub = 'Sistema Zero Família'
    if (key === 'trilha' || key.startsWith('kid') || key === 'parent' || key.startsWith('follow')) {
      const main = key === 'parent',
        i = Number(key[3]),
        el = find('[data-open="' + key + '"] img')
      title =
        key === 'trilha'
          ? 'Trilha de criação de jogos'
          : key.startsWith('follow')
            ? 'Família · ' + find('[data-how="' + idx + '"]').textContent
            : main
              ? 'Aprender no Família'
              : ages[i][1] + ' · ' + ['Início', 'Criar', 'Estúdio', 'Aprender'][key[4]]
      sub = 'Conta de demonstração'
      body =
        '<div class="magnify">' +
        el.outerHTML +
        '</div><button class="zoomCtrl text" data-scrollzoom>Ver em tamanho maior</button>'
    } else return
    dlg.classList.toggle('wide', wide)
    inside.innerHTML =
      '<div class="ey">' + sub + '</div><h2 id="dlgTitle">' + title + '</h2>' + body
    dlg.showModal()
    dlg.scrollTop = 0
  }
  const set = (selector, b) =>
    all(selector).forEach((el) => {
      el.setAttribute('aria-pressed', el === b ? 'true' : 'false')
    })
  const pairs = all('.selAge')
  function drawPair(el) {
    const source = find('#phase' + el.value),
      box = el.parentNode.nextElementSibling
    box.querySelector('strong').textContent = source.querySelector('h3').textContent
    box.querySelector('p').textContent = source.querySelector('.withKey p').textContent
  }
  pairs.forEach((el) => {
    el.onchange = () => drawPair(el)
  })
  function switchAge(i) {
    pairs[0].value = i
    if (!find('.compare details').open || Number(pairs[1].value) === i)
      pairs[1].value = i < 3 ? 4 : 0
    pairs.forEach(drawPair)
    all('[data-age]').forEach((el, j) => {
      el.setAttribute('aria-selected', String(i === j))
      el.tabIndex = i === j ? 0 : -1
    })
    all('[role="tabpanel"]').forEach((el, j) => {
      el.hidden = i !== j
    })
    all('.ageart').forEach((el, j) => {
      el.style.display = j === Math.max(0, i - 2) ? 'inline' : 'none'
    })
  }
  const search = new URLSearchParams(location.search)
  const faixa = search.get('faixa')
  switchAge(/^[0-6]$/.test(faixa || '') ? Number(faixa) : 0)
  const tela = search.get('tela')
  if (/^[0-3]$/.test(tela || ''))
    queueMicrotask(() => find('[data-screen="' + tela + '"]')?.click())
  root.addEventListener('keydown', (e) => {
    if (!e.target.matches('[data-age]')) return
    const n = Number(e.target.dataset.age),
      i = { ArrowLeft: (n + 6) % 7, ArrowRight: (n + 1) % 7, Home: 0, End: 6 }[e.key]
    if (i == null) return
    e.preventDefault()
    switchAge(i)
    find('#tab' + i).focus({ preventScroll: true })
  })
  const experiment = find('.experiment'),
    feedback = find('#feedback'),
    original = feedback.textContent,
    messages = [
      'A porta abriu sem a chave! Qual das regras abaixo resolveria o problema?',
      'Ele entrou com a chave. Será que a porta também abre sem ela?',
      'Sem a chave, a porta ficou fechada. Agora teste com a chave.',
      'Com a chave, ele passou. O que acontece se ele voltar sem ela?',
      'Funcionou! A porta só abre quando o Zappy tem a chave.',
      'Regra alterada. O que você acha que vai acontecer em cada teste?',
      'A porta abriu nas duas tentativas. Mude a regra e faça os testes de novo.',
    ],
    lenses = [
      'Veja como o aluno retoma o que estava fazendo.',
      'Veja quais ferramentas aparecem nesta faixa.',
      'Veja os blocos do jogo e o resultado na mesma tela.',
      'Veja como as trilhas e as próximas atividades são apresentadas.',
    ]
  let rule = 0,
    trials = 0
  const buttons = all('[data-test]'),
    labels = buttons.map((b) => b.textContent),
    initial = find('#firstTry'),
    controls = find('.afterTry'),
    winText = find('.win')
  function clearTrial() {
    trials = 0
    all('[data-rule]').forEach((t, r) => {
      t.setAttribute('aria-pressed', String(r === rule))
    })
    buttons.forEach((t, i) => {
      t.classList.remove('done', 'fail')
      t.textContent = labels[i]
    })
    experiment.classList.remove('open', 'holding', 'solved', 'traveled')
    winText.hidden = true
  }
  function tryIt(has) {
    trials |= 1 << has
    const opened = !rule || !!has,
      valid = opened === !!has,
      solved = rule === 1 && trials === 3
    experiment.classList.toggle('open', opened)
    experiment.classList.toggle('holding', !!has)
    experiment.classList.toggle('solved', solved)
    experiment.classList.add('traveled')
    const b = buttons[has]
    b.classList.add(valid ? 'done' : 'fail')
    b.textContent = labels[has] + ' · ' + (opened ? 'Abriu' : 'Fechada')
    feedback.textContent = messages[trials === 3 ? (rule ? 4 : 6) : rule * 2 + has]
    winText.hidden = !solved
  }
  experiment.addEventListener('click', (ev) => {
    const b = ev.target.closest('button')
    if (!b) return
    if (b === initial) {
      controls.hidden = false
      initial.hidden = true
      tryIt(0)
      find('[data-rule="0"]').focus({ preventScroll: true })
      return
    }
    if (b.id === 'resetDemo') {
      rule = 0
      clearTrial()
      controls.hidden = true
      initial.hidden = false
      feedback.textContent = original
      initial.focus({ preventScroll: true })
      return
    }
    if (b.hasAttribute('data-rule')) {
      const choice = Number(b.dataset.rule)
      if (choice === rule) return
      rule = choice
      clearTrial()
      feedback.textContent = messages[5]
      return
    }
    if (b.hasAttribute('data-test')) tryIt(Number(b.dataset.test))
  })

  all('[data-video]').forEach((box) => {
    const player = box.querySelector('video'),
      poster = box.querySelector('.vCover')
    const display = (ok) => {
      player.hidden = !ok
      poster.hidden = ok
    }
    player.addEventListener('loadedmetadata', () => display(true))
    player.addEventListener('error', () => display(false))
    if (player.readyState >= 1) display(true)
  })
  root.addEventListener('click', (event) => {
    const b = event.target.closest('a,button,dialog')
    if (!b) return
    if (b.id === 'showCreate') {
      find('[data-screen="1"]').click()
      const a = find('[role="tabpanel"]:not([hidden]) .kidshots')
      a.scrollIntoView({ block: 'center' })
      a.querySelector('[data-screen="1"]').focus({ preventScroll: true })
      return
    }
    if (b === burger) {
      burger.setAttribute('aria-expanded', String(menu.classList.toggle('visible')))
      return
    }
    if (b.matches('a[href^="#"]')) {
      event.preventDefault()
      if (dlg.open) dlg.close()
      menu.classList.remove('visible')
      burger.setAttribute('aria-expanded', 'false')
      go(b.getAttribute('href').slice(1))
      return
    }
    if (b === dlg) {
      if (event.target === dlg) dlg.close()
      return
    }
    if (b.matches('.x,[data-close]')) {
      dlg.close()
      return
    }
    if (b.hasAttribute('data-scrollzoom')) {
      const on = find('.magnify').classList.toggle('big')
      b.textContent = on ? 'Ajustar à tela' : 'Ver em tamanho maior'
      return
    }
    if (b.hasAttribute('data-how')) {
      set('[data-how]', b)
      all('.howpanel').forEach((el, j) => {
        el.hidden = String(j) !== b.dataset.how
      })
      return
    }
    if (b.hasAttribute('data-screen')) {
      const i = b.dataset.screen
      const views = all('.kidshots')
      views.forEach((box) => {
        box.querySelector('.lens').textContent = lenses[i]
        box.querySelectorAll('[data-screen]').forEach((el) => {
          el.setAttribute('aria-pressed', String(el.dataset.screen === i))
        })
        box.querySelectorAll('.shot').forEach((el, j) => {
          el.hidden = String(j) !== i
        })
      })
      return
    }
    if (b.dataset.open) {
      openCard(b.dataset.open)
      return
    }
    if (b.hasAttribute('data-age')) {
      switchAge(Number(b.dataset.age))
    }
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('visible')) {
      burger.click()
      burger.focus()
    }
  })
})()
