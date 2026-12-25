import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Marco C (C5, pranchas VI-* e RE-*): o que o Visionário e o Realizador ganharam neste lote. */
const raiz = join(import.meta.dir, '..', 'src')
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8')

describe('Visionário e Realizador', () => {
  test('a trilha do Visionário e do Realizador: voltar ao Aprender, objetivo e etapas concluídas', () => {
    const fonte = ler('app/(app)/trilhas/[id]/page.tsx')
    expect(fonte).toContain('const tema = bandTheme(platform.presentationBand)')
    expect(fonte).toContain("'etapas concluídas'")
    expect(fonte).toContain('{tema ? null : <LearningOrientation')
  })
})
