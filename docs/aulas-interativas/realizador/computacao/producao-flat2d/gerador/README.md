# Gerador da Computação do Realizador

Fonte única das 15 aulas do curso Oficina do Bairro. Só a biblioteca padrão do Python é usada, e tudo roda na raiz do repositório.

| Arquivo | O que tem |
| --- | --- |
| `aulas_01_05.py`, `aulas_06_10.py`, `aulas_11_15.py` | Os 30 clipes: título, fala com as direções de voz, elenco, cenário, objetos, as linhas do storyboard, o último quadro (`termina`) e a retomada da atividade (`rever`) |
| `dados.py` | Junta os três arquivos na ordem, guarda o resumo do Faça você de cada aula (`FACA`), que abre o storyboard, e o tom de cada fala do Zappy, do André e da Débora no lote de voz (`TOM`) |
| `leituras.py` | A versão para leitura de cada parte (situação e ideia, em terceira pessoa ou impessoal, sem a voz do vídeo), que as formações de pais e de educadores usam como leitura da aula |
| `gerar.py` | Confere e escreve tudo o que sai da fonte (tabela abaixo) |
| `atividade_20261222.py` | Registro, de uso único e idempotente, da revisão da atividade de 22/12/2026: pedido, pistas, quadros, opções e retornos revisados e o plano do "Ver exemplo" de cada momento |

`gerar.py --escrever` escreve:

| Saída | O que muda |
| --- | --- |
| `roteiros/aula-N.md` | título, fala e Na tela de cada clipe; o Faça você, o Rever e as Pistas são copiados do pedido, da retomada e das pistas do manifesto; Para observar fica como está |
| `nativo/aula-N.manifesto.json` | só os textos do vídeo: a história (fala sem as direções de voz, com a fala do Zappy, do André e da Débora entre aspas e sem a apresentação do curso, até "Vamos começar?"), o título e a retomada (`rever`) de cada momento, o título de cada seção de vídeo e o título no `plannedVideo` |
| `vozes/aulas-realizador.elevenlabs.txt` | a voz da professora, as 30 falas na ordem dos manifestos, separadas por `[long pause]`; a Helena grava também a frase do Zappy, do André ou da Débora, que a montagem troca pela voz de quem fala |
| `vozes/zappy-videos.elevenlabs.txt`, `vozes/andre-videos.elevenlabs.txt`, `vozes/debora-videos.elevenlabs.txt` | as falas do Zappy, do André e da Débora nos vídeos, uma por bloco, na ordem dos clipes, um arquivo por personagem (`lotes` de [zappy_no_video.py](../../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)) |
| `vozes/zappy-atividades.elevenlabs.txt` | os textos que o Zappy lê na atividade, na ordem dos manifestos (história, pedido, pistas, retomada e retornos) |
| `producao-flat2d/aula-N.storyboard.md` e `producao-flat2d/cenas.json` | storyboards e contrato de cena |
| `producao-flat2d/leituras.json` | as leituras de `leituras.py`, por aula, para o gerador das formações de pais e de educadores |

Sem `--escrever`, o gerador só confere e mostra o tamanho, a duração estimada, as pausas e quem fala em cada clipe. Ele recusa história acima de 800 caracteres (o limite da atividade, contadas as aspas das falas do elenco), travessão, direção de voz fora da lista da casa (`docs/aulas-interativas-tecnico/qa/direcoes-voz.json`), fala do Zappy, do André ou da Débora com uma direção diferente do tom do lote dela, retomada acima de 600, âncora ausente, repetida ou fora de ordem, `[short pause]` sem pausa no storyboard (e o contrário), pausa sem a Helena em `escuta`, Zappy atuando numa pausa, ator fora do elenco, alvo fora dos objetos e do elenco, pose, expressão, plano ou mecanismo fora do vocabulário do contrato (as poses do Zappy são as da arte oficial), o Zappy fora do contrato (`conferir_zappy`), o André e a Débora fora do contrato (`conferir_criancas`) e uma lista de clipes que não seja a dos 30 do curso.

Cada linha de `rows` é um momento do storyboard: âncora (trecho exato da fala, sem as direções de voz), plano, alvo, mecanismo, imagem, atuação (ator, pose, expressão), o que fica parado, função, segundos de pausa e uma nota de atuação. Gestos da Helena entre crases na nota (`joinha-cima`, `joinha-baixo`) viram eventos de pose no `cenas.json`. A fala do Zappy, do André ou da Débora é a linha em que o personagem tem a pose `falando`: a âncora é a frase inteira, e o storyboard ganha a linha "Voz do…" ou "Voz da…" (`linha_da_voz`).

Para mudar uma fala ou uma cena, edite o arquivo das aulas e rode:

```sh
python docs/aulas-interativas/realizador/computacao/producao-flat2d/gerador/gerar.py --escrever
node_modules/.bin/biome format --write docs/aulas-interativas/realizador/computacao/producao-flat2d/cenas.json docs/aulas-interativas/realizador/computacao/nativo/
python docs/aulas-interativas/realizador/computacao/producao-flat2d/conferir.py
```

Editar um roteiro, um manifesto ou um arquivo de voz à mão sem mudar a fonte faz a próxima geração desfazer a edição. A atividade (soluções, grupos, quadros, pedidos, pistas, retornos e o exemplo) não é gerada: ela é editada direto nos manifestos, e o gerador copia o pedido, a retomada e as pistas para o roteiro e refaz o arquivo do Zappy. O registro `atividade_20261222.py` já foi aplicado; rodar de novo não muda nada, e ele só serve para reconstruir aquela revisão (se rodar, rode depois o `gerar.py --escrever` e o `biome format`, nessa ordem).

**Quem mais lê estes manifestos.** As formações de Computação para pais e para educadores (`docs/aulas-interativas/pais/computacao` e `educadores/computacao`) copiam o Faça você destas 15 aulas e usam `leituras.json` como leitura de cada aula. O gerador recusa leitura com a voz do vídeo (apresentação, "Responda", "Guarde essa ideia", "Agora é a sua vez", pergunta, você, eu, Zappy ou fala entre aspas). Depois de mudar um manifesto daqui, regenere as duas e formate:

```sh
cd docs/aulas-interativas-tecnico/computacao-adultos && python -X utf8 gerar.py && cd -
node_modules/.bin/biome format --write docs/aulas-interativas/pais/computacao docs/aulas-interativas/professores/computacao docs/aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json
```

A conferência delas é `bun test docs/aulas-interativas-tecnico/computacao-adultos/formacoes.test.ts`. A estrutura deste gerador é a mesma do da [Computação do Visionário](../../../../visionario/computacao/producao-flat2d/gerador/README.md).
