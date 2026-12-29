# Construtor · atividades que a criança consegue fazer sozinha

Aos 9 e 10 anos, a criança deve conseguir abrir a atividade, entender a missão, fazer uma tentativa, descobrir o que pode rever e concluir ali mesmo. O roteiro precisa mostrar a ação e o resultado no mesmo ambiente que ela vai usar.

Esta orientação vale para Matemática, Computação e Educação Financeira, inclusive bibliotecas e simulados. Os antigos cursos de criação de jogos estão arquivados e ficam fora desta revisão.

## Antes de gravar ou importar

1. Abra a aula como aluno. Leia a instrução sem recorrer ao roteiro da equipe. Confira se todos os dados estão disponíveis e se o primeiro controle está visível.
2. Faça a tarefa só com o computador. Não exija papel, impressão, entrevista, colega, acompanhante, voz, câmera, outro aplicativo, acesso a sites ou dados pessoais. A criança pode pensar em silêncio durante a pausa. Gestos dos personagens são convites opcionais.
3. Verifique cada verbo. Se a fala pede para dobrar, a folha virtual deve dobrar. Se pede para comparar, mostre os dois casos. Se pede para prever, dê tempo e só depois mostre o resultado.
4. Use outros números e exemplos no treino. Teste erro, pista, nova tentativa e acerto. Confira o texto do Zappy e o que o servidor aceita. Nos simulados reservados, preserve a prova sem revelar dicas ou correção durante a tentativa.
5. Teste a janela de prática com teclado e mouse. Confira a volta ao mesmo passo e as larguras estreitas. Abra também a versão de aluno em staging depois da importação. O manifesto do repositório pode ser mais recente que o do Admin.

## Prática obrigatória e oficinas do Faça você

Consulte os [manifestos de produção](simuladores/README.md) antes de preparar uma gravação. Em 16 aulas, o computador das atividades já faz parte do Faça você. Nesse momento, a criança resolve a missão no próprio programa. A tabela abaixo descreve os treinos complementares das atividades originais.

A criança abre **Oficina** e volta pelo botão de fechar ou pela tecla Esc. O treino é opcional. As tentativas ficam na memória enquanto o componente estiver montado. O progresso oficial, o desbloqueio e a correção continuam nas etapas do Faça você. Não usar a oficina como condição para entender a próxima aula.

| Curso | Aulas | O que a criança faz na tela |
| --- | --- | --- |
| Computação | 3 e 5 | Ajusta fileiras e o limite da cerca, prevê a quantidade, programa a rega e testa a regra com outras condições. |
| Computação | 6 | Cria um desenho, envia bits, reconstrói a grade, troca a legenda e compara o antes e o depois. |
| Computação | 10 e 14 | Distingue relato, cópia e notícia antiga em quatro avisos fictícios. Programa um filtro com duas condições e testa novas fichas. |
| Educação Financeira | 5, 7 e 8 | Compara saldos por período, separa preço de taxa e simula a data em que precisa do dinheiro. |
| Educação Financeira | 9 a 12 | Compara regras, prazos, emissores e o placar de duas lojas. Os exemplos são fictícios. O placar explica a ideia de conjunto sem reproduzir o cálculo do Ibovespa. |
| Matemática | 6, 7, 8 e 22 | Escolhe o tema, os valores e a pergunta de um problema, resolve e verifica a operação inversa. Aceita vírgula nos preços. |
| Matemática | 13, 29 e 30 | Investiga como manter a igualdade, encontra dois caminhos sem repetição e compara ângulos ao ampliar o telhado. |
| Matemática | 43 a 45 | Compara meses e turmas, registra leituras de um sensor simulado na planilha, escolhe uma pergunta, obtém oito respostas virtuais, organiza o gráfico e completa uma conclusão. |

## Como interpretar o alinhamento

O guia de perfis orienta as escolhas de leitura, duração, autonomia e representação. Na BNCC, registre como evidência a ação que a criança consegue executar. As oficinas ampliam a prática e não geram uma nota de domínio da habilidade.

- Em Computação, transmissão e pesquisa ocorrem em ambiente simulado. A criança pode avaliar procedência, rever uma regra e testar um programa. Isso não comprova colaboração com pessoas reais nem pesquisa independente na internet. Consulte a [matriz das aulas](computacao/roteiros/BNCC.md).
- Em Matemática, a elaboração de problemas é guiada. A pesquisa da turma é simulada. Não atribuir a ela coleta de campo ou autoria livre de texto. As intervenções aprofundam resolução, comparação e justificativa com os controles disponíveis.
- Para a preparação olímpica, treinar leitura de pistas e outras estratégias. A [Mirim 2 e o Canguru P/E](matematica-olimpica/simulados/) têm conjuntos próprios de questões. A [avaliação financeira](educacao-financeira/avaliacao/simulado.md) trabalha os temas da OLITEF. Não antecipar o gabarito da avaliação nos treinos. A adequação também depende do ano escolar da criança.

## Manutenção

- [Mapa das 72 aulas](REVISAO-2026-12-28.md) e [componentes das oficinas](../../../packages/member-shell/src/components/oficinas-de-pratica/).
- [Teste de autonomia](../../../packages/member-shell/tests/oficinas-construtor.test.tsx) com as aulas, bibliotecas e versões de simulado desta revisão. A busca de frases é uma proteção contra regressões conhecidas. Sempre conferir visualmente o que o jogo faz.
- Para atualizar a interface, distribuir o código do player. Para atualizar enunciados e correção, importar as versões correspondentes no Admin, conferindo a prévia e preservando histórico, tentativas e mídias. Regenerar a voz apenas das falas que mudaram.
