;(() => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)),
    smooth = (n) => {
      n = clamp(n)
      return n * n * (3 - 2 * n)
    },
    phase = (t, a, b) => smooth((t - a) / (b - a))
  const reduce = $('#reduce-motion'),
    preference = matchMedia('(prefers-reduced-motion: reduce)')
  reduce.checked = preference.matches
  let active = null,
    raf = 0
  function stop() {
    cancelAnimationFrame(raf)
    if (active?.button) active.button.textContent = active.label
    active = null
  }
  function run(target, duration, start, render, button, label) {
    stop()
    if (reduce.checked) {
      render(duration)
      return
    }
    const origin = performance.now() - start * 1000
    active = { target, button, label }
    if (button) button.textContent = 'Pausar'
    const state = active
    function frame(now) {
      if (active !== state) return
      const t = Math.min(duration, (now - origin) / 1000)
      render(t)
      if (t >= duration) stop()
      else raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
  }
  function toggle(target, duration, t, render, button, label) {
    if (active?.target === target) {
      stop()
      return
    }
    run(target, duration, t >= duration ? 0 : t, render, button, label)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  reduce.addEventListener('change', stop)
  preference.addEventListener('change', (event) => {
    reduce.checked = event.matches
    stop()
  })
  new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (!entry.isIntersecting && active?.target === entry.target) stop()
    },
    { threshold: 0 },
  ).observe($('#audience-stage'))
  const offscreen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (!entry.isIntersecting && active?.target === entry.target) stop()
    },
    { threshold: 0 },
  )
  ;['#rig-svg', '#camera-stage', '#transition-stage'].forEach((s) => {
    offscreen.observe($(s))
  })

  function setActor(
    root,
    { blink = 0, look = 0, gesture = 0, mouth = 'rest', tilt = 0, gestureSide = 'd' } = {},
  ) {
    if (!root) return
    const closure = clamp(blink)
    $$('[data-lid]', root).forEach((el) => {
      el.dataset.openHeight ??= el.getAttribute('height')
      const height = +el.dataset.openHeight * (1 - closure)
      el.setAttribute('height', height.toFixed(3))
      el.setAttribute('y', (-height / 2).toFixed(3))
    })
    $$('[data-closed-eye]', root).forEach((el) => {
      el.setAttribute('opacity', closure > 0.87 ? '1' : '0')
    })
    $$('[data-pupil]', root).forEach((el) => {
      el.setAttribute('transform', `translate(${clamp(look, -6, 6)} 0)`)
    })
    $$('[data-viseme]', root).forEach((el) => {
      el.style.display = el.dataset.viseme === mouth ? '' : 'none'
    })
    const arm = $(`[data-part="braco-${gestureSide}"]`, root),
      sign = gestureSide === 'd' ? -1 : 1
    if (arm) {
      arm.setAttribute(
        'transform',
        `translate(${arm.dataset.shoulderX} ${arm.dataset.shoulderY}) rotate(${+(arm.dataset.restAngle ?? sign * 9) + sign * 70 * gesture})`,
      )
      const fore = $(`[data-part="antebraco-${gestureSide}"]`, arm)
      if (fore) {
        fore.dataset.restTransform ??= fore.getAttribute('transform')
        fore.setAttribute(
          'transform',
          `${fore.dataset.restTransform} rotate(${sign * 23 * gesture})`,
        )
      }
      $$('[data-hand]', arm).forEach((el) => {
        el.style.display = el.dataset.hand === (gesture > 0.6 ? 'point' : 'open') ? '' : 'none'
      })
    }
    $$('[data-part="cabeca"], [data-part="cabelo-tras"]', root).forEach((head) => {
      head.setAttribute(
        'transform',
        `translate(${head.dataset.headX} ${head.dataset.headY}) scale(${head.dataset.headScale}) rotate(${tilt})`,
      )
    })
  }
  function ritmo(root, t) {
    const beat = 7.05
    const clap = phase(t, beat - 0.41, beat - 0.27) - phase(t, beat + 0.44, beat + 0.56)
    const ready = phase(t, beat - 0.27, beat - 0.15) - phase(t, beat + 0.33, beat + 0.44)
    const contact = phase(t, beat - 0.11, beat) - phase(t, beat + 0.13, beat + 0.23)
    const raised = phase(t, 7.83, 8.18) - phase(t, 8.82, 9.22)
    for (const side of ['e', 'd']) {
      const arm = root.querySelector('[data-part="braco-' + side + '"]'),
        s = side === 'd' ? 1 : -1
      if (!arm) continue
      const fore = arm.querySelector('[data-part="antebraco-' + side + '"]')
      const x = Number(arm.dataset.shoulderX),
        y = Number(arm.dataset.shoulderY)
      const dx = 240 + s * (56 - 25 * ready - 21 * contact) - x,
        dy = 48 - 18 * ready + 3 * contact
      const b = s * Math.acos((dx * dx + dy * dy - 89 ** 2 - 84 ** 2) / (2 * 89 * 84))
      const a = Math.atan2(-dx, dy) - Math.atan2(84 * Math.sin(b), 89 + 84 * Math.cos(b))
      const actor = root.dataset.character
      const raise =
        {
          'debinha-crianca': 96,
          'debinha-inventor': 104,
          'debinha-arquiteto': 111,
          'debinha-visionario': 117,
          debora: 120,
          vivi: 119,
          helena: 126,
        }[actor] ?? 139
      const arc =
        actor.startsWith('debinha-') || actor === 'debora' || actor === 'vivi'
          ? [
              [10, 5],
              [13, 28],
              [17, 65],
              [21, 110],
              [38, 147],
              [60, 160],
              [83, 165],
            ]
          : [
              [10, 5],
              [4, 28],
              [-10, 69],
              [-14, 111],
              [9, 150],
              [45, 174],
              [86, 180],
            ]
      arc.push([10 + raise, 166])
      const k = Math.min(6, Math.floor(raised * 7)),
        f = raised * 7 - k
      const [up, down] = arc[k].map((n, i) => n + (arc[k + 1][i] - n) * f)
      const upper = -up * s + clap * ((a * 180) / Math.PI + 10 * s)
      const lower = (up - down) * s + clap * ((b * 180) / Math.PI - 5 * s)
      arm.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + upper + ')')
      fore.setAttribute('transform', 'translate(0 89) rotate(' + lower + ')')
      const pose = clap > 0.99 ? 'palma' : raised > 0.26 ? 'alto' : 'open'
      for (const h of arm.querySelectorAll('[data-hand]')) {
        h.style.display = h.dataset.hand === pose ? '' : 'none'
        if (h.dataset.hand === 'palma') {
          h.setAttribute('transform', 'rotate(' + -(upper + lower) * s + ')')
        }
        if (h.dataset.hand === 'alto')
          h.setAttribute(
            'transform',
            'rotate(' + 10 * (1 - raised) + ') scale(' + (0.48 + 0.52 * raised) + ' 1)',
          )
      }
    }
  }
  const mouthSequence = ['rest', 'MBP', 'A', 'E', 'I', 'O', 'U', 'FV', 'L', 'SZ', 'A', 'rest']
  const blinkAt = (t, at) => clamp(1 - Math.abs(t - at) / 0.11)
  let rigState = { blink: 0, look: 0, gesture: 0, mouth: 'rest', tilt: 0 },
    rigSide = 'd'
  const rig = $('#rig-host')
  function renderRig() {
    setActor(rig, { ...rigState, gestureSide: rigSide })
    $('#rig-blink').value = rigState.blink
    $('#rig-look').value = rigState.look
    $('#rig-gesture').value = rigState.gesture
    $('#rig-mouth').value = rigState.mouth
  }
  $('#rig-side').addEventListener('change', (event) => {
    stop()
    setActor(rig, { ...rigState, gesture: 0, gestureSide: rigSide })
    rigSide = event.target.value
    renderRig()
  })
  $('#rig-character').addEventListener('change', (event) => {
    stop()
    const source = $(`#rig-template-${event.target.value}`).content.querySelector('svg')
    rig.replaceChildren(...[...source.childNodes].map((n) => n.cloneNode(true)))
    rigState = { blink: 0, look: 0, gesture: 0, mouth: 'rest', tilt: 0 }
    renderRig()
    $('#rig-state').textContent = 'Personagem alterado. Poses demonstrativas, sem áudio.'
  })
  const requestedActor = new URLSearchParams(location.search).get('personagem')
  if (requestedActor && [...$('#rig-character').options].some((o) => o.value === requestedActor)) {
    $('#rig-character').value = requestedActor
    $('#rig-character').dispatchEvent(new Event('change'))
  }
  ;[
    ['#rig-blink', 'blink'],
    ['#rig-look', 'look'],
    ['#rig-gesture', 'gesture'],
    ['#rig-mouth', 'mouth'],
  ].forEach(([id, key]) => {
    $(id).addEventListener('input', (event) => {
      stop()
      rigState[key] = key === 'mouth' ? event.target.value : +event.target.value
      renderRig()
      $('#rig-state').textContent =
        'Estado manual. A geometria vetorial é atualizada pelos controles.'
    })
  })
  $$('[data-rig-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      const mode = button.dataset.rigMode,
        duration = mode === 'talk' ? 4 : 3
      $('#rig-state').textContent =
        mode === 'talk'
          ? 'Sequência de poses de boca. Sem som e sem correspondência a fonemas de uma fala real.'
          : 'Atuação marcada no tempo, sem aleatoriedade.'
      run(
        $('#rig-svg'),
        duration,
        0,
        (t) => {
          rigState = { blink: 0, look: 0, gesture: 0, mouth: 'rest', tilt: 0 }
          if (mode === 'blink') rigState.blink = blinkAt(t, 0.8) + blinkAt(t, 1.9)
          if (mode === 'look') {
            rigState.look = 6 * (phase(t, 0.1, 0.7) - 2 * phase(t, 1.1, 1.7) + phase(t, 2.2, 2.8))
            rigState.tilt = rigState.look / 3
          }
          if (mode === 'gesture') {
            rigState.gesture = phase(t, 0.2, 1) - phase(t, 2.1, 2.9)
            rigState.look = rigState.gesture * 5 * (rigSide === 'd' ? 1 : -1)
          }
          if (mode === 'talk') {
            rigState.mouth =
              t >= 3.8 ? 'rest' : mouthSequence[Math.floor(t / 0.18) % mouthSequence.length]
            rigState.blink = blinkAt(t, 1.6)
            rigState.tilt = Math.sin(t * 1.8) * 1.4
          }
          renderRig()
        },
        null,
        '',
      )
    })
  })
  $('#rig-pause').addEventListener('click', stop)
  $('#rig-reset').addEventListener('click', () => {
    stop()
    rigState = { blink: 0, look: 0, gesture: 0, mouth: 'rest', tilt: 0 }
    renderRig()
    $('#rig-state').textContent = 'Repouso. Personagem estático, sem áudio.'
  })
  renderRig()

  const audiences = {
    infantil: {
      kicker: 'Descobrir fazendo · Faísca 5–6',
      title: 'Computação · Quem vem depois?',
      copy: 'Primeiros segundos do clipe computacao-faisca-a01-p01, com a fala do roteiro. Helena conduz, Debinha enfeitou o jardim. O dedo percorre a fila da esquerda para a direita, um arco envolve cada par e os dois lugares vazios continuam vazios: completar é a vez da criança.',
      bg: '#f8edd6',
      camera: 'Plano conjunto fixo: Helena, Debinha e a fila inteira no quadro do começo ao fim.',
      acting:
        'Atuação: olhar de Helena para a fila, gesto que acompanha o dedo, boca só nos trechos de fala. Debinha olha a fila; Zappy fica fora dela.',
      action: 'Depois do vídeo: Faça você. Flor, abelha, flor, abelha. Continue a fila.',
      label: 'COMPUTAÇÃO · FAÍSCA · QUEM VEM DEPOIS?',
      captions: [
        'Debinha enfeitou o jardim. Uma flor, uma abelha.',
        'Outra flor, outra abelha. Percebeu o pedacinho que volta?',
        'Vou bater uma palma para a flor e levantar as mãos para a abelha.',
        'Vamos repetir? Agora faltam dois enfeites.',
      ],
      speech: [
        [0, 2.7],
        [3.1, 5.8],
        [6.2, 8.8],
        [9.2, 10.8],
      ],
    },
    juvenil: {
      kicker: 'Laboratório de ideias · Arquiteto 13–14',
      title: 'Educação financeira · Para que existe dinheiro?',
      copy: 'Primeiros segundos do clipe olitef-arquiteto-fundamentos-a01-p01. Helena narra; Debinha, na versão Arquiteto, prepara uma mostra de fotos. A troca direta falha, tudo vira real, a reserva sai primeiro e o suporte fica como pergunta.',
      bg: '#e8eff8',
      camera: 'Plano de trabalho estável: a barra da verba não se move enquanto é lida.',
      acting:
        'Atuação: Helena aponta a bancada e recolhe o gesto antes dos números. Debinha olha o que muda.',
      action:
        'Depois do vídeo: o estudante testa o painel e o varal, um de cada vez, sem mexer na reserva.',
      label: 'EDUCAÇÃO FINANCEIRA · ARQUITETO · PARA QUE EXISTE DINHEIRO?',
      captions: [
        'O clube de fotografia vai montar uma mostra, e Debinha ficou com as compras.',
        'Pagar as impressões com uma foto? Todo mundo aceita a mesma medida, o real.',
        'O caixa tem cento e oitenta reais. A reserva de quarenta sai primeiro.',
        'As impressões custam R$ 89,50. Quais suportes cabem no que sobrou?',
      ],
      speech: [
        [0, 2.8],
        [3.1, 5.8],
        [6.1, 8.8],
        [9.1, 11.4],
      ],
    },
    adulto: {
      kicker: 'Entender para aplicar · pais e responsáveis',
      title: 'Pensar também se treina · aula 1',
      copy: 'Trecho do clipe video-a1-abertura do curso para pais. Helena narra como mãe. A folha de Dedé com cinco pedidos e o papel que cobre quatro linhas. A imagem mostra a estratégia; a fala explica por que ela ajuda.',
      bg: '#f1f1e9',
      camera: 'Plano estável na folha; Helena ocupa a lateral e não cobre o texto.',
      acting:
        'Atuação: Helena aponta a folha uma vez e volta ao repouso; o papel desliza enquanto ela fala.',
      action: 'Depois do vídeo: a família escolhe uma tarefa e testa a mesma ajuda.',
      label: 'PENSAR TAMBÉM SE TREINA · AULA 1 · BOAS-VINDAS',
      captions: [
        '“Dedé, me mostra onde ficou difícil?”',
        'Tinha cinco coisas ali, todas parecendo urgentes.',
        'Quando eu cobri quatro linhas com um papel,',
        'o Dedé conseguiu ler a primeira com calma.',
      ],
      speech: [
        [0, 2.4],
        [3, 5.6],
        [6, 8.4],
        [9, 11.2],
      ],
    },
  }
  let audience = 'infantil',
    lessonTime = 0
  const talking = (t, ranges) => ranges.some(([a, b]) => t >= a && t <= b)
  function renderLesson(t) {
    lessonTime = t
    const data = audiences[audience],
      step = t < 3 ? 0 : t < 6 ? 1 : t < 9 ? 2 : 3
    $('#lesson-time').value = t
    $('#lesson-clock').textContent = `${t.toFixed(1).replace('.', ',')} / 12 s`
    $('#lesson-bg').setAttribute('fill', data.bg)
    $('#lesson-title').textContent = data.label
    $('#lesson-caption').textContent = data.captions[step]
    $$('[data-lesson-cast]').forEach((g) => {
      const on = g.dataset.lessonCast === audience
      g.style.display = on ? '' : 'none'
      if (!on) return
      const lp = (name) => $$(`[data-lp="${name}"]`, g)
      let gesture = 0,
        look = -4,
        learnerLook = 4
      if (audience === 'infantil') {
        const k = clamp((t - 3.1) / 2.7) * 3,
          x = 620 + 130 * k
        lp('finger').forEach((el) => {
          el.setAttribute('cx', x)
          el.setAttribute('opacity', t > 3 && t < 6.1 ? 1 : 0)
        })
        lp('arc').forEach((el, i) => {
          el.setAttribute('stroke-dashoffset', 1 - phase(t, 4.4 + i * 0.6, 5.2 + i * 0.6))
        })
        lp('gest').forEach((el) => {
          el.setAttribute('opacity', phase(t, 6.4, 7.2))
        })
        lp('empty').forEach((el) => {
          el.setAttribute('opacity', t > 9.2 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 3)) : 1)
        })
        gesture =
          0.75 * (phase(t, 2.9, 3.4) - phase(t, 5.9, 6.4)) +
          0.75 * (phase(t, 6.4, 6.9) - phase(t, 8.6, 9.1))
      }
      if (audience === 'juvenil') {
        lp('cross').forEach((el) => {
          el.setAttribute('opacity', phase(t, 3.6, 4.2))
        })
        lp('trade').forEach((el) => {
          el.setAttribute('opacity', 1 - 0.5 * phase(t, 5.6, 6.2))
        })
        lp('budget').forEach((el) => {
          el.setAttribute('opacity', phase(t, 6, 6.6))
        })
        lp('reserve').forEach((el) => {
          el.setAttribute('opacity', phase(t, 7.2, 7.9))
        })
        lp('prints').forEach((el) => {
          el.setAttribute('opacity', phase(t, 9.2, 9.9))
        })
        gesture =
          0.75 * (phase(t, 0.4, 1) - phase(t, 2.6, 3.1)) +
          0.7 * (phase(t, 6, 6.5) - phase(t, 7.6, 8.1))
        learnerLook = 4
      }
      if (audience === 'adulto') {
        const cover = phase(t, 6.2, 8.2)
        lp('cover').forEach((el) => {
          el.setAttribute('transform', `translate(0 ${420 * (1 - cover)})`)
          el.setAttribute('opacity', cover > 0 ? 1 : 0)
        })
        lp('urgent').forEach((el) => {
          el.setAttribute('opacity', (1 - phase(t, 8.6, 9.2)) * phase(t, 3, 3.6))
        })
        lp('calm').forEach((el) => {
          el.setAttribute('opacity', phase(t, 9, 9.6))
        })
        gesture = 0.8 * (phase(t, 3, 3.5) - phase(t, 5.4, 5.9))
      }
      const people = $$('[data-character]:not([data-character="zappy"])', g)
      if (audience === 'infantil')
        people.forEach((person) => {
          ritmo(person, 0)
        })
      people.forEach((person, i) => {
        setActor(
          person,
          i === 0
            ? {
                look,
                gestureSide: 'e',
                gesture,
                mouth: talking(t, data.speech)
                  ? mouthSequence[1 + (Math.floor(t / 0.16) % (mouthSequence.length - 2))]
                  : 'rest',
                blink: blinkAt(t, 2.9) + blinkAt(t, 8.95),
              }
            : {
                look: learnerLook,
                blink: blinkAt(t, 4.6) + blinkAt(t, 10.4),
                tilt: t > 9.4 ? -2 : 0,
              },
        )
      })
      if (audience === 'infantil' && t > 6.1)
        people.forEach((person) => {
          ritmo(person, t)
        })
    })
  }
  function changeAudience(kind) {
    stop()
    audience = kind
    const data = audiences[kind]
    $$('[data-audience]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.audience === kind))
    })
    for (const key of ['kicker', 'title', 'copy', 'camera', 'acting', 'action'])
      $(`#audience-${key}`).textContent = data[key]
    renderLesson(lessonTime)
  }
  $$('[data-audience]').forEach((b) => {
    b.addEventListener('click', () => changeAudience(b.dataset.audience))
  })
  $('#lesson-play').addEventListener('click', () =>
    toggle($('#audience-stage'), 12, lessonTime, renderLesson, $('#lesson-play'), 'Reproduzir'),
  )
  $('#lesson-time').addEventListener('input', (event) => {
    stop()
    renderLesson(+event.target.value)
  })
  changeAudience('infantil')

  const cameras = {
    geral: {
      cx: 960,
      cy: 540,
      z: 1,
      label: 'PLANO GERAL',
      text: 'Geral: estabelece pessoas, diagrama e espaço de ação. O contexto precisa ser reconhecido antes de aproximar.',
    },
    medio: {
      cx: 1515,
      cy: 420,
      z: 1.45,
      label: 'PLANO MÉDIO',
      text: 'Médio: destaca a condução do professor e preserva o gesto. O diagrama não está em leitura neste plano; a fala deve corresponder a esse foco.',
    },
    proximo: {
      cx: 1560,
      cy: 270,
      z: 2.3,
      label: 'PLANO PRÓXIMO',
      text: 'Próximo: rosto e expressão para uma pergunta ou reação breve. Não usar enquanto a explicação exige ler o diagrama fora de quadro.',
    },
    detalhe: {
      cx: 620,
      cy: 540,
      z: 1.7,
      label: 'PLANO DE DETALHE',
      text: 'Detalhe: concentra a leitura no critério e no resultado, depois de localizá-los no todo. A régua e os símbolos não se movem durante a comparação.',
    },
    comparacao: {
      cx: 650,
      cy: 540,
      z: 1.3,
      label: 'PLANO DE COMPARAÇÃO',
      text: 'Comparação: os dois estados conservam escala, posição e resultado. Animar somente o lado que estiver sendo discutido.',
    },
    superior: {
      cx: 960,
      cy: 540,
      z: 1,
      label: 'VISTA SUPERIOR',
      text: 'Superior: troca para uma representação própria de tabuleiro e trajeto. Não é o desenho frontal distorcido; novas vistas precisam de arte ou esquema específico.',
    },
  }
  let cameraKind = 'geral'
  function renderCamera(p) {
    $('#camera-world').setAttribute(
      'transform',
      `translate(${960 - p.cx * p.z} ${540 - p.cy * p.z}) scale(${p.z})`,
    )
  }
  function chooseCamera(kind) {
    stop()
    cameraKind = kind
    const p = cameras[kind]
    $$('[data-camera]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.camera === kind))
    })
    $('#camera-world').style.display = kind === 'superior' ? 'none' : ''
    $('#camera-top').style.display = kind === 'superior' ? '' : 'none'
    $('#camera-shot-label').textContent = p.label
    $('#camera-description').textContent = p.text
    renderCamera(p)
    $('#camera-play').disabled = kind === 'superior'
  }
  $$('[data-camera]').forEach((b) => {
    b.addEventListener('click', () => chooseCamera(b.dataset.camera))
  })
  $('#camera-guides').addEventListener(
    'change',
    (event) => ($('#camera-guides-layer').style.display = event.target.checked ? '' : 'none'),
  )
  $('#camera-play').addEventListener('click', () => {
    const end = cameras[cameraKind],
      start = cameras.geral
    run(
      $('#camera-stage'),
      1.5,
      0,
      (t) => {
        const u = phase(t, 0, 1.5)
        renderCamera({
          cx: start.cx + (end.cx - start.cx) * u,
          cy: start.cy + (end.cy - start.cy) * u,
          z: start.z + (end.z - start.z) * u,
        })
      },
      null,
      '',
    )
  })
  chooseCamera('geral')

  let transitionTime = 0
  function renderTransition(t) {
    transitionTime = t
    const p = phase(t, 0, 2),
      kind = $('#transition-kind').value,
      old = $('#transition-old')
    old.removeAttribute('clip-path')
    old.setAttribute('transform', 'translate(0 0)')
    old.setAttribute('opacity', '1')
    old.style.display = ''
    if (kind === 'iris') {
      old.setAttribute('clip-path', 'url(#transition-clip)')
      $('#transition-iris').setAttribute('r', 1400 * (1 - p))
    }
    if (kind === 'fade') old.setAttribute('opacity', 1 - p)
    if (kind === 'slide') old.setAttribute('transform', `translate(${-1920 * p} 0)`)
    if (kind === 'cut') old.style.display = p < 0.5 ? '' : 'none'
    $('#transition-time').value = t
    $('#transition-clock').textContent = `${t.toFixed(1).replace('.', ',')} / 2 s`
  }
  $('#transition-play').addEventListener('click', () =>
    toggle(
      $('#transition-stage'),
      2,
      transitionTime,
      renderTransition,
      $('#transition-play'),
      'Demonstrar transição',
    ),
  )
  $('#transition-time').addEventListener('input', (event) => {
    stop()
    renderTransition(+event.target.value)
  })
  $('#transition-kind').addEventListener('change', () => {
    stop()
    renderTransition(0)
  })
  renderTransition(0)

  $('#abrir-analises').addEventListener('click', () =>
    $$('.reference').forEach((el) => {
      el.open = true
    }),
  )
  $('#fechar-analises').addEventListener('click', () =>
    $$('.reference').forEach((el) => {
      el.open = false
    }),
  )
  $$('video').forEach((video) => {
    video.addEventListener('play', () => {
      stop()
      $$('video')
        .filter((v) => v !== video)
        .forEach((v) => {
          v.pause()
        })
    })
    video.addEventListener('timeupdate', () => {
      const t = +video.dataset.sourceStart + video.currentTime
      video
        .closest('figure')
        .querySelector(
          '.source-clock',
        ).textContent = `original ${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`
    })
  })
  const currency = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  $('#cost-form').addEventListener('submit', (event) => event.preventDefault())
  $('#cost-form').addEventListener('input', () => {
    const inputs = ['initial', 'old', 'new', 'volume'].map((id) => $(`#cost-${id}`)),
      out = $('#cost-result')
    if (inputs.slice(0, 3).some((el) => el.value === '' || !el.validity.valid)) {
      out.textContent = 'Preencha investimento e os dois custos por minuto com valores válidos.'
      return
    }
    const [initial, old, next, volume] = inputs.map((el) => +el.value),
      delta = old - next
    let text = `Diferença recorrente por minuto: ${currency(delta)}.\n`
    text +=
      delta > 0
        ? `Equilíbrio estimado do investimento: ${(initial / delta).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} minutos aprovados.`
        : 'Com estes valores, não há recuperação do investimento pela diferença de custo recorrente.'
    if (inputs[3].value !== '' && inputs[3].validity.valid) {
      const oldTotal = old * volume,
        newTotal = initial + next * volume
      text += `\nPara ${volume.toLocaleString('pt-BR')} min: atual ${currency(oldTotal)}; novo ${currency(newTotal)}; diferença ${currency(oldTotal - newTotal)}.`
    }
    out.textContent = text
  })
  let printOpen = []
  window.addEventListener('beforeprint', () => {
    stop()
    printOpen = $$('.reference').map((el) => el.open)
    $$('.reference').forEach((el) => {
      el.open = true
    })
  })
  window.addEventListener('afterprint', () =>
    $$('.reference').forEach((el, i) => {
      el.open = printOpen[i] ?? false
    }),
  )
  $('#imprimir').addEventListener('click', () => window.print())
  const navlinks = $$('.toc a')
  const chapterObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((x) => x.isIntersecting)
      if (!visible.length) return
      const id = visible[0].target.id
      navlinks.forEach((link) => {
        if (link.hash === '#' + id) link.setAttribute('aria-current', 'true')
        else link.removeAttribute('aria-current')
      })
    },
    { rootMargin: '-10% 0px -65% 0px' },
  )
  $$('.chapter').forEach((section) => {
    chapterObserver.observe(section)
  })
})()
