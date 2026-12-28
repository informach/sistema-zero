;(() => {
  const r = document.getElementById('vilaoSale'),
    q = (s, c = r) => c.querySelector(s),
    all = (s, c = r) => Array.from(c.querySelectorAll(s)),
    menu = q('#vMenu'),
    nav = q('nav'),
    dialog = q('#vPop'),
    body = q('.body', dialog)
  const embedded = window.top !== window.self
  if (embedded) r.classList.add('inFrame')
  const turn = (on) => {
    nav.classList.toggle('expanded', on)
    menu.setAttribute('aria-expanded', on)
  }
  function move(id) {
    const n = q(id)
    if (!n) return
    const sc = embedded ? r : window
    const y =
      n.getBoundingClientRect().top +
      (embedded ? r.scrollTop - r.getBoundingClientRect().top : scrollY) -
      q('header').offsetHeight
    sc.scrollTo({ top: id === '#topo' ? 0 : y, behavior: 'instant' })
  }
  function pop(content) {
    body.replaceChildren()
    dialog.classList.toggle('zoomed', typeof content !== 'string')
    if (typeof content === 'string') body.append(q(content).content.cloneNode(true))
    else {
      const title = document.createElement('h2'),
        btn = document.createElement('button'),
        area = document.createElement('div'),
        img = content.cloneNode()
      img.removeAttribute('role')
      img.removeAttribute('data-enlarge')
      img.removeAttribute('tabindex')
      title.id = 'dlgName'
      title.textContent = img.alt
      btn.className = 'zoomControl'
      btn.textContent = 'Ver em tamanho maior'
      area.className = 'pan' + (content.naturalHeight > content.naturalWidth ? ' portrait' : '')
      btn.onclick = img.onclick = () => {
        const f = area.classList.toggle('full')
        btn.textContent = f ? 'Ajustar à tela' : 'Ver em tamanho maior'
      }
      area.append(img)
      body.append(title, btn, area)
    }
    dialog.showModal()
    dialog.scrollTop = 0
  }
  let slide = 0,
    mode = 0
  const steps = [
      [
        'Primeira tentativa',
        'A ponte est\u00e1 livre. O que vai acontecer quando a moeda chegar at\u00e9 ela?',
        'Atravessar a ponte',
      ],
      [
        'Chegou \u00e0 bandeira!',
        'A moeda chegou sem dificuldade. Seu filho tem uma ideia para deixar a fase mais interessante. E se a ponte precisasse de uma chave?',
        'Experimentar com a chave',
      ],
      [
        'A moeda parou. E agora?',
        'A chave ficou do outro lado da ponte. Antes de apontar o erro, pergunte ao seu filho \u201cO que a gente pode mudar primeiro?\u201d',
        'Mudar a chave de lado',
        'Deixar a ponte livre',
      ],
      [
        'A ideia funcionou.',
        'Com a chave deste lado, a moeda conseguiu atravessar. Voc\u00eas mudaram o lugar de uma pe\u00e7a e mantiveram a regra. Que outro lugar para a chave daria certo?',
        'Testar outra ideia',
      ],
      [
        'Outro caminho poss\u00edvel.',
        'Voc\u00eas mantiveram a chave onde estava e mudaram a regra. A moeda atravessou. Para que a chave poderia servir agora?',
        'Testar outra ideia',
      ],
      [
        'Segunda tentativa',
        'Agora a ponte s\u00f3 abre com a chave. Olhe onde seu filho decidiu coloc\u00e1-la. O que voc\u00ea acha que vai acontecer?',
        'Testar a nova regra',
      ],
    ],
    game = q('.activity'),
    mainAction = q('[data-act=next]'),
    otherAction = q('[data-act=alt]')
  function play(action) {
    mode = action === 'reset' ? 0 : mode === 1 ? 5 : mode >= 3 ? 2 : action === 'alt' ? 4 : mode + 1
    game.dataset.mode = mode
    const [heading, desc, btn, alt] = steps[mode]
    q('h4', game).textContent = heading
    q('#task').textContent = desc
    mainAction.textContent = btn
    otherAction.hidden = !alt
    otherAction.textContent = alt || ''
    q('.reset').hidden = !mode
    q('.gameMap').setAttribute(
      'aria-label',
      [
        'Moeda antes da ponte. Caminho livre até a bandeira.',
        'A moeda chegou à bandeira.',
        'A moeda parou diante da barreira. A chave está depois dela.',
        'A chave foi colocada antes da ponte e a moeda chegou à bandeira.',
        'A moeda atravessou a ponte livre sem precisar da chave.',
        'A moeda está no início. A chave está depois da ponte fechada.',
      ][mode],
    )
    mainAction.focus({ preventScroll: true })
  }
  const preview = q('.scenePreview'),
    study = q('.study')
  function tuck() {
    const active = q('.lessons details[open]'),
      dest = r.clientWidth <= 800 && active ? active : study
    if (preview.parentElement !== dest) dest.append(preview)
  }
  new ResizeObserver(tuck).observe(r)
  tuck()
  function scene(i) {
    slide = (i + 7) % 7
    all('.lessons details').forEach((el, j) => {
      el.open = slide === j
    })
    for (const key of ['.still', '.excerpt>div'])
      all(key).forEach((el, j) => {
        el.hidden = slide !== j
      })
    q('.sceneNav span').textContent = slide + 1 + ' / 7'
    tuck()
  }
  r.addEventListener('click', (e) => {
    const el = e.target.closest('a,button,summary,[data-enlarge]')
    if (el?.matches('[data-enlarge]')) {
      pop(el)
      return
    }
    if (el === menu) {
      turn(!nav.classList.contains('expanded'))
      return
    }
    turn(false)
    if (!el) {
      if (e.target === dialog) {
        const b = dialog.getBoundingClientRect()
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
          dialog.close()
      }
      return
    }
    const d = el.dataset
    if (el.matches('a[href^="#"]')) {
      e.preventDefault()
      move(el.hash)
    }

    if (el.matches('.cross,[data-close]')) dialog.close()
    if (el.matches('[data-zoom]')) pop(q('img', el))
    if (d.act) play(d.act)
    if (el.matches('[data-slide]')) {
      const pos = el.getBoundingClientRect().top
      scene(slide + Number(d.slide))
      if (r.clientWidth <= 800) {
        el.focus({ preventScroll: true })
        ;(embedded ? r : window).scrollBy(0, el.getBoundingClientRect().top - pos)
      }
    }
    if (el.matches('.lessons summary')) {
      e.preventDefault()
      const target = el.parentElement
      if (target.open) {
        study.append(preview)
        preview.hidden = true
        target.open = false
        return
      }
      preview.hidden = false
      const pos = el.getBoundingClientRect().top
      scene(all('.lessons details').indexOf(target))
      const delta = el.getBoundingClientRect().top - pos
      if (delta !== 0) (embedded ? r : window).scrollBy(0, delta)
    }
    if (el.matches('[data-tab]')) {
      const g = el.closest('.gallery')
      all('[data-tab]', g).forEach((b) => {
        b.setAttribute('aria-pressed', b === el)
      })
      all('.pane', g).forEach((n, i) => {
        n.hidden = i !== Number(d.tab)
      })
    }
    if (el.matches('[data-plan]')) {
      all('[data-plan]').forEach((n) => {
        n.setAttribute('aria-pressed', n === el)
      })
      all('[data-period]').forEach((n) => {
        n.hidden = d.plan !== n.dataset.period
      })
    }
  })
  r.addEventListener('keydown', (e) => {
    if (e.target.matches('[data-enlarge]') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      pop(e.target)
    }
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      turn(false)
      menu.focus()
    }
  })
})()
