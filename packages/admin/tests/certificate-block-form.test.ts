import { describe, expect, test } from 'bun:test'
import {
  type BlockForm,
  buildContent,
  EMPTY_BLOCK,
  validateBlock,
} from '../src/lib/lesson-block-form'

/**
 * Assinaturas do certificado com papel e formação (30/11/2026): uma pela empresa (o PDF põe a
 * razão social e o CNPJ) e outra de quem ministrou (o PDF põe a formação e o registro).
 */
const certificate = (patch: Partial<BlockForm> = {}): BlockForm => ({
  ...EMPTY_BLOCK,
  kind: 'certificate',
  certCoursePhrase: 'concluiu o curso',
  ...patch,
})

describe('formulário do bloco de certificado', () => {
  test('o papel e a formação entram nas assinaturas', () => {
    const content = buildContent(
      certificate({
        certSig1Name: ' Helena Oliveira ',
        certSig1Role: 'company',
        certSig1Credentials: 'não vale para a empresa',
        certSig2Name: 'Vivianne Lima C. Moura',
        certSig2Role: 'instructor',
        certSig2Credentials: ' Psicóloga Infantil / Neuropsicóloga \n\n CRP-04/19096 ',
      }),
    )
    expect(content).toMatchObject({
      kind: 'certificate',
      signatures: [
        { name: 'Helena Oliveira', role: 'company' },
        {
          name: 'Vivianne Lima C. Moura',
          role: 'instructor',
          credentials: 'Psicóloga Infantil / Neuropsicóloga\nCRP-04/19096',
        },
      ],
    })
    // A formação só existe para o ministrante.
    expect(content.kind === 'certificate' && content.signatures?.[0]).not.toHaveProperty(
      'credentials',
    )
  })

  test('sem papel, a assinatura continua só com imagem e nome', () => {
    const content = buildContent(certificate({ certSig1Name: 'Helena Oliveira' }))
    expect(content).toMatchObject({ signatures: [{ name: 'Helena Oliveira' }] })
    expect(content.kind === 'certificate' && content.signatures?.[0]).not.toHaveProperty('role')
  })

  test('formação com mais de 2 linhas é recusada; até 2 passa', () => {
    expect(
      validateBlock(
        certificate({
          certSig2Name: 'Vivianne',
          certSig2Role: 'instructor',
          certSig2Credentials: 'Um\nDois\nTrês',
        }),
      ),
    ).toContain('2 linhas')
    expect(
      validateBlock(
        certificate({
          certSig2Name: 'Vivianne',
          certSig2Role: 'instructor',
          certSig2Credentials: 'Psicóloga\nCRP-04/19096',
        }),
      ),
    ).toBeNull()
  })

  test('linha da formação com mais de 60 caracteres é recusada (passaria por cima da outra assinatura)', () => {
    expect(
      validateBlock(
        certificate({
          certSig2Name: 'Vivianne',
          certSig2Role: 'instructor',
          certSig2Credentials: 'x'.repeat(61),
        }),
      ),
    ).toContain('60 caracteres')
  })
})
