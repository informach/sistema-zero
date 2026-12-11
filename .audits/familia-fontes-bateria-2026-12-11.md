# F68 — captura única das fontes reais da bateria

CI48868121761, SHA91c93d4a2b, job150277142266: as provas anteriores passaram;
o processo `equipe-browser.mjs` parou antes da tela por ETIMEDOUT no download
Google, em `loadKidsBrowserFonts`. Cada processo independente baixava novamente
CSS e todos os binários, multiplicando a dependência de rede na bateria longa.

O helper agora grava uma captura atômica por checkout em `.cache`, contendo CSS,
fontes reais, origens, tamanhos e hashes. Os processos seguintes revalidam a
integridade e usam esses mesmos bytes. Captura incompatível ou corrompida recusa
a qualificação. Não há fonte substituta ou aceite de falha de carregamento.
O CI prepara a captura antes das telas; `assertKidsBrowserFonts` permanece igual.

Verificação leve: captura real de13 arquivos; segundo carregamento com rede
indisponível preservou todos os bytes e recibos. Alterações no CSS e num byte
da fonte foram recusadas. Biome e `git diff --check` passaram. O primeiro ensaio
de corrupção tentou trocar um caractere pelo mesmo caractere e não alterou os
bytes: esse ensaio foi corrigido para inverter um bit antes da verificação.

A bateria nativa remota ainda deve passar no SHA integrado. Não é evidência de
implantação, desempenho do produto ou conclusão da revisão geral.
