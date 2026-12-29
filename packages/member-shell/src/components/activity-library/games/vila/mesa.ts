/**
 * A mesa da Vila das Moedas na tela dos jogos: o brinquedo numa folha e as respostas embaixo dele.
 * Tudo dentro dela mede em `--u`, que diminui até a mesa inteira caber no palco.
 */
export const MESA_DA_VILA = `
#surface {
  --unit: var(--u);
  --u: 16px;
  --blue: var(--kz-azul);
  --green: var(--kz-verde);
  --muted: var(--sz-ink-muted);
  --line: var(--sz-line);
  --shadow: var(--sz-card-step);
  --paper: var(--sz-ground);
  --display: var(--font-baloo, 'Baloo 2'), sans-serif;
}
#palco { --u: clamp(11px, 1.45cqw, 17px); font-size: var(--u); }
@container kz-jogo (width < 56.25rem) {
  #palco { --u: clamp(13px, 1.9cqw, 17px); }
}
.playing, .tutorial, .win {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 0;
  width: 100%;
  min-height: 0;
  margin: auto;
  padding: 0;
  container-type: normal;
  text-align: center;
}
.screen {
  display: block;
  padding: 0;
  border-radius: 0;
  background: none;
  --u: inherit;
}
.table, .playing .table, .screen .table {
  --u: inherit;
  gap: calc(var(--fx-vao) * 0.6);
  max-width: 76em;
  margin: auto;
  padding: 0;
  background: none;
  font-size: var(--u);
}
.folha, .table .response, .receipt {
  border-radius: var(--fx-raio-carta);
  background: var(--sz-card);
  box-shadow: var(--folha);
}
.folha {
  display: flex;
  flex-direction: column;
  gap: 0.6em;
  padding: 0.8em;
}
.playing .bench, .screen .bench { min-height: 0; padding: 0.9em; }
/* As duas colunas e o desenho compartilham os mesmos centros de linha. */
.vila-pares {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16% minmax(0, 1.35fr);
  width: 100%;
}
.table .vila-pares > .row {
  display: grid;
  grid-template: 1fr 1fr / minmax(0, 1fr);
  align-items: stretch;
  gap: 0;
}
.table .vila-pares .row > button {
  width: 100%;
  max-width: none;
  min-width: 0;
  min-height: 4.5em;
  margin: .35em 0;
  padding: .6em;
  gap: .4em;
  overflow-wrap: anywhere;
  line-height: 1.15;
  color: var(--sz-ink);
  border-radius: var(--fx-raio-carta);
}
.table .vila-pares .plate.dim { opacity: 1; }
.table .vila-pares .tile:not(.attached) { border-style: dashed; }
.vila-pares .tile b { font-size: 1.15em; line-height: 1.15; }
.vila-pares .slot { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); }
.vila-pares .fios { position: relative; pointer-events: none; }
.vila-pares .fios svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--kz-azul);
  stroke-width: 5;
}
.vila-pares .fios [data-fio="1"] { stroke: var(--kz-verde); }
@container kz-jogo (width >= 40rem) {
  .table .vila-pares .row > .tile { flex-direction: row; gap: 1em; }
}
@container kz-jogo (width < 40rem) {
  .table .vila-pares .plate { font-size: 1.1em; }
}
.table .response {
  align-self: center;
  width: auto;
  max-width: 100%;
  min-height: 0;
  padding: 0.75em 1em;
}
.table .choice {
  border: 0;
  box-shadow: var(--folha);
  color: var(--sz-ink);
}
.table .choice.lit { background: var(--kz-acao-suave); box-shadow: var(--escolhida); }
.table .choice.incorrect { background: #fff1df; box-shadow: 0 0 0 3px #e58918, 0 0.24em 0 3px #b66b22; }

/* A rodada ganha: a conta inteira, no lugar da mesa. */
.win { align-items: center; gap: calc(var(--fx-vao) * 0.6); }
.win h2 { color: var(--kz-verde-escuro, #075638); font-size: calc(2 * var(--unit)); }
.win > :is(h2, p) {
  margin: 0;
  padding: 0.35em 0.9em;
  border-radius: 999px;
  background: var(--sz-card);
}
.win > p { color: var(--sz-ink); font-size: calc(1.15 * var(--unit)); font-weight: 800; }

/* As palavras novas e as figuras da Descoberta. */
.figuras {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  padding: 1rem;
  border-radius: var(--fx-raio-carta);
  background: #def3e8;
}
.cartao > img { width: 3rem; }
.cartao > span { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.cartao > svg { width: var(--fx-icone); height: var(--fx-icone); color: var(--kz-azul); }

.ghost { z-index: 50; font-size: 16px; }
#notice > button { pointer-events: auto; }

/* O jogo pequeno da abertura fica do tamanho do lugar dele. */
.kz-telinha #palco {
  position: absolute;
  inset: 0;
  padding: 0.75rem;
  overflow: hidden;
}
@container kz-jogo (width < 40rem) {
  .kz-telinha #palco { padding: 0.5rem; --u: clamp(6px, 1.9cqw, 11px); }
}
`
