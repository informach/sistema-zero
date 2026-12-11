import { describe, expect, it } from 'bun:test'
import {
  CONHECA_ALVOS,
  CONHECA_ROTEIROS,
  CONHECA_TEMAS,
  conhecaBlockIssue,
  conhecaParteIssue,
  estiloConheca,
} from './conheca'
import { isLearningManifest, lessonCompletionRequirements } from './index'
import { sectionCompletionIssues } from './section-progression'

describe('bloco Conheça a aula', () => {
  it('cada faixa tem o seu jeito, e sem faixa ficam as dicas', () => {
    expect(estiloConheca('faisca')).toBe('mostra')
    expect(estiloConheca('explorador')).toBe('tenta')
    for (const band of ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'])
      expect(estiloConheca(band)).toBe('dicas')
    expect(estiloConheca(null)).toBe('dicas')
  })

  it('cada tema tem roteiro com falas nos três jeitos, um adesivo e uma pergunta com uma certa', () => {
    for (const tema of CONHECA_TEMAS) {
      const roteiro = CONHECA_ROTEIROS[tema]
      expect(roteiro.tema).toBe(tema)
      expect(roteiro.passos.length).toBeGreaterThan(0)
      for (const passo of roteiro.passos) {
        expect(CONHECA_ALVOS).toContain(passo.alvo)
        for (const fala of Object.values(passo.fala)) expect(fala.length).toBeGreaterThan(0)
      }
      expect(roteiro.pergunta.opcoes.filter((o) => o.certa)).toHaveLength(1)
    }
  })

  it('guarda só o tema', () => {
    expect(conhecaBlockIssue({ kind: 'conheca', tema: 'video' })).toBeNull()
    expect(conhecaBlockIssue({ kind: 'conheca', tema: 'outro' })).toBe(
      'Escolha o que a criança vai conhecer.',
    )
    expect(conhecaBlockIssue({ kind: 'conheca', tema: 'video', extra: 1 })).toBe(
      'O bloco Conheça a aula só guarda o tema.',
    )
  })

  it('avisa quando a parte não tem o controle do tema', () => {
    expect(conhecaParteIssue('video', [{ content: { kind: 'rich_text' } }])).toBe(
      'Conheça o vídeo precisa de um vídeo na mesma parte.',
    )
    expect(conhecaParteIssue('video', [{ content: { kind: 'video' } }])).toBeNull()
    expect(
      conhecaParteIssue('jogo', [
        { content: { kind: 'interactive', activity: { type: 'experimentation' } } },
      ]),
    ).toBe('Conheça o jogo precisa de um jogo pronto na mesma parte.')
    expect(
      conhecaParteIssue('experiencia', [
        { content: { kind: 'interactive', activity: { type: 'experimentation' } } },
      ]),
    ).toBeNull()
    expect(conhecaParteIssue('estudio', [{ content: { kind: 'molda' } }])).toBeNull()
    expect(conhecaParteIssue('botoes', [])).toBeNull()
  })

  it('entra no manifesto portátil', () => {
    const manifest = {
      version: 5,
      courseSlug: 'curso',
      lessonSlug: 'aula',
      title: 'Aula',
      blocks: [{ key: 'conheca-1', content: { kind: 'conheca', tema: 'botoes' } }],
      sections: [
        {
          key: 'comeco',
          title: 'Começo',
          objective: '',
          intent: 'presentation',
          blockKeys: ['conheca-1'],
          workspaceKey: null,
          externalTool: null,
          pendingMedia: [],
          completion: { version: 1, blockIds: [] },
        },
      ],
    }
    expect(isLearningManifest(manifest)).toBe(true)
    expect(
      isLearningManifest({
        ...manifest,
        blocks: [{ key: 'conheca-1', content: { kind: 'conheca', tema: 'nada' } }],
      }),
    ).toBe(false)
  })

  it('nunca trava a aula nem vira critério de conclusão', () => {
    expect(
      lessonCompletionRequirements({
        blocks: [{ id: 'c', kind: 'conheca', content: { kind: 'conheca', tema: 'video' } }],
        completed: false,
      }),
    ).toEqual([])
    const issues = sectionCompletionIssues(
      [
        {
          id: 's1',
          title: 'Começo',
          objective: '',
          intent: 'presentation',
          blockIds: ['c'],
          workspaceBlockId: null,
          externalTool: null,
          pendingMedia: [],
          completion: { version: 1, blockIds: ['c'] },
        },
      ],
      [{ id: 'c', content: { kind: 'conheca', tema: 'video' } }],
    )
    expect(issues.map((i) => i.message)).toContain(
      'O Conheça a aula nunca trava a parte: escolha outro critério de conclusão.',
    )
  })
})
