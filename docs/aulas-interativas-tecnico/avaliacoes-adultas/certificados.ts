import type { LearningManifest } from '../../../packages/core/src/learning'

const certificados = {
  'apoiar-a-preparacao-matematica': {
    kind: 'certificate',
    title: 'Certificado de conclusão',
    introLine: 'Certificamos que',
    coursePhrase: 'concluiu o curso Como acompanhar a preparação matemática',
    bodyText:
      'Conheceu estratégias para apoiar a resolução de problemas, analisar tentativas e planejar a próxima etapa de estudo em família.',
  },
  'educacao-financeira-realizador-responsaveis': {
    kind: 'certificate',
    title: 'Certificado de conclusão',
    introLine: 'Certificamos que',
    coursePhrase: 'concluiu o curso Educação financeira em família',
    bodyText:
      'Conheceu formas de conversar sobre escolhas financeiras, acompanhar a prática e rever um plano em família.',
  },
} as const

export function certificadoDaFormacao(slug: string) {
  return Object.entries(certificados).find(([curso]) => curso === slug)?.[1]
}

// Só as duas formações que já emitiam certificados mudam de seção.
// Na reimportação, retirar a chave antiga sem mexer nas práticas obrigatórias.
export function separarCertificado(aula: LearningManifest) {
  if (!certificadoDaFormacao(aula.courseSlug)) return
  const bloco = aula.blocks.find((b) => b.key === 'certificado')
  if (!bloco) return
  if (!('content' in bloco) || bloco.content.kind !== 'certificate') throw Error(aula.lessonSlug)
  aula.retireBlockKeys = [...new Set([...(aula.retireBlockKeys ?? []), bloco.key])]
  aula.blocks = aula.blocks.filter((b) => b !== bloco)
  for (const parte of aula.sections) {
    parte.blockKeys = parte.blockKeys.filter((k) => k !== bloco.key)
    if (parte.completion)
      parte.completion.blockIds = parte.completion.blockIds.filter((k) => k !== bloco.key)
  }
}
