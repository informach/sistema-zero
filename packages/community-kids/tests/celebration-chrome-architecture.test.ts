import { describe, expect, test } from 'bun:test'

const layoutSource = await Bun.file(new URL('../src/app/(app)/layout.tsx', import.meta.url)).text()

describe('chrome global de comemoração', () => {
  test('não carrega a união completa de blocos em toda navegação', () => {
    expect(layoutSource).not.toContain('getStudioUnlocksReadonly')
    expect(layoutSource).not.toContain('drawersForBlocks')
  })

  test('passa somente o sinal leve e o estado explícito de acesso ao watcher', () => {
    expect(layoutSource).toContain('toolsRevision=')
    expect(layoutSource).toContain('ownsStudio=')
  })
})

describe('a festa segue as trilhas por faixa, sem a Jornada', () => {
  // Trilhas por faixa (U1): saíram a vista da Jornada e o ganho de faixa do Molda pelo posto; a festa
  // é da faixa nova, da trilha completa e do desafio, que vêm do servidor.
  test('the chrome passes the band and track rewards, never the journey view nor a rank-derived promise', () => {
    expect(layoutSource).not.toContain('journey=')
    expect(layoutSource).not.toContain('ownsMolda=')
    expect(layoutSource).not.toContain('moldaLevelGain')
    expect(layoutSource).toContain('bandCelebration=')
    expect(layoutSource).toContain('trackRewards=')
    expect(layoutSource).toContain('key={session.id}')
  })
})
