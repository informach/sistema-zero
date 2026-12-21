import { afterEach, expect, mock, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'

/**
 * O que a página do Pinta e a do Molda dão às telas do Inventor, do Arquiteto e do Visionário
 * (`src/server/inventor-host.ts`). Roda à parte (`tests/inventor-host.test.ts`): os mocks do Bun
 * valem para a suíte inteira.
 */
let leituras = 0
mock.module('server-only', () => ({}))
mock.module('@sistemazero/member-shell/server/voice-transcribe', () => ({
  isVoiceInputConfigured: () => true,
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    auth: {
      getMyProfileReadonly: async () => {
        leituras++
        return { status: 200, body: { profile: { id: 'perfil-1', voiceInputEnabled: true } } }
      },
    },
  },
}))

const { inventorHostExtras } = await import('../../src/server/inventor-host')

const inventorAntes = INVENTOR_FORMATO.grava
const arquitetoAntes = ARQUITETO_FORMATO.grava
const visionarioAntes = VISIONARIO_FORMATO.grava
afterEach(() => {
  INVENTOR_FORMATO.grava = inventorAntes
  ARQUITETO_FORMATO.grava = arquitetoAntes
  VISIONARIO_FORMATO.grava = visionarioAntes
  leituras = 0
})

const sessao = {
  id: 'perfil-1',
  kids: { kind: 'student' },
  activeProfile: { name: 'Lia' },
} as never

test('Inventor e Arquiteto (nome exato) recebem o apelido; a fala segue o interruptor de cada um', async () => {
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = false
  expect(await inventorHostExtras('inventor', sessao)).toEqual({
    voiceInputEnabled: true,
    authorNickname: 'Lia',
  })
  expect(await inventorHostExtras('arquiteto', sessao)).toEqual({
    voiceInputEnabled: false,
    authorNickname: 'Lia',
  })
  expect(leituras).toBe(1)
  ARQUITETO_FORMATO.grava = true
  INVENTOR_FORMATO.grava = false
  expect(await inventorHostExtras('arquiteto', sessao)).toEqual({
    voiceInputEnabled: true,
    authorNickname: 'Lia',
  })
  expect((await inventorHostExtras('inventor', sessao)).voiceInputEnabled).toBe(false)
})

test('o Visionário recebe o apelido; a fala segue o interruptor dele', async () => {
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
  VISIONARIO_FORMATO.grava = false
  expect(await inventorHostExtras('visionario', sessao)).toEqual({
    voiceInputEnabled: false,
    authorNickname: 'Lia',
  })
  expect(leituras).toBe(0)
  VISIONARIO_FORMATO.grava = true
  INVENTOR_FORMATO.grava = false
  ARQUITETO_FORMATO.grava = false
  expect(await inventorHostExtras('visionario', sessao)).toEqual({
    voiceInputEnabled: true,
    authorNickname: 'Lia',
  })
  expect(leituras).toBe(1)
})

test('as outras faixas não recebem nada nem leem o perfil', async () => {
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
  VISIONARIO_FORMATO.grava = true
  for (const band of ['faisca', 'construtor', 'realizador', null] as const)
    expect(await inventorHostExtras(band, sessao)).toEqual({
      voiceInputEnabled: false,
      authorNickname: null,
    })
  expect(leituras).toBe(0)
})
