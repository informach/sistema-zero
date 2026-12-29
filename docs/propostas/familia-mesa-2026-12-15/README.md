# Mesa da família: proposta tela a tela (15/12/2026)

O redesenho da área dos adultos do Sistema Zero Família, aprovado no canvas
"Família 18+ · proposta tela a tela" (50 pranchas). Esta pasta é a cópia durável do desenho: é por
ela que a implementação (`packages/familia`) confere a fidelidade.

- `telas/*.dc.html`: as pranchas, cada uma com a nota do que muda. Abrem no navegador direto desta
  pasta (a folha de estilo e as logos estão ao lado).
- `familia.css`: a folha de estilo das pranchas (os valores de cor nascem em
  `packages/ui/src/tokens`; esta folha é só a referência visual).
- `logo-claro.svg`, `logo-escuro.svg`, `icon.svg`: as logos usadas nas pranchas.
- `canvas.json`: a ordem das páginas e das pranchas do canvas.

As pranchas mostram exemplos (Theo, Sofia, cursos e habilidades): na tela, tudo vem da conta.
A implementação é feita em lotes; o registro está em `docs/implantacao/familia-mesa/README.md`.
