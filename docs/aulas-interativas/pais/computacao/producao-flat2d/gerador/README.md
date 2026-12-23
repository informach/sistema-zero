# Gerador da camada da família

Fonte única do que é próprio de "Pensamento computacional em família": os dois vídeos de cada aula, o texto Em família, a situação para discutir, a pista e a proposta sem tela. Só a biblioteca padrão do Python é usada, e tudo roda na raiz do repositório.

| Arquivo | O que tem |
| --- | --- |
| `familia.py` | As 21 aulas: o nome, os dois clipes (título e fala com as direções de voz da casa), o Em família (aulas 1 a 15: um parágrafo para 5 a 10 anos e outro para 11 a 17), o caso (situação, três intervenções com a consequência, a primeira é a recomendada, pergunta, resposta, duas alternativas e explicação), a pista e a proposta sem tela; e o tom de cada frase da Debinha e do Dedé no lote de voz (`TOM`) |
| `cenas_01_07.py`, `cenas_08_14.py`, `cenas_15_21.py` | A cena de cada clipe: elenco, cenário, objetos, as linhas do storyboard e o último quadro (`termina`) |
| `gerar.py` | Confere e, com `--escrever`, escreve o que está na tabela abaixo |

Cada linha de `rows` é um momento do storyboard: âncora (trecho exato da fala, sem as direções de voz), plano, alvo, mecanismo, imagem, atuação (ator, pose, expressão), o que fica parado, função e segundos de pausa. A frase da Debinha ou do Dedé é a linha em que a pessoa tem a pose `falando`: a âncora é a frase inteira, e o storyboard ganha a linha "Voz da Debinha" ou "Voz do Dedé".

`gerar.py --escrever` escreve:

| Saída | O que é |
| --- | --- |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards e contrato de cena dos 42 clipes próprios |
| `producao-flat2d/familia.json` | o que o [gerador das formações](../../../../../aulas-interativas-tecnico/computacao-adultos/README.md) usa na segunda parte de cada aula: Em família, caso, pista, proposta sem tela e a fala de cada clipe sem as direções |
| `vozes/aulas-familia.elevenlabs.txt` | a voz da Helena, as 42 falas na ordem das aulas, separadas por `[long pause]`; a Helena grava também a frase da Debinha ou do Dedé, que a montagem troca pela voz de quem fala |
| `vozes/debinha-videos.elevenlabs.txt`, `vozes/dede-videos.elevenlabs.txt` | as frases da Debinha e do Dedé, uma por bloco, com o tom (`lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)) |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada e quem fala em cada clipe. Ele recusa: direção de voz fora da lista da casa, travessão, o "nós" de sala de aula (nosso, nossa, precisamos, podemos, vamos) e a palavra "pais" na fala e nos textos; fala que diga a situação, uma intervenção ou a resposta da prática (frases de três palavras ou mais); o fim errado (com a Debinha, "No próximo vídeo"; no primeiro vídeo das aulas 16 a 21, "Agora experimente:"; no segundo, "Agora é a sua vez: escolha como"); pausas que não sejam uma de 4 s e outra de 7 s, cada uma com a Helena em `escuta` e ninguém se mexendo; âncora ausente, repetida ou fora de ordem; ator fora do elenco (Helena, Júlio, Debinha criança, Dedé Inventor), Zappy em cena, pose, expressão, plano ou mecanismo fora do vocabulário do contrato; a Debinha ou o Dedé fora do contrato (`conferir_criancas`) ou falando em mais de um clipe da aula; e a frase deles sem a direção do lote na voz da Helena.

Para mudar uma fala, um texto ou uma cena, edite `familia.py` ou `cenas_*.py` e rode, na ordem:

```sh
python docs/aulas-interativas/pais/computacao/producao-flat2d/gerador/gerar.py --escrever
cd docs/aulas-interativas-tecnico/computacao-adultos && python -X utf8 gerar.py && cd -
node_modules/.bin/biome format --write docs/aulas-interativas/pais/computacao/nativo docs/aulas-interativas/professores/computacao/nativo docs/aulas-interativas/pais/computacao/producao-flat2d/cenas.json docs/aulas-interativas/pais/computacao/producao-flat2d/familia.json docs/aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json
python docs/aulas-interativas/pais/computacao/producao-flat2d/conferir.py
bun test docs/aulas-interativas-tecnico/computacao-adultos/formacoes.test.ts
```

O segundo passo refaz os manifestos, a leitura, os roteiros de voz (`roteiros/falas.txt`, que o Estúdio lê por id), a prévia local e o catálogo das duas formações; os arquivos dos educadores não mudam. Editar um manifesto, a leitura ou um arquivo de voz à mão faz a próxima geração desfazer a edição.
