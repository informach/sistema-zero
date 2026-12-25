import { describe, expect, it } from 'bun:test'
import { en as editorVocabulary } from './editor/en'
import { en } from './en'
import { acrescentarIngles, createTranslator, type Locale, ptBR, t, translate } from './index'
import * as ingles from './ingles'
import { createSharedTranslator } from './shared'

acrescentarIngles(ingles)

describe('i18n t()', () => {
  it('substitui placeholders {nome} pelas vars', () => {
    expect(t('projects.importWarn.locked', { names: 'X' })).toContain('X')
  })

  it('cai em pt-BR (sem lançar) quando o locale está fora do enum (C1)', () => {
    const locale = 'fr-FR' as unknown as Locale
    expect(() => translate(locale, 'project.new')).not.toThrow()
    // Renderiza o texto pt-BR em vez da chave crua.
    expect(translate(locale, 'project.new')).toBe('Novo projeto')
    // Chave inexistente continua devolvendo a própria chave (não lança).
    expect(translate(locale, 'chave.que.nao.existe')).toBe('chave.que.nao.existe')
  })

  it('cria tradutores independentes para português e inglês', () => {
    const pt = createTranslator('pt-BR')
    const english = createTranslator('en')

    expect(pt('mode.blocks')).toBe('Blocos')
    expect(english('mode.blocks')).toBe('Blocks')
  })

  it('mantém os dicionários com as mesmas chaves', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ptBR).sort())
  })

  it('preserva textos compartilhados e reserva o vocabulário do editor para o tradutor completo', () => {
    for (const [locale, dictionary] of [
      ['pt-BR', ptBR],
      ['en', en],
    ] as const) {
      const shared = createSharedTranslator(locale)
      const full = createTranslator(locale)
      for (const [key, text] of Object.entries(dictionary)) {
        expect(full(key)).toBe(text)
        expect(shared(key)).toBe(
          key.startsWith('pro.') || Object.hasOwn(editorVocabulary, key) ? key : text,
        )
      }
      expect(shared('projects.importWarn.locked', { names: 'Jogo 2D' })).toBe(
        full('projects.importWarn.locked', { names: 'Jogo 2D' }),
      )
    }
    expect(createSharedTranslator('fr' as Locale)('project.new')).toBe('Novo projeto')
    expect(t('pro.files')).toBe('Arquivos')
    expect(createTranslator('en')('pro.files')).toBe('Files')
  })

  it('nenhuma frase em português tem travessão', () => {
    const comTravessao = (dict: Record<string, string>) =>
      Object.entries(dict)
        .filter(([, texto]) => texto.includes('—'))
        .map(([chave]) => chave)
    // Anti-vácuo: a régua acha o travessão quando ele existe, e o dicionário veio inteiro.
    expect(comTravessao({ ok: 'Pronto.', ruim: 'Pronto — feito.' })).toEqual(['ruim'])
    expect(Object.keys(ptBR).length).toBeGreaterThan(100)
    expect(comTravessao(ptBR)).toEqual([])
  })
})

it('terminal and import dialogs load with the editor while both full translators remain complete', () => {
  expect(createTranslator('pt-BR')('moldaScenes.title')).toBe('Cenários')
  expect(createTranslator('en')('moldaScenes.title')).toBe('Scenes')
  for (const locale of ['pt-BR', 'en'] as const) {
    for (const key of [
      'terminal.intro.open',
      'terminal.commands.install',
      'terminal.restart',
      'pintaImport.titleCenario',
      'moldaImport.title',
      'teamImport.title',
    ]) {
      expect(createSharedTranslator(locale)(key)).toBe(key)
      expect(createTranslator(locale)(key)).not.toBe(key)
    }
    expect(createSharedTranslator(locale)('moldaScenes.title')).toBe('moldaScenes.title')
    expect(createSharedTranslator(locale)('project.new')).toBe(
      createTranslator(locale)('project.new'),
    )
  }
})
