import R from '@dimforge/rapier3d-compat'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import { grafo, novo, registrar, retomar } from '@sistemazero/arquipelago-contracts/patio/progresso'
import { ativa, inicio, tentar, venceu } from '@sistemazero/arquipelago-contracts/patio/regras'
import { teclado } from '../../src/aventura/fisica/comandos'
import { controleAnalogico, passo, poseVisual, relogio } from '../../src/aventura/simulacao'
import { montar } from './cena'
import { controlador } from './controlador'
import { el, falha, preparar, tela } from './tela'

async function abrir() {
  const params = new URLSearchParams(location.search)
  preparar(params)
  const r = patio.salas[params.get('sala') === '8' ? 7 : 3]!
  const chave = `ensaio.patio.v4.${r.nivel}`
  const base = { ...novo(), descoberto: true, concluidos: r.nivel - 1 }
  let e = inicio(r),
    recuperou = false
  try {
    const bruto = sessionStorage.getItem(chave)
    if (bruto) {
      const t = retomar(JSON.parse(bruto)).tentativa
      if (t?.nivel === r.nivel) e = t.estado
    }
  } catch {
    recuperou = true
  }
  await R.init()
  let aviso = 0
  function avisar(t: string) {
    const a = el('aviso')
    a.textContent = t
    a.dataset.orientacao = String(t.includes('preso') || t.includes('passo para trás'))
    a.hidden = false
    aviso = 2.5
  }
  const c = controlador(r, avisar, e)
  const vida = new AbortController(),
    { signal } = vida
  const canvas = document.createElement('canvas')
  const vista = await montar(c, canvas, signal, params.has('noite'))
  tela(r, canvas)
  if (recuperou) avisar('Vamos recomeçar esta sala.')
  const controle = controleAnalogico(),
    teclas = teclado(),
    sim = relogio(),
    pose = poseVisual()
  const { user, mov, ambiente } = c
  ambiente.controle = controle
  let correndo = false,
    shift = false,
    empurrar = false,
    pausa = false,
    ultimoX = false,
    pronto = false,
    quadro = 0
  ambiente.correr = () => correndo || shift
  function limpar() {
    sim.pausar()
    teclas.limpar()
    controle.suspenderGiro()
    pronto = empurrar = shift = mov.tapJump = false
    mov.goal = null
    gesto = undefined
  }
  function ajuda(abrir: boolean) {
    limpar()
    pausa = abrir
    el('ajuda').hidden = !abrir
    el(abrir ? 'voltar' : 'como').focus()
  }
  el('como').onclick = () => ajuda(true)
  el('voltar').onclick = () => ajuda(false)
  el('correr').onclick = () => {
    correndo = !correndo
    el('correr').setAttribute('aria-pressed', String(correndo))
  }
  el('empurrar').onclick = () => {
    empurrar = true
  }
  el('pular').onclick = () => {
    mov.tapJump = true
  }
  el('reset').onclick = () => {
    try {
      sessionStorage.removeItem(chave)
    } catch {}
    location.reload()
  }
  function dica() {
    if (c.ocupado) return
    const busca = grafo(r)
    const projecao = { ...c.estado, p: c.projetar() }
    let atual = busca.custo(projecao) ? projecao : c.estado
    const caminho: number[] = []
    for (let i = 0; i < r.w * r.h; i++) {
      const d = busca.custo(atual)?.dica
      if (!d) break
      const a = tentar(r, atual, d)!
      if (a.peca) {
        vista.indicar(atual.p, d, caminho)
        avisar('Vá até o círculo azul. Olhe para o bloco e empurre.')
        return
      }
      atual = a.estado
      caminho.push(atual.p)
    }
  }
  el('dica').onclick = dica
  function atualizar() {
    const ganhou = venceu(r, c.estado)
    const n = grafo(r).custo(c.estado)!.empurroes
    el('passos').textContent =
      r.w +
      ' × ' +
      r.h +
      ' casas · ' +
      (ganhou ? 'Sala concluída' : `${n} ${n === 1 ? 'empurrão restante' : 'empurrões restantes'}`)
    const abertos = r.travas.filter((t) => ativa(t, c.estado)).length
    el('pista').textContent = ganhou
      ? 'Atravesse a saída aberta.'
      : !abertos
        ? r.texto
        : r.nivel === 4
          ? 'Dê a volta e leve o sol pela grade aberta.'
          : abertos === 1
            ? 'Empurre o roxo até o triângulo.'
            : 'Traga o sol de volta pela passagem roxa.'
    vista.indicar(
      r.nivel === 4 && c.estado.memoria && c.estado.s === r.w * 2 + 3 ? r.w * 3 + 3 : undefined,
    )
    el('dica').hidden = el('desfazer').hidden = ganhou
    try {
      if (ganhou) sessionStorage.removeItem(chave)
      else sessionStorage.setItem(chave, JSON.stringify(registrar(base, r, c.estado)))
    } catch {
      avisar('A tentativa vale até fechar a sala.')
    }
  }
  atualizar()
  function desfazer() {
    if (!c.desfazer()) {
      avisar('Ainda não há movimento para desfazer.')
      return
    }
    limpar()
    pose.reset()
    atualizar()
  }
  el('desfazer').onclick = desfazer
  window.addEventListener(
    'keydown',
    (ev) => {
      const k = ev.key.toLowerCase()
      if (k === 'escape' && !ev.repeat) {
        ajuda(!pausa)
        return
      }
      if (pausa || ev.altKey || ev.ctrlKey || ev.metaKey) return
      if (ev.repeat) {
        teclas.renovarGiro(k)
        return
      }
      if (teclas.receber(k, true)) {
        mov.goal = null
        ev.preventDefault()
      }
      if (k === 'e') empurrar = true
      if (k === 'shift') shift = true
      if (
        k === ' ' &&
        !(ev.target instanceof HTMLButtonElement && ev.target.matches(':focus-visible'))
      ) {
        ev.preventDefault()
        mov.tapJump = true
      }
      if (k === 'z') desfazer()
    },
    { signal },
  )
  window.addEventListener(
    'keyup',
    (ev) => {
      teclas.receber(ev.key.toLowerCase(), false)
      if (ev.key === 'Shift') shift = false
    },
    { signal },
  )
  let foco = true
  window.addEventListener(
    'blur',
    () => {
      foco = false
      limpar()
    },
    { signal },
  )
  window.addEventListener(
    'focus',
    () => {
      foco = true
      limpar()
    },
    { signal },
  )
  document.addEventListener('visibilitychange', limpar, { signal })
  for (const k of 'wasd') {
    const b = el(k)
    b.onpointerdown = (ev) => {
      if (ev.isTrusted) b.setPointerCapture(ev.pointerId)
      mov.goal = null
      teclas.receber(k, true)
    }
    b.onlostpointercapture = () => teclas.receber(k, false)
    b.onclick = (ev) => {
      if (ev.detail === 0) {
        teclas.receber(k, true)
        teclas.receber(k, false)
      }
    }
  }
  let gesto: PointerEvent | undefined, ultimo: PointerEvent | undefined
  canvas.onpointerdown = (ev) => {
    canvas.setPointerCapture(ev.pointerId)
    gesto = ultimo = ev
  }
  canvas.onpointermove = (ev) => {
    if (gesto?.pointerId === ev.pointerId && ultimo) {
      vista.girar(ev.clientX - ultimo.clientX, ev.clientY - ultimo.clientY)
      ultimo = ev
    }
  }
  canvas.onpointerup = (ev) => {
    if (
      gesto?.pointerId === ev.pointerId &&
      Math.hypot(ev.clientX - gesto.clientX, ev.clientY - gesto.clientY) < 6
    )
      vista.caminhar(ev.clientX, ev.clientY)
    gesto = undefined
  }
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
    gesto = undefined
  }
  canvas.onwheel = (ev) => vista.aproximar(Math.sign(ev.deltaY) * 0.08)
  function passoFisico() {
    const pad = navigator.getGamepads?.()[0]
    const x = !!pad?.buttons[2]?.pressed
    if (
      !pronto &&
      (!pad ||
        (!pad.buttons.some((b) => b.pressed) &&
          pad.axes.slice(0, 2).every((a) => Math.abs(a) < 0.16)))
    )
      pronto = true
    controle.atualizar(pronto ? pad : null)
    if (pronto && x && !ultimoX) desfazer()
    ultimoX = x
    if (controle.pulo) mov.tapJump = true
    if (controle.x || controle.z) mov.goal = null
    ambiente.io = teclas.consumir()
    pose.antes(user)
    const antes = c.estado
    c.simular(empurrar || controle.acao)
    pose.depois(user)
    empurrar = false
    if (c.estado !== antes) atualizar()
    if (aviso > 0) {
      aviso -= passo
      if (aviso <= 0) el('aviso').hidden = true
    }
  }
  function render(t: number, dt: number) {
    el('empurrar').style.visibility = c.face() ? 'visible' : 'hidden'
    vista.desenhar(pose.ler(user, t), dt)
  }
  function animar(agora: number) {
    if (foco && !pausa && !document.hidden) {
      const dt = sim.quadro(agora)
      render(sim.avancar(dt, passoFisico), dt)
    }
    quadro = requestAnimationFrame(animar)
  }
  const fechar = () => {
    cancelAnimationFrame(quadro)
    vida.abort()
    vista.soltar()
    c.sala.mundo.free()
  }
  window.addEventListener('pagehide', fechar, { signal })
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      fechar()
      falha()
    },
    { signal },
  )
  if (params.has('ensaio')) {
    // O teste controla somente o relógio. As ações entram pelos mesmos eventos do playground.
    Object.assign(window, {
      ensaio: (n: number, desenhar = false) => {
        for (let i = 0; i < n && !pausa; i++) sim.avancar(passo, passoFisico)
        if (desenhar) render(1, passo)
        return {
          x: user.x,
          y: user.y,
          z: user.z,
          yaw: mov.yaw,
          azimute: desenhar ? vista.cam.rotation.clone().reorder('YXZ').y : undefined,
          face: c.face()?.d,
          ocupado: c.ocupado,
          estado: c.estado,
          chamadas: vista.renderer.info.render.calls,
          triangulos: vista.renderer.info.render.triangles,
        }
      },
    })
  } else quadro = requestAnimationFrame(animar)
}
abrir().catch((erro) => {
  console.error(erro)
  falha()
})
