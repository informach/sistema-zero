import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { roteiroDoZappy } from './voice-playback'
import {
  assinaturaDoCacheDaVozDoZappy,
  keyDaVozDoZappyPeloHash,
  payloadDaSinteseDoZappy,
  ZAPPY_VOZ_MODELO,
  ZAPPY_VOZ_PADRAO,
} from './voz-sintese'

describe('a key do MP3 da voz do Zappy (autoria e plataforma)', () => {
  test('é a MESMA que o admin gravava antes da mudança para o core (os arquivos no ar continuam valendo)', () => {
    // O valor esperado foi calculado em 11/12/2026 com o código do admin ANTES de a função sair de
    // lá (`keyDaVoz` sobre `assinaturaDoCacheDaVozDoZappy` de `admin/src/lib/voz-zappy-roteiro.ts`).
    // Se este teste mudar, todo MP3 já gerado deixa de ser encontrado e é pago de novo.
    const roteiro = roteiroDoZappy('Oi! Vamos criar um jogo com a tecla X?')
    expect(roteiro).toBe('Oi! Vamos criar um jogo com a tecla xis?')
    const hash = createHash('sha256')
      .update(
        assinaturaDoCacheDaVozDoZappy({
          voiceId: ZAPPY_VOZ_PADRAO,
          model: ZAPPY_VOZ_MODELO,
          roteiro,
        }),
      )
      .digest('hex')
    expect(keyDaVozDoZappyPeloHash(hash)).toBe('aulas/voz/88fed8e272794442064af0d1b33e98b4.mp3')
  })

  test('o ElevenLabs recebe o roteiro normalizado, com a pausa na forma única', () => {
    expect(payloadDaSinteseDoZappy('Olá.<break time="1.0s" /> Vamos!', ZAPPY_VOZ_MODELO)).toEqual({
      text: 'Olá.<break time="1s" /> Vamos!',
      model_id: 'eleven_multilingual_v2',
    })
  })
})
