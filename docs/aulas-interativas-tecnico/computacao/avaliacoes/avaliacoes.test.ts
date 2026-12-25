import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../../../../packages/core/src/activity-attempts'
import { evaluateActivityInteraction } from '../../../../packages/core/src/activity-interactions/evaluate'
import { diagnoseActivityDraft } from '../../../../packages/core/src/activity-library'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../packages/core/src/activity-library/learner'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '../../../../packages/core/src/activity-manifests'
import type { AgeBand } from '../../../../packages/core/src/age-bands'
import {
  bnccSkillAppliesToBand,
  bnccSkillsForBand,
  findBnccSkill,
} from '../../../../packages/core/src/bncc'
import {
  JOGOS_DE_COMPUTACAO,
  jogoDaHabilidade,
} from '../../../../packages/member-shell/src/components/activity-library/explorador-simulado/treino-computacao'
import { type Questao, questoes } from './questoes'
import { segundaProva } from './segunda-prova'

const provas = [
  ...Object.entries(questoes).map(([band, daFaixa]) => [band, false, daFaixa] as const),
  ...Object.entries(segundaProva).map(([band, daFaixa]) => [band, true, daFaixa] as const),
] as readonly (readonly [band: AgeBand, segunda: boolean, daFaixa: readonly Questao[]])[]
const nomeDa = (band: string, segunda: boolean) => band + (segunda ? ' · segunda prova' : '')

for (const [band, segunda, daFaixa] of provas) {
  test('encerramento de Computação · ' + nomeDa(band, segunda), () => {
    const faisca = band === 'faisca'
    const slug = 'computacao-' + band + (faisca ? '-desafio-final' : '-simulado-final')
    const file = resolve(
      import.meta.dir,
      '../../../aulas-interativas',
      band,
      'computacao/avaliacoes',
      slug + '.json',
    )
    const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
    if (manifest.kind !== 'library') throw Error('Manifesto precisa conter uma biblioteca')
    expect(manifest.library.slug).toBe(slug)
    expect(manifest.activities).toHaveLength(1)
    const draft = materializeActivityManifestContent(manifest.activities[0]!.content, () =>
      randomUUID(),
    )
    const { content, issues } = diagnoseActivityDraft(draft, manifest.library)
    if (!content) throw Error(JSON.stringify(issues))
    expect(content.record).toMatchObject({ ageBand: band, learningArea: 'computacao' })
    // A segunda prova é a segunda forma de casa. A biblioteca segue com uma atividade só.
    const chaves = manifest.activities[0]!.content.variants.map(({ key }) => key)
    expect(chaves).toEqual(
      band in segundaProva ? ['familia', 'familia-segunda', 'educador'] : ['familia', 'educador'],
    )
    expect(content.variants.map((variant) => variant.audience)).toEqual(
      chaves.map((key) => (key === 'educador' ? 'professional' : 'home')),
    )
    expect(content.curricularReferences.map((ref) => ref.code)).toEqual([
      ...new Set([
        ...daFaixa.map(({ codigo }) => codigo),
        ...daFaixa.flatMap(({ outras }) => outras ?? []),
      ]),
    ])
    for (const { code } of content.curricularReferences) {
      const skill = findBnccSkill(code)
      expect(skill?.document).toBe('computacao')
      expect(
        skill &&
          (band === 'realizador'
            ? skill.years.includes('em')
            : bnccSkillAppliesToBand(skill, band)),
      ).toBe(true)
    }
    const formas = content.variants.filter(
      (_, i) => (chaves[i] === 'familia-segunda') === segunda && chaves[i],
    )
    expect(formas).toHaveLength(segunda ? 1 : 2)
    for (const variant of formas) {
      expect(deriveCompletionPolicy(content, variant.id)?.interactionMode).toBe(
        faisca ? 'mastery' : 'assessment',
      )
      expect(variant.steps).toHaveLength(daFaixa.length)
      const learner = toLearnerActivityContent(content, variant.id)
      const review = toActivityAssessmentReview(content, variant.id)
      expect(review).toHaveLength(faisca ? 0 : variant.steps.length)
      for (const [i, step] of variant.steps.entries()) {
        const workspace = learner?.steps[i]?.workspace
        if (workspace?.kind !== 'interactive' || step.workspace?.kind !== 'interactive')
          throw Error('Etapa interativa ausente')
        expect(workspace.interaction).not.toHaveProperty('solution')
        const interaction = step.workspace.interaction
        const { codigo, enunciado, certa, erradas } = daFaixa[i]!
        expect(step.learning?.skillKey).toBe(codigo)
        expect(interaction.prompt).toBe(enunciado)
        // O tema da tela e, no fim, um código só: é ele que diz a faixa da prova.
        expect(content.criteria[i]?.statement).toBe(daFaixa[i]!.tema + ' · ' + codigo)
        expect(content.criteria[i]?.statement.match(/E[FM]\d{2}CO\d+|EI\d{2}CO\d+/g)).toEqual([
          codigo,
        ])
        if (faisca) {
          // A Faísca joga: três cartas desenhadas, e cada engano tem o seu porquê.
          if (interaction.kind !== 'faisca_game' || interaction.config.mechanic !== 'pergunta')
            throw Error('O desafio da Faísca é jogo')
          expect(interaction.hints).toHaveLength(1)
          expect(interaction.config.cartas.map(({ fala }) => fala).sort()).toEqual(
            [certa, ...erradas.map(([texto]) => texto)].sort(),
          )
          for (const [carta, { fala }] of interaction.config.cartas.entries()) {
            const outcome = evaluateActivityInteraction(interaction, {
              kind: 'faisca_game',
              play: { mechanic: 'pergunta', carta },
            })
            expect(outcome.result).toBe(fala === certa ? 'passed' : 'not_yet')
            const errada = erradas.find(([texto]) => texto === fala)
            expect(outcome.feedback).toContain(errada?.[1] ?? daFaixa[i]!.comoPensar)
          }
          continue
        }
        if (interaction.kind !== 'choice') throw Error('Questão sem alternativas')
        expect(interaction.config.choices).toHaveLength(5)
        expect(interaction.config.choices.some(({ id }) => id === 'blank')).toBe(true)
        expect(review[i]?.answerId).toBe(interaction.solution.answerId)
        // "Por que as outras não" sai daqui, nas duas provas. O relatório lê o mesmo ":computacao:".
        expect(review[i]?.feedbackByChoiceId).toEqual(interaction.solution.feedbackByChoiceId)
        expect(step.learning?.problemFamilyKey).toContain('simulado-' + band + ':computacao:')
        for (const option of interaction.config.choices) {
          const outcome = evaluateActivityInteraction(interaction, {
            kind: 'choice',
            choiceId: option.id,
          })
          expect(outcome.result).toBe(option.label === certa ? 'passed' : 'not_yet')
          expect(outcome.feedback.length).toBeGreaterThan(0)
          // Cada alternativa errada tem o seu porquê, e não a explicação da certa.
          const errada = erradas.find(([texto]) => texto === option.label)
          if (errada) expect(outcome.feedback).toContain(errada[1])
        }
      }
    }
  })
}

/** Quem não é da família dos cursos não aparece nas provas. */
const DE_FORA = /\b(Ana|Bia|Caio|Leo|Lia|Rui|Vivi|Nina|Tom|Maria|João|Pedro)\b/
for (const [band, segunda, daFaixa] of provas) {
  test(
    'as questões de ' +
      nomeDa(band, segunda) +
      ': tema curto, porquês diferentes e alternativas parecidas',
    () => {
      expect(new Set(daFaixa.map(({ tema }) => tema)).size).toBe(daFaixa.length)
      for (const { codigo, tema, enunciado, certa, erradas, comoPensar, desenho } of daFaixa) {
        const textos = [tema, enunciado, certa, comoPensar, ...erradas.flat()]
        expect(textos.join(' ')).not.toMatch(DE_FORA)
        expect(textos.join(' ')).not.toContain('—')
        expect(tema.length).toBeLessThanOrEqual(34)
        const porques = erradas.map(([, porque]) => porque)
        expect(new Set([comoPensar, ...porques]).size).toBe(erradas.length + 1)
        // A certa não pode ser reconhecida só pelo tamanho.
        const maiorErrada = Math.max(...erradas.map(([texto]) => texto.length))
        expect([codigo, certa.length <= maiorErrada * 1.5 + 6]).toEqual([codigo, true])
        if (desenho) expect(desenho.description.length).toBeGreaterThan(20)
        if (band !== 'faisca')
          expect([codigo, !!jogoDaHabilidade(band, codigo)]).toEqual([codigo, true])
      }
    },
  )
}

/** Só as palavras: a EF06CO01 termina em “tipo de dados”, e a EF69CO01, em “tipo de dado.”. */
const semPlural = (text: string) => text.replace(/[^\p{L}\s]/gu, '').replace(/s\b/g, '')

/** As provas com uma questão para cada habilidade da faixa. */
const COMPLETAS: readonly AgeBand[] = [
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
for (const [band, segunda, daFaixa] of provas) {
  if (!COMPLETAS.includes(band)) continue
  test('a prova cobre todas as habilidades · ' + nomeDa(band, segunda), () => {
    // O Explorador cobra as do 2º e do 3º ano; as do 1º ao 5º (EF15) entram no Construtor.
    // O Realizador já terminou a escola: a prova dele cobra as do Ensino Médio, que são as do Visionário.
    const anos = band === 'realizador' ? 'visionario' : band
    const todas = bnccSkillsForBand(anos).filter(({ document }) => document === 'computacao')
    // A BNCC repete no EF69 o texto de várias do 6º e do 8º ano: a repetida não pede outra questão.
    const repetidas = new Set(
      todas
        .filter(
          ({ code, text }) =>
            code.startsWith('EF69') &&
            todas.some(
              (outra) =>
                !outra.code.startsWith('EF69') && semPlural(outra.text) === semPlural(text),
            ),
        )
        .map(({ code }) => code),
    )
    const daBncc = todas
      .map(({ code }) => code)
      .filter((code) => !repetidas.has(code))
      .filter((code) => band !== 'explorador' || !code.startsWith('EF15'))
    const cobradas = daFaixa.flatMap(({ codigo, outras }) => [codigo, ...(outras ?? [])])
    expect(daBncc.filter((code) => !cobradas.includes(code))).toEqual([])
    // Uma questão só conta para duas habilidades quando exige mesmo as duas.
    for (const { codigo, outras = [] } of daFaixa)
      expect([codigo, outras.filter((code) => !repetidas.has(code)).length <= 1]).toEqual([
        codigo,
        true,
      ])
    expect(new Set(cobradas).size).toBe(cobradas.length)
  })
}

test('a segunda prova cobra o mesmo, na mesma ordem, sem repetir pergunta nem resposta', () => {
  for (const band of Object.keys(segundaProva) as (keyof typeof segundaProva)[]) {
    const [primeira, segunda] = [
      questoes[band],
      segundaProva[band],
    ] as readonly (readonly Questao[])[]
    const codigos = (prova: readonly Questao[] = []) =>
      prova.map(({ codigo, outras }) => [codigo, ...(outras ?? [])])
    expect(codigos(segunda)).toEqual(codigos(primeira))
    // Os critérios são da atividade: o tema da tela vale para as duas.
    expect(segunda?.map(({ tema }) => tema)).toEqual(primeira?.map(({ tema }) => tema))
    for (const [i, questao] of (segunda ?? []).entries()) {
      expect(questao.enunciado).not.toBe(primeira?.[i]?.enunciado)
      expect(questao.certa).not.toBe(primeira?.[i]?.certa)
    }
  }
})

test('todo jogo do "Treinar" existe no mapa do nível, com o mesmo número e o mesmo título', () => {
  for (const [band, jogos] of Object.entries(JOGOS_DE_COMPUTACAO)) {
    for (const [codigo, [nivel, numero, titulo]] of Object.entries(jogos)) {
      const skill = findBnccSkill(codigo)
      expect([codigo, skill?.document]).toEqual([codigo, 'computacao'])
      const mapa = parseActivityManifestJson(
        readFileSync(
          resolve(
            import.meta.dir,
            '../../../aulas-interativas',
            band,
            'bibliotecas/computacao',
            nivel + '.json',
          ),
          'utf8',
        ),
      )
      if (mapa.kind !== 'library') throw Error('Manifesto sem biblioteca: ' + band + ' ' + nivel)
      const titulos = mapa.activities.map((activity) => activity.content.title)
      expect([band, codigo, titulos[numero - 1]]).toEqual([band, codigo, titulo])
    }
  }
})
