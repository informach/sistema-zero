# Gerador da camada da sala de aula

Fonte única do que é próprio de "Ensinar pensamento computacional": os dois vídeos de cada aula, o texto Na sala de aula, a situação para discutir, a pista e a proposta sem tela. Só a biblioteca padrão do Python é usada, e tudo roda na raiz do repositório.

| Arquivo | O que tem |
| --- | --- |
| `educadores.py` | As 21 aulas: o nome, os dois clipes (título e fala com as direções de voz da casa), o Na sala de aula (aulas 1 a 15: um parágrafo para turmas de 5 a 10 anos e outro para 11 a 17, cada um com a habilidade da BNCC Computação da turma; aulas 16 a 21: um parágrafo da faixa), o caso (situação, três intervenções com a consequência, a primeira é a recomendada, pergunta, resposta, duas alternativas e explicação), a pista e a proposta sem tela; e o tom de cada frase dos estudantes no lote de voz (`TOM`) |
| `cenas_01_07.py`, `cenas_08_14.py`, `cenas_15_21.py` | A cena de cada clipe: elenco, cenário, objetos, as linhas do storyboard e o último quadro (`termina`) |
| `gerar.py` | Confere e, com `--escrever`, escreve o que está na tabela abaixo |

Cada linha de `rows` é um momento do storyboard: âncora (trecho exato da fala, sem as direções de voz), plano, alvo, mecanismo, imagem, atuação (ator, pose, expressão), o que fica parado, função e segundos de pausa. A frase de um estudante é a linha em que ele tem a pose `falando`: a âncora é a frase inteira, e o storyboard ganha a linha "Voz da Debinha" ou "Voz do Dedé", com a versão e o lote.

`gerar.py --escrever` escreve:

| Saída | O que é |
| --- | --- |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards e contrato de cena dos 42 clipes próprios |
| `producao-flat2d/educadores.json` | o que o [gerador das formações](../../../../../aulas-interativas-tecnico/computacao-adultos/README.md) usa na segunda parte de cada aula: Na sala de aula, caso, pista, proposta sem tela e a fala de cada clipe sem as direções |
| `vozes/aulas-educadores.elevenlabs.txt` | a voz do Júlio, as 42 falas na ordem das aulas, separadas por `[long pause]`; o Júlio grava também a frase do estudante, que a montagem troca pela voz de quem fala |
| `vozes/<versão>-videos.elevenlabs.txt` | as frases dos estudantes, um lote por versão do acervo (`debinha-crianca`, `dede-crianca`, `dede-arquiteto`, `debinha-visionario`), uma frase por bloco, com o tom de [zappy_no_video.tom](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py) |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada e quem fala em cada clipe. Ele recusa: direção de voz fora da lista da casa, travessão e o "nós" de sala de aula (nosso, nossa, precisamos, podemos, vamos) na fala e nos textos; a Helena ou o Zappy nos clipes próprios, e o Júlio se apresentando fora do primeiro clipe ou mais de uma vez; fala que diga a situação, uma intervenção ou a resposta da prática (frases de três palavras ou mais); Na sala de aula que traga a situação, a intervenção recomendada ou a resposta, que não tenha os dois parágrafos por faixa da turma nas aulas 1 a 15 ou que cite uma habilidade da BNCC que não existe no anexo oficial; o fim errado (no primeiro vídeo das aulas 1 a 15, "No próximo vídeo"; no primeiro das aulas 16 a 21, "Agora experimente:"; no segundo, "Agora é a sua vez: escolha como"); pausas que não sejam uma de 4 s e outra de 7 s, cada uma com o Júlio em `escuta` e ninguém se mexendo; âncora ausente, repetida ou fora de ordem; objeto declarado e não usado, ou ator no elenco sem atuação; ator fora do elenco (Júlio, Debinha e Dedé nas quatro versões), vídeo da turma de 5 a 10 anos sem a versão criança ou da turma de 11 a 17 sem a adolescente; pose, expressão, plano ou mecanismo fora do vocabulário do contrato; um estudante fora do contrato (`conferir_criancas`) ou falando em mais de um clipe da aula; e a frase dele sem a direção do lote na voz do Júlio.

Para mudar uma fala, um texto ou uma cena, edite `educadores.py` ou `cenas_*.py` e rode, na ordem:

```sh
python docs/aulas-interativas/professores/computacao/producao-flat2d/gerador/gerar.py --escrever
cd docs/aulas-interativas-tecnico/computacao-adultos && python -X utf8 gerar.py && cd -
node_modules/.bin/biome format --write docs/aulas-interativas/pais/computacao/nativo docs/aulas-interativas/professores/computacao/nativo docs/aulas-interativas/professores/computacao/producao-flat2d/cenas.json docs/aulas-interativas/professores/computacao/producao-flat2d/educadores.json docs/aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json
python docs/aulas-interativas/professores/computacao/producao-flat2d/conferir.py
bun test docs/aulas-interativas-tecnico/computacao-adultos/formacoes.test.ts
```

O segundo passo refaz os manifestos, a leitura, os roteiros de voz (`roteiros/falas.txt`, que o Estúdio lê por id), a prévia local e o catálogo das duas formações; os arquivos da formação de responsáveis não mudam. Editar um manifesto, a leitura ou um arquivo de voz à mão faz a próxima geração desfazer a edição.
