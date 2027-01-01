'use client'

import {
  CasaMoradaGuardadaSchema,
  type ClubeDoJogo,
  type DesafioAberto,
  EnvioAoClubeSchema,
  type MoldeDaRotina,
  MoldeDeDesafioSchema,
  MoldeDoJogoDoMuralSchema,
  type MoldeDoVestuario,
  MoldeDoVestuarioSchema,
  type MontagemDoArquipelago,
  negociarVersao,
  PERCURSOS,
  type PedidoDeFerramenta,
  type Plataforma,
  POSICOES_DA_JORNADA,
  type PublicoJogo,
  QuartoSchema,
  type ResultadoDaFerramentaRotina,
  type ResultadoDeFerramenta,
  SituacaoDoClubeSchema,
  VERSAO_CONTRATO_PLATAFORMA,
} from '@sistemazero/arquipelago-contracts'
import type { ModuloDoArquipelago } from '@sistemazero/arquipelago-contracts/browser'
import { type AgeBand, AgeBandSchema } from '@sistemazero/core/age-bands'
import type { MoldaToolAccess } from '@sistemazero/molda/tools'
import { Component, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { lerAparenciaDaConta, listarCriacoesQueCabem } from '../lib/arquipelago-aparencia'
import { criarPortaDeCenariosPublicados } from '../lib/arquipelago-cenarios'
import { challengeDraftScope, challengeForViewer } from '../lib/arquipelago-challenge'
import { localizarEntrada, origemDoCliente } from '../lib/arquipelago-cliente'
import { lerPedidoDeObjeto, type PedidoDeObjeto } from '../lib/arquipelago-objeto'
import { enderecoDoPro } from '../lib/arquipelago-pro-mensagem'
import { abrirRotinaNaPlataforma, cartasDaRotina } from '../lib/arquipelago-rotina'
import type { ArquipelagoStudioConfig } from '../lib/arquipelago-studio'
import { sessionFetch } from '../lib/session-fetch'
import {
  type EstadoDaPorta,
  type FerramentaDaPorta,
  PELE_KIDS_DA_PORTA,
  type PeleDaPorta,
} from './arquipelago-porta'
import { ArquipelagoProFrame } from './arquipelago-pro-frame'

const RotinaDialog = lazy(() =>
  import('./arquipelago-rotina-dialog').then((m) => ({ default: m.ArquipelagoRotinaDialog })),
)
const AvatarDialog = lazy(() =>
  import('./arquipelago-avatar-dialog').then((m) => ({ default: m.ArquipelagoAvatarDialog })),
)
const QuartoDialog = lazy(() =>
  import('./arquipelago-quarto-dialog').then((m) => ({ default: m.ArquipelagoQuartoDialog })),
)

const CreationDialog = lazy(() =>
  import('./arquipelago-creation-dialog').then((m) => ({ default: m.ArquipelagoCreationDialog })),
)
/** O desafio em modo Código (Pro): o projeto inicial é um projeto Pro (com a árvore de arquivos). */
function desafioPro(desafio: DesafioAberto): boolean {
  const p = desafio.projetoInicial as { kind?: unknown } | null
  return p !== null && typeof p === 'object' && p.kind === 'pro'
}
const ChallengeDialog = lazy(() =>
  import('./arquipelago-challenge-dialog').then((m) => ({ default: m.ArquipelagoChallengeDialog })),
)
const MinijogoPlayer = lazy(() =>
  import('./arquipelago-minijogo-player').then((m) => ({ default: m.ArquipelagoMinijogoPlayer })),
)
const MuralPlayer = lazy(() =>
  import('./arquipelago-mural-player').then((m) => ({ default: m.ArquipelagoMuralPlayer })),
)

class ToolLoadBoundary extends Component<
  {
    children: ReactNode
    ferramenta: FerramentaDaPorta
    onCancel: () => void
    Aviso: PeleDaPorta['Aviso']
  },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    const { Aviso } = this.props
    return <Aviso ferramenta={this.props.ferramenta} falhou onVoltar={this.props.onCancel} />
  }
}

/** O repasse do BFF (`routes/arquipelago.ts`). */
const BASE = '/api/arquipelago'
/** As únicas rotas do serviço que o jogo chama (o limite da família é da área dos pais). */
const CAMINHOS_DO_JOGO = new Set([
  '/acesso',
  '/salvamento',
  '/patio',
  '/tempo/recuperar',
  '/tempo/sessao',
  '/cartas',
  '/desafios/cores',
  '/galeria',
  '/galeria/compras',
  '/insumos/pendente',
  '/insumos/comprar',
  '/pedidos/pendentes',
  '/pedidos/entregar',
  '/profissoes/iniciar',
  '/profissoes/concluir',
  '/minijogos',
  '/mural',
  '/irmaos',
  '/amigos',
  '/fantasmas',
  '/obra-estendida',
  '/visitas-adultas/convite',
  '/visitas-adultas/abrir',
  '/visitas-adultas/conferir',
])
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
/** A casa de um irmão para a visita (fase3-12), só leitura. */
const CASA_DO_IRMAO = new RegExp(`^/irmaos/${UUID}/casa$`)
/** A casa de um amigo que a família aceitou (N08a), só leitura. */
const CASA_DE_AMIGO = new RegExp(`^/amigos/${UUID}/casa$`)
const FANTASMA = new RegExp(`^/fantasmas/(${PERCURSOS.join('|')})$`)
const FANTASMA_DO_IRMAO = new RegExp(`^/irmaos/${UUID}/fantasmas/(${PERCURSOS.join('|')})$`)
/**
 * Os desafios: a lista (com `?ilha=`), o desafio aberto e o prêmio visto. Conferir NÃO está aqui:
 * quem manda o projeto é o Estúdio de desafio da página, nunca o jogo.
 */
const DESAFIOS_DO_JOGO = new RegExp(
  `^/desafios(?:\\?ilha=[a-z][a-z-]{0,39}|/${UUID}(?:/recompensa-vista)?)?$`,
)

/**
 * O que só existe no Kids: o tempo livre (a comunidade adulta não tem limite) e a família (irmãos,
 * recordes e visitas). No adulto o host responde 404 sem ir à rede, e o community não tem os shims.
 */
export function soDoKids(caminho: string): boolean {
  return (
    caminho === '/tempo/sessao' ||
    caminho === '/tempo/recuperar' ||
    caminho === '/irmaos' ||
    caminho === '/amigos' ||
    CASA_DO_IRMAO.test(caminho) ||
    CASA_DE_AMIGO.test(caminho) ||
    FANTASMA_DO_IRMAO.test(caminho)
  )
}

export function caminhoDoJogo(caminho: string): boolean {
  return (
    CAMINHOS_DO_JOGO.has(caminho) ||
    DESAFIOS_DO_JOGO.test(caminho) ||
    CASA_DO_IRMAO.test(caminho) ||
    CASA_DE_AMIGO.test(caminho) ||
    FANTASMA.test(caminho) ||
    FANTASMA_DO_IRMAO.test(caminho)
  )
}

type Estado = EstadoDaPorta | 'pronto'

export function pertenceAoPerfil(corpo: unknown, viewerId: string): boolean {
  return (
    !!corpo && typeof corpo === 'object' && (corpo as { viewerId?: unknown }).viewerId === viewerId
  )
}

/** `null` é liberação total explícita; ausência ou resposta malformada não abre a oficina. */
/**
 * Trilhas por faixa (T8): a curadoria da caixa do Pinta que o app manda (o Pinta essencial da faixa).
 * `null` = todas as ferramentas; formato estranho = indisponível.
 */
export function lerFerramentasPinta(
  value: unknown,
): { ok: true; allowTools: readonly string[] | null } | { ok: false } {
  if (value === null || value === undefined) return { ok: true, allowTools: null }
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string'))
    return { ok: false }
  return { ok: true, allowTools: value }
}

export function lerFerramentasMolda(
  value: unknown,
): { ok: true; access: MoldaToolAccess | null } | { ok: false } {
  if (value === null) return { ok: true, access: null }
  if (!value || typeof value !== 'object') return { ok: false }
  const candidate = value as { allow?: unknown; upcoming?: unknown }
  if (!Array.isArray(candidate.allow) || !candidate.allow.every((item) => typeof item === 'string'))
    return { ok: false }
  if (
    candidate.upcoming !== undefined &&
    (!Array.isArray(candidate.upcoming) ||
      !candidate.upcoming.every(
        (item) =>
          item &&
          typeof item.when === 'string' &&
          Array.isArray(item.families) &&
          item.families.every((family: unknown) => typeof family === 'string'),
      ))
  )
    return { ok: false }
  return { ok: true, access: candidate as MoldaToolAccess }
}

function lerStudioConfig(value: unknown, viewerId: string): ArquipelagoStudioConfig | null {
  if (!value || typeof value !== 'object') return null
  const c = value as Record<string, unknown>
  const tier = c.tier && typeof c.tier === 'object' ? (c.tier as Record<string, unknown>) : null
  const strings = (x: unknown) => Array.isArray(x) && x.every((item) => typeof item === 'string')
  if (
    c.viewerId !== viewerId ||
    !tier ||
    tier.freeStudio !== true ||
    tier.hasPalette !== true ||
    typeof tier.level !== 'string' ||
    !strings(tier.allowedExtensions) ||
    !strings(tier.initialExtensions) ||
    !strings(tier.allowedModes) ||
    (tier.allowBlocks !== undefined && !strings(tier.allowBlocks)) ||
    typeof tier.pro !== 'boolean' ||
    typeof tier.bridge !== 'boolean' ||
    typeof tier.canCreateProProject !== 'boolean' ||
    typeof tier.canPromoteToPro !== 'boolean' ||
    tier.allowLevelReveal !== false ||
    ![
      'showExamples',
      'showPythonCreation',
      'pintaOwned',
      'moldaOwned',
      'zappyEnabled',
      'narrationEnabled',
      'voiceInputEnabled',
    ].every((key) => typeof c[key] === 'boolean') ||
    (c.recordedSpeechAllowed !== undefined && typeof c.recordedSpeechAllowed !== 'boolean') ||
    !(c.aiCredits === null || (c.aiCredits && typeof c.aiCredits === 'object'))
  )
    return null
  return c as unknown as ArquipelagoStudioConfig
}

/**
 * Fotos no Clube (N08b): a situação (permissão dos responsáveis e o canal das fotos no Clube) e o
 * envio do PNG do modo foto. Só o Kids monta; qualquer falha vira `fora-do-ar` ou `falhou`.
 */
export function clubeDoKids(): ClubeDoJogo {
  return {
    async situacao() {
      try {
        const r = await json('/api/arquipelago/clube')
        const lido = SituacaoDoClubeSchema.safeParse(r.corpo)
        return r.status === 200 && lido.success ? lido.data.situacao : 'fora-do-ar'
      } catch {
        return 'fora-do-ar'
      }
    },
    async mandarFoto(foto) {
      try {
        const form = new FormData()
        form.append('file', foto, 'arquipelago.png')
        const r = await json('/api/arquipelago/clube/foto', { method: 'POST', body: form })
        const lido = EnvioAoClubeSchema.safeParse(r.corpo)
        return lido.success ? lido.data.situacao : 'falhou'
      } catch {
        return 'falhou'
      }
    },
  }
}

async function json(url: string, init?: RequestInit): Promise<{ status: number; corpo: unknown }> {
  const resposta = await sessionFetch(url, init)
  return { status: resposta.status, corpo: await resposta.json().catch(() => null) }
}

function corpoJson(metodo: string, corpo: unknown): RequestInit {
  return corpo === undefined
    ? { method: metodo }
    : {
        method: metodo,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      }
}

/**
 * A porta da plataforma para o Arquipélago Vagalume (contrato em
 * `@sistemazero/arquipelago-contracts`). O avatar e o quarto são lidos e gravados pelas MESMAS
 * rotas das telas da plataforma; o resto vai ao serviço do jogo pelo repasse.
 */
export function criarPlataformaDoArquipelago(opcoes: {
  /**
   * A versão negociada com o jogo (A35). O host monta a porta dessa versão: na 2 o avatar é o do
   * pack (encaixe → peça); um jogo da versão 1 recebe o avatar vazio (`{slots: {}}`), que ele
   * completa com o avatar de partida dele, em vez de peças que ele não sabe ler.
   */
  versao?: number
  publico: PublicoJogo
  perfil: Plataforma['perfil']
  voltarPara: string
  abrirFerramenta?: (pedido: PedidoDeFerramenta) => Promise<ResultadoDeFerramenta>
}): Plataforma {
  return {
    versaoContrato: opcoes.versao ?? VERSAO_CONTRATO_PLATAFORMA,
    publico: opcoes.publico,
    perfil: opcoes.perfil,
    lerAparencia: (id, sinal) => lerAparenciaDaConta(opcoes.perfil.id, id, sinal),
    listarCriacoesQueCabem: (molde, sinal) =>
      listarCriacoesQueCabem(opcoes.perfil.id, molde, sinal),
    // Trilhas por faixa (T9): o jogo não depende mais da Jornada do Criador. É só da equipe e vê
    // tudo aberto, então a posição é a máxima, sem ler nada.
    async lerJornada() {
      return { posicao: POSICOES_DA_JORNADA }
    },
    async lerAvatar() {
      const r = await json('/api/members/avatar')
      // O avatar do pack: encaixe → peça (o jogo confere cada uma no catálogo).
      const slots = (r.corpo as { equipped?: Record<string, string> } | null)?.equipped
      if (r.status !== 200 || !slots) throw new Error(`avatar (${r.status})`)
      // Jogo da versão 1 (avatar antigo): vazio, ele completa com o avatar de partida dele.
      return (opcoes.versao ?? VERSAO_CONTRATO_PLATAFORMA) < 2 ? { slots: {} } : { slots }
    },
    async lerQuarto() {
      const r = await json('/api/members/room')
      const quarto = QuartoSchema.safeParse((r.corpo as { state?: unknown } | null)?.state)
      if (r.status !== 200 || !quarto.success) throw new Error(`quarto (${r.status})`)
      return quarto.data
    },
    async lerCasaMorada() {
      const response = await json('/api/members/house')
      if (response.status !== 200) throw new Error(`A casa não abriu (${response.status}).`)
      return CasaMoradaGuardadaSchema.parse(response.corpo)
    },
    async salvarCasaMorada(pedido) {
      const response = await json('/api/members/house', corpoJson('PUT', pedido))
      if (response.status === 409) {
        const current =
          typeof response.corpo === 'object' &&
          response.corpo !== null &&
          'current' in response.corpo
            ? CasaMoradaGuardadaSchema.safeParse(response.corpo.current)
            : null
        const error = new Error('A casa mudou em outro lugar.')
        if (current?.success) Object.assign(error, { current: current.data })
        throw error
      }
      if (response.status !== 200) throw new Error(`A casa não foi gravada (${response.status}).`)
      return CasaMoradaGuardadaSchema.parse(response.corpo)
    },
    async salvarQuarto(quarto) {
      const r = await json('/api/members/room', corpoJson('PUT', quarto))
      if (r.status !== 200) throw new Error(`quarto (${r.status})`)
      const guardado = QuartoSchema.safeParse(
        (r.corpo as { state?: unknown } | null)?.state ?? r.corpo,
      )
      return guardado.success ? guardado.data : quarto
    },
    cenarios: criarPortaDeCenariosPublicados(opcoes.perfil.id, json),
    servico: {
      async buscar(caminho, pedido) {
        if (
          !caminhoDoJogo(caminho) ||
          (opcoes.publico !== 'kids' && soDoKids(caminho)) ||
          (opcoes.publico !== 'adulto' && caminho.startsWith('/visitas-adultas/'))
        )
          return { status: 404, corpo: { code: 'NOT_FOUND' } }
        const apresentacao =
          pedido?.apresentacaoDosDesafios === true &&
          (pedido.metodo ?? 'GET') === 'GET' &&
          (caminho === '/desafios' || caminho.startsWith('/desafios?ilha='))
        const complemento = apresentacao ? `${caminho.includes('?') ? '&' : '?'}apresentacao=1` : ''
        return json(`${BASE}${caminho}${complemento}`, {
          ...corpoJson(pedido?.metodo ?? 'GET', pedido?.corpo),
          signal: pedido?.sinal,
        })
      },
    },
    abrirFerramenta:
      opcoes.abrirFerramenta ?? (async () => ({ situacao: 'indisponivel', motivo: 'em-breve' })),
    ...(opcoes.publico === 'kids' ? { clube: clubeDoKids() } : {}),
    voltarParaPlataforma: () => window.location.assign(opcoes.voltarPara),
    relatarErro: (erro, contexto) => console.error(`[arquipelago] ${contexto}`, erro),
  }
}

/**
 * Hospeda o jogo: lê o manifesto publicado, importa a entrada daquela versão e chama
 * `montarArquipelago`. O jogo roda na própria raiz React; se ele falhar, só esta página avisa.
 */
export function ArquipelagoHost(props: {
  publico: PublicoJogo
  perfil: Plataforma['perfil']
  voltarPara: string
  narrationEnabled?: boolean
  /**
   * A tela da porta e o aviso das ferramentas. Sem ela, a do Kids. A comunidade adulta entra por
   * `arquipelago-host-adulto`, que passa a dela (o Kids nunca baixa a tela adulta).
   */
  pele?: PeleDaPorta
}) {
  const { Porta, Aviso } = props.pele ?? PELE_KIDS_DA_PORTA
  const elemento = useRef<HTMLDivElement>(null)
  const [estado, setEstado] = useState<Estado>('carregando')
  const [challenge, setChallenge] = useState<DesafioAberto | null>(null)
  const [minijogo, setMinijogo] = useState<string | null>(null)
  const [jogoDoMural, setJogoDoMural] = useState<string | null>(null)
  const [creation, setCreation] = useState<{
    band: AgeBand | null
    ferramenta: 'pinta' | 'molda' | 'estudio'
    studioAvailable: boolean
    toolAccess: MoldaToolAccess | null
    /** A caixa do Pinta (o Pinta essencial da faixa); `null` = todas. */
    pintaAllowTools: readonly string[] | null
    studioConfig: ArquipelagoStudioConfig | null
    /** Aparência de um objeto (projeto azul): o Pinta e o Molda abrem com o molde. */
    objeto: PedidoDeObjeto | null
  } | null>(null)
  const [moldeRotina, setMoldeRotina] = useState<MoldeDaRotina | null>(null)
  const [vestuario, setVestuario] = useState<MoldeDoVestuario | null>(null)
  // O editor do Meu Quarto por cima do jogo (§6.28, A10).
  const [quartoAberto, setQuartoAberto] = useState(false)
  const fimRotina = useRef<((resultado: ResultadoDaFerramentaRotina | null) => void) | null>(null)
  const pendente = useRef<((resultado: ResultadoDeFerramenta) => void) | null>(null)
  /** Fecha o desafio (no diálogo ou no quadro do Pro) e responde ao jogo. */
  const terminarDesafio = (desafio: DesafioAberto, completed: boolean) => {
    setChallenge(null)
    const resolve = pendente.current
    pendente.current = null
    const draft = challengeDraftScope(
      publico === 'kids' ? 'kids' : 'adult',
      id,
      desafio.id,
      desafio.revisao,
    )
    resolve?.(
      completed ? { situacao: 'pronto', criacaoId: draft.projectId } : { situacao: 'cancelado' },
    )
  }
  const abrindo = useRef(false)
  /** A versão combinada com o jogo (a mesma porta para o avatar que volta do "vestir"). */
  const versaoDoJogo = useRef<number | undefined>(undefined)
  const { publico, voltarPara } = props
  const { id, primeiroNome, faixa } = props.perfil

  useEffect(() => {
    let vivo = true
    let montagem: MontagemDoArquipelago | null = null
    const abrirFerramenta = async (pedido: PedidoDeFerramenta): Promise<ResultadoDeFerramenta> => {
      if (abrindo.current || pendente.current)
        return { situacao: 'indisponivel', motivo: 'ocupado' }
      abrindo.current = true
      try {
        if (pedido.ferramenta === 'quarto') {
          if (pedido.proposito !== 'arrumar')
            return { situacao: 'indisponivel', motivo: 'pedido-invalido' }
          return await new Promise<ResultadoDeFerramenta>((resolve) => {
            pendente.current = resolve
            setQuartoAberto(true)
          })
        }
        if (pedido.ferramenta === 'avatar') {
          const molde = MoldeDoVestuarioSchema.safeParse(pedido.molde)
          if (pedido.proposito !== 'vestir' || !molde.success)
            return { situacao: 'indisponivel', motivo: 'pedido-invalido' }
          const acesso = await json(`${BASE}/ferramentas/avatar`)
          if (!vivo) return { situacao: 'cancelado' }
          if (acesso.status !== 200 || !pertenceAoPerfil(acesso.corpo, id))
            return { situacao: 'indisponivel', motivo: 'acesso-necessario' }
          return await new Promise<ResultadoDeFerramenta>((resolve) => {
            pendente.current = resolve
            setVestuario(molde.data)
          })
        }
        if (pedido.ferramenta === 'rotina-lumi') {
          return await abrirRotinaNaPlataforma(
            pedido,
            () => json(`${BASE}/cartas`),
            async (molde) => {
              if (!vivo) return null
              return new Promise<ResultadoDaFerramentaRotina | null>((resolve) => {
                fimRotina.current = resolve
                setMoldeRotina(molde)
              })
            },
          )
        }
        if (pedido.ferramenta === 'estudio' && pedido.proposito === 'jogo-do-mural') {
          const molde = MoldeDoJogoDoMuralSchema.safeParse(pedido.molde)
          if (!molde.success) return { situacao: 'indisponivel', motivo: 'pedido-invalido' }
          return await new Promise<ResultadoDeFerramenta>((resolve) => {
            pendente.current = resolve
            setJogoDoMural(molde.data.playId)
          })
        }
        if (pedido.ferramenta === 'estudio' && pedido.proposito === 'minijogo') {
          const idDoJogo = (pedido.molde as { desafioId?: unknown } | undefined)?.desafioId
          if (typeof idDoJogo !== 'string' || !new RegExp(`^${UUID}$`).test(idDoJogo))
            return { situacao: 'indisponivel', motivo: 'pedido-invalido' }
          return await new Promise<ResultadoDeFerramenta>((resolve) => {
            pendente.current = resolve
            setMinijogo(idDoJogo)
          })
        }
        // O molde de um objeto (o projeto azul do modo construção) abre o Pinta ou o Molda de
        // verdade com a planificação ou a caixa; o resto do caminho é o de criar no jogo.
        const objeto = lerPedidoDeObjeto(pedido)
        if (objeto && 'recusa' in objeto) return { situacao: 'indisponivel', motivo: objeto.recusa }
        if (!objeto && pedido.molde !== undefined) {
          const molde = MoldeDeDesafioSchema.safeParse(pedido.molde)
          if (!molde.success || pedido.ferramenta !== 'estudio' || pedido.proposito !== 'desafio')
            return { situacao: 'indisponivel', motivo: 'em-breve' }
          const resposta = await json(`${BASE}/desafios/${molde.data.desafioId}?apresentacao=1`)
          if (!vivo) return { situacao: 'cancelado' }
          if (resposta.status !== 200)
            return { situacao: 'indisponivel', motivo: 'acesso-necessario' }
          const desafio = challengeForViewer(resposta.corpo, id, molde.data)
          return await new Promise<ResultadoDeFerramenta>((resolve) => {
            pendente.current = resolve
            setChallenge(desafio)
          })
        }
        const acesso = await json(`${BASE}/ferramentas/${pedido.ferramenta}`)
        if (!vivo) return { situacao: 'cancelado' }
        const situacao = (acesso.corpo as { situacao?: string } | null)?.situacao
        if (acesso.status !== 200 || situacao !== 'disponivel')
          return {
            situacao: 'indisponivel',
            motivo: situacao === 'bloqueada' ? 'acesso-necessario' : 'em-breve',
          }
        if (!pertenceAoPerfil(acesso.corpo, id))
          return { situacao: 'indisponivel', motivo: 'em-breve' }
        const tools =
          pedido.ferramenta === 'molda'
            ? lerFerramentasMolda((acesso.corpo as { toolAccess?: unknown } | null)?.toolAccess)
            : { ok: true as const, access: null }
        if (!tools.ok) return { situacao: 'indisponivel', motivo: 'em-breve' }
        const pinta =
          pedido.ferramenta === 'pinta'
            ? lerFerramentasPinta(
                (acesso.corpo as { pintaAllowTools?: unknown } | null)?.pintaAllowTools,
              )
            : { ok: true as const, allowTools: null }
        if (!pinta.ok) return { situacao: 'indisponivel', motivo: 'em-breve' }
        const studioConfig =
          pedido.ferramenta === 'estudio'
            ? lerStudioConfig((acesso.corpo as { studioConfig?: unknown } | null)?.studioConfig, id)
            : null
        if (pedido.ferramenta === 'estudio' && !studioConfig)
          return { situacao: 'indisponivel', motivo: 'em-breve' }
        const ferramenta = pedido.ferramenta
        return await new Promise<ResultadoDeFerramenta>((resolve) => {
          pendente.current = resolve
          setCreation({
            band: AgeBandSchema.nullable()
              .catch(null)
              .parse((acesso.corpo as { creatorBand?: unknown } | null)?.creatorBand),
            ferramenta,
            toolAccess: tools.access,
            pintaAllowTools: pinta.allowTools,
            studioConfig,
            objeto,
            studioAvailable:
              pedido.ferramenta === 'estudio' ||
              (acesso.corpo as { studioAvailable?: unknown } | null)?.studioAvailable === true,
          })
        })
      } catch {
        return { situacao: 'indisponivel', motivo: 'em-breve' }
      } finally {
        abrindo.current = false
      }
    }
    void (async () => {
      // O canal no CDN (publicação separada) ou o manifesto do serviço (lacunas, 01/11/2026).
      const url = await localizarEntrada(origemDoCliente(), BASE)
      if (!url) {
        if (vivo) setEstado('indisponivel')
        return
      }
      const modulo = (await import(
        /* webpackIgnore: true */ /* turbopackIgnore: true */ url
      )) as ModuloDoArquipelago
      if (!vivo || !elemento.current) return
      // A35: o lado novo entrega ao antigo a porta da versão antiga (a menor das duas).
      const versao = negociarVersao(modulo.versaoContrato)
      if (versao === null) {
        setEstado('indisponivel')
        return
      }
      versaoDoJogo.current = versao
      montagem = modulo.montarArquipelago(
        elemento.current,
        criarPlataformaDoArquipelago({
          versao,
          publico,
          perfil: { id, primeiroNome, faixa },
          voltarPara,
          abrirFerramenta,
        }),
      )
      setEstado('pronto')
    })().catch((erro) => {
      console.error('[arquipelago] não abriu', erro)
      if (vivo) setEstado('erro')
    })
    return () => {
      vivo = false
      fimRotina.current?.(null)
      fimRotina.current = null
      setMoldeRotina(null)
      setVestuario(null)
      setChallenge(null)
      setMinijogo(null)
      setJogoDoMural(null)
      setCreation(null)
      pendente.current?.({ situacao: 'cancelado' })
      pendente.current = null
      montagem?.desmontar()
    }
  }, [publico, id, primeiroNome, faixa, voltarPara])

  return (
    // A moldura usa estilo próprio (não classes): o jogo ocupa a tela em qualquer app que hospede.
    <div style={{ position: 'fixed', inset: 0, background: '#0e1430' }}>
      <div ref={elemento} style={{ position: 'absolute', inset: 0 }} />
      {quartoAberto ? (
        <ToolLoadBoundary
          Aviso={Aviso}
          ferramenta="quarto"
          onCancel={() => {
            setQuartoAberto(false)
            pendente.current?.({ situacao: 'cancelado' })
            pendente.current = null
          }}
        >
          <Suspense fallback={<Aviso ferramenta="quarto" falhou={false} />}>
            <QuartoDialog
              publico={publico}
              onFinish={async () => {
                const resolve = pendente.current
                if (!resolve) return
                setQuartoAberto(false)
                try {
                  // O editor grava pela rota do quarto; o jogo recebe o quarto relido.
                  const p = criarPlataformaDoArquipelago({
                    publico,
                    perfil: { id, primeiroNome },
                    voltarPara,
                  })
                  const quarto = await p.lerQuarto()
                  if (pendente.current !== resolve) return
                  pendente.current = null
                  resolve({ situacao: 'quarto-pronto', quarto })
                } catch (erro) {
                  console.error('[arquipelago] quarto', erro)
                  if (pendente.current === resolve) {
                    pendente.current = null
                    resolve({ situacao: 'indisponivel', motivo: 'leitura-do-quarto' })
                  }
                }
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      ) : null}
      {vestuario ? (
        <ToolLoadBoundary
          Aviso={Aviso}
          ferramenta="avatar"
          onCancel={() => {
            setVestuario(null)
            pendente.current?.({ situacao: 'cancelado' })
            pendente.current = null
          }}
        >
          <Suspense fallback={<Aviso ferramenta="avatar" falhou={false} />}>
            <AvatarDialog
              festa={vestuario.festa}
              publico={publico}
              onFinish={async (saved) => {
                const resolve = pendente.current
                if (!resolve) return
                setVestuario(null)
                if (!saved) {
                  pendente.current = null
                  resolve({ situacao: 'cancelado' })
                  return
                }
                try {
                  const acesso = await json(`${BASE}/ferramentas/avatar`)
                  if (!pertenceAoPerfil(acesso.corpo, id)) throw Error('O perfil ativo mudou')
                  const p = criarPlataformaDoArquipelago({
                    versao: versaoDoJogo.current,
                    publico,
                    perfil: { id, primeiroNome },
                    voltarPara,
                  })
                  const avatar = await p.lerAvatar()
                  if (pendente.current !== resolve) return
                  pendente.current = null
                  resolve({ situacao: 'avatar-pronto', avatar })
                } catch (erro) {
                  console.error('[arquipelago] avatar', erro)
                  if (pendente.current === resolve) {
                    pendente.current = null
                    resolve({ situacao: 'indisponivel', motivo: 'leitura-do-avatar' })
                  }
                }
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      ) : null}
      {jogoDoMural && (
        <ToolLoadBoundary
          key={jogoDoMural}
          Aviso={Aviso}
          ferramenta="estudio"
          onCancel={() => {
            setJogoDoMural(null)
            const resolve = pendente.current
            pendente.current = null
            resolve?.({ situacao: 'cancelado' })
          }}
        >
          <Suspense fallback={<Aviso ferramenta="estudio" falhou={false} />}>
            <MuralPlayer
              playId={jogoDoMural}
              publico={publico}
              onClose={() => {
                setJogoDoMural(null)
                const resolve = pendente.current
                pendente.current = null
                resolve?.({ situacao: 'cancelado' })
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      )}
      {minijogo && (
        <ToolLoadBoundary
          Aviso={Aviso}
          ferramenta="estudio"
          onCancel={() => {
            setMinijogo(null)
            pendente.current?.({ situacao: 'cancelado' })
            pendente.current = null
          }}
        >
          <Suspense fallback={<Aviso ferramenta="estudio" falhou={false} />}>
            <MinijogoPlayer
              url={`${BASE}/minijogos/${minijogo}`}
              userId={id}
              audience={publico === 'kids' ? 'kids' : 'adult'}
              onClose={() => {
                setMinijogo(null)
                pendente.current?.({ situacao: 'cancelado' })
                pendente.current = null
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      )}
      {challenge ? (
        <ToolLoadBoundary
          Aviso={Aviso}
          key={`${id}-${challenge.id}-${challenge.revisao}`}
          ferramenta="estudio"
          onCancel={() => {
            setChallenge(null)
            const resolve = pendente.current
            pendente.current = null
            resolve?.({ situacao: 'cancelado' })
          }}
        >
          {desafioPro(challenge) ? (
            // O desafio Pro abre na rota isolada, num quadro (lacunas, 01/11/2026): a página do
            // jogo fica sem `unsafe-eval`. O quadro avisa quando termina.
            <div className="fixed inset-0 z-50 bg-background">
              <ArquipelagoProFrame
                src={enderecoDoPro({ desafioId: challenge.id, revisao: challenge.revisao })}
                titulo={challenge.titulo}
                onMensagem={(m) => {
                  if (m.evento === 'desafio' && m.desafioId === challenge.id)
                    terminarDesafio(challenge, m.concluido)
                }}
              />
            </div>
          ) : (
            <Suspense fallback={<Aviso ferramenta="estudio" falhou={false} />}>
              <ChallengeDialog
                desafio={challenge}
                audience={publico === 'kids' ? 'kids' : 'adult'}
                onFinish={(completed) => terminarDesafio(challenge, completed)}
              />
            </Suspense>
          )}
        </ToolLoadBoundary>
      ) : null}
      {moldeRotina ? (
        <ToolLoadBoundary
          Aviso={Aviso}
          ferramenta="estudio"
          onCancel={() => {
            setMoldeRotina(null)
            fimRotina.current?.(null)
            fimRotina.current = null
          }}
        >
          <Suspense fallback={<Aviso ferramenta="estudio" falhou={false} />}>
            <RotinaDialog
              molde={moldeRotina}
              lerCartas={() => cartasDaRotina(() => json(`${BASE}/cartas`))}
              onFinish={(resultado) => {
                setMoldeRotina(null)
                fimRotina.current?.(resultado)
                fimRotina.current = null
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      ) : null}
      {creation ? (
        <ToolLoadBoundary
          Aviso={Aviso}
          ferramenta={creation.ferramenta}
          onCancel={() => {
            setCreation(null)
            const resolve = pendente.current
            pendente.current = null
            resolve?.({ situacao: 'indisponivel', motivo: 'em-breve' })
          }}
        >
          <Suspense fallback={<Aviso ferramenta={creation.ferramenta} falhou={false} />}>
            <CreationDialog
              ferramenta={creation.ferramenta}
              band={creation.band}
              viewerId={id}
              audience={publico === 'kids' ? 'kids' : 'adult'}
              studioAvailable={creation.studioAvailable}
              narrationEnabled={props.narrationEnabled ?? false}
              toolAccess={creation.toolAccess}
              pintaAllowTools={creation.pintaAllowTools}
              studioConfig={creation.studioConfig}
              objeto={creation.objeto}
              onFinish={(criacaoId) => {
                setCreation(null)
                const resolve = pendente.current
                pendente.current = null
                resolve?.(criacaoId ? { situacao: 'pronto', criacaoId } : { situacao: 'cancelado' })
              }}
            />
          </Suspense>
        </ToolLoadBoundary>
      ) : null}
      {estado === 'pronto' ? null : <Porta estado={estado} voltarPara={voltarPara} />}
    </div>
  )
}
