import type { Plataforma } from '@sistemazero/arquipelago-contracts'
import { grafo, partida } from '@sistemazero/arquipelago-contracts/patio/progresso'
import {
  aplicar,
  lerRegistro,
  type PedidoPatio,
  primeiro,
  type Registro,
} from '@sistemazero/arquipelago-contracts/patio/registro'
import { eixos, inicio, tentar } from '@sistemazero/arquipelago-contracts/patio/regras'
import type * as T from 'three'
import type { Botao, Jogador, Terreno } from '../contratos'
import type { Movimento } from '../fisica/estado'
import type { Linha } from '../interface/tipos'
import { carregar, desenharPatio } from './arte'
import { atlas, ramais } from './atlas'
import { type FilaPatio, filaPatio } from './fila'
import { manobra } from './manobra'
import { descida, x as mx, z as mz, naEstrutura, pe, pouso, topo } from './mirante'
import css from './painel.css' with { type: 'text' }
import { objetivo } from './pistas'
import { casa, centro, recintos } from './recintos'
import regua from './regua.json'
import { nivelar, reservar } from './terreno'
import type { Colisao, Espaco } from './tipos'

interface Contexto extends Espaco {
  prepararArte: (arte: T.Group) => void
  scene: T.Scene
  colisao: Colisao
  land: Terreno
  mov: Movimento
  user: Jogador
  container: HTMLElement
  dlg: HTMLDialogElement
  b: Botao
  faixa: string
  invalidar: () => void
  livre: () => boolean
  neutro: () => boolean
  reduzir: () => boolean
  livreEm: (x: number, z: number) => boolean
  place: (x: number, z: number, vista?: number) => void
  toast: (s: string) => void
}
export async function prepararPatio(
  p: Plataforma,
  raw: unknown,
  signal: AbortSignal,
  somenteLeitura: boolean,
) {
  const registro = lerRegistro(raw)
  const modelos = await carregar(signal)
  let armazenamento: Storage | undefined
  try {
    armazenamento = sessionStorage
  } catch {
    /* Armazenamento desativado. */
  }
  const fila = filaPatio(registro, p.servico, signal, p.perfil.id, armazenamento, somenteLeitura)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) void fila.atualizar()
    },
    { signal },
  )
  let jogo: ReturnType<typeof montar> extends Generator<string, infer V> ? V | undefined : never
  return {
    get atlas() {
      return fila.desativado ? undefined : atlas
    },
    ramais,
    nivelar,
    reservar,
    confirmar: fila.confirmar,
    *montar(c: Contexto) {
      jogo = yield* montar(c, modelos, fila, signal)
    },
    passo: (dt: number) => jogo?.passo(dt),
    get sentada() {
      return jogo?.viagem.sentada
    },
    get bloqueada() {
      return jogo?.viagem.bloqueada
    },
    get naEstrutura() {
      return jogo?.naEstrutura()
    },
    retomar: (pos: [number, number, number]) => jogo?.retomar(pos),
    desenhar: (cam: T.Camera, dt: number) => jogo?.desenhar(cam, dt),
    acao: (id: string) => jogo?.acao(id),
    proximidade(x: number, z: number) {
      const d = Math.max(Math.abs(x + 86) - 21, Math.abs(z + 154) - 17)
      const vista = Math.max(Math.abs(x - mx - 4) - 9, Math.abs(z - mz) - 4)
      const t = Math.max(0, Math.min(1, Math.max(1 - d / 7, 0.68 - vista / 8)))
      return t * t * (3 - 2 * t)
    },
    get progresso() {
      return fila.desativado ? undefined : fila.atual.progresso
    },
    get capa() {
      return !fila.desativado && fila.atual.progresso.usarNaCapa
    },
    pagina(row: Linha) {
      const p = fila.atual.progresso
      if (!p.descoberto || fila.desativado) return ''
      return (
        row('patio-voltar', 'Pátio do Sol', p.concluidos + ' de 9 • Voltar à entrada', 'sun') +
        (p.concluidos === 9
          ? row(
              'patio-premio',
              'Voltar ao mirante',
              p.insigniaRecolhida ? 'Escada e escorregador' : 'Seu prêmio está no mirante',
              'sun',
            )
          : '') +
        (p.insigniaRecolhida
          ? row(
              'patio-capa',
              'Insígnia do Sol',
              p.usarNaCapa ? 'Tirar da capa' : 'Usar na capa',
              'book-open',
            )
          : '')
      )
    },
  }
}
function* montar(
  c: Contexto,
  modelos: Awaited<ReturnType<typeof carregar>>,
  fila: FilaPatio,
  signal: AbortSignal,
) {
  const { scene, colisao, land, mov, user, container, dlg, b, place, toast } = c
  const estilo = document.createElement('style')
  estilo.textContent = regua.css + css
  const painel = document.createElement('section')
  painel.id = 'patio'
  painel.dataset.band = c.faixa
  const tamanho = () => {
    painel.dataset.szLargeControls = document.documentElement.dataset.szLargeControls ?? 'false'
  }
  tamanho()
  const observar = new MutationObserver(tamanho)
  observar.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-sz-large-controls'],
  })
  signal.addEventListener('abort', () => observar.disconnect(), { once: true })
  painel.hidden = true
  painel.setAttribute('aria-label', 'Pátio do Sol')
  const dial = container.querySelector('#dial')!
  dial.before(estilo, painel)
  const rec = recintos(c, colisao)
  yield 'patio-colisores'
  const vista = yield* desenharPatio(scene, rec, modelos, land, getComputedStyle(painel))
  c.prepararArte(vista.arte)
  yield 'patio-materiais'
  const viagem = descida({
    ...c,
    destinoLivre: () =>
      c.livreEm(pouso.x, pouso.z) && Math.abs(land(pouso.x, pouso.z) - topo + 3) < 0.2,
  })
  let oferecerCapa = false,
    adiar = false
  let falando = false
  const entrada = () => place(rec.entrada.x, rec.entrada.z + 3)
  let salvo = fila.atual
  let treino: Registro | undefined
  const concluida = () =>
    rec.salas.find((s) => s.r.nivel <= salvo.progresso.concluidos && casa(s.r, user) >= 0)
  function jogar(operacao: PedidoPatio['operacao']) {
    if (!treino) return fila.registrar(operacao)
    const proximo = aplicar(treino, { id: crypto.randomUUID(), revisao: treino.revisao, operacao })
    if (!proximo) return false
    treino = proximo.progresso.concluidos === treino.progresso.concluidos ? proximo : undefined
    return true
  }
  let acaoPendente = ''
  let inativo = false
  container.querySelector('#view')?.addEventListener(
    'webglcontextlost',
    () => {
      acaoPendente = ''
      viagem.interromper()
      if (atual?.controle.movendo) {
        atual = restaurar()
        pousar()
      }
    },
    { signal },
  )
  function restaurar() {
    salvo = fila.atual
    vista.dica.visible = false
    const p = (treino ?? salvo).progresso
    rec.restaurar(salvo.progresso, treino?.progresso)
    const sala = rec.salas[p.concluidos]
    if (!sala) return
    const { r, blocos, mover } = sala
    const jogo = partida(r, p.tentativa?.estado ?? inicio(r))
    const controle = manobra(
      r,
      jogo,
      colisao.world,
      colisao,
      mov,
      user,
      blocos,
      centro,
      toast,
      (apoio, sentido) => {
        jogar({ acao: 'empurrar', apoio, sentido })
        atual = restaurar()
      },
      mover,
    )
    return { r, jogo, controle }
  }
  let atual = restaurar()
  function pousar(reinicio = false) {
    if (!atual) return entrada()
    const { r, jogo } = atual
    if (!reinicio && seguro(user.x, user.z)) return
    const p = centro(r, reinicio ? r.inicio : jogo.estado.p)
    place(p.x, p.z, mov.yaw)
  }
  function seguro(x: number, z: number) {
    if (!atual) return false
    const e = { ...atual.jogo.estado, p: casa(atual.r, { x, z }) }
    return (
      !!grafo(atual.r).custo(e) &&
      colisao.solids.every(
        (v) =>
          !v.hit.isEnabled() ||
          Math.abs(v.x - x) > v.w / 2 + 0.36 ||
          Math.abs(v.z - z) > v.d / 2 + 0.36,
      )
    )
  }
  function dica() {
    if (!atual) return
    const { r, jogo } = atual,
      busca = grafo(r)
    let e = { ...jogo.estado, p: casa(r, user) }
    if (!busca.custo(e)) e = jogo.estado
    const caminho = []
    for (let i = 0; i < r.w * r.h; i++) {
      const d = busca.custo(e)?.dica
      if (!d) break
      const a = tentar(r, e, d)!
      if (a.peca) {
        const { x, z } = centro(r, e.p)
        vista.indicar(x, z, eixos[d], caminho)
        toast('Vá ao círculo e empurre na direção da seta.')
        break
      }
      e = a.estado
      caminho.push(centro(r, e.p))
    }
  }
  const dentro = () => atual && casa(atual.r, user) >= 0
  const noPedestal = () =>
    mov.onGround && Math.abs(user.y - topo) < 0.2 && Math.hypot(user.x - mx, user.z - mz) < 2.3
  const premio = () =>
    salvo.progresso.concluidos === 9 && !salvo.progresso.insigniaRecolhida && !adiar && noPedestal()
  function acao(id: string) {
    if (fila.desativado || !id.startsWith('patio-')) return false
    if (id === 'patio-salvar') {
      void fila.confirmar()
      return true
    }
    if (dlg.open) {
      if (!salvo.progresso.descoberto) return false
      if (id === 'patio-voltar') {
        dlg.close()
        entrada()
      } else if (id === 'patio-premio' && salvo.progresso.concluidos === 9) {
        dlg.close()
        adiar = false
        viagem.voltar()
      } else if (
        id === 'patio-capa' &&
        fila.registrar({ acao: 'capa', usar: !salvo.progresso.usarNaCapa })
      ) {
        dlg.close()
        salvo = fila.atual
        toast(
          salvo.progresso.usarNaCapa ? 'Sol na capa do diário!' : 'Insígnia guardada no diário.',
        )
      }
      return true
    }
    if (!painel.hidden && c.livre() && !acaoPendente) acaoPendente = id
    return true
  }
  function consumir(id: string) {
    if (id === 'patio-descer' && salvo.progresso.concluidos === 9 && viagem.perto()) {
      if (!viagem.iniciar()) toast('A trilha está ocupada. Use a escada.')
      return
    }
    if (id === 'patio-depois' && noPedestal()) {
      adiar = true
      oferecerCapa = false
      return
    }
    if (id === 'patio-usar' && oferecerCapa && noPedestal()) {
      if (fila.registrar({ acao: 'capa', usar: true })) {
        salvo = fila.atual
        oferecerCapa = false
        toast('Sol na capa do diário!')
      }
      return
    }
    if (id === 'patio-resgatar' && premio() && mov.onGround) {
      if (fila.registrar({ acao: 'resgatar' })) {
        salvo = fila.atual
        oferecerCapa = true
        toast('Insígnia do Sol guardada no diário!')
      }
      return
    }
    if (id === 'patio-repetir') {
      const sala = concluida()
      if (!sala || treino || atual?.controle.movendo) return
      treino = primeiro()
      treino.progresso = { ...treino.progresso, descoberto: true, concluidos: sala.r.nivel - 1 }
      atual = restaurar()
      pousar(true)
      return
    }
    if (!atual || !dentro()) return
    const { controle, r } = atual
    if (id === 'patio-desfazer' && controle.movendo) {
      atual = restaurar()
      pousar()
      return
    }
    if (controle.movendo) return
    if (id === 'patio-dica') dica()
    if (id === 'patio-ouvir' && 'speechSynthesis' in window) {
      const fala = new SpeechSynthesisUtterance(objetivo(r, atual.jogo.estado))
      fala.lang = 'pt-BR'
      speechSynthesis.cancel()
      falando = true
      fala.onend = () => {
        falando = false
      }
      speechSynthesis.speak(fala)
    }
    if (id === 'patio-empurrar' && !mov.salto && !mov.tapJump) {
      mov.goal = null
      controle.iniciar()
    }
    if (id === 'patio-desfazer' || id === 'patio-reiniciar') {
      const reinicio = id === 'patio-reiniciar'
      if (jogar({ acao: reinicio ? 'reiniciar' : 'desfazer' })) {
        atual = restaurar()
        pousar(reinicio)
      }
    }
  }
  let anterior = ''
  function mostrar() {
    if (!noPedestal()) {
      adiar = false
      oferecerCapa = false
    }
    if (viagem.ativa) {
      if (!painel.hidden) {
        painel.hidden = true
        vista.dica.visible = false
      }
      return
    }
    const descer = salvo.progresso.concluidos === 9 && viagem.perto()
    const recolher = !descer && premio()
    const capa = !descer && oferecerCapa && salvo.progresso.insigniaRecolhida
    const sala = dentro() ? atual : undefined
    const perto = Math.hypot(user.x - rec.entrada.x, user.z - rec.entrada.z) < 4
    const repetir = !sala && !atual?.controle.movendo ? concluida() : undefined
    const ocultar = !(sala || perto || recolher || repetir || descer || capa)
    if (painel.hidden !== ocultar) painel.hidden = ocultar
    if (painel.hidden) {
      vista.dica.visible = false
      return
    }
    const ocupado = !!sala?.controle.movendo
    const contato = !!sala?.controle.face()
    const chave = [
      repetir?.r.nivel,
      treino?.revisao,
      sala?.r.nivel,
      recolher,
      descer,
      capa,
      c.reduzir(),
      ocupado,
      contato,
      salvo.revisao,
      fila.situacao,
    ].join('/')
    if (chave === anterior) return
    anterior = chave
    const foco = painel.querySelector<HTMLElement>(':focus')?.dataset.id
    const botao = (id: string, t: string, ic: string, off = false, principal = false) =>
      b(
        'patio-' + id,
        '<span>' + t + '</span>',
        ic,
        'kz-botao kz-botao--' +
          (principal ? (recolher ? 'terminar' : 'seguir') + ' primary' : 'branco'),
        'aria-label="' + t + '" ' + (off ? 'disabled' : ''),
      )
    const r = sala?.r
    const titulo = descer
      ? 'Escorregador do Sol'
      : capa
        ? 'Insígnia guardada!'
        : recolher
          ? 'Você acendeu os nove raios!'
          : r
            ? r.nivel + '/9 · ' + r.nome
            : repetir
              ? 'Sala ' + repetir.r.nivel + ' concluída!'
              : 'Pátio do Sol'
    const texto = descer
      ? 'A trilha leva à entrada do Pátio.'
      : capa
        ? 'Quer o sol na capa do diário?'
        : sala
          ? objetivo(sala.r, sala.jogo.estado)
          : recolher
            ? 'Insígnia do Sol'
            : salvo.progresso.concluidos + ' de 9 salas concluídas'
    painel.innerHTML =
      '<strong aria-live="polite">' +
      titulo +
      '</strong><p>' +
      texto +
      '</p><nav>' +
      (descer
        ? botao(
            'descer',
            c.reduzir() ? 'Ir para a trilha' : 'Escorregar',
            'arrow-right',
            false,
            true,
          )
        : capa
          ? botao('usar', 'Usar na capa', 'book-open', false, true) +
            botao('depois', 'Agora não', 'x')
          : recolher
            ? botao('resgatar', 'Guardar no diário', 'sun', false, true) +
              botao('depois', 'Agora não', 'x')
            : r
              ? botao('empurrar', 'Empurrar', 'hand', !contato, true) +
                botao('dica', 'Dica', 'lightbulb', ocupado) +
                botao(
                  'desfazer',
                  'Desfazer',
                  'undo-2',
                  !ocupado && !(treino ?? salvo).historico.length,
                ) +
                botao('reiniciar', 'Recomeçar', 'rotate-ccw', ocupado) +
                ('speechSynthesis' in window ? botao('ouvir', 'Ouvir', 'volume-2', ocupado) : '')
              : repetir
                ? botao('repetir', 'Jogar de novo', 'rotate-ccw')
                : '') +
      (fila.falhou ? botao('salvar', 'Tentar salvar', 'rotate-cw') : '') +
      '</nav><small role="status">' +
      (treino ? 'Treino • saia da sala para voltar' : fila.situacao) +
      '</small>'
    if (foco)
      painel.querySelector<HTMLElement>('[data-id="' + foco + '"]')?.focus({ preventScroll: true })
  }
  signal.addEventListener(
    'abort',
    () => {
      if (falando && 'speechSynthesis' in window && speechSynthesis.speaking)
        speechSynthesis.cancel()
    },
    { once: true },
  )
  return {
    acao,
    viagem,
    naEstrutura: () => naEstrutura(user.x, user.z),
    retomar(pos: [number, number, number]): [number, number, number] {
      const [x, z, yaw] = pos
      if (naEstrutura(x, z)) return [mx, pe + 1, yaw]
      const sala = rec.salas.find((s) => casa(s.r, { x, z }) >= 0)
      if (!sala) return pos
      if (sala.r.nivel > salvo.progresso.concluidos + 1)
        return [rec.entrada.x, rec.entrada.z + 3, 0]
      if (atual?.r === sala.r) {
        if (!seguro(x, z)) {
          const p = centro(sala.r, atual.jogo.estado.p)
          return [p.x, p.z, yaw]
        }
      }
      return pos
    },
    desenhar(cam: T.Camera, dt: number) {
      rec.movendo = !!atual?.controle.movendo
      vista.atualizar(cam, user.x, user.y, user.z, dt)
    },
    passo(dt: number) {
      const id = acaoPendente
      acaoPendente = ''
      if (inativo) return
      if (fila.desativado) {
        viagem.cancelar()
        if (
          naEstrutura(user.x, user.z) ||
          rec.salas.some((s) => casa(s.r, user) >= 0) ||
          Math.hypot(user.x - rec.entrada.x, user.z - rec.entrada.z) < 2
        )
          entrada()
        inativo = true
        painel.hidden = true
        rec.fechar()
        vista.fechar()
        c.invalidar()
        toast('O Pátio está fechado por enquanto.')
        return
      }
      if (treino && !dentro()) {
        treino = undefined
        atual = restaurar()
      }
      if (salvo !== fila.atual) {
        treino = undefined
        atual = restaurar()
        viagem.interromper()
        if (naEstrutura(user.x, user.z) || rec.salas.some((s) => casa(s.r, user) >= 0)) entrada()
        toast('Atualizamos o Pátio com o progresso do outro aparelho.')
      }
      if (viagem.bloqueada) {
        if (!dlg.open) viagem.passo(dt)
        if (!painel.hidden) painel.hidden = true
        c.invalidar()
        return
      }
      if (
        !treino &&
        !atual?.controle.movendo &&
        (Math.abs(user.x + 86) > 26 || Math.abs(user.z + 160) > 28)
      ) {
        if (!painel.hidden) {
          painel.hidden = true
          vista.dica.visible = false
        }
        adiar = oferecerCapa = false
        return
      }
      if (!c.livre() || dlg.open) {
        painel.hidden = true
        return
      }
      if (
        !salvo.progresso.descoberto &&
        (Math.hypot(user.x - rec.entrada.x, user.z - rec.entrada.z) < 4 || dentro())
      ) {
        fila.registrar({ acao: 'descobrir' })
        salvo = fila.atual
        toast('Você descobriu o Pátio do Sol!')
      }
      if (id || atual?.controle.movendo) c.invalidar()
      if (id) consumir(id)
      atual?.controle.mover()
      mostrar()
    },
  }
}
