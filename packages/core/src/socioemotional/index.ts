/**
 * Competências socioemocionais que a autoria marca em cursos, aulas e atividades (Guia de perfis
 * pedagógicos, seção "Competências socioemocionais", e proposta de trilhas, tela A4). Aparecem como
 * prática registrada, nunca como nota, diagnóstico ou medida de personalidade.
 */
import { z } from 'zod'

export const SOCIOEMOTIONAL_DOMAINS = [
  'autoconhecimento',
  'emocoes-e-desafios',
  'outras-pessoas',
  'relacoes',
  'decisoes',
] as const
export type SocioemotionalDomain = (typeof SOCIOEMOTIONAL_DOMAINS)[number]

export const SOCIOEMOTIONAL_DOMAIN_LABELS: Readonly<Record<SocioemotionalDomain, string>> = {
  autoconhecimento: 'Conhecer a si e comunicar necessidades e emoções',
  'emocoes-e-desafios': 'Lidar com emoções, erros e desafios',
  'outras-pessoas': 'Compreender outras pessoas e respeitar diferenças',
  relacoes: 'Construir relações, cooperar e resolver conflitos',
  decisoes: 'Tomar decisões responsáveis e desenvolver autonomia',
}

export const SOCIOEMOTIONAL_SKILLS = [
  'reconhecer-o-que-sente',
  'persistir-diante-do-erro',
  'pedir-ajuda',
  'considerar-o-outro',
  'esperar-a-vez',
  'rever-uma-decisao',
] as const
export type SocioemotionalSkill = (typeof SOCIOEMOTIONAL_SKILLS)[number]
export const SocioemotionalSkillSchema = z.enum(SOCIOEMOTIONAL_SKILLS)
export const SocioemotionalSkillSetSchema = z
  .array(SocioemotionalSkillSchema)
  .max(SOCIOEMOTIONAL_SKILLS.length)
  .refine((values) => new Set(values).size === values.length, 'Competência repetida.')

export interface SocioemotionalSkillDefinition {
  readonly skill: SocioemotionalSkill
  readonly label: string
  readonly domain: SocioemotionalDomain
}

export const SOCIOEMOTIONAL_SKILL_DEFINITIONS: Readonly<
  Record<SocioemotionalSkill, SocioemotionalSkillDefinition>
> = {
  'reconhecer-o-que-sente': {
    skill: 'reconhecer-o-que-sente',
    label: 'Reconhecer o que sente',
    domain: 'autoconhecimento',
  },
  'persistir-diante-do-erro': {
    skill: 'persistir-diante-do-erro',
    label: 'Persistir diante do erro',
    domain: 'emocoes-e-desafios',
  },
  'pedir-ajuda': { skill: 'pedir-ajuda', label: 'Pedir ajuda', domain: 'emocoes-e-desafios' },
  'considerar-o-outro': {
    skill: 'considerar-o-outro',
    label: 'Considerar o outro',
    domain: 'outras-pessoas',
  },
  'esperar-a-vez': {
    skill: 'esperar-a-vez',
    label: 'Esperar a vez e combinar regras',
    domain: 'relacoes',
  },
  'rever-uma-decisao': {
    skill: 'rever-uma-decisao',
    label: 'Rever uma decisão',
    domain: 'decisoes',
  },
}

export function isSocioemotionalSkill(value: unknown): value is SocioemotionalSkill {
  return typeof value === 'string' && (SOCIOEMOTIONAL_SKILLS as readonly string[]).includes(value)
}
