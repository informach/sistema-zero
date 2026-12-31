import * as T from 'three'
import { projetarAnexo } from '../anexos'
import { cameraDoLote, planta } from '../cameraDoLote'
import { reordenar } from '../estufaCasa'
import { atualizarTrecho } from '../interface/conteudo'
import * as A from '../motor'
import { catalogue, furniture } from './catalogo'
import { confirmarCasa } from './confirmar'

const { sin, cos, abs, min, max } = Math
const V = T.Vector3

export function criarEditor({
  ilha: { island, user, bz, ez, place, lotX, lotZ, land, safeLanding, proximity, remember },
  obra: { lots, buildings, buildHouse, area, accessible, conflict, boxOf, overlapBox },
  cena: { scene, cube, ray, caster, visivel, invalidar, soltar, tamanho },
  tela: { $, container, b, go, modal, toast, dlg },
  perfil,
  g,
  save,
  podeAbrir,
}) {
  const { signal } = perfil
  let editing = false,
    editI = 0,
    temp,
    history = [],
    redo = [],
    tool = 'room',
    tab = 0,
    mark = null,
    angle = 0,
    editCam,
    vista = cameraDoLote(),
    visitandoObra = false,
    soLote = false,
    cameraAberta = false,
    previaPlantas = false,
    layoutGrid,
    ghost
  let referencias = [],
    originais = new WeakMap()
  function ordenarCulturas(i, design) {
    const codigos = g.mapa?.vasos?.[i] ?? []
    return editing && design === temp
      ? reordenar(
          referencias,
          codigos,
          design.decor.filter((v) => v[0] === 'pot').map((v) => originais.get(v) ?? v),
        )
      : codigos
  }
  const plantasGuardadas = new Set()
  function semPlantas() {
    return {
      ...temp,
      decor: temp.decor.filter((item, i) => !plantasGuardadas.has(i) || !planta(item[0])),
    }
  }
  function previewJardim() {
    buildHouse(editI, semPlantas())
    modal('plantas')
  }
  function cancelarPrevia() {
    if (!previaPlantas || !editing) return
    previaPlantas = false
    buildHouse(editI, temp)
    editDraw()
  }
  dlg.addEventListener('cancel', cancelarPrevia, { signal })
  let showRoof = false,
    picked = -1
  function startBuild() {
    if (editing || !podeAbrir()) return
    editI = island()
    if (user.z < bz && user.z > ez) editI = 0
    picked = -1
    editing = true
    temp = structuredClone(g.houses[editI])
    referencias = temp.decor.filter((v) => v[0] === 'pot')
    originais = new WeakMap()
    history = []
    redo = []
    tab = 0
    tool = 'room'
    angle = 0
    mark = null
    vista = cameraDoLote()
    cameraAberta = soLote = previaPlantas = false
    soltar()
    showRoof = false
    place(lotX, lotZ(editI))
    editCam = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 180)
    const lines = []
    for (let x = -16; x <= 16; x++) lines.push(x, 0, -14, x, 0, 14)
    for (let z = -14; z <= 14; z++) lines.push(-16, 0, z, 16, 0, z)
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
    layoutGrid = new T.LineSegments(geom, new T.LineBasicMaterial({ color: 0x235384 }))
    layoutGrid.position.set(lotX, land(lotX, lotZ(editI)) + 0.15, lotZ(editI) - 2)
    layoutGrid.material.opacity = 0.42
    layoutGrid.material.transparent = true
    scene.add(layoutGrid)
    ghost = cube(scene, 0, 0, 0, 1, 0.17, 1, '#175bfa')
    ghost.visible = false
    ghost.material = new T.MeshBasicMaterial({
      color: 0x175bfa,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      depthTest: false,
    })
    ghost.castShadow = false
    ghost.renderOrder = 110
    $('#edit').hidden = false
    container.classList.add('editor')
    visivel(false)
    buildHouse(editI, temp)
    editDraw()
  }
  function endBuild(commit) {
    let semCopia = false
    if (commit) {
      if (editI !== 0 && editI !== 1) throw RangeError('Lote desconhecido')
      if (!accessible(temp, buildings[editI].plan))
        return toast('Um cômodo ficou sem acesso. Coloque uma porta ou libere a passagem.')
      try {
        const resultado = confirmarCasa({
          g,
          editI,
          temp,
          cabe: perfil.cabe,
          ordenarCulturas: () => ordenarCulturas(editI, temp),
          save,
        })
        if (!resultado.aceito) return
        semCopia = resultado.semCopia
      } catch {
        toast('Sua casa continua em edição. Tente salvar de novo.')
        return
      }
    }
    editing = false
    container.classList.remove('editor')
    $('#edit').hidden = true
    layoutGrid.removeFromParent()
    layoutGrid.geometry.dispose()
    layoutGrid.material.dispose()
    ghost.removeFromParent()
    ghost.material.dispose()
    visivel(true)
    buildHouse(editI)
    place(lotX + 2.5, lotZ(editI) + 7, -0.2)
    safeLanding()
    proximity(true)
    remember()
    if (commit) {
      if (editI !== 0 && editI !== 1) throw RangeError('Lote desconhecido')
      toast('Guardando a casa…')
      perfil
        .confirmar()
        .then((ok) => {
          if (!signal.aborted && !editing)
            toast(
              ok
                ? semCopia
                  ? 'Casa salva. Sem espaço para mais uma cópia.'
                  : 'Casa salva no seu perfil.'
                : 'Aguardando sincronização da casa.',
            )
        })
        .catch(() => {
          if (!signal.aborted && !editing) toast('Aguardando sincronização da casa.')
        })
    } else if (history.length) toast('Você saiu sem salvar as mudanças.')
  }
  function editDraw() {
    const hints = {
      move: 'Toque no objeto que quer mover ou girar.',
      oficinaLote: 'Escolha um lado ou toque no centro da oficina. Inclui porta, janelas e móveis.',
      estufaLote:
        'Escolha um lado ou toque no centro da estufa. Mova os vasos e plante no quintal.',
      room: 'Toque em dois cantos opostos de uma área livre para fechar o cômodo.',
      wall: 'Marque as duas pontas da parede.',
      fence: 'Marque as duas pontas da cerca.',
      path: 'Toque no quintal para colocar uma pedra.',
      porta: 'Toque no meio de uma parede livre com 3 quadrados.',
      'janela-grande': 'Toque numa parede livre com 3 quadrados.',
      erase: 'Toque no objeto ou na linha que quer apagar.',
      paint: 'Toque em Cor da casa para mudar o telhado e a fachada.',
    }
    let tools = catalogue[tab]
      .filter(([id]) => id !== 'rodaVento' || g.mapa?.paginas.some((p) => p.id === 4 && p.atual))
      .map(([id, t, ic]) => b('pick:' + id, t, ic, id === tool ? 'selected' : ''))
      .join('')
    if (tab === 3 && temp.decor.some(([id]) => planta(id)))
      tools = b('plantas', 'Guardar plantas', 'leaf') + tools
    if (tab !== 1)
      tools =
        b('pick:move', 'Mover', 'move', tool === 'move' || picked >= 0 ? 'selected' : '') + tools
    if (furniture[tool])
      tools =
        '<div class="spin">' +
        b('rotate', 'Girar ' + Math.round(angle * 90) + '°', 'rotate-cw') +
        '</div>' +
        tools
    if (tool === 'oficinaLote' || tool === 'estufaLote')
      tools =
        b('anexo:esq', 'À esquerda', 'arrow-left') +
        b('anexo:dir', 'À direita', 'arrow-right') +
        tools
    if (cameraAberta) {
      tools =
        b('vista:mover', 'Mover', 'move', vista.girando ? '' : 'selected') +
        b('vista:girar', 'Girar e inclinar', 'move-3d', vista.girando ? 'selected' : '') +
        b('vista:inicio', 'Enquadrar', 'maximize') +
        b('visitarObra', 'Passear', 'footprints') +
        (g.mapa?.primeiras?.[editI] ? b('obraInicial', 'Primeira versão', 'star') : '') +
        (g.mapa?.anteriores?.[editI] ? b('obraAnterior', 'Versão anterior', 'undo-2') : '') +
        b('vista:cima', 'De cima', 'grid-3x3') +
        b('vista:q', '45°', 'rotate-ccw', '', 'aria-label="Girar à esquerda"') +
        b('vista:e', '45°', 'rotate-cw', '', 'aria-label="Girar à direita"') +
        b('vista:subir', 'Elevar', 'arrow-up') +
        b('vista:baixar', 'Baixar', 'arrow-down') +
        b(
          'soLote',
          soLote ? 'Mostrar casa' : 'Ver só o lote',
          soLote ? 'eye' : 'eye-off',
          soLote ? 'selected' : '',
        )
    }
    const scroll = $('#edit .tools>div:nth-child(2)')?.scrollLeft || 0
    atualizarTrecho(
      $('#edit'),
      '<div class="row"><div>' +
        b('cancel', '', 'x', '', 'aria-label="Sair sem salvar"') +
        b(
          'undo',
          '',
          'undo-2',
          '',
          'aria-label="Desfazer" ' + (!history.length ? 'disabled' : ''),
        ) +
        b('redo', '', 'redo-2', '', 'aria-label="Refazer" ' + (!redo.length ? 'disabled' : '')) +
        '</div><div>' +
        b('minus', '', 'zoom-out', '', 'aria-label="Afastar"') +
        b('plus', '', 'zoom-in', '', 'aria-label="Aproximar"') +
        b(
          'roof',
          '<span>Telhado</span>',
          'house',
          showRoof ? 'selected' : '',
          'aria-label="Telhado"',
        ) +
        b('save', 'Salvar', 'check', 'finish') +
        '</div></div>' +
        '<div class="tools"><div class="tabs">' +
        b(
          'cameraLote',
          '<span>Câmera</span>',
          'camera',
          cameraAberta ? 'selected' : '',
          'aria-label="Câmera"',
        ) +
        ['Construir', 'Cores', 'Móveis', 'Jardim']
          .map((n, j) => b('tab:' + j, n, '', !cameraAberta && tab === j ? 'selected' : ''))
          .join('') +
        '</div><div>' +
        tools +
        (!cameraAberta && tab > 1
          ? b('pick:erase', 'Apagar', 'trash-2', tool === 'erase' ? 'selected' : '')
          : '') +
        '</div><p>' +
        (cameraAberta
          ? 'Arraste para ajustar a vista. Use dois dedos para o zoom. Toque em Câmera para voltar.'
          : showRoof
            ? 'Prévia da casa. Toque no telhado para continuar.'
            : mark
              ? 'Toque no segundo ponto.'
              : picked >= 0
                ? furniture[tool][1] + ' · Toque no novo lugar ou em Girar.'
                : hints[tool] ||
                  (furniture[tool]
                    ? 'Toque para colocar. Arraste para mover a câmera.'
                    : 'Toque dentro de um cômodo para mudar o piso.')) +
        '</p></div>',
    )
    const list = $('#edit .tools>div:nth-child(2)')
    list.scrollLeft = scroll
    const select = picked >= 0 ? null : list.querySelector('.selected')
    if (picked >= 0) list.scrollLeft = 0
    if (select) {
      const r = select.getBoundingClientRect(),
        v = list.getBoundingClientRect()
      const margin = list.querySelector('.spin')?.offsetWidth || 0
      if (r.left < v.left + margin || r.right > v.right)
        list.scrollLeft += r.left - v.left - margin - 10
    }
    buildings[editI].group.visible = !soLote
    buildings[editI].upper.visible = showRoof
    if (showRoof) ghost.visible = false
    layoutGrid.visible = !showRoof || soLote
    invalidar()
  }
  function mutate(next) {
    if (next.ok === false) {
      toast(A.falaDaRecusa(next) || 'Escolha outro lugar.')
      return
    }
    const candidate = next.obra && next.ok ? { ...temp, obra: next.obra } : next
    if (candidate.obra !== temp.obra) {
      const plan = A.planta(candidate.obra, lots[editI])
      for (const entry of candidate.decor) {
        const msg = conflict(entry, candidate, plan, -1, true)
        if (msg && msg !== conflict(entry, temp, buildings[editI].plan, -1, true)) {
          toast('Mova primeiro o objeto ' + furniture[entry[0]][1] + '.')
          return false
        }
      }
    }
    ghost.visible = false
    history.push(temp)
    if (history.length > 60) history.shift()
    redo = []
    temp = candidate
    buildHouse(editI, temp)
    editDraw()
    return true
  }
  function visitarObra(andar) {
    visitandoObra = andar
    editing = !andar
    soltar()
    vista.cancelar()
    layoutGrid.visible = !andar
    ghost.visible = false
    $('#edit').hidden = andar
    container.classList.toggle('editor', !andar)
    container.classList.toggle('visitandoObra', andar)
    buildHouse(editI, temp)
    if (andar) {
      place(lotX + 2.5, lotZ(editI) + 12.8)
      atualizarTrecho($('#dial'), go('voltarObra', 'Voltar a construir', 'hammer'))
      atualizarTrecho($('#motion'), b('jump', 'Pular', 'arrow-up'))
    } else {
      place(lotX, lotZ(editI))
      editDraw()
    }
  }
  function incluirAnexo(x, z) {
    const lote = lots[editI]
    const a = projetarAnexo(temp.obra, lote, x, z, tool === 'estufaLote')
    if (!a) return toast('Reserve uma área livre de 8 × 12 dentro do lote.')
    const planta = A.planta(a.obra, lote)
    const obra = { ...temp, obra: a.obra, decor: temp.decor.slice() }
    for (const m of a.decor) {
      if (conflict(m, obra, planta) || obra.decor.length >= 120)
        return toast('Libere espaço para os móveis do anexo.')
      obra.decor.push(m)
    }
    if (!accessible(obra, planta)) return toast('Mantenha um caminho entre o portão e as portas.')
    if (mutate(obra)) {
      tool = 'move'
      editDraw()
      toast('Anexo pronto. Use Passear para entrar ou Desfazer para retirar.')
    }
  }
  function editorAction(id, v) {
    if (id === 'anexo' && (tool === 'oficinaLote' || tool === 'estufaLote'))
      return incluirAnexo(v === 'esq' ? -15 : 7, -10)
    if (id === 'visitarObra') {
      visitarObra(true)
      return
    }

    if (id === 'cameraLote' || id === 'vista' || id === 'soLote') {
      if (id === 'cameraLote') {
        cameraAberta = !cameraAberta
        if (!cameraAberta) vista.acao('mover')
        soLote = false
      } else if (id === 'vista') vista.acao(v)
      else soLote = !soLote
      ghost.visible = false
      editDraw()
      if (id === 'cameraLote') $('#edit .tools>div:nth-child(2)').scrollLeft = 0
      return
    }
    if (id === 'undo' || id === 'redo') {
      picked = -1
      mark = null
      tool = 'move'
    }
    if (id === 'tab' || id === 'roof') {
      cameraAberta = false
      soLote = false
      vista.acao('mover')
    }
    if (id === 'plantas') {
      picked = -1
      tool = 'move'
      previaPlantas = true
      ghost.visible = false
      plantasGuardadas.clear()
      temp.decor.forEach(([tipo], i) => {
        if (planta(tipo)) plantasGuardadas.add(i)
      })
      previewJardim()
      return
    }
    if (id === 'guardarPlantas') {
      previaPlantas = false
      if (plantasGuardadas.size) mutate(semPlantas())
      else buildHouse(editI, temp)
      return
    }
    if (id === 'obraAnterior' || id === 'obraInicial') {
      const antiga = g.mapa?.[id === 'obraInicial' ? 'primeiras' : 'anteriores']?.[editI]
      if (antiga) {
        picked = -1
        mark = null
        tool = 'move'
        mutate(structuredClone(antiga))
        toast('Versão recuperada. Use Desfazer para voltar.')
      }
      return
    }
    if (id === 'cancel') {
      if (history.length) modal('discard')
      else endBuild(false)
      return
    }
    if (id === 'discard') {
      endBuild(false)
      return
    }
    if (id === 'save') {
      endBuild(true)
      return
    }
    if (!['rotate', 'plus', 'minus'].includes(id)) {
      if (picked >= 0) tool = 'move'
      picked = -1
    }
    if (id === 'undo' && history.length) {
      redo.push(temp)
      temp = history.pop()
      buildHouse(editI, temp)
    }
    if (id === 'redo' && redo.length) {
      history.push(temp)
      temp = redo.pop()
      buildHouse(editI, temp)
    }
    if (id === 'tab') {
      tab = +v
      tool = catalogue[tab][0][0]
      showRoof = false
    }
    if (id === 'pick') {
      tool = v
      showRoof = false
      if (v === 'paint') {
        showRoof = true
        mutate({ ...temp, roof: (temp.roof + 1) % 4 })
      }
    }
    if (id === 'rotate') {
      const old = angle
      angle = (Math.round(angle) + 1) % 4
      if (picked >= 0) {
        const [, x, z] = temp.decor[picked]
        if (!putDecor(x, z, true)) angle = old
      }
    }
    if (id === 'roof') showRoof = !showRoof
    if (id === 'minus' || id === 'plus') vista.acao(id)
    if (id !== 'plus' && id !== 'minus') mark = null
    ghost.visible = false
    editDraw()
  }
  function editPoint(e) {
    ray(e, editView())
    const q = caster.ray.intersectPlane(
      new T.Plane(new V(0, 1, 0), -layoutGrid.position.y),
      new V(),
    )
    if (!q) return
    return { x: q.x - lotX, z: q.z - lotZ(editI) }
  }
  function editClick(e) {
    if (showRoof) {
      showRoof = false
      editDraw()
      return
    }
    const q = editPoint(e)
    if (!q) return
    if (tool === 'move' || tool === 'erase') {
      buildings[editI].group.updateMatrixWorld(true)
      let item = caster
        .intersectObject(buildings[editI].group, true)
        .find((h) => h.object.userData.decorIndex != null)?.object.userData.decorIndex
      if (item == null) {
        const j = temp.decor.findIndex((d) =>
          overlapBox(boxOf(d), { x: q.x, z: q.z, w: 0.05, d: 0.05 }),
        )
        if (j >= 0) item = j
      }
      if (item != null) {
        if (tool === 'erase')
          return mutate({ ...temp, decor: temp.decor.filter((_, k) => k !== item) })
        picked = item
        tool = temp.decor[item][0]
        angle = temp.decor[item][3]
        editDraw()
        return
      }
      if (tool === 'move') return toast('Toque no objeto que deseja mover.')
    }
    let p = A.pontoMaisPerto(q.x, q.z),
      c = A.celulaEm(q.x, q.z),
      ar = A.arestaMaisPerto(q.x, q.z),
      l = lots[editI],
      o = temp.obra
    if (
      q.x < area.x0 - 0.25 ||
      q.z < area.z0 - 0.25 ||
      q.x > area.x1 + 0.25 ||
      q.z > area.z1 + 0.25
    ) {
      toast('Escolha um lugar dentro da grade.')
      return
    }
    if (tool === 'oficinaLote' || tool === 'estufaLote')
      return incluirAnexo(Math.round(q.x) - 4, Math.round(q.z) - 6)
    if (['room', 'wall', 'fence'].includes(tool)) {
      if (!mark) {
        mark = p
        ghost.material.color.set(0x175bfa)
        ghost.visible = true
        ghost.scale.set(0.57, 0.32, 0.57)
        ghost.position.set(lotX + p.x, layoutGrid.position.y + 0.15, lotZ(editI) + p.z)
        editDraw()
        return
      }
      const f = mark
      mark = null
      ghost.visible = false
      editDraw()
      if (tool === 'room') {
        if (abs(p.x - f.x) < 3 || abs(p.z - f.z) < 3)
          return toast('Deixe pelo menos 3 quadrados de cada lado.')
        const points = [f, { x: p.x, z: f.z }, p, { x: f.x, z: p.z }, f]
        for (let j = 1; j < 5; j++) {
          const a = points[j - 1],
            d = points[j],
            r = A.esticarParede(o, l, a, d)
          if (!r.ok && r.motivo !== 'nada') return mutate(r)
          if (r.ok) o = r.obra
        }
        if (o === temp.obra) return toast('Esse cômodo já existe.')
        const x0 = min(f.x, p.x),
          x1 = max(f.x, p.x),
          z0 = min(f.z, p.z),
          z1 = max(f.z, p.z),
          x = Math.floor((x0 + x1 - 1) / 2),
          z = Math.floor((z0 + z1 - 1) / 2)
        for (const ar of /** @type {const} */ ([
          { x, z: z1, eixo: 'x' },
          { x: x1, z, eixo: 'z' },
          { x: x0, z, eixo: 'z' },
          { x, z: z0, eixo: 'x' },
        ])) {
          const r = A.porAbertura(o, l, 'porta', ar)
          if (!r.ok || r.aviso) continue
          const proposal = { ...temp, obra: r.obra },
            plan = A.planta(r.obra, l)
          if (
            proposal.decor.some(
              (d) =>
                conflict(d, proposal, plan, -1, true) &&
                !conflict(d, temp, buildings[editI].plan, -1, true),
            )
          )
            continue
          if (accessible(proposal, plan)) {
            if (mutate(proposal)) toast('Cômodo criado com porta.')
            return
          }
        }
        if (mutate({ ...temp, obra: o })) toast('Adicione uma porta para entrar.')
        return
      }
      return mutate((tool === 'wall' ? A.esticarParede : A.esticarCerca)(o, l, f, p))
    }
    if (tool === 'porta' || tool === 'janela-grande') return mutate(A.porAbertura(o, l, tool, ar))
    if (tool === 'tabua' || tool === 'ladrilho' || tool === 'azulejo') {
      const plan = buildings[editI].plan,
        j = plan.comodoDe.get(A.chaveDaCelula(c))
      if (plan.comodos[j]?.quarto) return mutate({ ...temp, baseFloor: tool })
      return mutate(A.trocarPiso(o, l, c, tool))
    }
    if (tool === 'path') return mutate(A.pintarCaminho(o, l, [c], 'pedra'))
    if (tool === 'erase') {
      if (A.aberturaEm(o, ar) !== -1) return mutate(A.tirarAbertura(o, ar, l))
      if (o.caminhos.some((a) => a.x === c.x && a.z === c.z))
        return mutate(A.apagarNaCelula(o, c, []))
      if (A.chavesDosTrechos(o.cercas).has(A.chaveDaAresta(ar)))
        return mutate(A.apagarCerca(o, [ar]))
      return mutate(A.apagarParede(o, l, [ar]))
    }
    if (furniture[tool]) return putDecor(c.x + 0.5, c.z + 0.5)
  }
  function putDecor(x, z, rotate = false) {
    const item = [tool, x, z, angle],
      msg = conflict(item, temp, buildings[editI].plan, picked)
    if (msg) {
      toast(msg)
      return false
    }
    if (picked < 0 && temp.decor.length >= 120) return toast('O lote atingiu o limite de objetos.')
    const decor = temp.decor.slice()
    if (picked < 0) decor.push(item)
    else {
      if (item[0] === 'pot') originais.set(item, originais.get(decor[picked]) ?? decor[picked])
      decor[picked] = item
      if (!rotate) {
        picked = -1
        tool = 'move'
      }
    }
    return mutate({ ...temp, decor })
  }
  function preview(e) {
    ghost.visible = false
    invalidar()
    if (!mark && !furniture[tool]) return
    const q = editPoint(e)
    if (!q || abs(q.x) > 16 || abs(q.z + 2) > 14) return
    let p = A.pontoMaisPerto(q.x, q.z),
      x = Math.floor(q.x) + 0.5,
      z = Math.floor(q.z) + 0.5,
      w,
      d,
      invalid = false
    if (mark) {
      let dx = p.x - mark.x,
        dz = p.z - mark.z
      if (tool !== 'room') {
        if (abs(dx) > abs(dz)) dz = 0
        else dx = 0
      }
      x = mark.x + dx / 2
      z = mark.z + dz / 2
      w = max(0.17, abs(dx))
      d = max(0.17, abs(dz))
      invalid = tool === 'room' && (w < 3 || d < 3)
      $('.tools p').textContent =
        (tool === 'room' ? w + ' × ' + d : max(w, d)) +
        ' m · ' +
        (invalid ? 'Use pelo menos 3 × 3.' : 'Toque para confirmar.')
    } else {
      const item = [tool, x, z, angle]
      ;({ w, d } = boxOf(item))
      invalid = !!conflict(item, temp, buildings[editI].plan, picked)
    }
    ghost.material.color.set(invalid ? 0xe83d52 : 0x175bfa)
    ghost.visible = true
    ghost.scale.set(w, 0.08, d)
    ghost.position.set(lotX + x, layoutGrid.position.y + 0.05, lotZ(editI) + z)
  }
  function editView() {
    const w = tamanho().clientWidth,
      h = tamanho().clientHeight,
      top = $('#edit .row').getBoundingClientRect().bottom - $('#bar').offsetHeight + 8,
      bot = $('.tools').getBoundingClientRect().top - $('#bar').offsetHeight - 8
    const { x, z, dx, dy, dz, escala: scale, giro } = vista.ajustar(w, bot - top)
    const mid = (top + bot) / 2
    Object.assign(editCam, {
      left: -w / 2 / scale,
      right: w / 2 / scale,
      top: mid / scale,
      bottom: (mid - h) / scale,
    })
    const cx = lotX + x,
      cz = lotZ(editI) - 2 + z,
      cy = layoutGrid.position.y + 2
    editCam.position.set(cx + dx, cy + dy, cz + dz)
    editCam.up.set(-sin(giro), 0, -cos(giro))
    editCam.lookAt(cx, cy, cz)
    editCam.updateProjectionMatrix()
    editCam.updateMatrixWorld()
    return editCam
  }

  return {
    startBuild,
    editorAction,
    editView,
    editClick,
    preview,
    previewJardim,
    cancelarPrevia,
    visitarObra,
    ordenarCulturas,
    plantasGuardadas,
    get editing() {
      return editing
    },
    get editI() {
      return editI
    },
    get vista() {
      return vista
    },
    get ghost() {
      return ghost
    },
    get showRoof() {
      return showRoof
    },
    get cameraAberta() {
      return cameraAberta
    },
    get previaPlantas() {
      return previaPlantas
    },
    get visitandoObra() {
      return visitandoObra
    },
    get temp() {
      return temp
    },
  }
}
