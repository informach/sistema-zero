import {
  INSTITUTION_STAFF_ROLE_LABELS,
  SCHOOL_STAFF_ROLES,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'

/**
 * As áreas do app Escola e quem vê cada uma (canvas "Sistema Zero Escola", 04/12/2026). Puro: o
 * menu, o proxy (prefixos protegidos), as páginas e os testes leem daqui.
 *
 * - **Gestão:** Visão da unidade, Turmas, Alunos e famílias, Atividades, Trilhas, Formação e o
 *   grupo UNIDADE (Equipe, Tablets e crachás, Contrato e vagas, Relatórios).
 * - **Coordenação** (tabela "Quem entra no Escola" do canvas): tudo o que a gestão vê, menos o
 *   contrato com as cobranças e a equipe.
 * - **Professor:** Turmas, Atividades, Trilhas e Formação.
 *
 * A Ajuda fica no pé do menu, para todos. As telas de verdade chegam nas etapas A2 (gestão) e A3
 * (professor); até lá cada área mostra o título e o que vem.
 */
export const ESCOLA_SECTIONS = [
  'unidade',
  'turmas',
  'alunos',
  'atividades',
  'oficinas',
  'trilhas',
  'formacao',
  'equipe',
  'tablets',
  'contrato',
  'relatorios',
  'ajuda',
] as const
export type EscolaSection = (typeof ESCOLA_SECTIONS)[number]

const ALL: readonly SchoolStaffRole[] = SCHOOL_STAFF_ROLES
const UNIT_TEAM: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']

interface SectionDefinition {
  href: string
  /** O nome no menu. */
  label: string
  /** O título da página (o professor vê "Minhas turmas", como no P1). */
  title: (role: SchoolStaffRole) => string
  /** O que a área vai mostrar, numa frase. */
  summary: (role: SchoolStaffRole) => string
  roles: readonly SchoolStaffRole[]
}

const SECTIONS: Record<EscolaSection, SectionDefinition> = {
  unidade: {
    href: '/unidade',
    label: 'Visão da unidade',
    title: () => 'Visão da unidade',
    summary: () =>
      'Aqui vão aparecer as vagas em uso, quem estudou na semana, as turmas e o que pede a sua atenção.',
    roles: UNIT_TEAM,
  },
  turmas: {
    href: '/turmas',
    label: 'Turmas',
    title: (role) => (role === 'professor' ? 'Minhas turmas' : 'Turmas'),
    summary: (role) =>
      role === 'professor'
        ? 'Aqui vão aparecer as suas turmas, a atividade em andamento de cada uma e quem já começou e concluiu.'
        : 'Aqui você vai criar as turmas do ano, escolher o professor de cada uma e ver quantos alunos cada turma tem.',
    roles: ALL,
  },
  alunos: {
    href: '/alunos',
    label: 'Alunos e famílias',
    title: () => 'Alunos e famílias',
    summary: () =>
      'Aqui você vai cadastrar os alunos pela planilha, emitir os bilhetes e acompanhar o primeiro acesso das famílias.',
    roles: UNIT_TEAM,
  },
  atividades: {
    href: '/atividades',
    label: 'Atividades',
    title: () => 'Atividades',
    summary: () =>
      'Aqui vão aparecer as atividades das bibliotecas que a escola contratou, para atribuir às turmas.',
    roles: ALL,
  },
  // Oficinas da escola E-9: quem conduz, o que a escola escolheu e a agenda. O serviço das escolas
  // decide o que cada um faz (a gestão e a coordenação organizam; o professor, pela delegação).
  oficinas: {
    href: '/oficinas',
    label: 'Oficinas',
    title: () => 'Oficinas',
    summary: () =>
      'Aqui vão aparecer as oficinas do contrato: quem conduz, o curso escolhido e a agenda de cada turma.',
    roles: ALL,
  },
  // Trilhas por faixa (U3): as trilhas da faixa das turmas, no lugar da Jornada do Criador.
  trilhas: {
    href: '/trilhas',
    label: 'Trilhas',
    title: () => 'Trilhas',
    summary: () =>
      'Aqui vão aparecer as trilhas da faixa das suas turmas, para fazer cada item com a sua conta e atribuir às turmas.',
    roles: ALL,
  },
  formacao: {
    href: '/formacao',
    label: 'Formação',
    title: () => 'Formação',
    summary: () =>
      'Aqui vão aparecer as trilhas da formação, os encontros com a equipe do Sistema Zero e o seu certificado.',
    roles: ALL,
  },
  equipe: {
    href: '/equipe',
    label: 'Equipe',
    title: () => 'Equipe',
    summary: () =>
      'Aqui você vai convidar a coordenação e os professores. O plano tem até 4 professores por unidade.',
    roles: ['gestao'],
  },
  tablets: {
    href: '/tablets',
    label: 'Tablets e crachás',
    title: () => 'Tablets e crachás',
    summary: () =>
      'Aqui você vai registrar os tablets da escola e imprimir os crachás que os alunos usam para entrar.',
    roles: UNIT_TEAM,
  },
  contrato: {
    href: '/contrato',
    label: 'Contrato e vagas',
    title: () => 'Contrato e vagas',
    summary: () =>
      'Aqui vão aparecer as vagas do contrato, o preço de cada faixa, as cobranças do mês por Pix e as notas fiscais.',
    roles: ['gestao'],
  },
  relatorios: {
    href: '/relatorios',
    label: 'Relatórios',
    title: () => 'Relatórios',
    summary: () =>
      'Aqui vão aparecer os relatórios da unidade, com as habilidades praticadas e os códigos da BNCC Computação.',
    roles: UNIT_TEAM,
  },
  ajuda: {
    href: '/ajuda',
    label: 'Ajuda',
    title: () => 'Ajuda',
    summary: () =>
      'Aqui vão aparecer as respostas para as dúvidas mais comuns e o jeito de falar com a equipe do Sistema Zero.',
    roles: ALL,
  },
}

/** O corpo do menu e o grupo da unidade (a Ajuda fica no pé, fora dos grupos). */
const MAIN_SECTIONS: readonly EscolaSection[] = [
  'unidade',
  'turmas',
  'alunos',
  'atividades',
  'oficinas',
  'trilhas',
  'formacao',
]
const UNIT_SECTIONS: readonly EscolaSection[] = ['equipe', 'tablets', 'contrato', 'relatorios']

export interface EscolaMenuItem {
  section: EscolaSection
  href: string
  label: string
}

export interface EscolaMenuGroup {
  /** `null` no corpo do menu; `Unidade` no grupo da unidade. */
  label: string | null
  items: EscolaMenuItem[]
}

export function sectionAllowed(role: SchoolStaffRole, section: EscolaSection): boolean {
  return SECTIONS[section].roles.includes(role)
}

function itemOf(section: EscolaSection): EscolaMenuItem {
  return { section, href: SECTIONS[section].href, label: SECTIONS[section].label }
}

/** Os grupos do menu de quem tem este papel, na ordem do canvas. */
export function escolaMenu(role: SchoolStaffRole): EscolaMenuGroup[] {
  const pick = (sections: readonly EscolaSection[]) =>
    sections.filter((section) => sectionAllowed(role, section)).map(itemOf)
  const groups: EscolaMenuGroup[] = [{ label: null, items: pick(MAIN_SECTIONS) }]
  const unit = pick(UNIT_SECTIONS)
  if (unit.length > 0) groups.push({ label: 'Unidade', items: unit })
  return groups
}

/** O item de Ajuda do pé do menu. */
export const ESCOLA_HELP_ITEM: EscolaMenuItem = itemOf('ajuda')

/** A primeira tela de cada papel: a gestão abre a unidade (G3), o professor as turmas (P1). */
export function escolaHome(role: SchoolStaffRole): string {
  return role === 'professor' ? SECTIONS.turmas.href : SECTIONS.unidade.href
}

/** A área aberta, pelo endereço (a própria área ou uma página dentro dela). */
export function activeSection(pathname: string): EscolaSection | null {
  return (
    ESCOLA_SECTIONS.find((section) => {
      const href = SECTIONS[section].href
      return pathname === href || pathname.startsWith(`${href}/`)
    }) ?? null
  )
}

export function sectionHref(section: EscolaSection): string {
  return SECTIONS[section].href
}

export function sectionTitle(section: EscolaSection, role: SchoolStaffRole): string {
  return SECTIONS[section].title(role)
}

export function sectionSummary(section: EscolaSection, role: SchoolStaffRole): string {
  return SECTIONS[section].summary(role)
}

/** Os prefixos da área logada (o proxy manda para o login quem chega sem sessão). */
export const ESCOLA_PROTECTED_PREFIXES: readonly string[] = ESCOLA_SECTIONS.map(sectionHref)

/** O papel como aparece no cartão da pessoa, no pé do menu. */
export function roleLabel(role: SchoolStaffRole): string {
  return INSTITUTION_STAFF_ROLE_LABELS[role]
}
