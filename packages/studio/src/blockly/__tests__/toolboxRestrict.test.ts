import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { LearningProfile } from '#core'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { projectBlockTypes } from '../../core/projectDocument'
import { gameTwoDToolboxCategory } from '../../official-extensions/game-2d/blocks'
import { BLOCK_CATALOG } from '../blockCatalog'
import { categoryKey } from '../categoryNames'
import { classCategoryBlockTypes, functionCategoryBlockTypes } from '../paramsFlyout'
import { buildCoreToolbox, type ToolboxCategory } from '../toolbox'

/** Coleta TODOS os tipos de bloco da toolbox, em qualquer profundidade. */
function allBlockTypes(contents: readonly unknown[], out: string[] = []): string[] {
  for (const c of contents) {
    const node = c as { kind?: string; type?: string; contents?: readonly unknown[] }
    if (node.kind === 'block' && node.type) out.push(node.type)
    if (Array.isArray(node.contents)) allBlockTypes(node.contents, out)
  }
  return out
}

/** Nomes de categoria em qualquer profundidade. */
function categoryNames(contents: readonly unknown[], out: string[] = []): string[] {
  for (const c of contents) {
    const node = c as { kind?: string; name?: string; contents?: readonly unknown[] }
    // Pela CHAVE ("HTML"), não pelo nome de exibição ("Página · HTML", D3 de 11/2026).
    if (node.kind === 'category' && node.name) out.push(categoryKey(node.name))
    if (Array.isArray(node.contents)) categoryNames(node.contents, out)
  }
  return out
}

/** Categoria de extensão fake (Jogo 2D) com uma sub-categoria de 2 blocos. */
function fakeJogo2D(): ToolboxCategory {
  return {
    kind: 'category',
    name: 'Jogo 2D',
    colour: '#ec4899',
    contents: [
      {
        kind: 'category',
        name: '🕹️ Sprites',
        colour: '#ec4899',
        contents: [
          { kind: 'block', type: 'sz_g2d_create_sprite' },
          { kind: 'block', type: 'sz_g2d_move_sprite' },
        ],
      },
    ],
  }
}

describe('buildCoreToolbox — lista de blocos da aula (allowBlocks restritivo)', () => {
  it.each([
    'corre-dino',
    'desafio-primeiro-jogo',
  ])('os blocos exigidos nos manifestos de %s são acessíveis no perfil iniciante', (course) => {
    const prefix = course === 'corre-dino' ? 'corre-dino-' : 'desafio-'
    const files = listarArquivosAulas().filter(
      (name) => name.startsWith(prefix) && name.endsWith('.manifesto.json'),
    )
    // O Desafio tem quatro aulas desde 05/10/2026: a introdução passou a abrir o Dia 1.
    expect(files).toHaveLength(course === 'corre-dino' ? 13 : 4)
    const blocks = [
      ...new Set(
        files.flatMap((name) => {
          const manifest = JSON.parse(readFileSync(caminhoAula(name), 'utf8')) as {
            sections: Array<{
              completion?: { projectChecks?: Array<{ rule: { type: string; blockType?: string } }> }
            }>
          }
          return manifest.sections.flatMap(
            (section) =>
              section.completion?.projectChecks?.flatMap((check) =>
                check.rule.type === 'usesBlock' && check.rule.blockType
                  ? [check.rule.blockType]
                  : [],
              ) ?? [],
          )
        }),
      ),
    ]
    expect(blocks.length).toBeGreaterThan(0)
    const offered = allBlockTypes(
      buildCoreToolbox([gameTwoDToolboxCategory], { level: 'iniciante-2d', allowBlocks: blocks })
        .contents,
    )
    expect(blocks.filter((type) => !offered.includes(type))).toEqual([])
    expect(offered.some((type) => type.startsWith('sz_gk_'))).toBe(false)
  })
  it('Meu Jeito: os blocos exigidos nos objetivos estão na paleta da aula e são oferecidos', () => {
    // O curso reescrito (29/11/2026): Estúdio nas Aulas 1, 6, 7 e 8, com objetivos de verdade; as
    // Aulas 2 a 5 são de Pinta, sem bloco de Estúdio nem objetivo de projeto.
    const files = listarArquivosAulas()
      .filter((name) => name.startsWith('meu-jeito-') && name.endsWith('.manifesto.json'))
      .sort()
    expect(files).toHaveLength(8)
    const comEstudio: string[] = []
    for (const name of files) {
      const manifest = JSON.parse(readFileSync(caminhoAula(name), 'utf8')) as {
        blocks: Array<{ content?: { kind?: string; level?: string; allowBlocks?: string[] } }>
        sections: Array<{
          completion?: { projectChecks?: Array<{ rule: { type: string; blockType?: string } }> }
        }>
      }
      const studio = manifest.blocks.find((b) => b.content?.kind === 'studio')?.content
      const checks = manifest.sections.flatMap((s) => s.completion?.projectChecks ?? [])
      if (!studio) {
        expect(checks).toEqual([])
        continue
      }
      comEstudio.push(name)
      expect(studio.level).toBe('iniciante-2d')
      const allowBlocks = studio.allowBlocks ?? []
      const required = [
        ...new Set(
          checks.flatMap((check) =>
            check.rule.type === 'usesBlock' && check.rule.blockType ? [check.rule.blockType] : [],
          ),
        ),
      ]
      expect(required.length, name).toBeGreaterThan(0)
      expect(required.filter((type) => !allowBlocks.includes(type))).toEqual([])
      const offered = allBlockTypes(
        buildCoreToolbox([gameTwoDToolboxCategory], { level: 'iniciante-2d', allowBlocks })
          .contents,
      )
      expect(required.filter((type) => !offered.includes(type))).toEqual([])
      expect(offered.some((type) => type.startsWith('sz_gk_'))).toBe(false)
    }
    expect(comEstudio).toEqual([
      'meu-jeito-aula-01.manifesto.json',
      'meu-jeito-aula-06.manifesto.json',
      'meu-jeito-aula-07.manifesto.json',
      'meu-jeito-aula-08.manifesto.json',
    ])
  })
  it('mantém os blocos deste jogo editáveis sem oferecer extensões ausentes', () => {
    const profile: LearningProfile = {
      level: 'iniciante-2d',
      allowBlocks: ['sz_val_number'],
      projectTools: ['sz_g2d_set_position', 'sz_js_const_create', 'sz_gk_setup'],
      currentBlockTypes: ['sz_g2d_set_position', 'sz_js_const_create', 'sz_gk_setup'],
    }
    const toolbox = buildCoreToolbox([gameTwoDToolboxCategory], profile)
    const category = toolbox.contents.find((entry) => entry.name === '🧰 Blocos deste jogo')
    expect(category && 'contents' in category ? allBlockTypes(category.contents) : []).toEqual(
      expect.arrayContaining(['sz_js_const_create', 'sz_g2d_set_position']),
    )
    const types = allBlockTypes(toolbox.contents)
    expect(types).not.toContain('sz_gk_setup')
    expect(types).not.toContain('sz_g2d_create_sprite')
  })
  it('atualiza Blocos deste jogo conforme as instâncias restantes no projeto', () => {
    const html = { type: 'sz_html_h1', id: 'html-1' }
    const css = { type: 'sz_css_text_color', id: 'css-1' }
    const state = (blocks: unknown[]) => ({ blocks: { blocks } })
    const profileFor = (blocks: unknown[]): LearningProfile => ({
      level: 'iniciante-2d',
      allowBlocks: ['sz_val_number'],
      projectTools: ['sz_html_h1', 'sz_css_text_color'],
      currentBlockTypes: projectBlockTypes(state(blocks)),
    })
    const categoryTypes = (blocks: unknown[]) => {
      const category = buildCoreToolbox([], profileFor(blocks)).contents.find(
        (entry) => entry.name === '🧰 Blocos deste jogo',
      )
      return category && 'contents' in category ? allBlockTypes(category.contents) : []
    }

    expect(categoryTypes([html, css])).toEqual(['sz_html_h1', 'sz_css_text_color'])
    expect(categoryTypes([html])).toEqual(['sz_html_h1'])
    expect(categoryTypes([])).toEqual([])
    expect(categoryTypes([html, { ...html, id: 'html-2' }])).toEqual(['sz_html_h1'])
  })
  it('não mantém CSS e Canvas na paleta só pelo histórico de ferramentas', () => {
    const categories = categoryNames(
      buildCoreToolbox([], {
        level: 'iniciante-2d',
        allowBlocks: ['sz_val_number'],
        projectTools: ['sz_css_text_color', 'sz_canvas_clear'],
        currentBlockTypes: ['sz_frame_start'],
      }).contents,
    )
    expect(categories).not.toContain('CSS')
    expect(categories).not.toContain('Canvas')
  })
  it('mostra SÓ os blocos CORE listados (+ frames sempre)', () => {
    const profile: LearningProfile = {
      level: 'avancado-3d',
      allowBlocks: ['sz_html_h1', 'sz_val_number'],
    }
    const types = allBlockTypes(buildCoreToolbox([], profile).contents)
    expect(types).toContain('sz_html_h1')
    expect(types).toContain('sz_val_number')
    // 🗂️ Áreas do projeto seguem SEMPRE visíveis.
    expect(types).toContain('sz_frame_structure')
    // Um bloco NÃO listado some, mesmo cabendo no nível.
    expect(types).not.toContain('sz_html_p')
  })

  it('restringe TAMBÉM as categorias de extensão (só os listados)', () => {
    const profile: LearningProfile = {
      level: 'iniciante-2d',
      allowBlocks: ['sz_g2d_create_sprite'],
    }
    const types = allBlockTypes(buildCoreToolbox([fakeJogo2D()], profile).contents)
    expect(types).toContain('sz_g2d_create_sprite') // listado
    expect(types).not.toContain('sz_g2d_move_sprite') // não listado → some
  })

  it('extensão SEM nenhum bloco listado some inteira', () => {
    const profile: LearningProfile = { level: 'iniciante-2d', allowBlocks: ['sz_html_h1'] }
    const names = categoryNames(buildCoreToolbox([fakeJogo2D()], profile).contents)
    expect(names).not.toContain('Jogo 2D')
  })

  it('SEM lista, a extensão entra como veio (sem restrição)', () => {
    const profile: LearningProfile = { level: 'avancado-3d' }
    const types = allBlockTypes(buildCoreToolbox([fakeJogo2D()], profile).contents)
    expect(types).toContain('sz_g2d_create_sprite')
    expect(types).toContain('sz_g2d_move_sprite')
  })

  it('categoria CORE sem bloco listado some (poda de vazias)', () => {
    const profile: LearningProfile = { level: 'avancado-3d', allowBlocks: ['sz_html_h1'] }
    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).toContain('HTML') // tem o h1
    expect(names).not.toContain('CSS') // sem bloco listado → some
    expect(names).not.toContain('Programação') // idem
  })

  it('sub-categoria de extensão sem bloco listado some (mantém a irmã com bloco)', () => {
    const ext: ToolboxCategory = {
      kind: 'category',
      name: 'Jogo 2D',
      colour: '#ec4899',
      contents: [
        {
          kind: 'category',
          name: '🕹️ Sprites',
          colour: '#ec4899',
          contents: [{ kind: 'block', type: 'sz_g2d_create_sprite' }],
        },
        {
          kind: 'category',
          name: '🌍 Física',
          colour: '#ec4899',
          contents: [{ kind: 'block', type: 'sz_g2d_gravity' }],
        },
      ],
    }
    const profile: LearningProfile = {
      level: 'iniciante-2d',
      allowBlocks: ['sz_g2d_create_sprite'],
    }
    const names = categoryNames(buildCoreToolbox([ext], profile).contents)
    expect(names).toContain('🕹️ Sprites') // tem o bloco listado
    expect(names).not.toContain('🌍 Física') // sem bloco listado → some
  })

  it('filtra bloco a bloco os flyouts dinâmicos de Funções e Classes', () => {
    const onlyFunction: LearningProfile = {
      level: 'iniciante-2d',
      allowBlocks: ['sz_js_function'],
    }
    expect(functionCategoryBlockTypes(onlyFunction)).toEqual(['sz_js_function'])

    const onlyConstructor: LearningProfile = {
      level: 'iniciante-2d',
      allowBlocks: ['sz_js_constructor'],
    }
    expect(classCategoryBlockTypes(onlyConstructor)).toEqual(['sz_js_constructor'])
  })

  it('não cria Classes fantasma para blocos legados que já saíram da oferta', () => {
    const profile: LearningProfile = {
      level: 'avancado-3d',
      allowBlocks: ['sz_js_call_method'],
    }
    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).not.toContain('🏛️ Classes')
    expect(BLOCK_CATALOG.some((entry) => entry.type === 'sz_js_call_method')).toBe(false)
  })

  it('oferece retorno e parâmetro somente em Funções, sem duplicar Classes', () => {
    const profile: LearningProfile = {
      level: 'avancado-3d',
      allowBlocks: ['sz_js_function', 'sz_js_return', 'sz_val_arg'],
    }
    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).toContain('🧩 Funções')
    expect(names).not.toContain('🏛️ Classes')
    expect(functionCategoryBlockTypes(profile)).toEqual(['sz_js_function', 'sz_js_return'])
    expect(classCategoryBlockTypes(profile)).toEqual([])

    expect(BLOCK_CATALOG.filter((entry) => entry.type === 'sz_js_return')).toEqual([
      expect.objectContaining({ category: 'Funções' }),
    ])
    expect(BLOCK_CATALOG.filter((entry) => entry.type === 'sz_val_arg')).toEqual([
      expect.objectContaining({ category: 'Funções' }),
    ])
  })

  it('não mostra uma categoria Funções vazia quando só o parâmetro contextual foi liberado', () => {
    const profile: LearningProfile = {
      level: 'avancado-3d',
      allowBlocks: ['sz_val_arg'],
    }

    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).not.toContain('🧩 Funções')
    expect(names).not.toContain('Programação')
    expect(functionCategoryBlockTypes(profile)).toEqual([])
  })

  it('mantém Funções acessível para parâmetros de métodos em aulas restritas', () => {
    const profile: LearningProfile = {
      level: 'avancado-3d',
      allowBlocks: ['sz_js_class', 'sz_js_class_method', 'sz_val_arg'],
    }

    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).toContain('🧩 Funções')
    expect(names).toContain('🏛️ Classes')
  })

  it('mantém o flyout contextual de Funções quando a aula libera somente Classes', () => {
    const profile: LearningProfile = {
      level: 'iniciante-2d',
      allowCategories: ['Classes'],
    }

    const names = categoryNames(buildCoreToolbox([], profile).contents)
    expect(names).toContain('Programação')
    expect(names).toContain('🧩 Funções')
    expect(names).toContain('🏛️ Classes')
    expect(functionCategoryBlockTypes(profile)).toEqual([])
  })
})
