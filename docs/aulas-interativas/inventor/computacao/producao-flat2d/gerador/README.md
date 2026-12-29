# Gerador da Computação do Inventor

`dados.py` é a fonte única das 15 aulas: fala de cada clipe, Na tela, títulos, textos de `rever`, storyboards e eventos de cena. `gerar.py --escrever` escreve a partir dele:

| Saída | O que muda |
| --- | --- |
| `roteiros/aula-N.md` | título, fala e Na tela de cada clipe; Faça você, Pistas e Para observar ficam como estão |
| `nativo/aula-N.manifesto.json` | só os textos: a história (fala sem tags, com a fala do Zappy, do Dedé e da Debinha entre aspas e sem a apresentação do curso na aula 1), o título e a retomada (`rever`) de cada momento, o título de cada seção de vídeo e o título no `plannedVideo` |
| `vozes/aulas-inventor.elevenlabs.txt` | a voz da professora, as 30 falas na ordem dos manifestos, separadas por `[long pause]`; a Helena grava também as frases do Zappy, do Dedé e da Debinha, que a montagem troca pela voz de cada um |
| `vozes/zappy-videos.elevenlabs.txt`, `vozes/dede-videos.elevenlabs.txt`, `vozes/debinha-videos.elevenlabs.txt` | as frases que cada um diz com a própria voz nos vídeos, uma por bloco, na ordem dos clipes (`lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)) |
| `vozes/zappy-atividades.elevenlabs.txt` | os textos que o Zappy lê na atividade, na ordem dos manifestos (história, pergunta, pistas, retomada e retornos) |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards e contrato de cena |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada e as pausas de cada clipe: recusa história acima de 800 caracteres (o limite da atividade, contadas as aspas das falas do elenco), travessão, retomada acima de 600, âncora ausente, repetida ou fora de ordem, `[short pause]` sem pausa no storyboard (e o contrário), pausa sem a Helena em `escuta`, o Zappy atuando numa pausa ou fora das poses da arte oficial, ator fora do elenco, plano ou mecanismo fora do vocabulário do contrato, e o Zappy, o Dedé e a Debinha fora do contrato (`conferir_zappy` e `conferir_criancas`).

Cada linha de `rows` em `dados.py` é um momento do storyboard: âncora (trecho exato da fala, sem as tags), plano, alvo, mecanismo, imagem, atuação (ator, pose, expressão), o que fica parado, função, segundos de pausa e uma nota de atuação. Gestos da Helena entre crases na nota (`joinha-cima`, `joinha-baixo`) viram eventos de pose no `cenas.json`. A fala do Zappy, do Dedé ou da Debinha é a linha em que o personagem tem a pose `falando`: a âncora é a frase inteira dele, e o storyboard ganha a linha "Voz do…" (`linha_da_voz`).

Para mudar uma fala ou uma cena, edite `dados.py` e rode, na raiz do repositório:

```sh
python docs/aulas-interativas/inventor/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/inventor/computacao/producao-flat2d/cenas.json docs/aulas-interativas/inventor/computacao/nativo/
python docs/aulas-interativas/inventor/computacao/producao-flat2d/conferir.py
```

Editar um roteiro, um manifesto ou o arquivo de voz à mão sem mudar `dados.py` faz a próxima geração desfazer a edição. A atividade (soluções, pistas, grupos, quadro e retornos do Zappy) não é gerada: ela continua editada direto nos manifestos, e o arquivo do Zappy é refeito a partir deles. Só a biblioteca padrão do Python é usada. A estrutura é a mesma do gerador da [Computação do Construtor](../../../../construtor/computacao/producao-flat2d/gerador/README.md).
