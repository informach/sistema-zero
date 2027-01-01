'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { CircleCheck, Gauge, Music, Target, VolumeX } from 'lucide-react'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Cartao } from '../cartao'
import { Desenho } from '../icone'
import type { LugarDoPalco } from '../jogo/fundos'
import { Palco } from '../jogo/tela'
import { BotaoDeDesenho } from '../quadrado'
import { desde } from '../regua'
import type { Icone } from '../tipos'
import { MaoDoPc } from './arte-teclado'
import {
  aSeguir,
  type Fala,
  juntas,
  nomeDoDedo,
  pedidoDaRodada,
  teclasParaTreinar,
  trocou,
} from './fala-da-digitacao'
import { precisao, type Resultado, ritmo } from './historico-digitacao'
import { TecladoDoPc } from './teclado'
import { alvoDe, fileirasDa, maoDoShift, marks, teclaSobria, virtualKey } from './teclas'

/** Até o Inventor há um lugar atrás. Do Arquiteto em diante, só a folha e o teclado. */
const LUGAR: Partial<Record<AgeBand, LugarDoPalco>> = {
  faisca: 'atelie',
  explorador: 'praca',
  construtor: 'horta',
  inventor: 'lab',
}
/** Parou mais do que isso? O relógio do ritmo não anda: ler a frase não é digitar devagar. */
const PAUSA_MS = 3000
/** Tempo de leitura antes de mostrar a pista automática. */
const ESPERA_DA_LUZ_MS = 4000

/* ── Quem ouve o teclado de verdade ── */
/** As rodadas à vista. Uma aula pode ter dois treinos: só um ouve cada tecla. */
const rodadas = new Set<HTMLElement>()
let ultimaUsada: HTMLElement | null = null
const CASA = '.kz-missao-na-aula, .kz-programa, .kz-jogo'
const casaDe = (el: HTMLElement) => el.closest<HTMLElement>(CASA) ?? el
const ESCREVE =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="application"], [role="menu"], [role="listbox"], canvas, .blocklyDiv'

function quantoAparece(el: HTMLElement): number {
  // Na janela pequena, a instrução pode ocupar todo o espaço antes da primeira tecla.
  const r = (el.closest('.kz-programa__dentro') ?? el).getBoundingClientRect()
  return (
    Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0)) *
    Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0))
  )
}
/** O treino em que a pessoa está; sem nenhum em foco, o último usado ou o que mais aparece. */
function quemOuve(alvo: Element | null): HTMLElement | null {
  const vivas = [...rodadas].filter(
    (el) => !el.closest('[inert], [hidden], [aria-hidden="true"]') && quantoAparece(el) > 0,
  )
  const daCasa = alvo && vivas.find((el) => casaDe(el).contains(alvo))
  if (daCasa) return daCasa
  if (vivas.length < 2) return vivas[0] ?? null
  if (ultimaUsada && vivas.includes(ultimaUsada)) return ultimaUsada
  return vivas.reduce((a, b) => (quantoAparece(b) > quantoAparece(a) ? b : a))
}

// Só a área interna da janela rola. O balão pode mudar de altura depois da resposta.
function enquadrarTreino(el: HTMLElement, mostrar: boolean) {
  const area = el.closest<HTMLElement>('.kz-programa__dentro')
  const folha = el.querySelector<HTMLElement>('.kz-dig-folha, .kz-dig-modelo')
  if (!area || !folha) return
  const pe = area.querySelector('.kz-pe-no-programa')
  const caixa = area.getBoundingClientRect()
  if (!caixa.height) return
  const alto = caixa.top + 6
  const limite = Math.min(caixa.bottom, pe?.getBoundingClientRect().top ?? caixa.bottom)
  const base = limite - 10
  // Precisa sobrar ao menos uma tecla inteira, com relevo e espaço para o toque.
  const alturaTecla =
    el.querySelector<HTMLElement>('button[data-tecla]:not([data-extra])')?.offsetHeight ?? 0
  const fixa =
    folha.offsetHeight + alturaTecla + 24 <= base - alto && folha.classList.contains('kz-dig-folha')
  folha.toggleAttribute('data-fixa', fixa)
  const foco = el.querySelector('.kz-dig-tecla:focus-visible')
  if (!mostrar && !foco) return
  const guia = folha.getBoundingClientRect()
  const tecla = (
    foco ?? el.querySelector('.kz-dig-tecla[data-da-vez]:not([data-tecla="Shift"])')
  )?.getBoundingClientRect()
  const rodada = el.getBoundingClientRect()
  const fim = rodada.height <= base - alto ? rodada.bottom : (tecla?.bottom ?? guia.bottom)
  if (fixa && tecla && tecla.top < guia.bottom + 8) area.scrollTop += tecla.top - guia.bottom - 10
  else if (guia.top < caixa.top || (!fixa && fim - guia.top > base - alto)) {
    // Se só as margens não couberem, encolha a de cima antes de cortar a tecla.
    // O balão pode medir frações de pixel e o navegador arredonda a rolagem.
    const topo = Math.max(caixa.top + 1, Math.min(alto, limite - (fim - guia.top) - 1))
    area.scrollTop = Math.ceil(area.scrollTop + guia.top - topo)
  } else if (fim > base) area.scrollTop += fim - base
}

/* ── Os sons das teclas: uma escolha só para a página inteira ── */
let comSom = true

const vazia = () => ({
  pos: 0,
  hits: 0,
  errors: 0,
  elapsed: 0,
  counts: {} as Resultado['counts'],
  /** O que saiu errado agora, até o próximo toque. */
  troca: '',
  acento: '',
  shift: false,
  caps: false,
})

/**
 * Uma rodada de digitação: a frase, a linha do dedo e o teclado. É a mesma na aula, na biblioteca e no
 * Meu Computador. Ela confere sozinha: na última letra certa chama `onFim`, e tudo continua na tela.
 * Quem hospeda dá o balão, a Dica, o Recomeçar (outra `key`) e o que vem depois.
 */
export function RodadaDeDigitacao({
  faixa,
  nivel,
  frase,
  pista,
  pedido: outroPedido,
  ativo,
  demonstracao = false,
  feita = false,
  ajuda = false,
  noPrograma = false,
  mostrarRitmo = true,
  som,
  onPedido,
  onResposta,
  onTentativa,
  onFim,
}: {
  faixa: AgeBand
  /** 1 básico, 2 intermediário, 3 avançado, 4 desafio final. */
  nivel: number
  frase: string
  /** A linha curta embaixo do pedido: "Volte a F e J". */
  pista?: string
  /** No Meu Computador o pedido não cita a frase. */
  pedido?: Fala
  /** Desligada enquanto outra janela está na frente. */
  ativo: boolean
  /** A mãozinha joga na prévia sem capturar o teclado, mudar o foco ou registrar o treino. */
  demonstracao?: boolean
  /** Já terminou antes: a aula reaberta mostra a frase completa. */
  feita?: boolean
  /** A Dica revela a tecla e o dedo em qualquer nível. */
  ajuda?: boolean
  /** Dentro da janela do Meu Computador: tudo um pouco menor e sem cenário. */
  noPrograma?: boolean
  mostrarRitmo?: boolean
  som: (frequencia: number) => void
  onPedido: (fala: Fala) => void
  /** A tecla trocada; `null` no toque seguinte. */
  onResposta: (fala: Fala | null) => void
  /** A prática pessoal observa a posição esperada, sem receber o texto que a pessoa digitou. */
  onTentativa?: (tentativa: {
    posicao: number
    esperada: string
    acertou: boolean
    entrada: 'teclado' | 'tela'
  }) => void
  onFim: (resultado: Resultado) => void
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const [r, desenhar] = useState(vazia)
  const agora = useRef(r)
  const mudar = (novo: Partial<ReturnType<typeof vazia>>) => {
    agora.current = { ...agora.current, ...novo }
    desenhar(agora.current)
  }
  const ultimoToque = useRef(0)
  /** O acento errado que o teclado de verdade ainda vai juntar à próxima letra. */
  const sobraDoAcento = useRef(false)
  const pelasTeclas = useRef(false)
  const [tocada, tocar] = useState('')
  const [sons, ligarSons] = useState(!demonstracao && comSom)
  const [pausa, marcarPausa] = useState<string | null>(null)

  const inicio = faixa === 'faisca'
  const pequeno = inicio || faixa === 'explorador'
  const duasMaos = faixa === 'explorador'
  const comNumeros = desde(faixa, 'construtor')
  const fim = feita || r.pos >= frase.length
  const esperada = frase[r.pos] ?? ''
  const alvo = fim ? null : alvoDe(esperada, r.acento, r.caps)
  // Uma pista só vale para a tecla atual. O acento e a letra são dois toques diferentes.
  const passo = `${r.pos}:${r.acento}`
  const esperar = nivel === 2 || (faixa === 'visionario' && nivel === 1)
  const acesa =
    !fim &&
    ((nivel === 1 && !esperar) ||
      ajuda ||
      (esperar && pausa === passo) ||
      (nivel !== 4 && r.troca !== ''))
  const pistaAtiva = acesa ? alvo : null
  const digitou = r.hits + r.errors > 0
  const naJanela = noPrograma && ativo && !fim
  const mostrar = digitou || ajuda || !!r.acento || pausa === passo
  useLayoutEffect(() => {
    const el = raiz.current
    if (!naJanela || !el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => enquadrarTreino(el, mostrar))
    const area = el.closest('.kz-programa__dentro')
    for (const item of [
      area,
      el.previousElementSibling,
      el,
      area?.querySelector('.kz-pe-no-programa'),
    ])
      if (item) observer.observe(item)
    return () => observer.disconnect()
  }, [naJanela, mostrar])
  useLayoutEffect(() => {
    if (naJanela && raiz.current) enquadrarTreino(raiz.current, mostrar)
  })
  // Sobre a frase inteira: um engano na primeira letra não vira 0%.
  const palavras = ritmo(r.pos, r.elapsed)

  const pedido =
    (!fim && aSeguir(faixa, frase, r.pos)) || outroPedido || pedidoDaRodada(faixa, frase, pista)
  const [titulo, apoio] = pedido
  const contar = useRef({ onPedido, onResposta, onTentativa, onFim, som })
  useLayoutEffect(() => {
    contar.current = { onPedido, onResposta, onTentativa, onFim, som }
  })
  useLayoutEffect(() => {
    contar.current.onPedido([titulo, apoio])
  }, [titulo, apoio])

  useEffect(() => {
    marcarPausa(null)
    const el = raiz.current
    if (!esperar || fim || !ativo || !el) return
    // A leitura do restante da aula não conta como espera por uma pista.
    let visivel = quantoAparece(el) > 0
    let relogio: ReturnType<typeof setTimeout> | undefined
    const contarEspera = () => {
      clearTimeout(relogio)
      marcarPausa(null)
      if (visivel && !document.hidden)
        relogio = setTimeout(() => marcarPausa(passo), ESPERA_DA_LUZ_MS)
    }
    const observador =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entrada]) => {
            if (!entrada || entrada.isIntersecting === visivel) return
            visivel = entrada.isIntersecting
            contarEspera()
          })
    observador?.observe(el)
    document.addEventListener('visibilitychange', contarEspera)
    contarEspera()
    return () => {
      clearTimeout(relogio)
      document.removeEventListener('visibilitychange', contarEspera)
      observador?.disconnect()
    }
  }, [esperar, fim, ativo, passo])
  useEffect(() => {
    if (!tocada) return
    const relogio = setTimeout(() => tocar(''), 140)
    return () => clearTimeout(relogio)
  }, [tocada])

  /** Uma tecla que escreve: a da tela ou a do teclado de verdade. */
  function escrever(escrito: string, tecla: string, entrada: 'teclado' | 'tela') {
    const s = agora.current
    const certa = frase[s.pos]
    if (certa === undefined) return
    let c = escrito
    if (!demonstracao && raiz.current) ultimaUsada = raiz.current
    contar.current.onResposta(null)
    const passou = ultimoToque.current ? performance.now() - ultimoToque.current : 0
    ultimoToque.current = performance.now()
    const elapsed = s.elapsed + Math.min(Math.max(0, passou), PAUSA_MS)
    tocar(tecla)
    if (marks[c]) {
      if (inicio) return
      const { tecla: k, shift } = alvoDe(certa, '', s.caps)
      if (c === s.acento || c === virtualKey(k, shift, false)) {
        sobraDoAcento.current = false
        if (sons) contar.current.som(550)
        return mudar({ acento: c, troca: '', elapsed })
      }
      sobraDoAcento.current = true
    } else {
      // O sistema junta o acento errado à letra seguinte: a criança já soube da troca, e a letra vale.
      if (sobraDoAcento.current) c = c.normalize('NFD')[0] ?? c
      sobraDoAcento.current = false
      if (s.acento && !c.normalize('NFD')[1]) c = (c + marks[s.acento]).normalize('NFC')
    }
    const ok = (pequeno ? c.toLowerCase() : c) === certa
    contar.current.onTentativa?.({ posicao: s.pos, esperada: certa, acertou: ok, entrada })
    const [certas, trocas] = s.counts[certa] ?? [0, 0]
    const novo = {
      elapsed,
      hits: s.hits + Number(ok),
      errors: s.errors + Number(!ok),
      pos: s.pos + Number(ok),
      counts: {
        ...s.counts,
        [certa]: [certas + Number(ok), trocas + Number(!ok)] as [number, number],
      },
      troca: ok ? '' : c,
      // Errou a letra depois do acento: o acento continua esperando por ela.
      acento: ok ? '' : s.acento,
    }
    mudar(novo)
    const acabou = novo.pos === frase.length
    if (sons) contar.current.som(ok ? (acabou ? 880 : 550) : 185)
    if (!ok)
      contar.current.onResposta(
        nivel === 4
          ? ['Tente de novo. Se precisar, toque em Dica.']
          : trocou(faixa, {
              tocou: s.acento ? (escrito.normalize('NFD')[0] ?? escrito) : c,
              esperada: s.acento ? (certa.normalize('NFD')[0] ?? certa) : certa,
              caps: s.caps,
            }),
      )
    if (acabou && !demonstracao) {
      // A resposta pode vir só depois do salvamento. Até lá o foco fica nesta rodada.
      raiz.current?.focus({ preventScroll: true })
      contar.current.onFim({
        hits: novo.hits,
        errors: novo.errors,
        elapsed: novo.elapsed,
        chars: frase.length,
        counts: novo.counts,
      })
    }
  }
  function daTela(k: string) {
    if (fim || !ativo) return
    const { shift, caps } = agora.current
    if (k === 'Shift') return mudar({ shift: !shift })
    mudar({ shift: false })
    escrever(virtualKey(k, shift, caps), k, 'tela')
  }

  /** O teclado de verdade vale em qualquer lugar da página que não seja um campo de escrever. */
  function deVerdade(e: KeyboardEvent) {
    const lugar = e.target instanceof Element ? e.target : null
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.ctrlKey ||
      e.metaKey ||
      (e.altKey && !e.getModifierState('AltGraph')) ||
      lugar?.closest(ESCREVE)
    )
      return
    const janela = document.querySelector('dialog[open], [aria-modal="true"]')
    if (!raiz.current || (janela && !janela.contains(raiz.current))) return
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) {
      pelasTeclas.current = true
      return
    }
    if (quemOuve(lugar) !== raiz.current) return
    const espacoDoBotao =
      e.key === ' ' && pelasTeclas.current && lugar?.closest('button, a, summary')
    if (espacoDoBotao) return
    if (e.key === 'Shift') {
      if (!pequeno) mudar({ shift: true })
      return
    }
    if (e.key === 'CapsLock') {
      if (!pequeno) mudar({ caps: e.getModifierState('CapsLock') })
      return
    }
    if (e.key === 'Backspace') {
      // O que saiu errado não entrou na frase: não há o que apagar.
      e.preventDefault()
      return
    }
    const morta = e.key === 'Dead'
    if (!morta && e.key.length !== 1) return
    e.preventDefault()
    if (e.repeat) return
    // Numa tela baixa, o teclado sobe para ficar inteiro à vista. Já à vista, nada se mexe.
    if (!noPrograma)
      raiz.current.querySelector('.kz-dig-teclado')?.scrollIntoView?.({ block: 'nearest' })
    if (!pequeno) mudar({ caps: e.getModifierState('CapsLock') })
    if (lugar?.closest('button')) raiz.current.focus({ preventScroll: true })
    if (!morta) {
      const tecla = alvoDe(e.key).tecla
      return escrever(e.key, tecla, 'teclado')
    }
    const doTeclado: Record<string, string> = {
      Quote: e.shiftKey ? '^' : '~',
      BracketLeft: e.shiftKey ? '`' : '´',
    }
    const { tecla, shift } = alvoDe(frase[agora.current.pos] ?? '')
    const acento = doTeclado[e.code] ?? virtualKey(tecla, shift, false)
    escrever(marks[acento] ? acento : '´', marks[acento] ? tecla : '´', 'teclado')
  }
  const ouvirTecla = useRef(deVerdade)
  useLayoutEffect(() => {
    ouvirTecla.current = deVerdade
  })
  // biome-ignore lint/correctness/useExhaustiveDependencies: o ouvinte entra uma vez e lê das refs
  useEffect(() => {
    const el = raiz.current
    if (demonstracao || !ativo || fim || !el) return
    rodadas.add(el)
    const desce = (e: KeyboardEvent) => ouvirTecla.current(e)
    const sobe = (e: KeyboardEvent) => {
      if (e.key === 'Shift' && agora.current.shift) mudar({ shift: false })
    }
    const peloDedo = (e: PointerEvent) => {
      pelasTeclas.current = false
      if (e.target instanceof Node && casaDe(el).contains(e.target)) ultimaUsada = el
    }
    // Trocar de aba com o Shift apertado: a tecla sobe longe daqui.
    const saiu = () => {
      if (agora.current.shift) mudar({ shift: false })
    }
    window.addEventListener('keydown', desce)
    window.addEventListener('keyup', sobe)
    window.addEventListener('pointerdown', peloDedo, true)
    window.addEventListener('blur', saiu)
    return () => {
      ultimoToque.current = 0
      rodadas.delete(el)
      if (ultimaUsada === el) ultimaUsada = null
      window.removeEventListener('keydown', desce)
      window.removeEventListener('keyup', sobe)
      window.removeEventListener('pointerdown', peloDedo, true)
      window.removeEventListener('blur', saiu)
    }
  }, [ativo, fim, demonstracao])

  const botaoDosSons = !demonstracao && (
    <BotaoDeDesenho
      menor
      icone={sons ? Music : VolumeX}
      rotulo={sons ? 'Desligar os sons' : 'Ligar os sons'}
      className="kz-dig-sons"
      onClick={() => {
        comSom = !sons
        ligarSons(comSom)
      }}
    />
  )
  const teclado = (
    <TecladoDoPc
      duasMaos={duasMaos}
      fileiras={fileirasDa(faixa, frase)}
      alvo={alvo}
      acesa={acesa}
      errada={r.troca ? alvoDe(r.troca).tecla : null}
      tocada={tocada}
      shift={r.shift}
      caps={r.caps}
      acento={r.acento}
      parado={fim}
      onTecla={daTela}
    />
  )
  const modelo = (
    <div className={inicio ? 'kz-dig-modelo' : 'kz-dig-folha__alto'}>
      <MaoDoPc soAtivo={inicio} duasMaos={duasMaos} active={dedoAceso(pistaAtiva, 'esquerda')} />
      <Frase faixa={faixa} frase={frase} pos={fim ? frase.length : r.pos} />
      <MaoDoPc
        right
        soAtivo={inicio}
        duasMaos={duasMaos}
        active={dedoAceso(pistaAtiva, 'direita')}
      />
    </div>
  )
  const miolo = inicio ? (
    <div className="kz-dig-inicio">
      {modelo}
      <span className="kz-so-leitor" aria-live="polite">
        {pistaAtiva ? `${pistaAtiva.tecla.toUpperCase()} · ${nomeDoDedo(pistaAtiva.dedo)}` : ''}
      </span>
      {teclado}
      {botaoDosSons}
    </div>
  ) : (
    <>
      <Cartao solto className="kz-dig-folha">
        {modelo}
        <div className="kz-dig-guia">
          <div className="kz-dig-guia__lado">
            {comNumeros && (!feita || (digitou && palavras !== null)) ? (
              <Numero
                icone={Target}
                nome="Precisão"
              >{`${precisao(frase.length, r.errors)}%`}</Numero>
            ) : null}
          </div>
          <div className="kz-dig-guia__meio">
            {!alvo ? (
              <NoFim faixa={faixa} resultado={digitou ? r : null} />
            ) : acesa ? (
              <DedoDaVez alvo={alvo} />
            ) : (
              <span className="kz-dig-espera">
                {esperar ? 'A tecla acende se você demorar' : 'Use Dica se precisar'}
              </span>
            )}
          </div>
          <div className="kz-dig-guia__lado">
            {mostrarRitmo && comNumeros && (digitou || !feita) ? (
              <Numero icone={Gauge} nome="Ritmo">{`${palavras ?? 0} palavras/min`}</Numero>
            ) : null}
            {botaoDosSons}
          </div>
        </div>
      </Cartao>
      {teclado}
    </>
  )
  const lugar = noPrograma ? undefined : LUGAR[faixa]
  return (
    <div
      ref={raiz}
      onFocus={
        naJanela
          ? (e) => {
              if (e.target.matches('.kz-dig-tecla:focus-visible'))
                enquadrarTreino(e.currentTarget, true)
            }
          : undefined
      }
      className="kz-dig"
      tabIndex={-1}
      data-faixa={faixa}
      data-sobria={teclaSobria(faixa) || undefined}
      data-no-programa={noPrograma || undefined}
      data-comprida={frase.length > 13 ? 'muito' : frase.length > 9 ? 'sim' : undefined}
      data-fim={fim || undefined}
    >
      {lugar ? (
        <Palco lugar={lugar} noChao={inicio} className="kz-dig-palco">
          {miolo}
        </Palco>
      ) : (
        <div className="kz-dig-mesa">{miolo}</div>
      )}
    </div>
  )
}

/** Com Shift, o mindinho da outra mão também participa. */
function dedoAceso(alvo: ReturnType<typeof alvoDe> | null, mao: 'esquerda' | 'direita') {
  if (!alvo) return -1
  const daMao = (dedo: number) => (mao === 'esquerda' ? dedo < 5 : dedo >= 5)
  if (daMao(alvo.dedo)) return alvo.dedo
  return alvo.shift && daMao(maoDoShift(alvo.dedo)) ? maoDoShift(alvo.dedo) : -1
}

/** Verde o que já foi, amarela a letra de agora. */
function Frase({ faixa, frase, pos }: { faixa: AgeBand; frase: string; pos: number }) {
  const texto = useRef<HTMLDivElement>(null)
  // No treino Livre o texto pode ocupar várias linhas. Só a folha rola.
  useLayoutEffect(() => {
    const el = texto.current
    if (!el || el.scrollHeight <= el.clientHeight) return
    const letra = el.querySelectorAll('.kz-dig-letra')[pos]
    if (!letra) {
      el.scrollTop = el.scrollHeight
      return
    }
    const altura = el.getBoundingClientRect()
    const vez = letra.getBoundingClientRect()
    if (vez.top < altura.top || vez.bottom > altura.bottom) el.scrollTop += vez.top - altura.top
  }, [pos])
  let n = 0
  return (
    <div ref={texto} className="kz-dig-frase" role="img" aria-label={frase}>
      {frase.split(/(?<= )/).map((palavra, p) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a frase não muda de ordem
        <span className="kz-dig-palavra" key={p}>
          {[...palavra].map((c) => {
            const i = n++
            const estado = i < pos ? 'feita' : i === pos ? 'agora' : undefined
            return (
              <span
                key={i}
                className="kz-dig-letra"
                data-estado={estado}
                data-espaco={c === ' ' || undefined}
                data-fina={/[il.,:;!()1'|]/.test(c) || undefined}
              >
                {c === ' ' ? null : faixa === 'faisca' ? c.toUpperCase() : c}
                {faixa === 'faisca' && estado === 'feita' ? (
                  <i className="kz-dig-letra__certa">
                    <Desenho icone={CircleCheck} traco={3} />
                  </i>
                ) : null}
              </span>
            )
          })}
        </span>
      ))}
    </div>
  )
}

const TeclaNaLinha = ({ children }: { children: ReactNode }) => (
  <kbd className="kz-dig-kbd">{children}</kbd>
)
/** "L Anelar direito" ou "Shift com 5 Indicador esquerdo". */
function DedoDaVez({ alvo }: { alvo: ReturnType<typeof alvoDe> }) {
  const [dedo = '', lado = ''] = nomeDoDedo(alvo.dedo).split(' ')
  const nome =
    ({ ' ': 'Espaço', '´': 'Acento ´', '~': 'Til ~' } as Record<string, string>)[alvo.tecla] ??
    alvo.tecla.toUpperCase()
  return (
    <span className="kz-dig-dedo" data-com-shift={alvo.shift || undefined}>
      {alvo.shift ? (
        <>
          <TeclaNaLinha>Shift</TeclaNaLinha>
          <span>com</span>
        </>
      ) : null}
      <TeclaNaLinha>{nome}</TeclaNaLinha>
      <span className="kz-dig-dedo__nome">
        {dedo}
        {lado ? (
          <>
            {' '}
            <span className="kz-dig-inteiro">{lado}</span>
            <abbr className="kz-dig-curto" title={lado}>
              {lado === 'esquerdo' ? 'esq.' : 'dir.'}
            </abbr>
          </>
        ) : null}
      </span>
    </span>
  )
}
const Numero = ({ icone, nome, children }: { icone: Icone; nome: string; children: string }) => (
  <span className="kz-dig-numero" data-nome={nome}>
    <Desenho icone={icone} />
    <span>{nome}</span>
    <b>{children}</b>
  </span>
)
function NoFim({
  faixa,
  resultado,
}: {
  faixa: AgeBand
  resultado: Pick<Resultado, 'counts'> | null
}) {
  const treinar =
    resultado && desde(faixa, 'construtor') ? teclasParaTreinar([resultado.counts]) : []
  return (
    <span className="kz-dig-fim" data-treinar={treinar.length > 0 || undefined}>
      <Desenho icone={CircleCheck} />
      <span>
        {treinar.length
          ? `Para treinar mais: ${juntas(treinar)}`
          : resultado && desde(faixa, 'construtor')
            ? 'Nenhuma tecla trocada'
            : 'Todas as letras no lugar'}
      </span>
    </span>
  )
}
