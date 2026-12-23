import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import {
  isLearningManifest,
  type LearningManifest,
  type ManifestQuiz,
} from '../../../packages/core/src/learning'
import { formatarJson } from '../qa/formatar-json'
import { certificadoDaFormacao } from './certificados'

const aulas = resolve(import.meta.dir, '../../aulas-interativas')
const arquivo = 'simulado-final-formacao.manifesto.json'
const posicoes = [2, 0, 3, 1, 0, 2, 1, 3, 2, 0]
const formacoes = [
  {
    fonte: 'matematica-responsaveis',
    pasta: 'pais/apoiar-a-preparacao-matematica/avaliacao',
    curso: 'apoiar-a-preparacao-matematica',
    area: 'Matemática',
    objetivo:
      'Interpretar o raciocínio da criança e escolher formas de ajudar sem assumir a resolução.',
  },
  {
    fonte: 'matematica-educadores',
    pasta: 'professores/ensinar-matematica-olimpica/avaliacao',
    curso: 'ensinar-matematica-olimpica',
    area: 'Matemática',
    objetivo:
      'Escolher intervenções, representações e instrumentos que produzam evidência de aprendizagem.',
  },
  {
    fonte: 'financeira-responsaveis',
    pasta: 'pais/educacao-financeira/nativo',
    curso: 'educacao-financeira-realizador-responsaveis',
    area: 'Educação financeira',
    objetivo:
      'Orientar escolhas financeiras fictícias, identificar riscos e apoiar uma retomada com autonomia.',
  },
  {
    fonte: 'financeira-educadores',
    pasta: 'professores/educacao-financeira/nativo',
    curso: 'educacao-financeira-realizador-educadores',
    area: 'Educação financeira',
    objetivo:
      'Interpretar evidências e escolher intervenções que desenvolvam raciocínio financeiro.',
  },
  {
    fonte: 'computacao-responsaveis',
    pasta: 'pais/computacao/nativo',
    curso: 'computacao-realizador-responsaveis',
    area: 'Computação',
    objetivo: 'Escolher apoios que incentivem investigação, segurança e autonomia em família.',
  },
  {
    fonte: 'computacao-educadores',
    pasta: 'professores/computacao/nativo',
    curso: 'computacao-realizador-educadores',
    area: 'Computação',
    objetivo: 'Planejar intervenções e interpretar evidências de pensamento computacional.',
  },
]

for (const [indiceCurso, formacao] of formacoes.entries()) {
  const linhas = readFileSync(resolve(import.meta.dir, `${formacao.fonte}.txt`), 'utf8')
    .trim()
    .split('\n')
    .filter((linha) => linha.trim() && !linha.startsWith('#'))
  assert.equal(linhas.length, posicoes.length, formacao.fonte)
  const perguntas = new Set<string>()
  const temas = new Set<string>()
  const quiz: ManifestQuiz = {
    kind: 'quiz',
    passingScore: 70,
    questions: linhas.map((linha, i) => {
      const campos = linha.split('|').map((campo) => campo.trim())
      assert(campos.length === 7 && campos.every(Boolean), `${formacao.fonte} / ${i + 1}`)
      const [tema, prompt, resposta, a, b, c, explanation] = campos
      assert(tema && prompt && resposta && a && b && c && explanation)
      assert(!perguntas.has(prompt) && !temas.has(tema), `${formacao.fonte} / ${tema}`)
      perguntas.add(prompt)
      temas.add(tema)
      const alternativas = [a, b, c]
      const base = posicoes[i]
      assert(base !== undefined)
      const posicao = (base + indiceCurso) % 4
      alternativas.splice(posicao, 0, resposta)
      assert.equal(new Set(alternativas).size, 4, prompt)
      const choices = alternativas.map((label, j) => ({ id: `opcao-${j + 1}`, label }))
      choices.push({ id: 'blank', label: 'Deixar em branco' })
      return {
        id: `questao-${i + 1}`,
        prompt,
        choices,
        correctChoiceIds: [`opcao-${posicao + 1}`],
        explanation,
      }
    }),
  }
  const manifesto: LearningManifest = {
    version: 5,
    courseSlug: formacao.curso,
    lessonSlug: `${formacao.curso}-simulado-final`,
    title: `Simulado final de ${formacao.area}`,
    blocks: [
      {
        key: 'orientacao',
        content: {
          kind: 'rich_text',
          markdown:
            'Escolha uma resposta por questão ou marque **Deixar em branco**. Revise suas escolhas antes de entregar. O resultado e os comentários aparecem após o envio. A conclusão pede sete acertos em dez questões.',
        },
      },
      { key: 'simulado-final', content: quiz },
    ],
    sections: [
      {
        key: 'simulado-final',
        title: 'Simulado final',
        objective: formacao.objetivo,
        intent: 'closing',
        blockKeys: ['orientacao', 'simulado-final'],
        workspaceKey: null,
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: ['simulado-final'] },
      },
    ],
  }
  const certificado = certificadoDaFormacao(formacao.curso)
  if (certificado) {
    manifesto.blocks.push({ key: 'certificado', content: certificado })
    manifesto.sections.push({
      key: 'certificacao',
      title: 'Certificado',
      objective: 'Confira seus dados e emita o certificado da formação.',
      intent: 'closing',
      blockKeys: ['certificado'],
      workspaceKey: null,
      externalTool: null,
      pendingMedia: [],
      completion: { version: 1, blockIds: ['certificado'] },
    })
  }
  assert(isLearningManifest(manifesto), formacao.curso)
  const caminho = resolve(aulas, formacao.pasta, arquivo)
  const conteudo = formatarJson(manifesto)
  if (process.argv.includes('--check'))
    assert.equal(readFileSync(caminho, 'utf8'), conteudo, caminho)
  else {
    mkdirSync(dirname(caminho), { recursive: true })
    writeFileSync(caminho, conteudo)
  }
}
