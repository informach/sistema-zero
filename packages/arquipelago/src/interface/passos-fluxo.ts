import { ILHAS, type Semente } from '@sistemazero/arquipelago-contracts'
import { useEffect, useRef, useState } from 'react'
import { lojaDaConstrucao, PAINEL_DE_CONSTRUIR } from '../estado/construcao'
import { useJogo } from '../estado/contexto'
import { useToque } from '../estado/preferencias'
import { guiaDoZappy, lojaDosPassos, PAINEL_DOS_PASSOS } from '../estado/primeiros-passos'
import { ilhasEmVolta } from '../mundo/medidas'
import { ID_DA_LANTERNA } from '../sistemas/borroes'
import { type ContextoDaDica, DICAS, type Fala } from '../sistemas/dicas'
import { ilhaMaisPerto, NECESSIDADE_BAIXA } from '../sistemas/hud'
import { quantidade } from '../sistemas/itens'
import { ANDAR_PARA_CONTAR, anelDoPasso, type Entrada, PASSOS } from '../sistemas/primeiros-passos'
import { diferencaDeAngulo } from '../sistemas/zappy'
import {
  cartaoDaDicaPodeAparecer,
  cartaoDoPassoPodeAparecer,
  lerJogo,
  lerMorada,
  pontoDoGuia,
  qualEntrada,
  sementeDaHorta,
  useLeitura,
} from './passos-leitura'
import { useVoz } from './voz'

/** De quanto em quanto tempo o tutorial confere o jogo (andar, porta, horta, menu). */
const CONFERIR_MS = 250
/** Depois de prender o primeiro Lumi, a fala de Lumi novo vem antes da dica. */
const ESPERA_DA_DICA_DO_LUMI_MS = 4000

const ANEL_DE_ILHAS = ilhasEmVolta().map((i) => ({ id: i.ilha.id, ...i.centro }))
const POSICAO_DA_VILA = ILHAS.find((i) => i.id === 'vila-doce')?.posicao ?? 3

/** O que a tela mostra agora (recalculado a cada conferência). */
interface Vista {
  passo: boolean
  dica: boolean
  entrada: Entrada
  semente: Semente | null
}

export function useFluxoDosPassos() {
  const { loja, plataforma, controle, rastro, interativos, ambiente } = useJogo()
  const passos = lojaDosPassos(loja, plataforma)
  const voz = useVoz()
  const toque = useToque()
  const ler = useLeitura()
  const toqueAgora = useRef(toque)
  toqueAgora.current = toque
  const falaDoCurso = useRef(voz.passos.curso)
  falaDoCurso.current = voz.passos.curso
  const [vista, setVista] = useState<Vista>({
    passo: false,
    dica: false,
    entrada: toque ? 'toque' : 'teclado',
    semente: null,
  })
  const contextoDaDica = useRef<{ id: string; ctx: ContextoDaDica } | null>(null)

  useEffect(() => {
    const guia = guiaDoZappy(loja)
    const construcao = lojaDaConstrucao(loja)
    const antes = {
      noite: null as boolean | null,
      lanterna: quantidade(loja.getState().salvamento.inventario, ID_DA_LANTERNA),
      lumis: Object.values(loja.getState().salvamento.lumis).reduce((a, n) => a + (n ?? 0), 0),
      modo: loja.getState().modo,
      dicaDoLumiEm: null as number | null,
      abriuOFim: false,
    }
    const conferir = () => {
      const s = loja.getState()
      const agora = Date.now()
      const morada = lerMorada(loja, plataforma)
      const construindo =
        morada.construindo ||
        (s.painelAberto === PAINEL_DE_CONSTRUIR && construcao.getState().onde === 'casa')
      let p = passos.getState()
      const andandoAntes = p.situacao === 'andando'
      // A base do passo: andar, olhar e pular contam a partir de onde a fala apareceu.
      if (p.situacao === 'andando' && !p.base && rastro.posePronta)
        p.definirBase({
          x: rastro.x,
          z: rastro.z,
          giro: rastro.giro,
          pulos: controle.pulos,
          girou: 0,
        })
      else if (p.base)
        p.base.girou = Math.max(p.base.girou, Math.abs(diferencaDeAngulo(p.base.giro, rastro.giro)))
      p = passos.getState()
      const l = lerJogo(s, p, rastro, controle, construindo, agora, morada.geladeira)
      p.relogio(l, agora)
      p = passos.getState()
      // Escolheu "Depois": a obra da geladeira volta quando o Construir da casa abrir.
      if (
        p.situacao !== 'andando' &&
        p.obraPendente &&
        construindo &&
        !l.geladeiraPosta &&
        !s.visita
      )
        p.retomarObra(l)
      p = passos.getState()
      const passo = PASSOS[p.indice]
      const naTela =
        p.situacao === 'andando' && passo !== undefined && cartaoDoPassoPodeAparecer(s, passo, l)

      // O fim: o cartão "O que você já sabe" por cima do jogo parado; o Esc fecha tudo.
      if (p.situacao !== 'andando' || passo?.id !== 'fim') antes.abriuOFim = false
      if (naTela && passo?.id === 'fim') {
        if (s.painelAberto === null && !antes.abriuOFim) {
          antes.abriuOFim = true
          s.abrirPainel(PAINEL_DOS_PASSOS)
        } else if (antes.abriuOFim && s.painelAberto !== PAINEL_DOS_PASSOS) {
          antes.abriuOFim = false
          p.fechar(l)
        }
      }

      // As dicas de primeira vez: o que a criança encontrou agora.
      if (!s.visita && !s.acesso.somenteLeitura) {
        const alvo = s.alvo?.id ?? ''
        if (alvo.startsWith('quadro-')) p.pedirDica('quadro')
        if (alvo.startsWith('barco-')) p.pedirDica('barco')
        if (alvo.startsWith('borrao-')) p.pedirDica('borrao')
        if (s.painelAberto?.startsWith('quadro:')) p.pedirDica('quadro-painel')
        const lanterna = quantidade(s.salvamento.inventario, ID_DA_LANTERNA)
        if (antes.lanterna === 0 && lanterna > 0) p.pedirDica('lanterna')
        antes.lanterna = lanterna
        const lumis = Object.values(s.salvamento.lumis).reduce((a, n) => a + (n ?? 0), 0)
        if (antes.lumis === 0 && lumis > 0) antes.dicaDoLumiEm = agora + ESPERA_DA_DICA_DO_LUMI_MS
        antes.lumis = lumis
        if (antes.dicaDoLumiEm !== null && agora >= antes.dicaDoLumiEm) {
          antes.dicaDoLumiEm = null
          p.pedirDica('lumi')
        }
        const ilha = ilhaMaisPerto(rastro, ANEL_DE_ILHAS)
        if (antes.modo === 'barco' && s.modo !== 'barco' && ilha !== 'sua-ilha')
          p.pedirDica('barco-chegada')
        antes.modo = s.modo
        // A primeira noite: se ela chega no meio dos primeiros passos, a dica espera a próxima.
        if (ambiente.noite && antes.noite !== true && !andandoAntes) p.pedirDica('noite')
        antes.noite = ambiente.noite
      }

      p = passos.getState()
      const atual = p.fila[0]
      const dica =
        atual !== undefined &&
        !naTela &&
        (atual.rever || p.situacao !== 'andando') &&
        cartaoDaDicaPodeAparecer(s, DICAS[atual.id])
      const entrada = qualEntrada(toqueAgora.current, controle)
      if (dica && atual && contextoDaDica.current?.id !== atual.id) {
        contextoDaDica.current = {
          id: atual.id,
          ctx: {
            entrada,
            barcoDeCasa: ilhaMaisPerto(rastro, ANEL_DE_ILHAS) === 'sua-ilha',
            vilaAberta: s.jornada >= POSICAO_DA_VILA,
            temLanterna: quantidade(s.salvamento.inventario, ID_DA_LANTERNA) > 0,
            energiaBaixa: s.salvamento.necessidades.energia < NECESSIDADE_BAIXA,
            temCama: interativos.get('cama')?.rotulo() != null,
            falaDoCurso: falaDoCurso.current,
          },
        }
      }

      // O Zappy, o facho e o anel mostram o lugar só com a fala na tela.
      guia.alvo = naTela && passo?.guia ? pontoDoGuia(passo.guia, s, interativos, agora) : null
      guia.circulo =
        naTela && passo?.id === 'andar' && p.base
          ? { x: p.base.x, z: p.base.z, raio: ANDAR_PARA_CONTAR }
          : null
      const falaDaDica: Fala | undefined =
        dica && atual && contextoDaDica.current
          ? DICAS[atual.id].falas(contextoDaDica.current.ctx)[p.falaDaDica]
          : undefined
      // A fala do mapa mora no menu aberto: o anel vai para o mapa dele.
      const noMenu = p.situacao === 'andando' && passo?.noMenu === true && s.menuAberto
      const anel =
        (naTela || noMenu) && passo && p.aberta && p.fase !== 'isso'
          ? anelDoPasso(passo, entrada)
          : (falaDaDica?.anel ?? null)
      p.definirTela({ anel, dica: dica && !naTela, cartao: (naTela && p.aberta) || dica })
      const semente = sementeDaHorta(s)
      setVista((v) =>
        v.passo === naTela && v.dica === dica && v.entrada === entrada && v.semente === semente
          ? v
          : { passo: naTela, dica, entrada, semente },
      )
    }
    conferir()
    const t = setInterval(conferir, CONFERIR_MS)
    return () => {
      clearInterval(t)
      guia.alvo = null
      guia.circulo = null
      passos.getState().definirTela({ anel: null, dica: false, cartao: false })
    }
  }, [loja, plataforma, passos, rastro, controle, interativos, ambiente])

  // Enter fecha a fala (sem roubar o Enter de um botão ou campo com foco).
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      const alvo = e.target as HTMLElement | null
      if (alvo?.closest?.('button, a, input, textarea, select, [contenteditable=true]')) return
      const p = passos.getState()
      if (!p.tela.cartao || loja.getState().menuAberto) return
      e.preventDefault()
      fecharAgora()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  function fecharAgora() {
    const p = passos.getState()
    if (p.tela.dica) {
      const ctx = contextoDaDica.current?.ctx
      const head = p.fila[0]
      p.proximaFalaDaDica(head && ctx ? DICAS[head.id].falas(ctx).length : 1)
      return
    }
    p.fechar(ler())
  }

  return { loja, plataforma, passos, voz, ler, vista, contextoDaDica, fecharAgora }
}
