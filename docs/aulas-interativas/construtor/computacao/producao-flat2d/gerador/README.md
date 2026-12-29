# Gerador da Computação do Construtor

`dados.py` é a fonte única das 14 aulas: fala de cada clipe, Na tela, títulos, textos de `rever`, storyboards e eventos de cena. `gerar.py --escrever` escreve a partir dele:

| Saída | O que muda |
| --- | --- |
| `roteiros/aula-N.md` | título, fala e Na tela de cada clipe; Faça você, Pistas e Para observar ficam como estão |
| `nativo/aula-N.manifesto.json` | só os textos: a história (fala sem tags, com as falas do Zappy, do Dedé e da Debinha entre aspas e sem a apresentação do curso da aula 1), o título e a retomada (`rever`) de cada momento, o título de cada seção de vídeo e o título no `plannedVideo` |
| `vozes/aulas-construtor.elevenlabs.txt` | a voz da professora, as 28 falas na ordem dos manifestos, separadas por `[long pause]`; a Helena grava também as frases do Zappy, do Dedé e da Debinha, que a montagem troca pela voz de cada um |
| `vozes/zappy-videos.elevenlabs.txt`, `vozes/dede-videos.elevenlabs.txt`, `vozes/debinha-videos.elevenlabs.txt` | as falas de cada personagem nos vídeos, uma por bloco, na ordem dos clipes (`lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)) |
| `vozes/zappy-atividades.elevenlabs.txt` | os textos que o Zappy lê na atividade, na ordem dos manifestos (história, pergunta, pistas, retomada, segunda instrução e retornos) |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards (com a linha "Voz do Zappy", "do Dedé" ou "da Debinha") e contrato de cena |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada e as pausas de cada clipe: recusa história acima de 800 caracteres (o limite da atividade, contadas as aspas das falas próprias e sem a apresentação do curso), travessão, retomada acima de 600, âncora ausente, repetida ou fora de ordem, `[short pause]` sem pausa no storyboard (e o contrário), pausa sem a Helena em `escuta`, o Zappy atuando numa pausa, pose do Zappy fora da arte oficial, o Zappy, o Dedé ou a Debinha fora do contrato (`conferir_zappy` e `conferir_criancas`), ator fora do elenco, plano ou mecanismo fora do vocabulário do contrato.

Para mudar uma fala ou uma cena, edite `dados.py` e rode, na raiz do repositório:

```sh
python docs/aulas-interativas/construtor/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/construtor/computacao/producao-flat2d/cenas.json docs/aulas-interativas/construtor/computacao/nativo/
python docs/aulas-interativas/construtor/computacao/producao-flat2d/conferir.py
```

Editar um roteiro, um manifesto ou o arquivo de voz à mão sem mudar `dados.py` faz a próxima geração desfazer a edição. A atividade (soluções, pistas, grupos e retornos do Zappy) não é gerada: ela continua editada direto nos manifestos, e o arquivo do Zappy é refeito a partir deles. Só a biblioteca padrão do Python é usada.

A fala do Zappy, do Dedé ou da Debinha é a linha de `rows` em que o personagem tem a pose `falando`: a âncora é a frase inteira dele ou dela.
