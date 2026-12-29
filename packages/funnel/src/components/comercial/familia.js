;(() => {
  const root = document.getElementById('szfam'),
    find = (s) => root.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s))
  all('[data-use]').forEach((button, i) => {
    button.onclick = () => {
      all('[data-use]').forEach((el, j) => {
        el.setAttribute('aria-pressed', i === j)
      })
      all('.idea').forEach((el, j) => {
        el.hidden = i !== j
      })
    }
  })
  const { ages, editors } = {
    ages: [
      ['5–6', 'Faísca'],
      ['7–8', 'Explorador'],
      ['9–10', 'Construtor'],
      ['11–12', 'Inventor'],
      ['13–14', 'Arquiteto'],
      ['15–17', 'Visionário'],
      ['18–24', 'Realizador'],
    ],
    editors: [
      [
        'Pensa',
        'Organize suas ideias.',
        'O que a pessoa precisa descobrir? Planeje as pistas e decida em que ordem elas vão aparecer.',
      ],
      [
        'Pinta',
        'Desenhe uma explicação.',
        'Combine cores, formas e camadas para mostrar como duas partes diferentes podem representar a mesma quantidade.',
      ],
      [
        'Molda',
        'Construa em três dimensões.',
        'Combine formas para criar uma casa, mude as proporções e observe o resultado de todos os lados.',
      ],
      [
        'Estúdio',
        'Crie um jogo com blocos.',
        'Neste exemplo, o gato anda pela praia e coleta estrelas. Combine os blocos para decidir o que acontece a cada toque. E se ele der um salto em vez de um passo?',
      ],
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
        key.startsWith('zoom') ||
        key.startsWith('kid') ||
        key === 'parent' ||
        key.startsWith('follow')
    let title = '',
      body = '',
      sub = 'Sistema Zero Família'
    const action = '<a class="cta" href="#assinatura">Ver opções de assinatura</a>'
    if (key.startsWith('kid') || key === 'parent' || key.startsWith('follow')) {
      const main = key === 'parent',
        i = Number(key[3]),
        el = find('[data-open="' + key + '"] img')
      title = key.startsWith('follow')
        ? 'Família · ' + find('[data-how="' + idx + '"]').textContent
        : main
          ? 'Aprender no Família'
          : ages[i][1] + ' · ' + ['Início', 'Criar', 'Estúdio'][key[4]]
      sub = 'Conta de demonstração'
      body =
        '<div class="magnify">' +
        el.outerHTML +
        '</div><button class="zoomCtrl text" data-scrollzoom>Ver em tamanho maior</button>'
    } else if (wide) {
      title = editors[idx][0]
      sub = 'Área Criar'
      body =
        '<div class="magnify">' +
        find('#view' + idx + ' img').outerHTML +
        '</div><button class="zoomCtrl text" data-scrollzoom>Ver em tamanho maior</button>'
    } else if (key === 'avulsos') {
      title = 'Cursos avulsos do Família'
      sub = 'Pagamento único'
      body =
        '<p>Na compra avulsa, você tem seis meses a partir da liberação para assistir às aulas, baixar a apostila e emitir o certificado. Com a assinatura, você tem acesso aos dois cursos, às ferramentas de criação, à comunidade e ao Kids enquanto o plano estiver ativo.</p><p><a class="text" href="#cursos">Ver os cursos →</a></p>' +
        action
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
  function switchAge(i) {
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
  switchAge(0)
  root.addEventListener('keydown', (e) => {
    if (!e.target.matches('[data-age]')) return
    const n = Number(e.target.dataset.age),
      i = { ArrowLeft: (n + 6) % 7, ArrowRight: (n + 1) % 7, Home: 0, End: 6 }[e.key]
    if (i == null) return
    e.preventDefault()
    switchAge(i)
    find('#tab' + i).focus({ preventScroll: true })
  })
  root.addEventListener('click', (event) => {
    const b = event.target.closest('a,button,dialog')
    if (!b) return
    if (b.hasAttribute('data-path')) {
      const n = b.dataset.path
      if (n === '-1') {
        find('[data-tool="3"]').click()
        go('view3')
        find('[data-open="zoom3"]').focus({ preventScroll: true })
      }

      return
    }
    if (b.hasAttribute('data-situation')) {
      set('[data-situation]', b)
      all('.caso').forEach((el, j) => {
        el.hidden = String(j) !== b.dataset.situation
      })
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
    } else if (b.hasAttribute('data-tool')) {
      set('[data-tool]', b)
      all('.screen').forEach((el, j) => {
        el.hidden = j !== Number(b.dataset.tool)
      })
    }
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('visible')) {
      burger.click()
      burger.focus()
    }
  })
})()
