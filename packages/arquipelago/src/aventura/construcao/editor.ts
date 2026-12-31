import type { Resultado } from '../../sistemas/construcao/obra'
import type { Botao, Consulta, Estado, Ponto, Terreno } from '../contratos'
import type { Avancar, Modal } from '../interface/tipos'
import type { PerfilAventura } from '../sessao'
import type { Construcao, Lote } from './casa'
import { type Casa, ehMovel } from './catalogo'
import { mostrarFerramentas } from './ferramentas'
import { historicoDoLote } from './historico'
import { type CenaDaPrevia, previaDoLote } from './previa'
import { selecionarMovel } from './selecao'

type Entrada = Casa['decor'][number]
interface Dependencias {
  ilha: {
    island(): number
    user: Ponto
    bz: number
    ez: number
    place(x: number, z: number, view?: number): void
    lotX: number
    lotZ(i: number): number
    land: Terreno
    safeLanding(): void
    proximity(forcar?: boolean): void
    remember(): void
  }
  obra: ReturnType<typeof import('./validar').validacaoDoLote> & {
    lots: Lote[]
    buildings: Construcao[]
    buildHouse(i: number, design?: Casa): void
    area: { x0: number; x1: number; z0: number; z1: number }
  }
  cena: CenaDaPrevia & {
    visivel(b: boolean): void
    soltar(): void
  }
  tela: {
    $: Consulta
    container: HTMLElement
    b: Botao
    go: Avancar
    modal: Modal
    toast(t: string): void
    dlg: HTMLDialogElement
  }
  perfil: PerfilAventura
  g: Estado
  save(): boolean
  podeAbrir(): boolean
}

import { projetarAnexo } from '../anexos'
import { cameraDoLote, planta } from '../cameraDoLote'
import { reordenar } from '../estufaCasa'
import { atualizarTrecho } from '../interface/conteudo'
import * as A from '../motor'
import { catalogue, furniture } from './catalogo'
import { confirmarCasa } from './confirmar'

const { abs, min, max } = Math

export function criarEditor({
  ilha: { island, user, bz, ez, place, lotX, lotZ, land, safeLanding, proximity, remember },
  obra: { lots, buildings, buildHouse, area, accessible, conflict, boxOf, overlapBox },
  cena: { scene, cube, ray, caster, visivel, invalidar, soltar, tamanho },
  tela: { $, container, b, go, modal, toast, dlg },
  perfil,
  g,
  save,
  podeAbrir,
}: Dependencias) {
  const { signal } = perfil
  let editing = false,
    editI = 0,
    temp: Casa,
    tool = 'room',
    tab = 0,
    mark: Ponto | null = null,
    angle = 0,
    vista = cameraDoLote(),
    visitandoObra = false,
    soLote = false,
    cameraAberta = false,
    previaPlantas = false,
    previa: ReturnType<typeof previaDoLote>
  const historico = historicoDoLote()
  let referencias: Entrada[] = [],
    originais = new WeakMap<Entrada, Entrada>()
  function ordenarCulturas(i: number, design: Casa) {
    const codigos = g.mapa?.vasos?.[i] ?? []
    return editing && design === temp
      ? reordenar(
          referencias,
          codigos,
          design.decor.filter((v) => v[0] === 'pot').map((v) => originais.get(v) ?? v),
        )
      : codigos
  }
  const plantasGuardadas = new Set<number>()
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
    temp = structuredClone(g.houses[editI]!)
    referencias = temp.decor.filter((v) => v[0] === 'pot')
    originais = new WeakMap<Entrada, Entrada>()
    historico.limpar()
    tab = 0
    tool = 'room'
    angle = 0
    mark = null
    vista = cameraDoLote()
    cameraAberta = soLote = previaPlantas = false
    soltar()
    showRoof = false
    place(lotX, lotZ(editI))
    previa = previaDoLote({
      scene,
      cube,
      ray,
      caster,
      tamanho,
      invalidar,
      boxOf,
      conflict,
      $,
      vista,
      lotX,
      centroZ: lotZ(editI),
      editI,
      land,
      buildings,
    })
    $('#edit').hidden = false
    container.classList.add('editor')
    visivel(false)
    buildHouse(editI, temp)
    editDraw()
  }
  function endBuild(commit: boolean) {
    let semCopia = false
    if (commit) {
      if (editI !== 0 && editI !== 1) throw RangeError('Lote desconhecido')
      if (!accessible(temp, buildings[editI]!.plan))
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
    previa.remover()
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
    } else if (historico.podeDesfazer) toast('Você saiu sem salvar as mudanças.')
  }
  function editDraw() {
    mostrarFerramentas({
      $,
      g,
      editI,
      tab,
      tool,
      temp,
      b,
      angle,
      cameraAberta,
      vista,
      soLote,
      historico,
      showRoof,
      mark,
      picked,
    })
    buildings[editI]!.group.visible = !soLote
    buildings[editI]!.upper.visible = showRoof
    if (showRoof) previa.ghost.visible = false
    previa.layoutGrid.visible = !showRoof || soLote
    invalidar()
  }
  function mutate(next: Casa | Resultado) {
    if ('ok' in next && !next.ok) {
      toast(A.falaDaRecusa(next) || 'Escolha outro lugar.')
      return
    }
    const candidate = 'ok' in next ? { ...temp, obra: next.obra } : next
    if (candidate.obra !== temp.obra) {
      const plan = A.planta(candidate.obra, lots[editI]!)
      for (const entry of candidate.decor) {
        const msg = conflict(entry, candidate, plan, -1, true)
        if (msg && msg !== conflict(entry, temp, buildings[editI]!.plan, -1, true)) {
          toast('Mova primeiro o objeto ' + furniture[entry[0]][1] + '.')
          return false
        }
      }
    }
    previa.ghost.visible = false
    historico.registrar(temp)
    temp = candidate
    buildHouse(editI, temp)
    editDraw()
    return true
  }
  function visitarObra(andar: boolean) {
    visitandoObra = andar
    editing = !andar
    soltar()
    vista.cancelar()
    previa.layoutGrid.visible = !andar
    previa.ghost.visible = false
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
  function incluirAnexo(x: number, z: number) {
    const lote = lots[editI]!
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
  function editorAction(id: string, v = '') {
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
      previa.ghost.visible = false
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
      previa.ghost.visible = false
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
      if (historico.podeDesfazer) modal('discard')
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
    if (id === 'undo' && historico.podeDesfazer) {
      temp = historico.desfazer(temp)
      buildHouse(editI, temp)
    }
    if (id === 'redo' && historico.podeRefazer) {
      temp = historico.refazer(temp)
      buildHouse(editI, temp)
    }
    if (id === 'tab') {
      if (!catalogue[+v]) return
      tab = +v
      tool = catalogue[tab]![0]![0]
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
        const [, x, z] = temp.decor[picked]!
        if (!putDecor(x, z, true)) angle = old
      }
    }
    if (id === 'roof') showRoof = !showRoof
    if (id === 'minus' || id === 'plus') vista.acao(id)
    if (id !== 'plus' && id !== 'minus') mark = null
    previa.ghost.visible = false
    editDraw()
  }
  function editClick(e: PointerEvent) {
    if (showRoof) {
      showRoof = false
      editDraw()
      return
    }
    const q = previa.editPoint(e)
    if (!q) return
    if (tool === 'move' || tool === 'erase') {
      const item = selecionarMovel(caster, buildings[editI]!.group, temp.decor, q, {
        boxOf,
        overlapBox,
      })
      if (item >= 0) {
        if (tool === 'erase')
          return mutate({ ...temp, decor: temp.decor.filter((_, k) => k !== item) })
        picked = item
        tool = temp.decor[item]![0]
        angle = temp.decor[item]![3]
        editDraw()
        return
      }
      if (tool === 'move') return toast('Toque no objeto que deseja mover.')
    }
    let p = A.pontoMaisPerto(q.x, q.z),
      c = A.celulaEm(q.x, q.z),
      ar = A.arestaMaisPerto(q.x, q.z),
      l = lots[editI]!,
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
        previa.marcar(p)
        editDraw()
        return
      }
      const f = mark
      mark = null
      previa.ghost.visible = false
      editDraw()
      if (tool === 'room') {
        if (abs(p.x - f.x) < 3 || abs(p.z - f.z) < 3)
          return toast('Deixe pelo menos 3 quadrados de cada lado.')
        const points = [f, { x: p.x, z: f.z }, p, { x: f.x, z: p.z }, f]
        for (let j = 1; j < 5; j++) {
          const a = points[j - 1]!,
            d = points[j]!,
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
        for (const ar of [
          { x, z: z1, eixo: 'x' },
          { x: x1, z, eixo: 'z' },
          { x: x0, z, eixo: 'z' },
          { x, z: z0, eixo: 'x' },
        ] as const) {
          const r = A.porAbertura(o, l, 'porta', ar)
          if (!r.ok || r.aviso) continue
          const proposal = { ...temp, obra: r.obra },
            plan = A.planta(r.obra, l)
          if (
            proposal.decor.some(
              (d) =>
                conflict(d, proposal, plan, -1, true) &&
                !conflict(d, temp, buildings[editI]!.plan, -1, true),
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
      const plan = buildings[editI]!.plan,
        j = plan.comodoDe.get(A.chaveDaCelula(c))
      if (j !== undefined && plan.comodos[j]?.quarto) return mutate({ ...temp, baseFloor: tool })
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
    if (ehMovel(tool)) return putDecor(c.x + 0.5, c.z + 0.5)
  }
  function putDecor(x: number, z: number, rotate = false) {
    if (!ehMovel(tool)) return false
    const item: Entrada = [tool, x, z, angle],
      msg = conflict(item, temp, buildings[editI]!.plan, picked)
    if (msg) {
      toast(msg)
      return false
    }
    if (picked < 0 && temp.decor.length >= 120) return toast('O lote atingiu o limite de objetos.')
    const decor = temp.decor.slice()
    if (picked < 0) decor.push(item)
    else {
      if (item[0] === 'pot') originais.set(item, originais.get(decor[picked]!) ?? decor[picked]!)
      decor[picked] = item
      if (!rotate) {
        picked = -1
        tool = 'move'
      }
    }
    return mutate({ ...temp, decor })
  }
  function preview(e: PointerEvent) {
    return previa.preview(e, mark, tool, angle, temp, picked)
  }
  function editView() {
    return previa.editView()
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
      return previa.ghost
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
