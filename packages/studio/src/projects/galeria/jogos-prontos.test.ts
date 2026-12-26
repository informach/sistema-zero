import { describe, expect, it } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { studioEssentialPackage } from '../../core/essentialPackages'
import { arteDoEstudio } from './figuras'
import { jogosProntos } from './jogos-prontos'

const nomes = (...args: Parameters<typeof jogosProntos>) =>
  jogosProntos(...args).map(({ nome }) => nome)

describe('os jogos prontos para mudar', () => {
  it('existem entre os exemplos da Cena Viva, só com ela, e têm figura', () => {
    const publico = join(import.meta.dir, '../../../../community-kids/public')
    const prontos = jogosProntos('explorador', undefined)
    expect(prontos).toHaveLength(6)
    for (const { nome, arte, ir } of prontos) {
      expect(ir.extensions.map((extension) => extension.extensionId)).toEqual(['cena-viva'])
      expect([nome, existsSync(join(publico, arteDoEstudio(arte)))]).toEqual([nome, true])
    }
  })

  it('na Faísca são quatro, e o Ouvir começa pelo nome', () => {
    const prontos = jogosProntos('faisca', undefined)
    expect(prontos).toHaveLength(4)
    for (const { nome, faisca } of prontos) expect(faisca?.fala.startsWith(nome)).toBe(true)
  })

  it('só aparecem os que cabem nos blocos que a criança já tem', () => {
    // O pacote essencial da Faísca não tem o "Quando acender" nem o "Reiniciar estrelas".
    const essencial = studioEssentialPackage('faisca')?.blocks ?? []
    expect(essencial.length).toBeGreaterThan(0)
    expect(nomes('faisca', essencial)).toEqual(['Pula com a luz', 'Dança dos sinos'])
    expect(
      nomes('faisca', [...essencial, 'sz_frame_cv_acender', 'sz_cv_reiniciar_estrelas']),
    ).toHaveLength(4)
    expect(nomes('explorador', [])).toEqual([])
  })
})
