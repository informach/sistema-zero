# Gerador da Computação do Explorador

`dados.py` é a fonte única das 12 aulas: fala de cada clipe, Na tela, títulos, textos de `rever`, storyboards e eventos de cena. `gerar.py --escrever` escreve a partir dele os roteiros (`roteiros/aula-N.md`), os manifestos (`nativo/aula-N.manifesto.json`, só os textos), a voz da professora (`vozes/aulas-explorador.elevenlabs.txt`, com as frases do Zappy, do Dedé e da Debinha, que a montagem troca pela voz deles), os textos do Zappy na atividade (`vozes/zappy-atividades.elevenlabs.txt`), as falas de cada personagem nos vídeos, uma por bloco (`vozes/zappy-videos.elevenlabs.txt`, `vozes/dede-videos.elevenlabs.txt` e `vozes/debinha-videos.elevenlabs.txt`, pelo `lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)), os storyboards, com a linha "Voz do…" de cada fala, e o `cenas.json`. Na história do manifesto, as falas deles vão entre aspas, e a apresentação do curso (até "Vamos começar?") fica de fora. Sem `--escrever`, só confere (âncoras, pausas, o Zappy e as crianças pelo `conferir_zappy` e pelo `conferir_criancas`, história até 800 caracteres) e mostra o tamanho e as pausas de cada clipe.

A fala do Zappy, do Dedé ou da Debinha é a linha de `rows` em que o personagem tem a pose `falando`: a âncora é a frase inteira dele.

Para mudar uma fala ou uma cena, edite `dados.py` e rode, na raiz do repositório:

```sh
python docs/aulas-interativas/explorador/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/explorador/computacao/producao-flat2d/cenas.json docs/aulas-interativas/explorador/computacao/nativo/
python docs/aulas-interativas/explorador/computacao/producao-flat2d/conferir.py
```

Editar um roteiro à mão sem mudar `dados.py` faz a próxima geração desfazer a edição.

O texto da atividade (pedido, pistas, segunda instrução e retornos) mora nos manifestos, e o registro da revisão de 22/12/2026 é [atividade_20261222.py](atividade_20261222.py), idempotente: ele grava esses campos nos manifestos. O terceiro momento das aulas 3, 10 e 11, o terceiro vídeo das aulas 10 e 11 e os retornos da aula 12 estão em [atividade_20261224.py](atividade_20261224.py), que roda depois dele. O `gerar.py --escrever` copia o pedido e as pistas de cada momento para o **Faça você** e as **Pistas** do roteiro e para o arquivo do Zappy. Para mudar a atividade, mude o registro, rode-o e rode o `gerar.py --escrever`.
