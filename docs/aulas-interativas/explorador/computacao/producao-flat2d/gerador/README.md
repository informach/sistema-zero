# Gerador da Computação do Explorador

`dados.py` é a fonte única das 12 aulas: fala de cada clipe, Na tela, títulos, textos de `rever`, storyboards e eventos de cena. `gerar.py --escrever` escreve a partir dele os roteiros (`roteiros/aula-N.md`), os manifestos (`nativo/aula-N.manifesto.json`, só os textos), a voz da professora (`vozes/aulas-explorador.elevenlabs.txt`), os textos do Zappy (`vozes/zappy-atividades.elevenlabs.txt`), os storyboards e o `cenas.json`. Sem `--escrever`, só mostra o tamanho e as pausas de cada clipe.

Para mudar uma fala ou uma cena, edite `dados.py` e rode, na raiz do repositório:

```sh
python docs/aulas-interativas/explorador/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/explorador/computacao/producao-flat2d/cenas.json docs/aulas-interativas/explorador/computacao/nativo/
python docs/aulas-interativas/explorador/computacao/producao-flat2d/conferir.py
```

Editar um roteiro à mão sem mudar `dados.py` faz a próxima geração desfazer a edição.
