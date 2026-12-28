;(() => {
  const r = document.getElementById('viviSale'),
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
  let seq = [],
    slide = 0
  const acts = all('[data-play]'),
    slots = all('.slot'),
    words = [
      'Experi\u00eancia inspirada na aula 3',
      'Como mostrar que a hora do jantar est\u00e1 chegando?',
      'Volte alguns minutos nessa hist\u00f3ria. A pista ainda est\u00e1 no ch\u00e3o e seu filho est\u00e1 brincando. Voc\u00ea se aproxima com dois cart\u00f5es.',
      'Monte uma rotina visual',
      'Agora',
      'Depois',
      'Escolha a atividade de agora. Para repetir a cena, toque em Brincar.',
      'O que vem depois? Escolha o pr\u00f3ximo cart\u00e3o.',
      'Brincar',
      'Jantar',
      'Ler',
      'Recome\u00e7ar',
      'Uma forma de avisar',
      '\u201cFaltam cinco minutos para parar de brincar e jantar.\u201d',
      'Com o aviso, seu filho ganha tempo para se preparar. Com as figuras, ele pode conferir o que vem depois. Voc\u00ea pode fazer os cart\u00f5es com papel e l\u00e1pis.',
      'Na aula, a Vivi d\u00e1 o exemplo de um aviso com cinco minutos de anteced\u00eancia. Escolha um intervalo e uma forma de avisar que fa\u00e7am sentido para seu filho.',
      'Conhecer as cinco aulas',
    ],
    task = q('#task'),
    response = q('.response')
  function choose(k) {
    if (k < 0) seq = []
    else if (seq.length < 2 && !seq.includes(k)) seq.push(k)
    slots.forEach((slot, i) => {
      slot.innerHTML = seq[i] == null ? '<span>?</span>' : acts[seq[i]].innerHTML
    })
    const full = seq.length === 2
    task.textContent = words[full ? 12 : 6 + seq.length]
    q('.options').hidden = !full ? false : true
    acts.forEach((e, i) => {
      e.disabled = seq.includes(i)
    })
    q('.reset').disabled = !seq.length
    response.hidden = !full
    if (full) {
      const [a, b] = seq
      response.textContent = [
        [
          '',
          '\u201cFaltam cinco minutos para parar de brincar e jantar.\u201d',
          '\u201cQuando o carrinho terminar esta volta, a gente guarda a pista e escolhe um livro.\u201d',
        ],
        [
          '\u201cDepois do jantar, a gente vai brincar de carrinho.\u201d',
          '',
          '\u201cAgora \u00e9 hora de jantar. Depois, vamos ler uma hist\u00f3ria juntos.\u201d',
        ],
        [
          '\u201cQuando esta hist\u00f3ria terminar, vamos guardar o livro e pegar os carrinhos.\u201d',
          '\u201cFaltam duas p\u00e1ginas. Depois da hist\u00f3ria, vamos jantar.\u201d',
          '',
        ],
      ][a][b]
      q('.reset').focus({ preventScroll: true })
    }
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
    slide = (i + 5) % 5
    all('.lessons details').forEach((el, j) => {
      el.open = slide === j
    })
    for (const key of ['.still', '.excerpt>div'])
      all(key).forEach((el, j) => {
        el.hidden = slide !== j
      })
    q('.sceneNav span').textContent = slide + 1 + ' / 5'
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
    if (el.matches('[data-play],.reset')) choose(d.play == null ? -1 : +d.play)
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
