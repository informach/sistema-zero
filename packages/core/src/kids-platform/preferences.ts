import { z } from 'zod'

export const KidsPlatformPreferencesSchema = z.strictObject({
  version: z.literal(1),
  trackView: z.enum(['path', 'list']).optional(),
  largeControls: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  /**
   * Os dois apoios que eram só das ferramentas (proposta de 12/12/2026: um menu "Apoios" só, para
   * a plataforma e as quatro ferramentas, guardado uma vez no perfil). `words` = "Palavras junto aos
   * ícones"; `listen` = "Botão para ouvir". Ausente = o padrão da faixa (`apoiosDeUso`).
   */
  words: z.boolean().optional(),
  listen: z.boolean().optional(),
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
   * A resposta "Já escrevi código" (propostas visuais de 11/12/2026: o "O que você já fez?" do
   * Inventor e o "O que você já criou até aqui?" do Arquiteto). Vem junto de `priorBlocks: true`.
   * No Inventor o Estúdio da aula abre na Ponte; nada fica trancado nem liberado. Ausente = ainda
   * não respondeu ou respondeu outra coisa.
   */
  priorCode: z.boolean().optional(),
  /**
   * "Como prefiro receber ajuda" (Inventor, prancha P13). Só a apresentação da ajuda muda: o
   * exemplo antes da explicação, a explicação falada e a ajuda só por mensagem (ninguém chama a
   * criança na frente da turma). O guia pede conversar sobre formas de receber ajuda.
   */
  helpExampleFirst: z.boolean().optional(),
  helpSpoken: z.boolean().optional(),
  helpPrivate: z.boolean().optional(),
  /**
   * O tema do primeiro projeto do Inventor (prancha P2): espaço, floresta, cidade ou fundo do mar.
   * Só muda o nome e as partes do projeto sugerido; a trilha continua a mesma.
   */
  projectTheme: z.enum(['espaco', 'floresta', 'cidade', 'fundo-do-mar']).optional(),
  /**
   * "Mostrar minha posição na liga para a turma" (proposta visual do Arquiteto, Editar perfil):
   * `true` = Só para mim. A posição continua calculada e a criança se vê; para os colegas ela
   * aparece sem nome nem foto. A chave dos pais (aparecer ou não no ranking) continua mandando.
   */
  leagueSelfOnly: z.boolean().optional(),
  age25NoticeDismissed: z.boolean().optional(),
  /**
   * "Como prefiro usar" do adulto no Família (redesenho pelo perfil Realizador, 12/12/2026; guia:
   * áudio, letra maior e recursos de acesso). `largeText` = letras maiores em toda a plataforma,
   * `captions` = legendas ligadas nos vídeos, `voiceInput` = falar em vez de escrever. Os outros
   * dois apoios são os de sempre: `listen` (o botão Ouvir) e `reducedMotion`. No adulto,
   * `leagueSelfOnly` é sair do ranking e da liga: a pessoa se vê, os outros não. No adulto, AUSENTE
   * vale como `true` (decisão de 16/12/2026: quem nunca escolheu não aparece para os outros); a
   * leitura do adulto devolve o valor efetivo e `leagueVisibility` (abaixo).
   */
  largeText: z.boolean().optional(),
  captions: z.boolean().optional(),
  voiceInput: z.boolean().optional(),
})
export type KidsPlatformPreferences = Readonly<z.infer<typeof KidsPlatformPreferencesSchema>>

/**
 * O estado efetivo de "Aparecer no ranking e na liga para os outros" do adulto (Família), que a
 * leitura das preferências da conta adulta traz ao lado de `platform` (16/12/2026). `selfOnly` =
 * não aparece para os outros (a pessoa continua vendo a própria posição); `chosen` = a pessoa já
 * escolheu (sem escolha, `selfOnly` é `true`). Opcional: serviço antigo e perfil Kids não mandam.
 */
export const LeagueVisibilitySchema = z.object({ selfOnly: z.boolean(), chosen: z.boolean() })
export type LeagueVisibility = Readonly<z.infer<typeof LeagueVisibilitySchema>>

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
