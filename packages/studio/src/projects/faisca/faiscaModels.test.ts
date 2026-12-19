import { describe, expect, it } from 'bun:test'
import { studioEssentialPackage } from '../../core/essentialPackages'
import { FAISCA_MODELS, faiscaModelsAvailable, faiscaModelsWithIR } from './faiscaModels'

describe('"Começar de um modelo" na Faísca', () => {
  it('os quatro modelos existem entre os exemplos da Cena Viva (achados pelo nome)', () => {
    const models = faiscaModelsWithIR()
    expect(models.map((model) => model.name)).toEqual(FAISCA_MODELS.map((model) => model.name))
    for (const model of models)
      expect(model.ir.extensions.map((extension) => extension.extensionId)).toEqual(['cena-viva'])
  })

  it('sem repertório do host, todos aparecem', () => {
    expect(faiscaModelsAvailable(undefined)).toHaveLength(4)
  })

  it('só aparecem os modelos cujos blocos a criança já tem', () => {
    // O pacote essencial da Faísca: "Pula com a luz" e "Dança dos sinos" cabem; "Acende e apaga"
    // pede o "Quando acender" e "Monte seu céu" pede o "Reiniciar estrelas".
    const essencial = studioEssentialPackage('faisca')?.blocks ?? []
    expect(essencial.length).toBeGreaterThan(0)
    expect(faiscaModelsAvailable(essencial).map((model) => model.name)).toEqual([
      'Pula com a luz',
      'Dança dos sinos',
    ])
    const comTudo = faiscaModelsAvailable([
      ...essencial,
      'sz_frame_cv_acender',
      'sz_cv_reiniciar_estrelas',
    ])
    expect(comTudo).toHaveLength(4)
  })

  it('cada modelo tem a frase curta e a fala do "Ouvir", que começa pelo nome', () => {
    for (const model of FAISCA_MODELS) {
      expect(model.frase.length).toBeGreaterThan(0)
      expect(model.fala.startsWith(model.name)).toBe(true)
    }
  })
})
