// Incluído pelo painel local. Os dados do roteiro entram apenas por textContent.
async function oficina(area, tabName) {
  const line = () => el(area, 'div', '', { className: 'line' })
  if (tabName === 'Modelos') {
    el(
      area,
      'p',
      'Adicione um bloco editável ao rascunho. Confira a ação, o alvo e os tempos antes de salvar.',
    )
    const bar = line()
    const choose = (label, values, value) => {
      const o = el(el(bar, 'label', label), 'select')
      options(o, values, value)
      return o
    }
    const tipo = choose('Modelo', d.modelos, d.modelos[0]),
      a = choose('Primeira arte', d.artes, 'flor'),
      b = choose('Segunda arte', d.artes, 'abelha')
    const preview = line()
    const params = line()
    const field = (label, value, step = 0.1) =>
      el(el(params, 'label', label), 'input', '', { type: 'number', value, min: 0, step })
    const ini = field('Entrada (s)', 1),
      end = field('Saída (s)', 7),
      n = field('Total', 5, 1),
      valor = field('Parte', 2, 1)
    const hint = el(area, 'p')
    function show() {
      const key = tipo.value
      const labels =
        {
          Agrupar: ['Quantidade'],
          Orçamento: ['Total', 'Reserva'],
          'Saltar na reta': ['Início', 'Destino'],
          Condição: ['Limite', 'Valor a testar'],
        }[key] || []
      for (const [i, node] of [n, valor].entries()) {
        node.parentNode.hidden = !labels[i]
        node.parentNode.style.display = labels[i] ? 'flex' : 'none'
        node.parentNode.firstChild.textContent = labels[i] || 'Quantidade'
      }
      a.parentNode.style.display = key === 'Orçamento' ? 'none' : 'flex'
      b.parentNode.style.display = [
        'Fila com lacunas',
        'Comparar',
        'Trocar estado',
        'Condição',
      ].includes(key)
        ? 'flex'
        : 'none'
      preview.replaceChildren()
      for (const k of [a, b])
        if (k.parentNode.style.display !== 'none')
          el(preview, 'img', '', {
            alt: k.value,
            src: '/arte?nome=' + encodeURIComponent(k.value),
            height: 96,
            width: 130,
          }).style.objectFit = 'contain'
      hint.textContent =
        {
          Condição:
            'A segunda arte entra em Sim quando o valor é maior ou igual ao limite. Mostre a regra na explicação.',
          Orçamento:
            'Cada bloco representa uma unidade. A parte listrada corresponde à reserva. A incógnita permanece em aberto.',
          'Saltar na reta': 'Cada salto vale uma unidade. A reta vai de 0 a 10.',
          'Fila com lacunas': 'Dois pares e duas lacunas. A resposta fica para o estudante.',
        }[key] || ''
    }
    tipo.onchange = a.onchange = b.onchange = show
    show()
    el(area, 'button', 'Inserir no rascunho', {
      className: 'primary',
      onclick: async () => {
        if (busy) return
        busy = true
        try {
          const request = {
            tipo: tipo.value,
            ator: d.locutor,
            a: a.value,
            b: b.value,
            inicio: ini.valueAsNumber,
            fim: end.valueAsNumber,
            n: n.valueAsNumber,
            valor: valor.valueAsNumber,
          }
          const patch = await get(uri('modelo'), JSON.stringify(request))
          if (!area.isConnected) return
          for (const k of ['pecas', 'gestos', 'camera']) {
            spec[k] ??= []
            spec[k].push(...patch[k])
          }
          tab = 'Peças'
          change()
          editor()
        } catch (e) {
          note(e.message, true)
        } finally {
          busy = false
        }
      },
    })
    return
  }
  if (tabName === 'Aula') {
    const rows = await get(uri('unidade'))
    if (!area.isConnected) return
    el(
      area,
      'h3',
      'Aula ' +
        d.aula +
        ' · ' +
        rows.filter((r) => r.filme).length +
        ' de ' +
        rows.length +
        ' partes com filme',
    )
    for (const r of rows) {
      const item = line()
      el(item, 'button', r.parte, {
        onclick: () => select(r.id),
        className: r.id === d.id ? 'active' : '',
      })
      el(item, 'span', r.voz + ' · ' + (r.pendencias.join(' · ') || r.segundos.toFixed(1) + ' s'))
      if (r.artes.length) el(area, 'p', 'Ilustrações a conferir — ' + r.artes.join(', '))
      const result = d.lote?.find((l) => l.id === r.id)
      if (result)
        el(
          area,
          'p',
          result.erro ||
            (result.reutilizado ? 'Reutilizado' : 'Gerado') +
              ' em ' +
              ((result.montagemMs + result.renderMs) / 1000).toFixed(2) +
              ' s',
          { className: result.erro ? 'bad' : '' },
        )
    }
    el(
      area,
      'p',
      'O lote aproveita as partes prontas e registra cada pendência. Usa somente as vozes importadas. A montagem final inclui MP4, legendas, projeto EdiAula e originais.',
    )
    const bar = line()
    el(bar, 'button', 'Exportar kit deste trecho', {
      disabled: !d.receita,
      onclick: () => action('kit'),
    })
    el(bar, 'button', 'Ensaiar aula', { onclick: () => action('ensaio-aula') })
    el(bar, 'button', 'ZIP de ensaio sem voz', {
      disabled: rows.some((r) => !r.receita),
      onclick: () => action('editavel-ensaio'),
    })
    el(bar, 'button', 'ZIP editável da aula', {
      className: 'primary',
      disabled: rows.some((r) => !r.receita || !r.gravado),
      onclick: () => action('editavel-aula'),
    })
    el(
      area,
      'p',
      'Passe o ZIP para a revisão. No EdiAula, abra o pacote e use Editar no EdiSVG em cada cena. Salve e aguarde a animação substituir a imagem provisória antes de exportar.',
    )
    el(bar, 'button', 'Prévia MP4 em lote', { onclick: () => action('lote-aula') })
    el(bar, 'button', 'Unir prévias MP4', {
      disabled: rows.some((r) => !r.filme || r.pendencias.length),
      onclick: () => action('unir'),
    })
    const active = rows.find((r) => r.id === d.id)
    const journal = el(area, 'details')
    const totals = active.tempo
    const minutes = (k) => (totals[k] / 60).toFixed(1).replace('.', ',')
    el(
      journal,
      'summary',
      'Registro deste trecho · ' +
        (totals.aprovado ? 'Filme aprovado na equipe' : 'Aguardando avaliação'),
    )
    el(
      journal,
      'p',
      'Minutos registrados · Acervo ' +
        minutes('acervo') +
        ' · Autoria ' +
        minutes('autoria') +
        ' · Revisão ' +
        minutes('revisao'),
    )
    const log = el(journal, 'div', '', { className: 'line' })
    const category = el(log, 'select', '', { ariaLabel: 'Tipo de trabalho' })
    for (const [key, label] of [
      ['autoria', 'Autoria'],
      ['revisao', 'Revisão'],
      ['acervo', 'Acervo'],
    ])
      el(category, 'option', label, { value: key })
    const time = el(el(log, 'label', 'Minutos adicionais'), 'input', '', {
      type: 'number',
      min: 0.1,
      max: 1440,
      step: 0.1,
    })
    el(log, 'button', 'Registrar tempo', {
      onclick: () => {
        if (!time.value || !time.checkValidity())
          return note('Informe os minutos adicionais.', true)
        action(
          'tempo',
          JSON.stringify({ tipo: category.value, segundos: Math.round(time.valueAsNumber * 60) }),
        )
      },
    })
    if (active.video)
      el(log, 'button', totals.aprovado ? 'Reabrir avaliação' : 'Aprovar este filme', {
        onclick: () => {
          if (confirm('Registrar a decisão sobre este MP4 no diário local?'))
            action(
              'tempo',
              JSON.stringify({
                tipo: totals.aprovado ? 'reabrir' : 'aprovado',
                video: active.video,
              }),
            )
        },
      })
    if (d.entrega) el(area, 'p', d.entrega).style.overflowWrap = 'anywhere'
    return
  }
  if (tabName === 'Histórico') {
    const versions = await get(uri('historico'))
    if (!area.isConnected) return
    el(
      area,
      'p',
      versions.length
        ? 'Compare as peças salvas. Recuperar altera somente a peça escolhida no rascunho. Confira antes de salvar.'
        : 'A primeira alteração salva cria uma cópia da direção anterior.',
    )
    for (const v of versions) {
      const cap = el(area, 'details')
      const diff = v.pecas.filter(
        (old) => JSON.stringify(old) !== JSON.stringify(spec.pecas.find((p) => p.id === old.id)),
      )
      el(cap, 'summary', v.versao + ' · ' + diff.length + ' peças diferentes ou removidas')
      for (const old of diff) {
        const i = spec.pecas.findIndex((p) => p.id === old.id)
        el(cap, 'h4', old.id)
        const div = el(cap, 'div', '', { className: 'line' })
        for (const [name, o] of [
          ['Anterior', old],
          ['Atual', spec.pecas[i]],
        ]) {
          const fig = el(div, 'div')
          fig.style.maxWidth = '46%'
          el(fig, 'b', name)
          if (!o) {
            el(fig, 'p', 'Removida')
            continue
          }
          el(fig, 'img', '', {
            src: '/arte?nome=' + encodeURIComponent(o.arte),
            alt: o.arte,
            width: 130,
            height: 90,
          }).style.display = 'block'
          el(fig, 'pre', JSON.stringify(o, null, 1)).style.cssText =
            'white-space:pre-wrap;overflow-wrap:anywhere'
        }
        el(cap, 'button', 'Recuperar ' + old.id, {
          onclick: () => {
            if (i < 0) spec.pecas.push(structuredClone(old))
            else spec.pecas[i] = structuredClone(old)
            change()
            editor()
          },
        })
      }
    }
    return
  }
  const t = await get(uri('trilhas'))
  if (!area.isConnected) return
  const player = el(area, 'audio', '', { src: uri('mix'), controls: true, preload: 'auto' })
  player.style.width = '100%'
  const wave = el(area, 'canvas', '', {
    width: 1200,
    height: 94,
    title: 'Clique para ouvir a partir de um quadro',
  })
  wave.style.cssText =
    'display:block;width:100%;cursor:crosshair;border-radius:9px;background:#eff5ff'
  const ctx = wave.getContext('2d')
  const status = el(area, 'p')
  const controls = line()
  const speed = el(controls, 'select', '', { ariaLabel: 'Velocidade da fala' })
  for (const n of [0.5, 0.75, 1]) el(speed, 'option', n + '×', { value: n, selected: n === 1 })
  speed.onchange = () => (player.playbackRate = Number(speed.value))
  let frame = 0,
    peaks = []
  function seek(n) {
    player.pause()
    frame = Math.min(t.frames - 1, Math.max(0, n))
    player.currentTime = frame / t.fps
    draw()
  }
  for (const [label, fn] of [
    ['Boca anterior', () => t.marks.findLast((m) => m.frame < frame)?.frame ?? 0],
    ['−1 quadro', () => frame - 1],
    ['+1 quadro', () => frame + 1],
    ['Próxima boca', () => t.marks.find((m) => m.frame > frame)?.frame ?? t.frames - 1],
  ]) {
    el(controls, 'button', label, { onclick: () => seek(fn()) })
  }
  const box = el(area, 'div')
  box.style.cssText = 'overflow:hidden;border-radius:10px'
  const still = el(box, 'img', '', { alt: 'Clique para ampliar ou reduzir o quadro', hidden: true })
  still.style.cssText = 'cursor:zoom-in;width:100%;vertical-align:top'
  still.onclick = (e) => {
    const zoom = !!still.style.transform
    still.style.transformOrigin = e.offsetX + 'px ' + e.offsetY + 'px'
    still.style.transform = zoom ? '' : 'scale(3)'
    still.style.cursor = zoom ? 'zoom-in' : 'zoom-out'
  }
  const view = el(controls, 'button', 'Ver quadro', {
    onclick: async () => {
      if (busy || dirty) return note('Salve a direção e aguarde a conclusão da tarefa.', true)
      const n = frame
      player.pause()
      view.disabled = busy = true
      try {
        const res = await fetch(uri('quadro'), {
          method: 'POST',
          headers: { 'x-sessao': '__TOKEN__' },
          body: JSON.stringify({ frame: n, version: t.version }),
        })
        if (!res.ok) throw Error(await res.json())
        const blob = await res.blob()
        if (!area.isConnected || frame !== n) return
        const url = URL.createObjectURL(blob)
        still.onload = still.onerror = () => URL.revokeObjectURL(url)
        still.src = url
        still.hidden = false
        still.dataset.frame = String(n)
      } catch (e) {
        note(e.message, true)
      } finally {
        busy = view.disabled = false
      }
    },
  })
  const fields = line()
  const number = (label) =>
    el(el(fields, 'label', label), 'input', '', { type: 'number', min: 0, max: t.frames, step: 1 })
  const from = number('Primeiro quadro'),
    to = number('Até, sem incluir'),
    pose = el(el(fields, 'label', 'Boca'), 'select')
  options(pose, t.poses, 'rest')
  function correct(reset) {
    if (
      !Number.isInteger(from.valueAsNumber) ||
      !Number.isInteger(to.valueAsNumber) ||
      from.valueAsNumber < 0 ||
      from.valueAsNumber >= to.valueAsNumber ||
      to.valueAsNumber > t.frames
    )
      return note('Confira o intervalo de quadros.', true)
    action(
      'boca',
      JSON.stringify({
        version: t.version,
        command: {
          type: 'lesson-mouth',
          from: from.valueAsNumber,
          to: to.valueAsNumber,
          pose: pose.value,
          reset,
        },
      }),
    )
  }
  const bar = line()
  el(bar, 'button', 'Aplicar boca', { className: 'primary', onclick: () => correct(false) })
  el(bar, 'button', 'Voltar ao automático', { onclick: () => correct(true) })
  el(bar, 'button', 'Desfazer correção', {
    disabled: !t.undo,
    onclick: () => action('boca', JSON.stringify({ version: t.version, undo: true })),
  })
  el(
    area,
    'p',
    'Cada correção salva uma versão do projeto. Confira o quadro e renderize o trecho atualizado para incluir a correção no filme.',
  )
  const tracks = el(area, 'details')
  el(tracks, 'summary', 'Gestos, pausas e movimentos de câmera e objetos')
  for (const g of t.gestures)
    el(tracks, 'button', g.actor + ' · ' + g.pose + ' · ' + g.quadro, {
      onclick: () => seek(g.quadro),
    })
  for (const p of t.pauses)
    el(tracks, 'button', 'Pausa em ' + p.start.toFixed(2) + ' s', {
      onclick: () => seek(Math.round(p.start * t.fps)),
    })
  for (const track of t.tracks) {
    const r = el(tracks, 'details')
    el(r, 'summary', track.alvo + ' · ' + track.campo)
    for (const f of track.quadros) el(r, 'button', String(f), { onclick: () => seek(f) })
  }
  function draw() {
    if (still.dataset.frame !== String(frame)) still.hidden = true
    const mark = t.marks.findLast((m) => m.frame <= frame) || { pose: 'rest', frame: 0 }
    const s = frame / t.fps
    const actor =
      t.guests.find((g) => g.lines.some((l) => frame >= l.from && frame < l.to))?.actor || t.speaker
    status.textContent =
      actor +
      '  ·  ' +
      (t.words.find((w) => w.start <= s && s < w.end)?.text || '—') +
      '  ·  ' +
      mark.pose +
      '  ·  quadro ' +
      frame +
      '  ·  ' +
      s.toFixed(3) +
      ' s'
    from.value = mark.frame
    to.value = t.marks.find((m) => m.frame > frame)?.frame ?? t.frames
    pose.value = mark.pose
    ctx.clearRect(0, 0, wave.width, wave.height)
    ctx.fillStyle = '#ffe3a3'
    for (const o of t.overrides)
      ctx.fillRect((o.from / t.frames) * 1200, 0, ((o.to - o.from) * 1200) / t.frames, 94)
    ctx.fillStyle = '#4b72c8'
    peaks.forEach((n, i) => {
      ctx.fillRect(i, 47 - n, 1, 2 * n)
    })
    ctx.fillStyle = '#df482e'
    ctx.fillRect((frame / t.frames) * 1200, 0, 3, 94)
  }
  wave.onclick = (e) => seek(Math.floor((e.offsetX / wave.clientWidth) * t.frames))
  player.ontimeupdate = () => {
    const n = Math.min(t.frames - 1, Math.round(player.currentTime * t.fps))
    if (n !== frame) {
      frame = n
      draw()
    }
  }
  player.onplay = () => {
    function tick() {
      if (!area.isConnected) {
        player.pause()
        return
      }
      player.ontimeupdate()
      if (!player.paused) requestAnimationFrame(tick)
    }
    tick()
  }
  draw()
  const audio = await (await fetch(uri('mix'))).arrayBuffer()
  const decoded = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(audio)
  const samples = decoded.getChannelData(0)
  for (let i = 0; i < 1200; i++) {
    let peak = 0
    for (
      let j = Math.floor((i * samples.length) / 1200);
      j < ((i + 1) * samples.length) / 1200;
      j++
    )
      peak = Math.max(peak, Math.abs(samples[j]))
    peaks.push(Math.max(0.6, 46 * peak))
  }
  ctx.clearRect(0, 0, 1200, 94)
  draw()
}
