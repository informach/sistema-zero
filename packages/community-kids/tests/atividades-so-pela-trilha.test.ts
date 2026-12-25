import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Marco B (B2): a atividade só se abre pela trilha (e pelo "Para fazer"). O Aprender não
 * leva mais a "Minhas bibliotecas" e o índice `/bibliotecas` volta ao Aprender.
 */
const raiz = join(import.meta.dir, '..', 'src')
const APRENDER = [
  'app/(app)/trilhas/page.tsx',
  ...[
    'tela',
    'trilha-de-agora',
    'outras-trilhas',
    'desafio',
    'para-relembrar',
    'como-aprender',
  ].map((nome) => `components/kids/aprender/${nome}.tsx`),
]

describe('atividades só pela trilha', () => {
  test('o Aprender não tem "Minhas bibliotecas" nem link para o índice das bibliotecas', () => {
    for (const arquivo of APRENDER) {
      const fonte = readFileSync(join(raiz, arquivo), 'utf8')
      expect([arquivo, fonte.includes('href="/bibliotecas"')]).toEqual([arquivo, false])
      expect([arquivo, fonte.includes('Minhas bibliotecas')]).toEqual([arquivo, false])
      expect([arquivo, fonte.includes('Explorar atividades')]).toEqual([arquivo, false])
    }
  })

  test('/bibliotecas leva ao Aprender', async () => {
    const { default: BibliotecasPage } = await import('../src/app/(app)/bibliotecas/page')
    let digest = ''
    try {
      BibliotecasPage()
    } catch (error) {
      digest = String((error as { digest?: string }).digest ?? '')
    }
    expect(digest).toContain('/trilhas')
  })
})
