import type { AgeBand } from '@sistemazero/core/age-bands'
import { type ActiveIdea, originalIdeaIds } from '@sistemazero/core/creation-ideas'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { diaPorExtenso, diasEntre, FUSO_PADRAO, quandoFoi } from '@/lib/aprender-datas'
import type { Read } from '@/lib/home-data'
import type { ToolLockReason } from '@/lib/tool-lock'
import { idDoAcervo } from './ideia-link'

/**
 * Criar (Mesa da família, lote 5, prancha Criar): os tipos e as regras puras da bancada. A leitura
 * mora em `server/criar.ts`; a tela em `components/familia/criar/criar-view.tsx`. Sem nada de
 * servidor: o componente do navegador importa daqui.
 */

/** As ferramentas com criações guardadas na conta: as que têm contagem e entram em Recentes. */
export type FerramentaComCriacoes = 'pensa' | 'pinta' | 'molda' | 'estudio' | 'sonora'

/**
 * As seis ferramentas, na ordem da prancha: do plano (Pensa) ao jogo pronto (Estúdio), e depois o
 * Sonora e o Meu Computador. Os arquivos do Meu Computador ficam só no aparelho.
 */
export type FerramentaDeCriar = FerramentaComCriacoes | 'meu-computador'

export interface Ferramenta {
  key: FerramentaDeCriar
  nome: string
  href: string
  descricao: string
  /** O ladrilho do ícone e a cor de identidade na moldura do editor (fixa: não segue a cor do perfil). */
  cor: string
  /** A etiqueta da contagem: o fundo claro e a tinta escura da mesma cor (4,5:1). */
  tagFundo: string
  tagTinta: string
  /** A coleção da ferramenta ("Meus desenhos"): o botão do cabeçalho do editor e o card de Criar. */
  colecao: string
  /** A ação principal do rodapé do editor ("Ver desenho") e o ícone dela. */
  acao: { nome: string; icone: 'plano' | 'olho' | 'jogar' }
}

export interface FerramentaDaConta extends Ferramenta {
  key: FerramentaComCriacoes
  /** "plano"/"planos": a contagem da etiqueta. */
  unidade: readonly [singular: string, plural: string]
  /** "Nenhum plano ainda": a etiqueta sem nada criado. */
  nenhum: string
}

export const COM_CRIACOES: readonly FerramentaDaConta[] = [
  {
    key: 'pensa',
    nome: 'Pensa',
    href: '/pensa',
    descricao: 'Organize pistas, personagens e regras num plano de jogo.',
    cor: '#d97a00',
    tagFundo: '#FDEBD3',
    tagTinta: '#8A4B00',
    unidade: ['plano', 'planos'],
    nenhum: 'Nenhum plano ainda',
    colecao: 'Meus planos',
    acao: { nome: 'Montar plano de jogo', icone: 'plano' },
  },
  {
    key: 'pinta',
    nome: 'Pinta',
    href: '/pinta',
    descricao: 'Combine cores e formas para ilustrar uma rotina ou inventar um personagem.',
    cor: '#6b3fd1',
    tagFundo: '#ECE5FB',
    tagTinta: '#5A32B5',
    unidade: ['desenho', 'desenhos'],
    nenhum: 'Nenhum desenho ainda',
    colecao: 'Meus desenhos',
    acao: { nome: 'Ver desenho', icone: 'olho' },
  },
  {
    key: 'molda',
    nome: 'Molda',
    href: '/molda',
    descricao: 'Monte uma casa com formas em 3D e gire o modelo para ver os outros lados.',
    cor: '#0e7c86',
    tagFundo: '#DDF0F1',
    tagTinta: '#0A5F67',
    unidade: ['modelo', 'modelos'],
    nenhum: 'Nenhum modelo ainda',
    colecao: 'Meus modelos',
    acao: { nome: 'Ver modelo', icone: 'olho' },
  },
  {
    key: 'estudio',
    nome: 'Estúdio',
    href: '/estudio',
    descricao: 'Encaixe blocos para fazer um personagem andar, pular e coletar estrelas.',
    cor: '#1b5cf3',
    tagFundo: '#E3EBFE',
    tagTinta: '#1545BD',
    unidade: ['jogo', 'jogos'],
    nenhum: 'Nenhum jogo ainda',
    colecao: 'Meus jogos',
    acao: { nome: 'Testar jogo', icone: 'jogar' },
  },
  {
    key: 'sonora',
    nome: 'Sonora',
    href: '/sonora',
    descricao: 'Junte poucas notas, escolha um instrumento e ouça a sua música.',
    cor: '#c8246f',
    tagFundo: '#FBE3ED',
    tagTinta: '#A01A57',
    unidade: ['música', 'músicas'],
    nenhum: 'Nenhuma música ainda',
    colecao: 'Minhas músicas',
    acao: { nome: 'Ouvir música', icone: 'jogar' },
  },
]

const MEU_COMPUTADOR: Ferramenta = {
  key: 'meu-computador',
  nome: 'Meu Computador',
  href: '/meu-computador',
  descricao: 'Abra programas, organize arquivos e treine a digitação com calma.',
  cor: '#0b7a54',
  tagFundo: '#DCF0E4',
  tagTinta: '#075C3F',
  colecao: 'Meus arquivos',
  acao: { nome: 'Abrir', icone: 'olho' },
}

export const FERRAMENTAS: readonly Ferramenta[] = [...COM_CRIACOES, MEU_COMPUTADOR]

export const FERRAMENTA = Object.fromEntries(
  FERRAMENTAS.map((ferramenta) => [ferramenta.key, ferramenta]),
) as Record<FerramentaComCriacoes, FerramentaDaConta> & Record<'meu-computador', Ferramenta>

/**
 * As ferramentas que a assinatura abre. O Sonora e o Meu Computador abrem para qualquer conta; sem o
 * Estúdio, as músicas ficam só no aparelho.
 */
export const DA_ASSINATURA = ['pensa', 'pinta', 'molda', 'estudio'] as const
export const ehDaAssinatura = (key: FerramentaDeCriar): key is (typeof DA_ASSINATURA)[number] =>
  (DA_ASSINATURA as readonly string[]).includes(key)

/** Todas as da assinatura fechadas por falta dela. */
export const soComAssinatura = (acesso: Record<FerramentaDeCriar, AcessoDaFerramenta>) =>
  DA_ASSINATURA.every((key) => {
    const estado = acesso[key]
    return estado.kind === 'fechada' && estado.motivo === 'plan'
  })

/** Por que a ferramenta ainda não abre (a régua de `lib/tool-lock`, a mesma da página de cada uma). */
export const MOTIVO_DO_CADEADO: Record<ToolLockReason, string> = {
  plan: 'O uso livre faz parte da assinatura.',
  band: 'Esta ferramenta está indisponível para o seu perfil.',
  'no-blocks': 'Você ainda precisa liberar blocos de programação para criar jogos.',
}

export const IDEIAS = originalIdeaIds
export type IdeiaDeCriar = (typeof IDEIAS)[number]
export function ideiaValida(valor?: string | string[]) {
  if (typeof valor === 'string' && idDoAcervo.test(valor)) return valor
  return IDEIAS.find((key) => key === valor) ?? null
}

export function hrefCriacao(key: Exclude<FerramentaComCriacoes, 'pensa'>, id: string) {
  const param = { pinta: 'desenho', molda: 'criacao', estudio: 'projeto', sonora: 'musica' }[key]
  return `${FERRAMENTA[key].href}?${param}=${encodeURIComponent(id)}`
}

/** Uma criação da pessoa (um plano, um desenho, um modelo, um jogo, uma música). */
export interface ItemCriado {
  ferramenta: FerramentaComCriacoes
  id: string
  nome: string
  /** Quando mudou pela última vez (ISO). */
  mudouEm: string
  /** Onde abre: o jogo pelo `estudioProjetoHref`, o plano ou quadro, o desenho e o modelo pelo id. */
  href: string
}

/** O que a pessoa já criou numa ferramenta (a primeira página lida). */
export type ProximaPagina = { cursor: string; epoch: string | null }
export interface ResumoDaFerramenta {
  proxima?: ProximaPagina
  /** Quantas criações há na página lida (sem as lápides). */
  total: number
  /** Há mais do que a página lida: a contagem vira "mais de N". */
  mais: boolean
  /** As criações lidas, a mais nova primeiro. */
  itens: readonly ItemCriado[]
  /** Só no Estúdio: quantos jogos estão publicados no Mural (`null` sem a leitura). */
  publicados?: number | null
  /** A conta não guarda as criações desta ferramenta: elas ficam só no aparelho. */
  soNoAparelho?: boolean
}

/** Como a ferramenta está para a pessoa: aberta, fechada (com o motivo) ou sem a leitura. */
export type AcessoDaFerramenta =
  | { kind: 'aberta' }
  | { kind: 'fechada'; motivo: ToolLockReason }
  | { kind: 'consultando' }

/** Um experimento do adulto numa biblioteca (lido pela rota de cada criança). */
export interface Experimento {
  demoId: string
  titulo: string
  /** O nome da biblioteca quando a leitura dele deu certo. */
  biblioteca: string | null
  criadoEm: string
  href: string
}

/** Um jogo no Mural da família (a prévia de Criar). */
export interface JogoDaFamilia {
  id: string
  titulo: string
  capa: string | null
  autor: 'adulto' | 'crianca'
  nome: string
  /** A faixa da criança (a cor do selo); `null` no adulto ou sem a leitura. */
  faixa: AgeBand | null
  /** O adulto abre no Família; a criança no Kids (em outra aba); `null` = sem link. */
  href: string | null
}

export type ResumosDeCriar = Record<FerramentaComCriacoes, Read<ResumoDaFerramenta>>

export interface CriarDados {
  viewerId?: string
  acesso: Record<FerramentaDeCriar, AcessoDaFerramenta>
  /** O que já foi criado em cada ferramenta; a leitura que falha nunca vira zero. */
  resumos: ResumosDeCriar
  /** A trilha Criação de Jogos em Aprender; `null` sem ela (o botão sai, o convite vai a Aprender). */
  trilha: { href: string } | null
  /** "Meus experimentos": `null` sem criança na família (o bloco some). */
  experimentos: Read<Experimento[]> | null
  /** O Mural da família: `null` quando a sessão não lê (suporte, perfil). */
  mural: Read<JogoDaFamilia[]> | { state: 'classificacao' } | null
  /** "Não foi possível atualizar o acesso às ferramentas." */
  acessoFalhou: boolean
  /** O Mural do curso avulso (Estúdio fechado pelo plano, curso com Mural comprado). */
  muralDoCurso: boolean
  somenteLeitura?: boolean
  cursos?: Partial<Record<'vivi' | 'helena', string>>
  ideia?: string | null
  acervo?: ActiveIdea[] | null
}

const contagem = (n: number, [singular, plural]: FerramentaDaConta['unidade']) =>
  `${n} ${n === 1 ? singular : plural}`

const maiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1)

/**
 * A etiqueta do cartão: "3 planos", "mais de 24 desenhos", "2 jogos, 1 publicado" e, sem nada,
 * "Nenhum plano ainda". Os publicados só com a leitura deles; sem a conta, "Músicas neste aparelho".
 */
export function etiquetaDaFerramenta(
  key: FerramentaComCriacoes,
  resumo: ResumoDaFerramenta,
): string {
  const ferramenta = FERRAMENTA[key]
  if (resumo.soNoAparelho) return `${maiuscula(ferramenta.unidade[1])} neste aparelho`
  if (resumo.total === 0 && !resumo.mais) return ferramenta.nenhum
  const quantos = resumo.mais
    ? `mais de ${resumo.total} ${ferramenta.unidade[1]}`
    : contagem(resumo.total, ferramenta.unidade)
  if (key !== 'estudio' || resumo.publicados == null) return quantos
  const publicados =
    resumo.publicados === 0
      ? 'nenhum publicado'
      : `${resumo.publicados} ${resumo.publicados === 1 ? 'publicado' : 'publicados'}`
  return `${quantos}, ${publicados}`
}

/** "Último: “Jogo da hora de dormir”, ontem" (o mais novo da página lida). */
export function ultimoDaFerramenta(resumo: ResumoDaFerramenta, now = new Date()): string | null {
  const ultimo = resumo.itens[0]
  return ultimo ? `Último: “${ultimo.nome}”, ${quandoFoi(ultimo.mudouEm, now)}` : null
}

/**
 * A coluna "Mudou em": "Hoje, 14:20", "Ontem, 21:05", "Sexta-feira, 10:12" na última semana e,
 * antes, o dia por extenso ("2 de dezembro"). Sempre no dia civil de São Paulo.
 */
export function mudouEm(iso: string, now = new Date(), timeZone = FUSO_PADRAO): string {
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) return ''
  const dias = diasEntre(value, now, timeZone)
  if (dias >= 7) return diaPorExtenso(iso, now, timeZone)
  const hora = new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)
  return `${maiuscula(quandoFoi(iso, now, timeZone))}, ${hora}`
}

/** Quantas linhas "Recentes" mostra (em Todas e em cada ferramenta). */
export const RECENTES_POR_VEZ = 6

/**
 * As criações das ferramentas que deu para ler, juntas e da mais nova para a mais antiga, com no
 * máximo `RECENTES_POR_VEZ` de cada ferramenta (o filtro de uma ferramenta ainda enche a tabela).
 */
export function juntarRecentes(resumos: ResumosDeCriar): ItemCriado[] {
  return COM_CRIACOES.flatMap((ferramenta) => {
    const resumo = resumos[ferramenta.key]
    return resumo.state === 'ok' ? resumo.value.itens.slice(0, RECENTES_POR_VEZ) : []
  }).sort((a, b) => b.mudouEm.localeCompare(a.mudouEm))
}

/** As ferramentas cuja leitura falhou ("Não deu para ler o Pinta agora."). */
export function ferramentasQueFalharam(resumos: ResumosDeCriar): FerramentaDaConta[] {
  return COM_CRIACOES.filter((ferramenta) => resumos[ferramenta.key].state !== 'ok')
}

/** As linhas de um filtro ("todas" ou uma ferramenta). */
export function recentesDoFiltro(
  itens: readonly ItemCriado[],
  filtro: FerramentaComCriacoes | 'todas',
): ItemCriado[] {
  return (filtro === 'todas' ? itens : itens.filter((item) => item.ferramenta === filtro)).slice(
    0,
    RECENTES_POR_VEZ,
  )
}

/**
 * A primeira ferramenta que abre, na ordem da prancha ("Nova criação"); `null` com todas fechadas
 * ou sem a leitura do acesso.
 */
export function novaCriacao(
  acesso: Record<FerramentaDeCriar, AcessoDaFerramenta>,
): Ferramenta | null {
  return FERRAMENTAS.find((ferramenta) => acesso[ferramenta.key].kind === 'aberta') ?? null
}

/** Quantos experimentos "Meus experimentos" mostra. */
export const EXPERIMENTOS_NA_PREVIA = 3

/** Os experimentos de todas as crianças, sem repetir, os mais novos primeiro. */
export function experimentosMaisNovos(
  listas: readonly (readonly Experimento[])[],
  quantos = EXPERIMENTOS_NA_PREVIA,
): Experimento[] {
  const unicos = new Map(listas.flat().map((item) => [item.demoId, item] as const))
  return [...unicos.values()].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, quantos)
}

/** "Biblioteca de lógica · terça-feira" (sem o nome da biblioteca, só quando foi). */
export function linhaDoExperimento(item: Experimento, now = new Date()): string {
  const quando = quandoFoi(item.criadoEm, now)
  return item.biblioteca ? `${item.biblioteca} · ${quando}` : maiuscula(quando)
}

/** Quantos jogos a prévia do Mural da família mostra. */
export const JOGOS_NA_PREVIA = 4

/** O selo do jogo: "Adulto · Mariana" ou "Criança · Sofia". */
export function seloDoJogo(jogo: Pick<JogoDaFamilia, 'autor' | 'nome'>): string {
  return `${jogo.autor === 'adulto' ? 'Adulto' : 'Criança'} · ${jogo.nome}`
}

/**
 * A moldura dos editores (lote D do Pensa do Família): a ferramenta aberta e as seis, lidas
 * daqui (nome, coleção e ação principal). A página da ferramenta passa ao cliente do member-shell,
 * que veste o cabeçalho marinho, a barra branca e o rodapé (`@sistemazero/ui/editor-frame`).
 */
export function molduraDoEditor(
  ferramenta: FerramentaDeCriar,
): Omit<EditorFrameInfo, 'onNavigate'> {
  return {
    tool: ferramenta,
    tools: FERRAMENTAS.map((item) => ({
      key: item.key,
      nome: item.nome,
      descricao: DESCRICAO_CURTA[item.key],
      href: item.href,
      colecao: item.colecao,
      acao: item.acao,
    })),
  }
}

/** A linha embaixo do nome no seletor "Ferramentas do Família". */
const DESCRICAO_CURTA: Record<FerramentaDeCriar, string> = {
  pensa: 'Ideias e planos',
  pinta: 'Desenhos',
  molda: 'Modelos 3D',
  estudio: 'Jogos',
  sonora: 'Músicas e sons',
  'meu-computador': 'Programas e digitação',
}
