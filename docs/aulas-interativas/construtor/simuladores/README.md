# Laboratórios do Construtor

Para preparar uma aula, consulte o [guia das 72 aulas](producao.md). Cada missão cabe na tela e traz uma dica. Na gravação, mostre a ação completa, espere a consequência aparecer e deixe para a criança resolver o desafio do Faça você. Use dados fictícios, incluindo nos exemplos de mensagens e pagamentos.

## Versão para produção

Os arquivos de [cursos](cursos/) são manifestos completos e têm prioridade sobre os mesmos nomes das pastas de origem. As demais aulas usam as versões da disciplina. Para evitar misturar versões, rode na raiz do repositório, com Python 3.10 ou posterior e as dependências do projeto instaladas. Escolha uma pasta de saída nova a cada execução.

```sh
python docs/aulas-interativas/construtor/simuladores/gerar.py --destino .cache/construtor-v1
bun docs/aulas-interativas/construtor/simuladores/validar.ts
bun docs/aulas-interativas/construtor/simuladores/qa/navegador.js
bun docs/aulas-interativas/construtor/simuladores/qa/navegador.js --estreito
bun docs/aulas-interativas/construtor/simuladores/qa/previa.js
```

A pasta de saída contém `cursos` com as 72 aulas e `bibliotecas` com nove lotes incrementais. O primeiro comando também atualiza os arquivos versionados nesta pasta e o [catálogo do Admin](../../../../packages/admin/src/lib/modelos-laboratorio.json). Sem `--destino`, atualiza só os arquivos versionados. Confira o diff antes de importar. Os manifestos e testes contêm soluções privadas. Distribua ao aluno somente pelo player da plataforma.

| Disciplina | Aulas com nova prática obrigatória | Momentos | Exemplos |
| --- | --- | ---: | --- |
| Computação | 7 a 14 | 10 | Som, cópia local, edição, autoria, fontes, permissões e compartilhamento |
| Matemática | 43 e 45 | 2 | Construção de gráfico e apuração de uma enquete simulada |
| Educação Financeira | 3, 5, 6, 7, 12 e 13 | 7 | Custo total, meta, juros, orçamento, preços e investimentos simulados |

As outras etapas conservam os jogos da disciplina. A oficina complementar continua opcional onde disponível. Em cada mapa, **Laboratórios** abre três missões com três rodadas cada. Elas têm estrelas próprias. Uma parada concluída continua concluída.

## Revisão com a equipe

O comando `previa.js` gera `.cache/construtor-previa-interna.html`. Abra o arquivo localmente e escolha a disciplina ou a biblioteca, depois a missão. A prévia permite errar e recomeçar sem salvar progresso. O arquivo inclui as respostas para funcionar offline. Mantenha-o com a equipe.

No Admin, abra **Modelos de laboratório** e escolha um dos 23 exemplos. Use **Testar missão** e **Reiniciar prévia**. Para aproveitar o exemplo, selecione **Copiar interação** ou **Usar no manifesto**. Revise os dados e os identificadores da nova missão antes de publicar.

### O que observar com uma criança

- Peça que conte com as próprias palavras o que precisa fazer. Observe se consegue começar sem instruções de um adulto. A bússola indica a próxima ação e abre a ferramenta. A decisão continua com a criança.
- Experimente um erro que faça sentido. Em Computação, aula 8, abra um atalho sem conexão e depois tente com uma cópia local. Veja se a mensagem ajuda a entender a diferença. Experimente também Ctrl+C e Ctrl+V dentro de Arquivos.
- Na horta, marque o canto do canteiro na malha e compare largura e altura com o pedido. Um único Desfazer deve restaurar as duas medidas. No desenho e na horta, experimente Tab para entrar e sair, setas para andar e Enter para escolher. No mercado, compare entrega e desconto nos dois carrinhos. Confira se a criança percebe a consequência de cada mudança antes de responder.
- Teste desfazer, minimizar, retomar e recomeçar. Antes de aprovar, confira a leitura, o toque e a navegação por teclado na aula e na biblioteca.

## Preparar e testar uma nova missão

1. Use os modelos de [gerar.py](gerar.py). Para exemplos prontos, veja [pesquisa da reserva](cursos/computacao/aula-10.manifesto.json), [gráfico](cursos/matematica-olimpica/43-ler-tabelas-e-graficos.manifesto.json) e [compras e meta](cursos/educacao-financeira/aula-3.manifesto.json). Edite a base da disciplina para modificar o restante da aula e o gerador para mudar a prática. Regere os arquivos.
2. Defina o pedido, o primeiro aplicativo, os dados de partida e uma dica útil depois de um erro. Em `config`, indique `band`, `apps` e `model`. Use IDs estáveis para os itens. Guarde as condições, pistas e o exemplo de ações em `solution`. A [lógica do servidor](../../../../packages/core/src/activity-games/explorador/simulador.ts) reaplica os comandos e avalia os resultados. Texto livre e desenho permitem autoria. O avaliador verifica ações e dados observáveis, sem interpretar a qualidade do texto ou da arte.
3. O validador confere os manifestos, a correspondência dos modelos do Admin, o exemplo completo, a tentativa vazia e comandos inválidos. O teste de navegador usa Chrome local, monta o player com o CSS do Kids, resolve as rodadas por cliques e digitação, confere as respostas no avaliador e verifica a largura a 360 px. Com `--estreito`, o teste também executa todas as ações nessa largura. Ao criar outra missão, cubra os comandos novos no teste e atualize as contagens.
4. No Admin, confira curso, aula e revisão antes de atualizar pelo manifesto. Preserve os IDs dos blocos, os anexos e a mídia. No Faça você, use **Testar missão** e **Reiniciar prévia**. Experimente também errar, desfazer e concluir por outro caminho. Valide antes de publicar. Em staging, mantenha a trava de vídeo desligada durante o uso de provisórios.
5. Para as bibliotecas, aplique os lotes às bibliotecas existentes da disciplina e nível correspondentes. Confira as chaves `ct.lab.*` e a prévia de cada rascunho. Preserve as atividades anteriores. Não recrie a biblioteca. Ao revisar uma missão publicada, incremente `contentVersion`. Confira a volta ao mapa com um aluno que já tenha estrelas.

## Limites do ambiente

O navegador consulta o acervo definido na missão, com busca digitada, páginas, histórico e fontes. Os arquivos, a nuvem, as mensagens e as operações financeiras pertencem à simulação. Não há acesso aos arquivos do computador, à internet aberta ou a contas pessoais. Os aplicativos são ferramentas didáticas para tarefas curtas. O histórico de ações integra a resposta da atividade. Para uma nova aula, inclua todos os dados iniciais no próprio manifesto.
