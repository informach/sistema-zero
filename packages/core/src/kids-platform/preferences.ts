import { z } from 'zod'

export const KidsPlatformPreferencesSchema = z.strictObject({
  version: z.literal(1),
  trackView: z.enum(['path', 'list']).optional(),
  largeControls: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  /** Compatibilidade de dados: esta preferência antiga não autoriza participação. */
  ranking: z.boolean().optional(),
  goal: z.enum(['guided', 'explore']).optional(),
  /**
   * A resposta da primeira vez do Explorador, "Você já montou blocos de programação antes?"
   * (proposta visual de 11/12/2026). Define só o ponto de entrada sugerido na trilha; nada fica
   * trancado nem liberado por ela. Ausente = ainda não respondeu.
   */
  priorBlocks: z.boolean().optional(),
  /**
   * A terceira resposta do Arquiteto (proposta visual de 11/12/2026, "O que você já criou até
   * aqui?"): "Já escrevi código". Vem sempre junto de `priorBlocks: true` (quem escreveu código
   * passa pelo começo dos blocos do mesmo jeito). Só muda o ponto de entrada sugerido.
   */
  priorCode: z.boolean().optional(),
  /**
   * "Mostrar minha posição na liga para a turma" (proposta visual do Arquiteto, Editar perfil):
   * `true` = Só para mim. A posição continua calculada e a criança se vê; para os colegas ela
   * aparece sem nome nem foto. A chave dos pais (aparecer ou não no ranking) continua mandando.
   */
  leagueSelfOnly: z.boolean().optional(),
  age25NoticeDismissed: z.boolean().optional(),
})
export type KidsPlatformPreferences = Readonly<z.infer<typeof KidsPlatformPreferencesSchema>>

/** Nenhum corpo escolhe identidade, idade ou permissões. PUT atualiza somente os campos enviados; null remove o namespace. */
export const KidsPlatformPreferencePatchSchema = z.strictObject({
  platform: KidsPlatformPreferencesSchema.nullable(),
})
export type KidsPlatformPreferencePatch = z.infer<typeof KidsPlatformPreferencePatchSchema>

/** O namespace é independente dos editores; leitura tolerante nunca grava defaults. */
export function readKidsPlatformPreferences(
  envelope: unknown,
): KidsPlatformPreferences | undefined {
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    !('version' in envelope) ||
    envelope.version !== 1
  )
    return undefined
  const value = 'platform' in envelope ? envelope.platform : undefined
  const parsed = KidsPlatformPreferencesSchema.strip().safeParse(value)
  return parsed.success ? parsed.data : undefined
}
