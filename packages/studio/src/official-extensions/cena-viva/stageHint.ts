/**
 * A dica que o Estúdio põe no documento que nasce de ARRUMAR o palco (a casa de um personagem, a
 * cena do começo): o programa abre parado, para a criança seguir arrumando, e só roda no Rodar.
 * Entra como os outros scripts confiáveis da prévia (com o hash na CSP); o motor a lê uma vez.
 */
export const CENA_VIVA_HOLD_HINT = 'window.__szCenaVivaParado = true;'

/**
 * A mesma espera na aula ("Jogo pronto para brincar", `waitForFlag` do player): aqui não há palco
 * para arrumar. A bandeira pulsa, ninguém aparece escolhido e o dedo num personagem não o arrasta.
 */
export const CENA_VIVA_WAIT_FLAG_HINT = 'window.__szCenaVivaParado = "bandeira";'

/**
 * A dica do jeito do Explorador (proposta visual de 11/12/2026, L8): o Estúdio a põe na prévia de
 * um projeto da Cena Viva aberto com `features.explorador`. O palco lê para mostrar o Começo, o
 * número das estrelas e o "Repetindo: vez N de M"; o motor, para contar ao Estúdio as linhas que
 * rodam (o bloco aceso). Fora do Estúdio (player, site exportado, conferência) ela não existe.
 */
export const CENA_VIVA_EXPLORADOR_HINT = 'window.__szCenaVivaJeito = "explorador";'

/** O palco com pouca altura (o celular deitado): os botões e as estrelas vão para os lados da cena. */
export const CENA_DEITADA = '@media (max-height:330px) and (min-aspect-ratio:14/10)'

/** O motor desenha o palco da Faísca com estilo inline: só com `!important` a folha o vence. */
const FAISCA_DEITADA = `${CENA_DEITADA}{
[data-sz-cena-viva]{flex-direction:row!important}
[data-sz-cena-viva]>:first-child{display:contents!important}
[data-sz-cena-viva]>:first-child>:first-child{flex:none;flex-direction:column;justify-content:center;gap:12px!important;padding:0 10px 6px 4px}
[data-sz-cena-viva]>:first-child>[role=img]{order:2;flex:none;flex-direction:column;justify-content:center;padding:0 0 0 8px}
}`

/**
 * A dica do jeito da Faísca (L4 da proposta do canvas, F6, 15/12/2026): o mesmo guia do
 * Explorador (bloco aceso, Começo, Parar que deixa tudo onde está, rastro), sem os textos.
 */
export const CENA_VIVA_FAISCA_HINT =
  'window.__szCenaVivaJeito = "faisca";(function(){var s=document.createElement("style");' +
  `s.textContent=${JSON.stringify(FAISCA_DEITADA)};` +
  '(document.head||document.documentElement).appendChild(s)})();'
