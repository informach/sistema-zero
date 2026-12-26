import type { GamificationMeView } from '@/lib/types'

/**
 * As linhas embaixo do nome no menu da conta: a faixa, o XP e o lugar no ranking. Nunca o e-mail do
 * responsável (decisão de 06/2026). A leitura que falhou só tira os números.
 */
export function linhasDoPerfil(
  gamification: GamificationMeView | null,
  faixa: string | null,
): string[] {
  const xp = gamification ? `${gamification.xp.toLocaleString('pt-BR')} XP` : null
  const lugar = gamification?.ranking?.position
  return [
    [faixa, xp].filter(Boolean).join(', ') || 'Perfil de estudo',
    ...(lugar ? [`${lugar}º no ranking`] : []),
  ]
}

/**
 * Trilhas por faixa (G1 e U1): o ranking está ligado para a criança? É a régua do item Ranking do
 * menu e do "Meu perfil":
 * - fora do acesso da conta (`rankingNotInPlan`) → não;
 * - a escolha dos pais, ou, quando eles não escolheram, o padrão que o members manda pronto
 *   (`rankingDefault`: pela faixa da IDADE, desligado na Faísca e sem idade conhecida; nunca pela
 *   faixa da turma, decisão de 07/12/2026). Sem ele, desligado;
 * - a faixa que não respondeu, sem escolha dos pais, é placar em pausa e não "desligado": o item
 *   fica, e a página diz que está em pausa.
 * Sem gamificação (a leitura falhou) o item fica: um soluço de rede não encolhe o menu.
 */
export function rankingShownFor(gamification: GamificationMeView | null): boolean {
  if (!gamification) return true
  if (gamification.rankingNotInPlan) return false
  const controls = gamification.parentControls
  if (!controls) return true
  if (controls.ranking != null) return controls.ranking
  if ((gamification.ageBand?.band ?? null) === null && gamification.ageBand?.stale) return true
  return gamification.rankingDefault === true
}
