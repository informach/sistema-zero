;(() => {
  const root = document.getElementById('szHome'),
    $ = (s, n = root) => n.querySelector(s),
    all = (s, n = root) => Array.from(n.querySelectorAll(s)),
    db = {
      views: [
        [
          '/comercial/10695af776831d5f.webp',
          '/comercial/b20048d0a4891f7b.webp',
          '/comercial/033ca2e2ba72beed.webp',
          '/comercial/58adcceea6d91ed6.webp',
        ],
        [
          [
            '/comercial/a75d6a3452df28c4.webp',
            '/comercial/e2dcbfa9a54f3182.webp',
            '/comercial/fb9f7c1feea4b4bc.webp',
          ],
          [
            '/comercial/c217a180aa915a20.webp',
            '/comercial/8f20ee4dc2d5f46e.webp',
            '/comercial/b8edbe3e96e5a50b.webp',
          ],
          [
            '/comercial/7427de082594c6e5.webp',
            '/comercial/8978093ec9de53a3.webp',
            '/comercial/9f6577b70da08225.webp',
          ],
          [
            '/comercial/4f1ff3acc433de0d.webp',
            '/comercial/2a498b42d2833476.webp',
            '/comercial/6fc3b18300943e72.webp',
          ],
          [
            '/comercial/d409f6b1c08a8041.webp',
            '/comercial/ad6f6e2de4d504c2.webp',
            '/comercial/3898159555d3d246.webp',
          ],
          [
            '/comercial/c3d32785a23f5fe9.webp',
            '/comercial/6b1d7f593313ed80.webp',
            '/comercial/dae86def3e711637.webp',
          ],
          [
            '/comercial/3c3fddc1baea4d16.webp',
            '/comercial/eb004bb898e77d03.webp',
            '/comercial/df8a8c1bfeeaeeaf.webp',
          ],
        ],
      ],
      age: [
        [
          '5–6',
          'Um botão grande e uma instrução que a criança pode ouvir mostram como continuar a atividade.',
          'Antes de ler com fluência, a criança já pode reconhecer pelo desenho onde pintar ou montar em 3D.',
          'Pula com a luz',
          'O gato só deve pular se a luz estiver acesa. O que vai acontecer se alguém tocar nele no escuro?',
        ],
        [
          '7–8',
          'A trilha mostra o que a criança já fez e qual é a próxima etapa. Ela pode ouvir a orientação de novo.',
          'A criança pode retomar o desenho do dragão ou escolher o que fazer em seguida, como planejar uma ideia ou criar um jogo.',
          'Chame o amigo',
          'O gato manda um sinal e o peixe responde. Se o peixe ficar parado, o que vale conferir primeiro?',
        ],
        [
          '9–10',
          'A criança vê em que parte da aula parou e pode conferir as missões do dia antes de continuar.',
          'Cada ferramenta mostra o que dá para fazer. A criança pode desenhar um personagem no Pinta e montar um jogo no Estúdio.',
          'Um programa na Cena Viva',
          'O gato precisa coletar estrelas. Como testar se cada estrela entra uma única vez no placar?',
        ],
        [
          '11–12',
          'A opção de continuar o teste convida o aluno a retomar uma tentativa e conferir sua hipótese.',
          'O aluno divide o projeto em partes. Pode propor uma hipótese, testar uma regra no Estúdio e guardar o resultado para comparar depois.',
          'Sala com paredes',
          'O personagem atravessou a parede. Que parte do mapa dá para mudar primeiro para descobrir a causa?',
        ],
        [
          '13–14',
          'O adolescente retoma uma decisão do projeto. Se o placar descer, por exemplo, pode escolher como testar a regra.',
          'O adolescente pode escolher uma ferramenta, combinar ideias e comparar soluções antes de decidir qual versão manter.',
          'Pega-Estrelas',
          'O tempo acaba cedo demais. O que muda se o jovem aumentar o tempo ou aproximar as estrelas?',
        ],
        [
          '15–17',
          'O jovem retoma a aula ou escolhe outro trabalho em andamento. Cabe a ele decidir qual é o próximo passo.',
          'O projeto ganha um objetivo e uma sequência de etapas. Antes de publicar, o jovem pode preparar uma versão para outra pessoa testar.',
          'Corrida Maluca',
          'Alguém que nunca jogou entende como frear na curva? Observar uma partida ajuda a decidir o que ajustar.',
        ],
        [
          '18–24',
          'O jovem vê o ponto em que parou e os trabalhos que pode retomar. Ele organiza o estudo de acordo com seus projetos.',
          'O jovem escolhe um objetivo, planeja o que cabe na primeira versão e define como vai avaliar o resultado.',
          'Mundo de Blocos',
          'Como transformar a construção de uma torre em um desafio? Quem cria decide as regras, testa a primeira versão e escolhe o que vem depois.',
        ],
      ],
      adult: [
        [
          'Aprender',
          'Retome uma aula da Helena ou da Vivi, tire dúvidas e baixe a apostila para consultar quando precisar.',
        ],
        [
          'Criar',
          'Numa caça ao tesouro, use o Pensa para organizar as pistas, o Pinta para desenhar o mapa, o Molda para criar o baú e o Estúdio para montar o jogo.',
        ],
        [
          'Comunidade',
          'Como outras famílias combinam a hora de desligar a tela? Leia as conversas e compartilhe o que funciona na sua casa.',
        ],
        [
          'Acompanhar',
          '“O que você achou que ia acontecer quando clicasse duas vezes?” Se seu filho usar o Kids, os registros dele ajudam você a conversar sobre o que ele planejou, testou e descobriu.',
        ],
      ],
      scene: [
        'Como funciona',
        'Como ajudar sem dar a resposta?',
        'Seu filho lê o problema em voz alta.',
        'Na fila do sorvete, há três pessoas na frente do Zappy. Em que lugar ele está?',
        '“Terceiro!”, ele responde. Antes de corrigir, que tal descobrir o que ele contou?',
        'Na fila do sorvete',
        'Dar uma pista',
        '“Vamos desenhar a fila?”',
        '“Mostre as três pessoas na frente do Zappy. Agora conte desde o começo da fila até chegar nele.”',
        'Contar até o Zappy',
        'Três na frente. Quarto na fila.',
        'Ele acertou quantas pessoas estavam na frente. Para descobrir a posição, faltava contar o próprio Zappy.',
        'Recomeçar',
        'Exemplo interativo',
        'Uma pergunta para levar para a próxima tarefa',
        'Três na frente…',
      ],
      sources: ['Início', 'Criar', 'Estúdio'],
      bands: [
        'Faísca',
        'Explorador',
        'Construtor',
        'Inventor',
        'Arquiteto',
        'Visionário',
        'Realizador',
      ],
      faces: [
        '/comercial/58edfb17e4f52634.webp',
        '/comercial/cd797959a53be95e.webp',
        '/comercial/7efc8f345f744f9f.webp',
        '/comercial/dda55d07001d8a27.webp',
        '/comercial/4e28c5f2cdaf90d8.webp',
      ],
      zoom: 'Ampliar tela',
      big: 'Ver em tamanho maior',
      small: 'Ajustar à tela',
    }
  const pop = $('.pop'),
    body = $('.content'),
    mobile = $('.menu'),
    nav = $('nav')
  if (self !== top) root.classList.add('framed')
  function menu(on) {
    nav.classList.toggle('on', on)
    mobile.setAttribute('aria-expanded', String(on))
  }
  function go(k) {
    const el = $('#' + k)
    if (!el) return
    const holder = root.classList.contains('framed') ? root : window
    const top =
      k === 'inicio'
        ? 0
        : el.getBoundingClientRect().top +
          (holder === window ? window.scrollY : root.scrollTop - root.getBoundingClientRect().top) -
          $('header').offsetHeight +
          2
    holder.scrollTo({ top, behavior: 'instant' })
  }
  function show(which) {
    body.replaceChildren()
    pop.classList.toggle('wide', typeof which !== 'string')
    if (typeof which === 'string') body.append($('#' + which).content.cloneNode(true))
    else {
      const h = document.createElement('h2'),
        box = document.createElement('div'),
        tools = document.createElement('div'),
        toggle = document.createElement('button')
      h.textContent = which.alt
      box.className = 'zoomArea'
      tools.className = 'scale'
      toggle.textContent = db.big
      toggle.onclick = () => {
        const on = box.classList.toggle('full')
        toggle.textContent = on ? db.small : db.big
      }
      tools.append(toggle)
      box.append(which.cloneNode(true))
      body.append(h, tools, box)
    }
    $('h2', body).id = 'hTitle'
    pop.showModal()
    pop.scrollTop = 0
  }
  function pick(box, j) {
    const kid = +box.dataset.space,
      img = $('.shot img', box),
      el = $('.desc', box),
      age = kid ? +$('select', box).value : 0
    const data = kid ? db.age[age] : db.adult[j],
      label = kid ? db.sources[j] : data[0]
    const name = kid ? 'Kids · ' + label + ' · ' + data[0] + ' anos' : 'Família · ' + label
    const title = kid && j === 2 ? data[3] : ''
    if (kid) {
      const link = box.querySelector('a[data-route="1"]')
      if (link) {
        const url = new URL(link.href)
        url.searchParams.set('faixa', String(age))
        url.searchParams.set('tela', String(j))
        link.href = url.toString()
      }
    }
    box.dataset.view = j
    el.replaceChildren()
    if (kid) {
      $('.duo', box).src = db.faces[Math.max(age - 2, 0)]
      $('[data-turn="-1"]', box).disabled = age === 0
      $('[data-turn="1"]', box).disabled = age === 6
    }
    img.src = kid ? db.views[1][age][j] : db.views[0][j]
    img.alt = name + (title ? ' · ' + title : '')
    $('.shotTitle span', box).textContent = name
    if (title) {
      const b = document.createElement('b')
      b.textContent = title + ' · '
      el.append(b)
    }
    el.append(document.createTextNode(data[kid ? [1, 2, 4][j] : 1]))
    all('[data-choice]', box).forEach((btn) => {
      btn.setAttribute('aria-pressed', String(+btn.dataset.choice === j))
    })
    for (const btn of all('.shot,.zoom', box))
      btn.setAttribute('aria-label', db.zoom + ' · ' + img.alt)
  }
  all('.space').forEach((box) => {
    pick(box, 0)
  })
  const select = $('select')
  select.onchange = () => pick($('.s1'), +$('.s1').dataset.view)

  function step(n) {
    const x = db.scene
    $('.practice').dataset.step = n
    $('.draw').setAttribute('role', 'img')
    $('.draw').setAttribute(
      'aria-label',
      [
        x[15],
        'Na fila, Dedé, Júlio, Debinha e por último o Zappy.',
        'Dedé em primeiro, Júlio em segundo, Debinha em terceiro e Zappy em quarto.',
      ][n],
    )
    $('.reset').disabled = n === 0
    $('.cue').innerHTML = n
      ? '<b>' + x[n === 1 ? 7 : 10] + '</b><p>' + x[n === 1 ? 8 : 11] + '</p>'
      : ''
    $('.step').firstChild.nodeValue = x[[6, 9, 12][n]] + ' '
  }
  step(0)
  root.addEventListener('click', (e) => {
    const item = e.target.closest('a,button')
    if (!item) {
      if (e.target === pop) {
        const b = pop.getBoundingClientRect()
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
          pop.close()
      }
      menu(false)
      return
    }
    if (item === mobile) {
      menu(!nav.classList.contains('on'))
      return
    }
    menu(false)
    if (item.matches('a[href^="#"]')) {
      e.preventDefault()
      if (pop.open) pop.close()
      go(item.hash.slice(1))
      return
    }
    if (item.dataset.popup) show(item.dataset.popup)
    if (item.matches('.x,[data-return]')) pop.close()
    if (item.matches('.step')) step((Number($('.practice').dataset.step) + 1) % 3)
    if (item.matches('.reset')) {
      step(0)
      $('.step').focus({ preventScroll: true })
    }
    if (item.matches('[data-choice]')) pick(item.closest('article'), +item.dataset.choice)
    if (item.matches('.shot,.zoom')) show($('.shot img', item.closest('article')))
    if (item.dataset.turn) {
      select.selectedIndex = Math.min(
        6,
        Math.max(0, select.selectedIndex + Number(item.dataset.turn)),
      )
      select.onchange()
      if (item.disabled) select.focus({ preventScroll: true })
    }
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('on')) {
      menu(false)
      mobile.focus()
    }
  })
})()
