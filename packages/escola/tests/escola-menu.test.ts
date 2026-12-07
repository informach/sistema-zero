import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  activeSection,
  ESCOLA_PROTECTED_PREFIXES,
  ESCOLA_SECTIONS,
  escolaHome,
  escolaMenu,
  sectionAllowed,
  sectionHref,
  sectionSummary,
  sectionTitle,
} from '../src/lib/escola-menu'

const APP = join(import.meta.dir, '..', 'src', 'app')
const labels = (role: Parameters<typeof escolaMenu>[0]) =>
  escolaMenu(role).map((group) => ({
    label: group.label,
    items: group.items.map((item) => item.label),
  }))

describe('menu do Escola por função (canvas G3 e P1)', () => {
  test('a gestão vê o corpo do menu e o grupo UNIDADE inteiro', () => {
    expect(labels('gestao')).toEqual([
      {
        label: null,
        items: [
          'Visão da unidade',
          'Turmas',
          'Alunos e famílias',
          'Atividades',
          'Oficinas',
          'Trilhas',
          'Formação',
        ],
      },
      {
        label: 'Unidade',
        items: ['Equipe', 'Tablets e crachás', 'Contrato e vagas', 'Relatórios'],
      },
    ])
  })

  test('o professor vê só Turmas, Atividades, Oficinas, Trilhas e Formação, sem o grupo da unidade', () => {
    expect(labels('professor')).toEqual([
      { label: null, items: ['Turmas', 'Atividades', 'Oficinas', 'Trilhas', 'Formação'] },
    ])
  })

  test('a coordenação vê o da gestão menos a equipe e o contrato (tabela do canvas)', () => {
    expect(labels('coordenacao')).toEqual([
      {
        label: null,
        items: [
          'Visão da unidade',
          'Turmas',
          'Alunos e famílias',
          'Atividades',
          'Oficinas',
          'Trilhas',
          'Formação',
        ],
      },
      { label: 'Unidade', items: ['Tablets e crachás', 'Relatórios'] },
    ])
  })

  test('a área de outra função fica fechada; a Ajuda é de todos', () => {
    expect(sectionAllowed('professor', 'contrato')).toBe(false)
    expect(sectionAllowed('professor', 'alunos')).toBe(false)
    expect(sectionAllowed('professor', 'unidade')).toBe(false)
    expect(sectionAllowed('coordenacao', 'contrato')).toBe(false)
    expect(sectionAllowed('coordenacao', 'equipe')).toBe(false)
    expect(sectionAllowed('gestao', 'contrato')).toBe(true)
    for (const role of ['gestao', 'coordenacao', 'professor'] as const)
      expect(sectionAllowed(role, 'ajuda')).toBe(true)
  })

  test('a primeira tela: unidade para a gestão e a coordenação, turmas para o professor', () => {
    expect(escolaHome('gestao')).toBe('/unidade')
    expect(escolaHome('coordenacao')).toBe('/unidade')
    expect(escolaHome('professor')).toBe('/turmas')
  })

  test('a área aberta sai do endereço, inclusive das páginas de dentro', () => {
    expect(activeSection('/turmas')).toBe('turmas')
    expect(activeSection('/turmas/5a')).toBe('turmas')
    expect(activeSection('/turmasx')).toBeNull()
    expect(activeSection('/')).toBeNull()
    // Trilhas por faixa (U3): a área Trilhas tomou o lugar da Jornada.
    expect(activeSection('/trilhas/cursos/a-chave')).toBe('trilhas')
    expect(activeSection('/jornada')).toBeNull()
  })

  test('cada área tem título, frase em português e página no app', () => {
    for (const section of ESCOLA_SECTIONS) {
      const href = sectionHref(section)
      expect(ESCOLA_PROTECTED_PREFIXES).toContain(href)
      const page = join(APP, '(escola)', href.slice(1), 'page.tsx')
      expect({ section, page: existsSync(page) }).toEqual({ section, page: true })
      expect(readFileSync(page, 'utf8')).toContain(`requireEscolaSection('${section}')`)
      for (const role of ['gestao', 'coordenacao', 'professor'] as const) {
        expect(sectionTitle(section, role).length).toBeGreaterThan(2)
        const summary = sectionSummary(section, role)
        expect(summary.endsWith('.')).toBe(true)
        // Sem travessão nem texto de enchimento.
        expect(/[—–]|lorem/i.test(summary)).toBe(false)
      }
    }
    expect(sectionTitle('turmas', 'professor')).toBe('Minhas turmas')
    expect(sectionTitle('turmas', 'gestao')).toBe('Turmas')
  })
})
