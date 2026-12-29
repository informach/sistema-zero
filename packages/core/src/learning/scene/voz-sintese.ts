import { normalizarRoteiroDoZappy, ZAPPY_PRONUNCIATION_PROFILE_VERSION } from './voice-playback'

/**
 * O pedido de síntese da voz do Zappy e o endereço do MP3 no R2: as partes PURAS, que a autoria
 * (admin, `server/voz-zappy.ts`) e a plataforma do Kids (member-shell, `routes/voz-zappy-plataforma.ts`)
 * precisam fazer IGUAL.
 *
 * ⚠️⚠️ Moraram no admin até 11/12/2026. Saíram para cá quando o "Ouvir" da plataforma passou a
 * gerar a voz do Zappy no BFF do Kids: os dois lados gravam no MESMO bucket público com a MESMA
 * key, e é isso que faz uma frase gerada por um ser reaproveitada pelo outro (o admin acha o MP3
 * que a plataforma gerou e vice-versa). Duas cópias que divergissem num espaço gerariam a mesma
 * frase duas vezes, pagando o ElevenLabs em dobro, sem erro nenhum à vista.
 *
 * O hash fica com quem chama (`node:crypto`): este arquivo também vai para o navegador, pelo
 * índice das cenas, e o core não carrega `node:crypto` no bundle do cliente.
 */

/** Voz própria do Zappy no ElevenLabs (08/10/2026). A env `ELEVENLABS_VOICE_ID` troca sem código. */
export const ZAPPY_VOZ_PADRAO = 'uj19ZrP8mFHr1twXk7aq'

/**
 * `eleven_multilingual_v2`: o modelo com português de verdade. A escolha é por qualidade: a
 * frase é gerada uma vez e reaproveitada para sempre.
 */
export const ZAPPY_VOZ_MODELO = 'eleven_multilingual_v2'

/** MP3 44.1 kHz 64 kbps: voz limpa em arquivo pequeno (uma instrução fica na casa de 30 KB). */
export const ZAPPY_VOZ_FORMATO = 'mp3_44100_64'

/**
 * O que entra no hash do arquivo: a voz, o modelo, a versão do perfil de pronúncia e o roteiro
 * normalizado. Trocar qualquer um deles faz a frase nascer em arquivo próprio, sem quebrar os
 * antigos que estão no ar.
 */
export function assinaturaDoCacheDaVozDoZappy({
  voiceId,
  model,
  roteiro,
}: {
  voiceId: string
  model: string
  roteiro: string
}): string {
  return `${voiceId}\n${model}\n${ZAPPY_PRONUNCIATION_PROFILE_VERSION}\n${normalizarRoteiroDoZappy(roteiro)}`
}

/** A forma exata do texto que o ElevenLabs recebe. */
export function payloadDaSinteseDoZappy(roteiro: string, model: string) {
  return { text: normalizarRoteiroDoZappy(roteiro), model_id: model }
}

/**
 * A key do MP3 no bucket público a partir do SHA-256 (hex) da `assinaturaDoCacheDaVozDoZappy`.
 * ⚠️ Os 32 primeiros caracteres: é o formato de todos os arquivos já publicados em `aulas/voz/`.
 */
export function keyDaVozDoZappyPeloHash(sha256Hex: string): string {
  return `aulas/voz/${sha256Hex.slice(0, 32)}.mp3`
}
