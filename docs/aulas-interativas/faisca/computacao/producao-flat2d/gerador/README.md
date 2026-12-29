# Gerador da Computação da Faísca

`dados.py` é a fonte única das 9 aulas: fala de cada clipe, Na tela, títulos, textos de `rever`, storyboards e eventos de cena. `gerar.py` escreve a partir dele os roteiros (`roteiros/aula-N.md`), os manifestos (`nativo/aula-N.manifesto.json`, só os textos), a voz da professora (`vozes/aulas-faisca.elevenlabs.txt`), os storyboards e o `cenas.json`.

Para mudar uma fala ou uma cena, edite `dados.py` e rode, na raiz do repositório:

```sh
python docs/aulas-interativas/faisca/computacao/producao-flat2d/gerador/gerar.py
node_modules/.bin/biome format --write docs/aulas-interativas/faisca/computacao/producao-flat2d/cenas.json
python docs/aulas-interativas/faisca/computacao/producao-flat2d/conferir.py
```

Editar um roteiro à mão sem mudar `dados.py` faz a próxima geração desfazer a edição.
