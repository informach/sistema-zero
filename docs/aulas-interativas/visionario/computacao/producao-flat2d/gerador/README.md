# Gerador da Computação do Visionário

Fonte única das 15 aulas do curso Pulso Verde. Só a biblioteca padrão do Python é usada, e tudo roda na raiz do repositório.

| Arquivo | O que tem |
| --- | --- |
| `aulas_01_05.py`, `aulas_06_10.py`, `aulas_11_15.py` | Os 30 clipes: título, fala com as tags de voz, elenco, cenário, objetos, as linhas do storyboard, o último quadro (`termina`) e a retomada da atividade (`rever`) |
| `dados.py` | Junta os três arquivos na ordem e guarda o resumo do Faça você de cada aula (`FACA`), que abre o storyboard |
| `gerar.py` | Confere e escreve tudo o que sai da fonte (tabela abaixo) |
| `atividade_20261222.py` | Registro, de uso único e idempotente, da revisão da atividade de 22/12/2026: pedido, pistas, quadros, nome da previsão e retornos revisados e o plano do "Ver exemplo" de cada momento |

`gerar.py --escrever` escreve:

| Saída | O que muda |
| --- | --- |
| `roteiros/aula-N.md` | título, fala e Na tela de cada clipe; o Faça você e as Pistas são copiados do pedido e das pistas do manifesto; Para observar fica como está |
| `nativo/aula-N.manifesto.json` | só os textos do vídeo: a história (fala sem tags, com a fala do Zappy, do Dedé e da Debinha entre aspas e sem a apresentação do curso, até "Vamos começar?"), o título e a retomada (`rever`) de cada momento, o título de cada seção de vídeo e o título no `plannedVideo` |
| `vozes/aulas-visionario.elevenlabs.txt` | a voz da professora, as 30 falas na ordem dos manifestos, separadas por `[long pause]`; a Helena grava também a frase do Zappy, do Dedé ou da Debinha, que a montagem troca pela voz de quem fala |
| `vozes/zappy-videos.elevenlabs.txt`, `vozes/dede-videos.elevenlabs.txt`, `vozes/debinha-videos.elevenlabs.txt` | as falas do Zappy, do Dedé e da Debinha nos vídeos, uma por bloco, na ordem dos clipes, um arquivo por personagem (`lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)) |
| `vozes/zappy-atividades.elevenlabs.txt` | os textos que o Zappy lê na atividade, na ordem dos manifestos (história, pedido, pistas, retomada e retornos) |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards e contrato de cena |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada e as pausas de cada clipe. Ele recusa história acima de 800 caracteres (o limite da atividade, contadas as aspas da fala do Zappy), travessão, retomada acima de 600, âncora ausente, repetida ou fora de ordem, `[short pause]` sem pausa no storyboard (e o contrário), pausa sem a Helena em `escuta`, Zappy atuando numa pausa, ator fora do elenco, alvo fora dos objetos e do elenco, pose, expressão, plano ou mecanismo fora do vocabulário do contrato (as poses do Zappy são as da arte oficial), o Zappy fora do contrato (`conferir_zappy`), o Dedé e a Debinha fora do contrato (`conferir_criancas`) e uma lista de clipes que não seja a dos 30 do curso.

Cada linha de `rows` é um momento do storyboard: âncora (trecho exato da fala, sem as tags), plano, alvo, mecanismo, imagem, atuação (ator, pose, expressão), o que fica parado, função, segundos de pausa e uma nota de atuação. Gestos da Helena entre crases na nota (`joinha-cima`, `joinha-baixo`) viram eventos de pose no `cenas.json`. A fala do Zappy, do Dedé ou da Debinha é a linha em que o personagem tem a pose `falando`: a âncora é a frase inteira dele ou dela, e o storyboard ganha a linha "Voz do…" (`linha_da_voz`).

Para mudar uma fala ou uma cena, edite o arquivo das aulas e rode:

```sh
python docs/aulas-interativas/visionario/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/visionario/computacao/producao-flat2d/cenas.json docs/aulas-interativas/visionario/computacao/nativo/
python docs/aulas-interativas/visionario/computacao/producao-flat2d/conferir.py
```

Editar um roteiro, um manifesto ou um arquivo de voz à mão sem mudar a fonte faz a próxima geração desfazer a edição. A atividade (soluções, grupos, quadros, pedidos, pistas, retornos e o exemplo) não é gerada: ela é editada direto nos manifestos, e o gerador copia o pedido e as pistas para o roteiro e refaz o arquivo do Zappy. O registro `atividade_20261222.py` já foi aplicado; rodar de novo não muda nada, e ele só serve para reconstruir aquela revisão (se rodar, rode depois o `gerar.py --escrever` e o `biome format`, nessa ordem). A estrutura é a mesma do gerador da [Computação do Arquiteto](../../../../arquiteto/computacao/producao-flat2d/gerador/README.md).
