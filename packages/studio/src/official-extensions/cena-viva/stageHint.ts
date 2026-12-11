/**
 * A dica que o Estúdio põe no documento que nasce de ARRUMAR o palco (a casa de um personagem, a
 * cena do começo): o programa abre parado, para a criança seguir arrumando, e só roda no Rodar.
 * Entra como os outros scripts confiáveis da prévia (com o hash na CSP); o motor a lê uma vez.
 */
export const CENA_VIVA_HOLD_HINT = 'window.__szCenaVivaParado = true;'

/**
 * A dica do jeito do Explorador (proposta visual de 11/12/2026, L8): o Estúdio a põe na prévia de
 * um projeto da Cena Viva aberto com `features.explorador`. O palco lê para mostrar o Começo, o
 * número das estrelas e o "Repetindo: vez N de M"; o motor, para contar ao Estúdio as linhas que
 * rodam (o bloco aceso). Fora do Estúdio (player, site exportado, conferência) ela não existe.
 */
export const CENA_VIVA_EXPLORADOR_HINT = 'window.__szCenaVivaJeito = "explorador";'
