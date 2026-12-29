/**
 * O lançador das cópias exportadas (MP-50). Uma cópia do jogo baixada roda em qualquer origem (um
 * arquivo local, a página de quem publicou o jogo por conta própria) e NUNCA fala com o servidor
 * das salas: não leva bilhete, segredo, endereço da borda nem permissão. Para jogar junto, ela só
 * abre o player OFICIAL da publicação (`https://<origem oficial>/jogar/<id>`) numa janela nova,
 * onde a plataforma autentica quem joga com a sessão dela e decide pela regra de hospedagem de
 * agora (MP-26): jogo guardado não abre, direito revogado não abre.
 *
 * O canal entre a cópia e a plataforma é o mais estreito possível: nenhum. A janela aberta perde o
 * `opener` (aqui e pela COOP `same-origin` dos apps), a cópia não escuta `message` e a plataforma
 * não recebe comando da cópia. Nada do que a plataforma decide volta para a página exportada.
 *
 * O endereço é fixado: só as quatro origens oficiais (Kids e Família, produção e staging) e só o
 * caminho exato do player. O projeto não escolhe URL nem callback.
 */

/** As origens dos players oficiais. Sem curinga, sem porta, sem caminho. */
export const OFFICIAL_PLAY_ORIGINS: readonly string[] = Object.freeze([
  'https://kids.sistemazero.com.br',
  'https://comunidade.sistemazero.com.br',
  'https://community-kids-staging.up.railway.app',
  'https://community-staging-66f2.up.railway.app',
])

const PLAY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** O player oficial de uma publicação: a única coisa que a cópia exportada sabe abrir. */
export interface OfficialPlayTarget {
  readonly origin: string
  readonly playId: string
  readonly url: string
}

/**
 * O player oficial da publicação, ou `null` quando a origem não é oficial (um Estúdio de
 * desenvolvimento, por exemplo) ou o id não é o de uma publicação.
 */
export function officialPlayTarget(origin: unknown, playId: unknown): OfficialPlayTarget | null {
  if (typeof origin !== 'string' || typeof playId !== 'string') return null
  if (!OFFICIAL_PLAY_ORIGINS.includes(origin) || !PLAY_ID.test(playId)) return null
  return Object.freeze({ origin, playId, url: `${origin}/jogar/${playId}` })
}

/** O que aconteceu ao pedir a janela: aberta, bloqueada pelo navegador ou endereço recusado. */
export type AuthorizedSessionOpening = 'opened' | 'popup-blocked' | 'refused'

/**
 * O lançador que vai DENTRO da cópia exportada, como texto de script clássico (ES5, sem módulo).
 * Define `openAuthorizedSession(target, win)` no escopo de quem o inclui. Ele confere de novo o
 * endereço gravado na cópia contra as origens oficiais (um erro no Estúdio não grava outra
 * origem), abre a janela nova e corta o `opener`. Não usa rede, não escuta mensagens e não manda
 * nada para a janela aberta.
 */
export function exportLauncherSource(): string {
  return `function openAuthorizedSession(target, win) {
  var origins = ${JSON.stringify(OFFICIAL_PLAY_ORIGINS)};
  var playId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  if (!target || typeof target !== 'object' || typeof target.origin !== 'string' ||
      typeof target.playId !== 'string' || origins.indexOf(target.origin) < 0 ||
      !playId.test(target.playId) || target.url !== target.origin + '/jogar/' + target.playId)
    return 'refused';
  var opened = null;
  try { opened = win.open(target.url, '_blank'); } catch (error) { opened = null; }
  if (!opened) return 'popup-blocked';
  try { opened.opener = null; } catch (error) {}
  return 'opened';
}`
}
