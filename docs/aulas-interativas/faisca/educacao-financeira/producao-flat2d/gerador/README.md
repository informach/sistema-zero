# Geradores da Educação financeira da Faísca

A fala e o Na tela vêm de `roteiros/curso.json`, que o gerador do preparatório transforma em roteiros, voz e manifestos (`_producao/fontes-editoriais/faisca_derivados.py`; ver `_producao/REPRODUCAO.md`).

- `storyboards.py` é a fonte dos storyboards e do `cenas.json` desta pasta. Ele lê as falas já geradas e ancora cada evento num trecho delas. Rodar na raiz, depois de mudar uma fala:

  ```sh
  python docs/aulas-interativas/faisca/educacao-financeira/producao-flat2d/gerador/storyboards.py
  node_modules/.bin/biome format --write docs/aulas-interativas/faisca/educacao-financeira/producao-flat2d/cenas.json
  python docs/aulas-interativas/faisca/educacao-financeira/producao-flat2d/conferir.py
  ```

- `atualizar_fonte.py` é o registro de como a revisão de 22/12/2026 reescreveu `roteiros/curso.json` e `roteiros/faca-voce.json`. Já foi aplicado; não rodar de novo. Mudanças futuras vão direto no `curso.json`.
