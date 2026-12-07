import type { GamificationMeView } from '@/lib/types'

/**
 * Subtítulo do menu/rodapé do avatar (sidebar do desktop, dropdown e top bar do
 * mobile). DECISÃO 06/2026: no Kids NÃO mostramos o e-mail do responsável na área
 * da criança — no lugar vai a colocação no ranking + XP (motiva e não vaza o
 * contato dos pais). Fallbacks: sem ranking (poucos alunos na vitrine) → só XP;
 * sem gamificação (best-effort 401) → rótulo neutro; sessão da CONTA (raro dentro
 * do app — o gate de perfil manda escolher um) → `null` (a UI esconde a linha).
 */
export function profileMenuSubtitle(
  gamification: GamificationMeView | null,
  isProfile: boolean,
): string | null {
  if (!isProfile) return null
  if (!gamification) return 'Perfil de criança'
  const xpLabel = `${gamification.xp} XP`
  const position = gamification.ranking?.position
  return position ? `${position}º no ranking · ${xpLabel}` : xpLabel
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
