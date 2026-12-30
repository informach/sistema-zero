/**
 * Uma folha de comandos para os jogos isolados. O iframe de Matemática e
 * Computação e a raiz de sombra de Finanças não herdam as classes do app.
 * Miramos as fileiras de comandos, nunca figuras, moedas ou alvos de arraste.
 */
export const CONTROLES_DO_PALCO = `
.do-jogo :is(.controls, .choices, #answer, .slotKeys) {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.do-jogo :is(.controls, .choices, #answer, .slotKeys) > :is(button, select, input:not([type="radio"], [type="checkbox"])):not(.desenho, .cell, .token, .slot, .piece, .goodsRemove) {
  min-block-size: max(2.75rem, var(--fx-toque));
  max-inline-size: 100%;
  border-radius: var(--fx-raio);
  font-size: var(--fx-letra);
  line-height: 1.2;
  white-space: normal;
  overflow-wrap: anywhere;
  touch-action: manipulation;
}
.do-jogo :is(.controls, .choices, #answer) > button:is(.on,.active,[aria-pressed="true"]):not(.desenho,.slot,.token,.cell,.piece,.bad,.right,.used) {
  background: var(--kz-acao-suave);
  color: var(--sz-ink);
  box-shadow: 0 0 0 var(--fx-contorno) var(--sz-action), 0 var(--fx-relevo) 0 var(--fx-contorno) var(--sz-action-step);
}
.do-jogo :is(button, input, textarea, select, summary):focus-visible {
  outline: 3px solid var(--sz-ink);
  outline-offset: 3px;
}
.do-jogo input[type="range"] { accent-color: var(--sz-action); }
@media (prefers-reduced-motion: reduce) {
  .do-jogo button:enabled:active { transform: none; }
}
`
