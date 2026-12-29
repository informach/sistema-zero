# Realizador · revisão para produção

O percurso atende adultos e EJA. Cada aula parte de uma decisão que faz sentido fora do curso. A pessoa pode fazer uma previsão, testar uma estratégia, rever o resultado e explicar em que circunstâncias mudaria de ideia. Dados, arquivos e fontes de consulta ficam na própria atividade.

| Curso e roteiro para leitura | Aulas | Partes | Casos originais | Novas missões obrigatórias |
| --- | ---: | ---: | ---: | ---: |
| [Computação](leitura/computacao.md) | 15 | 30 | 30 | 18 |
| [Matemática olímpica](leitura/matematica-olimpica.md) | 68 | 183 | 136 | 30 |
| [Educação financeira](leitura/educacao-financeira.md) | 14 | 28 | 28 | 22 |
| Total | 97 | 241 | 194 | 70 |

## Qual arquivo usar

- Para revisar como aluno, leia os roteiros acima. A voz, as pausas, a prática e a retomada aparecem na ordem da aula. Cada aula aponta para seu manifesto e seu arquivo de direção.
- Para preparar a gravação, use [producao](producao). O JSON de cada aula contém a voz por parte, as marcações de câmera e as ações de tela. A pasta de cada disciplina conserva a base editorial. Usar apenas a voz da base omite as demonstrações e os ajustes finais.
- Para o Admin, use [cursos](cursos). São manifestos completos. Não some os blocos à versão anterior. O [guia de produção](producao.md) traz o passo a passo e as conclusões para a equipe. Não o entregue como gabarito ao aluno.

## O que muda na experiência

**Computação.** Na Oficina do Bairro, a pessoa decide qual cópia guardar, confere a fonte de um aviso, compara o acesso por teclado, investiga a fila de atendimento e testa regras em fluxogramas. A demonstração usa outro caso antes da tentativa individual. A experiência no Estúdio da aula 3 continua opcional. O teste de retiradas simultâneas é parte da atividade obrigatória. As aulas 12, 14 e 15 recebem projetos profissionais simulados. A pessoa confere registros, edita a entrega, lê a resposta e negocia uma revisão.

**Matemática.** Antes de trocar de parte, a fala retoma a ideia do problema. A pessoa usa o relógio, altera o início do eixo de um gráfico, desloca vértices, compara um caso extremo com a distribuição original e testa um procedimento inverso. A prática inclui fileiras, franquias, caixas, crescimento, mapas, distância, periodicidade, conservação, reflexão, máximos, dispersão e logaritmos. Nas aulas 1 a 47, a terceira parte discute uma solução **depois** do Faça você. Nas outras, o segundo vídeo conduz à prática que encerra a aula.

**Educação financeira.** As 14 aulas usam cenários simulados com datas, custos e hipóteses explícitas. Compare o saldo de hoje com o valor livre após um débito, o preço de dois carrinhos com frete e o efeito de mudar a data de saque. Na aula 11, a locução separa os valores por produto e a unidade da tabela. Na 14, os dois casos finais exigem escolher a estratégia com autonomia. Nenhuma etapa pede acesso bancário ou dados reais.

**Caderno de decisões.** Há uma [pergunta de aplicação](missoes/caderno.ts) por aula. Escrever é opcional. O caderno ajuda a registrar o que mudou entre tentativas sem transformar a redação em requisito. Quando um laboratório pede uma ação ou justificativa própria, o enunciado da etapa indica o que fazer.

## Operação e retomada

- No primeiro caso de cada aula, **Treino sem nota** oferece três variações locais. A escolha de objetivo orienta o apoio. Para retomar uma operação em Matemática, use **Reforçar a base**. Para simular caixa e frete, use **Trabalho** em Educação financeira 3. O treino não concede nota nem acesso à aula seguinte.
- Os registros integram as respostas da tentativa. O caderno exporta as três últimas escolhas e a pista consultada. O treino da correção do simulado é avulso e não altera a prova. O aluno pode escutar a pergunta e testar outro conjunto de valores.
- Nos projetos, os dados da planilha alimentam a prévia. A mensagem pode ser montada ou digitada. O sistema confere os campos, as restrições e a decisão final. A qualidade de uma justificativa livre requer leitura humana. Não se simula uma avaliação semântica. Não há envio externo.
- **Guardar rascunho** mantém a edição na tentativa sem concluir a missão. **Enviar proposta simulada** fixa a primeira versão. Compare a devolutiva com o pedido, revise a entrega e confira a diferença no portfólio. Para gravar, mostre o resultado de cada mudança antes de cortar.
- A avaliação financeira do Realizador deixa consulta e calculadora fora da prova. Os recursos das aulas permanecem disponíveis. Na correção, o treino é indicado por questão. Há 44 temas com variações próprias para distinguir habilidades que compartilham uma aula. Os outros usam o caso da aula de referência. Em Matemática, confira os vínculos do Canguru S 8, 13 e 28 e da OBMEP 3, primeira fase 5 e segunda fase 3.

## Conferência antes de gravar

1. Abra o manifesto pelo link da aula. Confira os dois casos e, quando houver, as etapas adicionais no computador. Teste uma tentativa incompleta e outra correta. Confira o que o aluno vê ao errar.
2. Grave a Helena e as intervenções identificadas na direção em tomadas separadas. Confira a passagem de voz e o movimento dos lábios. Comece a pausa depois da última palavra da pergunta. Deixe três segundos entre as partes para o corte.
3. Localize o controle na tela real, aproxime para a ação e mantenha o resultado em quadro. Preserve a solução da atividade para a tentativa individual. Mantenha o quadro livre de cabeçalhos e marcas.
4. A composição e os testes abaixo verificam o conteúdo e a sequência. O áudio, as artes finais, a execução no navegador e a publicação exigem conferência na etapa correspondente.

## Como regenerar e verificar

Na raiz do repositório, com as dependências instaladas, rode no PowerShell. Edite as [missões](missoes/aulas.ts), perguntas ou fontes da disciplina antes de regenerar. A composição aplica os fechos e as pontes de demonstração sem substituir os arquivos de origem.

```powershell
$t = 'docs/aulas-interativas-tecnico'
$d = 'docs/aulas-interativas/realizador'
bun "$t/computador/gerar.ts" realizador
python -B "$d/simuladores/compor.py"
bun "$t/computador/gerar.ts" realizador --conferir
bun "$t/computador/validar.ts" realizador
python -B "$d/simuladores/compor.py" --check
bun test --timeout 120000 ./docs/aulas-interativas-tecnico/qa/realizador-producao.test.ts
```

O comando seguinte prepara o catálogo local do Estúdio com os três cursos de aluno. Não consome créditos de voz.

```powershell
$env:EDISVG_SOMENTE_REALIZADOR = '1'
python -B scripts/cursos/estudio/revisar.py
```

Para voltar ao catálogo geral, remova a variável de ambiente da sessão com `Remove-Item Env:EDISVG_SOMENTE_REALIZADOR`. A conferência deve encontrar 241 identificadores diferentes e 70 intervenções. A direção e os roteiros não contêm áudio gravado nem MP4.
