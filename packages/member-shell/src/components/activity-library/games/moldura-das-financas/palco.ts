/**
 * O lugar do palco na tela dos jogos de Educação financeira, igual em todas as faixas, e o miolo das
 * janelas. A barra, a fala, o pé e a festa vêm prontos de `@sistemazero/ui/kids/moldura`.
 */
export const TELA_DAS_FINANCAS = `
/* As cores que os desenhos dos jogos usam. */
#surface {
  --berry: var(--kz-azul);
  --dark: #0a2a7a;
  --edge: #a9c4ff;
  --shadow: #a9bfe9;
  --paper: #f5f8ff;
  --ground: #dde7fb;
  --ink: var(--sz-ink);
  --yellow: var(--kz-amarelo);
  --folha: 0 0 0 var(--fx-contorno) var(--sz-line), 0 var(--fx-relevo) 0 var(--fx-contorno) var(--sz-card-step);
  --escolhida: 0 0 0 calc(var(--fx-contorno) + 2px) var(--sz-action), 0 var(--fx-relevo) 0 calc(var(--fx-contorno) + 2px) var(--sz-action-step);
}

/* O pé fica sempre à vista: quem rola é o palco. Só numa tela muito baixa a página inteira rola. */
#play {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: auto;
}
#tela { height: max(100%, 33rem); }
#tela > .kz-jogo { height: 100%; }
#tela :is(.kz-jogo__corpo, .kz-palco, .kz-palco__frente) { min-height: 0; }
.kz-fim h2:focus { outline: none; }
#palco {
  flex: 1;
  display: flex;
  min-height: 0;
  padding: calc(var(--fx-vao) * 0.8);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
/* ── Quando o jogo é mais alto que o palco ── */
.apertado #palco { padding-block: calc(var(--fx-vao) * 0.35); }
#maisEmbaixo {
  position: fixed;
  z-index: 3;
  display: flex;
  justify-content: center;
  pointer-events: none;
  translate: 0 -100%;
}
#palco .labRange:enabled,
#maisEmbaixo > button {
  min-height: max(2.75rem, var(--fx-toque));
}
#maisEmbaixo > button {
  margin-block-end: 0.75rem;
  padding: 0.5em 1em;
  border: 0;
  border-radius: 999px;
  background: var(--kz-noite);
  color: #fff;
  font-weight: 900;
  font-size: var(--fx-apoio);
  cursor: pointer;
  pointer-events: auto;
}
/* A conexão caiu, a voz não veio: o recado passa por cima, embaixo do palco. */
#notice {
  position: fixed;
  inset: auto 50% 1rem auto;
  z-index: 18;
  max-width: min(34rem, 90vw);
  padding: 0.6em 1em;
  border-radius: var(--fx-raio);
  background: var(--kz-noite);
  color: #fff;
  font-weight: 800;
  translate: 50% 0;
  pointer-events: none;
}

@container kz-jogo (width < 56.25rem) {
  #palco { padding: calc(var(--fx-vao) * 0.5); }
}
/* No celular uma folha fica embaixo da outra e quem rola é a tela inteira, com o pé no fim. */
@media (width < 40rem) {
  /* O convite à rolagem ocupa sua própria linha e nunca cobre uma resposta. */
  #surface { flex-direction: column; }
  #play { min-height: 0; }
  #maisEmbaixo { position: static; flex: none; translate: none; padding-top: .4rem; }
  #maisEmbaixo > button { margin-block-end: .4rem; }
  #tela { display: flex; flex-direction: column; height: auto; min-height: 100%; }
  #tela > .kz-jogo { height: auto; }
  #palco { padding: 0.75rem; overflow: visible; }
}

/* Na telinha da abertura fica só o brinquedo: o que ele mostra está escrito embaixo dela. */
.kz-telinha #inside { grid-template-columns: minmax(0, 1fr); justify-items: center; }
.kz-telinha .side { display: none; }

/* ── As janelas que o jogo desenha ── */
.kz-janela__titulo > .pic {
  flex: none;
  width: calc(var(--fx-ladrilho) * 1.4);
  height: calc(var(--fx-ladrilho) * 1.4);
  object-fit: contain;
}
.do-jogo.janela {
  container: kz-jogo / inline-size;
  display: flex;
  flex-direction: column;
  gap: calc(var(--fx-vao) * 0.6);
  min-width: 0;
  /* A contenção não pode reduzir o texto da confirmação a uma coluna de uma palavra. */
  width: 100%;
}
.painelMapa .vSteps { gap: calc(var(--fx-vao) * 0.4); flex-wrap: wrap; }
.painelMapa .vSteps button { flex: none; }
.painelMapa .vSteps button[aria-pressed="true"] {
  color: white;
  background: var(--sz-action);
  border-color: var(--sz-action);
  box-shadow: 0 3px var(--sz-action-step);
}
@container kz-jogo (max-width: 480px) {
  .painelMapa .vSteps button { flex: 1 1 5em; overflow-wrap: anywhere; }
}
.kz-janela__miolo > .kz-ouvir { align-self: flex-start; }
.verbete-do-caderno {
  display: grid;
  width: 100%;
  gap: calc(var(--fx-vao) * .6);
  overflow-wrap: anywhere;
}
.exemplo-do-caderno, .fluxo-do-saldo {
  padding: calc(var(--fx-vao) * .75);
  border-radius: var(--fx-raio-carta);
  background: var(--sz-ground);
}
.fluxo-do-saldo {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  background: color-mix(in srgb, var(--kz-verde) 12%, var(--sz-card));
}
.fluxo-do-saldo > span {
  display: grid;
  justify-items: center;
  gap: .5rem;
  font-size: var(--fx-apoio);
}
.fluxo-do-saldo .kz-ladrilho { --kz-lado: clamp(2.5rem, 13vw, 3.75rem); }
.fluxo-do-saldo > svg { width: min(1.5rem, 5vw); }
.palavra { display: flex; flex-direction: column; gap: 0.35em; }

@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation: none !important; transition: none !important; }
}
`

/**
 * A mesa do Construtor ao Realizador, com as medidas e as cores do design system: a folha do
 * brinquedo de um lado e a das respostas do outro. A da Vila das Moedas está em `vila/mesa.ts`.
 */
export const MESA_DAS_FINANCAS = `
#inside {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  align-items: center;
  gap: calc(var(--fx-vao) * 0.8);
  width: 100%;
  max-width: 84rem;
  height: auto;
  margin: auto;
}
#work, .side {
  min-width: 0;
  height: auto;
  max-height: none;
  padding: calc(var(--fx-vao) * 0.7);
  overflow: visible;
  border: 0;
  border-radius: var(--fx-raio-carta);
  background: var(--sz-card);
  box-shadow: var(--folha);
}
#work {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(var(--fx-vao) * 0.5);
  font-weight: 800;
  font-size: var(--fx-texto);
  line-height: 1.25;
  text-align: center;
}
.side {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: calc(var(--fx-vao) * 0.55);
  font-size: var(--fx-texto);
  line-height: 1.35;
  text-align: start;
}
.side > :empty { display: none; }
/* Enquanto falta investigar, não há resposta para escolher: fica só a folha do caso. */
#inside:not(:has(> .side > :not(.meta, [hidden], :empty))) { grid-template-columns: minmax(0, 1fr); max-width: 52rem; }
#inside:not(:has(> .side > :not(.meta, [hidden], :empty))) > .side { display: none; }
.meta {
  color: var(--sz-ink-muted);
  font-family: inherit;
  font-weight: 900;
  font-size: var(--fx-apoio);
  line-height: 1.25;
}
.side h2 {
  color: var(--sz-ink);
  font-family: inherit;
  font-weight: 900;
  font-size: var(--fx-letra);
  line-height: 1.3;
  letter-spacing: normal;
  text-align: start;
  text-wrap: pretty;
}

/* Nada menor que isto dentro do palco. */
.do-jogo :is(small, .cap, figcaption) { font-size: max(0.875rem, 0.8em); }

/* ── Botões, respostas e campos de dentro do jogo ── */
/* A nota no caixa, a compra e o mês do gráfico são desenho do jogo: tocam, sem cara de botão. */
.do-jogo button:where(:not(.piece, .goodsRemove, .plot2 *, .columns *)) {
  min-width: 2.75rem;
  min-height: max(2.75rem, calc(var(--fx-toque) * 0.8));
  padding: 0.45em 0.9em;
  border: 0;
  border-radius: calc(var(--fx-raio) * 0.8);
  background: var(--sz-card);
  box-shadow: var(--folha);
  color: var(--kz-azul);
  font-family: inherit;
  font-weight: 900;
  font-size: var(--fx-texto);
  line-height: 1.15;
  cursor: pointer;
  touch-action: manipulation;
}
.do-jogo button:active:not(:disabled, .plot2 *, .columns *) { transform: translateY(2px); }
.do-jogo button:disabled {
  background: #dde5f0;
  color: #46536e;
  opacity: 1;
  cursor: default;
}
.do-jogo :is(button, input, textarea, select, summary):focus-visible {
  outline: 3px solid var(--sz-ink);
  outline-offset: 3px;
}
.do-jogo button.active {
  background: var(--kz-acao-suave);
  box-shadow: var(--escolhida);
  color: var(--kz-azul);
}
.do-jogo button.active strong { color: inherit; }
.bags > .on { box-shadow: none; color: var(--sz-ink); }
.receipts { width: min(100%, 30rem); }
.cards, .duo, .parts { width: min(100%, 40rem); }
/* O valor de cada data fica inteiro: "R$" nunca se separa do número. */
.timeline { width: min(100%, 30rem); }
:is(.timeline, .journey) b { white-space: nowrap; }
.receipts button { flex-direction: column; }
#inside.mes {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
}
#inside .movimento {
  width: 100%;
  text-align: left;
  display: grid;
  gap: calc(var(--fx-vao) * 0.4);
}
#inside .movimento > div {
  display: flex;
  align-items: center;
  gap: 0.55em;
  padding: 0.55em;
  background: var(--sz-ground);
  border-radius: var(--fx-raio);
  font-weight: 900;
}
#inside .movimento .kz-ladrilho { --kz-lado: 1.8em; }
#inside .movimento strong { margin-left: auto; white-space: nowrap; }
#inside .movimento .receita { background: color-mix(in srgb, var(--kz-verde) 12%, var(--sz-card)); }
#inside .movimento .despesa { background: color-mix(in srgb, var(--kz-laranja) 11%, var(--sz-card)); }
#inside.mes #work {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: center;
  text-align: start;
}
/* A regra das outras mesas reserva a primeira linha para um único título. */
#inside.mes #work > * { grid-row: auto; grid-column: auto; }
#inside.mes #work > :not(button) { grid-column: 1 / -1; }
#inside.mes #work > button { width: 100%; margin: 0; justify-self: stretch; }
@container kz-jogo (width < 29rem) {
  #inside.mes #work { grid-template-columns: minmax(0, 1fr); }
}
#inside.mes #work h2 { font-size: var(--fx-letra); margin: 0; }
#inside.mes #work h2 + h2 { font-size: var(--fx-texto); font-weight: 700; }
#inside.mes .controlsA {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  gap: 0.7em;
}
#inside.mes .controlA {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  background: none;
  padding: 0;
  border: 0;
  box-shadow: none;
  gap: 0;
}
#inside.mes .headline { justify-content: start; margin: 0; font-size: var(--fx-texto); }
#inside.mes .headline img { display: none; }
#inside.mes .headline strong { font-size: var(--fx-texto); color: var(--sz-ink); }
#inside.mes .moveA b { min-width: 5.3em; text-align: center; }
#inside.mes .labRange {
  appearance: none;
  cursor: pointer;
  background: linear-gradient(var(--sz-ground), var(--sz-ground)) center / 100% 0.7em no-repeat;
}
#inside.mes .labRange::-webkit-slider-thumb {
  appearance: none;
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 50%;
  background: var(--sz-card);
  border: 0.3rem solid var(--sz-action);
}
#inside.mes .labRange::-moz-range-thumb {
  width: 1.8rem;
  height: 1.8rem;
  border-radius: 50%;
  background: var(--sz-card);
  border: 0.3rem solid var(--sz-action);
}
@media (forced-colors: active) {
  #inside.mes .labRange { appearance: auto; }
}
#inside.mes .controlA .moveA {
  display: flex;
  align-items: center;
  justify-content: end;
  gap: 0.4em;
  margin: 0;
}
#inside.mes .moveA b { font-size: var(--fx-letra); color: var(--sz-action); }
#inside.mes .controlA .labRange {
  box-shadow: none;
  border: none;
  width: 100%;
  max-width: none;
  margin: 0;
  grid-column: 1 / -1;
  accent-color: var(--sz-action);
}
#inside.mes .ticks { grid-column: 1 / -1; grid-row: 3; margin: 0; }
#inside.mes .sumline { text-align: end; margin: 0; font-size: var(--fx-texto); }
@container kz-jogo (width < 56.25rem) {
  #inside.mes { grid-template-columns: minmax(0, 1fr); }
}
@container kz-jogo (width < 29rem) {
  #inside.mes .controlA { grid-template-columns: minmax(0, 1fr); }
  #inside.mes .ticks { grid-row: 4; }
  #inside.mes .controlA .moveA { justify-content: space-between; }
}
/* A altura é proporcional ao saldo da rodada, inclusive ao arrastar a barra de meses. */
.graficoJuros {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 0.75em;
  text-align: left;
  container: juros / inline-size;
}
#inside .graficoJuros h2 { font-size: var(--fx-letra); margin: 0; }
.plotJuros {
  display: flex;
  position: relative;
  height: clamp(12rem, 31dvh, 22rem);
  margin: 1em 0 1.8em;
  border-bottom: 2px solid var(--sz-ink);
  font-size: var(--fx-apoio);
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.mesJuros {
  display: flex;
  align-items: end;
  justify-content: center;
  flex: 1;
  position: relative;
  min-width: 0;
}
.mesJuros > span { position: absolute; top: calc(100% + 0.5em); white-space: nowrap; }
.colunaJuros {
  width: 82%;
  max-width: 9rem;
  border-radius: var(--fx-raio) var(--fx-raio) 0 0;
  background: var(--sz-action);
  position: relative;
}
.mesJuros:first-child .colunaJuros { background: var(--sz-ink-muted); }
.colunaJuros strong { display: block; padding-top: 0.6em; color: white; }
.mesCurto { display: none; }
.legendaJuros { color: var(--kz-laranja); text-align: right; }
.metaJuros {
  position: absolute;
  width: 100%;
  text-align: right;
  color: var(--kz-laranja);
  border-bottom: 2px dashed currentColor;
}
#inside:has(.graficoJuros) .controlsA { display: block; }
#inside:has(.graficoJuros) .controlA {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
}
#inside:has(.graficoJuros) .headline img { display: none; }
#inside:has(.graficoJuros) .headline strong { font-size: var(--fx-texto); }
#inside:has(.graficoJuros) .controlA .moveA { display: flex; justify-content: space-between; align-items: center; }
#inside:has(.graficoJuros) .ticks { grid-row: 4; }
#inside:has(.graficoJuros) .labRange { width: 100%; max-width: none; }
#inside:has(.graficoJuros) .meta { color: var(--sz-ink); font-size: var(--fx-letra); }
.leituraJuros { display: grid; gap: 0.35em; }
.leituraJuros > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25em;
  border-radius: var(--fx-raio);
  padding: 0.45em;
  background: var(--sz-ground);
  font-weight: 800;
}
.leituraJuros strong { white-space: nowrap; }
@container juros (width < 38rem) {
  .plotJuros:has(.metaJuros) .colunaJuros {
    display: grid;
    place-items: center;
    border-radius: 0.45em 0.45em 0 0;
  }
  .plotJuros:has(.metaJuros) .colunaJuros strong {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    padding: 0;
    white-space: nowrap;
    font-size: 0.875rem;
  }
  .plotJuros:has(.metaJuros) .mesJuros > span { display: none; }
  .plotJuros:has(.metaJuros) .mesCurto {
    display: block;
    position: absolute;
    top: calc(100% + 0.45em);
    font-size: 0.875rem;
  }
}
@container kz-jogo (width < 56.25rem) {
  #inside:has(.graficoJuros) { grid-template-columns: minmax(0, 1fr); gap: var(--fx-vao); }
}
/* Recibos e extrato do caixa. A mesma fila funciona na demonstração e na rodada. */
.listaRecibos, .extrato {
  display: grid;
  width: 100%;
  min-width: 0;
  text-align: left;
  gap: calc(var(--fx-vao) * 0.55);
}
.do-jogo .listaRecibos > button {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  min-height: var(--fx-toque);
  gap: 0.45em;
  padding: 0.45em;
  text-align: left;
  color: var(--sz-ink);
  overflow-wrap: anywhere;
}
.listaRecibos strong { white-space: nowrap; }
.listaRecibos .kz-ladrilho { --kz-lado: 1.85em; }
.listaRecibos .marca svg { width: 1.2em; height: 1.2em; }
.listaRecibos .marca {
  display: grid;
  place-items: center;
  color: white;
  width: 1.4em;
  height: 1.4em;
  border-radius: 50%;
  background: var(--sz-card);
  box-shadow: inset 0 0 0 2px var(--sz-ink-muted);
}
.listaRecibos .active .marca { background: var(--sz-action); box-shadow: none; }
#inside:has(.listaRecibos) .meta, .kz-telinha .listaRecibos > b { display: none; }
.extrato > div {
  display: flex;
  justify-content: space-between;
  padding: 0.55em 0.8em;
  border-radius: var(--fx-raio);
  background: var(--sz-ground);
  font-weight: 900;
}
.extrato .saldo {
  flex-direction: column;
  align-items: center;
  background: var(--kz-acao-suave);
}
.extrato .kz-ladrilho { --kz-lado: 2.6em; margin-bottom: 0.25em; }
.extrato .saldo strong { font-size: 1.8em; }
@container kz-jogo (width < 56.25rem) {
  #inside:has(.listaRecibos) { grid-template-columns: minmax(0, 1fr); gap: var(--fx-vao); }
}

#inside:has(.movimento) .side:has(.choices) { justify-content: center; }
#inside .movimento h2 { font-size: var(--fx-letra); margin: 0; }
#inside .movimento + p { text-align: start; margin: 0; font-size: var(--fx-apoio); }
.choices {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fx-vao) * 0.45);
}
.choices > button {
  width: 100%;
  min-height: var(--fx-toque);
  border-radius: var(--fx-raio);
  color: var(--sz-ink);
  font-weight: 800;
  font-size: var(--fx-letra);
  line-height: 1.25;
  text-align: start;
}
.endActions, .labActions {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--fx-vao) * 0.45);
}
.side .example { display: inline-flex; align-items: center; justify-content: center; gap: 0.45em; font-size: var(--fx-apoio); }
.side .example > svg { width: 1.25em; height: 1.25em; }

.apertado :is(#work, .side) {
  gap: calc(var(--fx-vao) * 0.3);
  padding-block: calc(var(--fx-vao) * 0.4);
}
@container kz-jogo (width < 56.25rem) {
  #inside { gap: calc(var(--fx-vao) * 0.5); }
}
@media (width < 40rem) {
  #inside { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
  #work, .side { padding: 0.875rem; }
  /* Três fichas na largura do celular: a margem delas dá lugar à palavra comprida. */
  .cards { gap: 0.375rem; }
  .cards > button { padding-inline: 0.25rem; }
  .chart2 .axisY { font-size: 0.75rem; }
}
/* Ligar pares. A mesma fração de altura nos dois lados mantém os fios no centro de cada opção. */
#inside[data-pares] {
  position: relative;
  grid-template-columns: minmax(0, 1fr) 17% minmax(0, 1.35fr);
  gap: 0;
  align-items: stretch;
  max-width: 70rem;
}
#inside[data-pares] :is(#work, .side) { display: contents; }
#inside[data-pares] :is(.cards, .tickets) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: repeat(var(--pares), 1fr);
  gap: 0;
  width: 100%;
  height: auto;
  min-width: 0;
  align-items: stretch;
}
#inside[data-pares] .cards { grid-area: 1 / 1; }
#inside[data-pares] .tickets { grid-area: 1 / 3; }
#inside[data-pares] .fios {
  grid-area: 1 / 2;
  position: relative;
  min-width: 0;
  pointer-events: none;
}
#inside[data-pares] .fios > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-height: 0;
  pointer-events: none;
  fill: none;
  stroke: var(--sz-action);
  stroke-width: 5;
}
.fios [data-fio="1"] { stroke: var(--kz-verde); }
.fios [data-fio="2"] { stroke: var(--kz-laranja); }
#inside[data-pares] :is(.pick, .tickets > button) {
  display: flex;
  align-self: stretch;
  text-align: start;
  justify-content: center;
  align-items: stretch;
  flex-direction: column;
  position: relative;
  margin: 0.32rem 0;
  width: 100%;
  min-width: 0;
  min-height: clamp(5rem, 14vh, 8rem);
  height: auto;
  max-height: none;
  padding: calc(var(--fx-vao) * 0.75);
  gap: 0.2em;
  font-size: var(--fx-texto);
  font-weight: 800;
  line-height: 1.3;
  color: var(--sz-ink);
  background: var(--sz-card);
  border: 0;
  border-radius: var(--fx-raio-carta);
  box-shadow: var(--folha);
  overflow-wrap: anywhere;
}
#inside[data-pares] .tickets > button > span { flex: none; }
#inside[data-pares] .pick > strong { font-size: var(--fx-letra); color: var(--sz-ink); }
#inside[data-pares] button.pick { padding-inline-start: calc(var(--fx-ladrilho) + var(--fx-vao) * 1.5); }
#inside[data-pares] .pick > img {
  position: absolute;
  margin: 0;
  left: calc(var(--fx-vao) * 0.75);
  top: 50%;
  transform: translateY(-50%);
  width: var(--fx-ladrilho);
  height: var(--fx-ladrilho);
  object-fit: contain;
}
#inside[data-pares] .pick > span { font-size: var(--fx-apoio); color: var(--sz-ink-muted); }
#inside[data-pares] .pick[aria-pressed="true"] {
  outline: 4px solid var(--sz-action);
  outline-offset: -3px;
  background: color-mix(in srgb, var(--sz-action) 8%, var(--sz-card));
}
#inside[data-pares] .tickets > button:not(.placed) { outline: 2px dashed var(--sz-ink-muted); outline-offset: -0.55rem; }
#inside[data-pares] .tickets > button > :is(img, svg) { display: none; }
#inside[data-pares] :is(.sumline, .meta, .side > h2, button > b, .tickets strong) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
#inside[data-pares] .side > :not(h2, .meta, .tickets) { grid-column: 1 / -1; }
@media (width < 40rem) {
  #inside[data-pares] { grid-template-columns: minmax(0, 1fr) 11% minmax(0, 1.2fr); }
  #inside[data-pares] :is(.pick, .tickets > button) { padding: 0.75rem; font-size: 0.9375rem; }
  #inside[data-pares] .pick > img { position: static; transform: none; width: 1.6rem; height: 1.6rem; }
  #inside[data-pares] .pick > strong { font-size: 1rem; }
  #inside[data-pares] .pick > span { font-size: 0.875rem; }
  #inside[data-pares] .fios { stroke-width: 3; }
}
`
