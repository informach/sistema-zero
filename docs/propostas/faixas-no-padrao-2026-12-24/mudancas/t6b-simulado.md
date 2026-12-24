# 6b. Desafio final e simulado: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t6b-simulado.mjs`.
A abertura, a questão e o fim usam a mesma moldura dos jogos. Nada pisca ao começar: a barra e o menu entram na hora, e só o meio espera. O conteúdo das provas não mudou.
O código foi lido na cópia de trabalho do Explorador (`sistema-zero-explorador`). Caminhos curtos: `mat/` = `packages/community-kids/public/mat-construtor/`, `comp-<faixa>/` = `packages/community-kids/public/computacao-<faixa>/`, `jogos/` = `packages/member-shell/src/components/activity-library/games/`, `bib/` = `packages/member-shell/src/components/activity-library/`, `kids/` = `packages/community-kids/src/components/kids/`, `app/` = `packages/community-kids/src/app/(app)/`.

## 1. O que mudou

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Simulado final de Computação (DesafioComp) | Construtor | Nove questões num formulário comum, sem plano da prova nem correção por questão (`bib/explorador-simulado/modelo.tsx:164-165`) | Usa a tela de simulado que Matemática e Educação financeira já têm nesta faixa | "Separe instrução, tentativa e conferência; deixe regras e valores visíveis" | A pergunta, a resposta e o plano ficam sempre no mesmo lugar | Faz a prova sem aprender outra tela, e vê o que faltou |
| Simulado final de Computação (DesafioComp) | Inventor | Nove questões num formulário comum, sem plano da prova nem correção por questão (`bib/explorador-simulado/modelo.tsx:164-165`) | Igual ao Construtor, com “Conferi” e “Vou verificar” | "Diferenciar o que sabe, o que supõe e o que precisa verificar" | A marca separa a certeza da dúvida em cada questão | Volta só ao que ficou em dúvida |
| Simulado final de Computação (DesafioComp) | Arquiteto | Nove questões num formulário comum, sem plano da prova nem correção por questão (`bib/explorador-simulado/modelo.tsx:164-165`) | Igual ao Inventor, com riscar alternativa e “Conferi por” | "preserve recursos visuais úteis" | O plano ao lado mostra a prova inteira | Decide a ordem e confere o que marcou |
| Simulado final de Computação (DesafioComp) | Visionário | Nove questões num formulário comum, sem plano da prova nem correção por questão (`bib/explorador-simulado/modelo.tsx:164-165`) | Igual ao Arquiteto | "Se acumula pendências: revise prioridades" | As questões puladas ficam à vista até o fim | Usa bem o tempo antes de entregar |
| Simulado final de Computação (DesafioComp) | Realizador | Nove questões num formulário comum, sem plano da prova nem correção por questão (`bib/explorador-simulado/modelo.tsx:164-165`) | Igual ao Visionário | "permita pausas e repetição" | Sair e voltar funciona como nas outras provas | Faz em duas vezes, se precisar |
| Abrir o simulado (DesafioAbre, DesafioAbrindo, DesafioAbreC) | Construtor | Passa por uma lista de uma linha só (`kids/band-tracks/library-step.tsx:47-139`) e por uma ficha com outro “Começar” (`app/bibliotecas/atividade/[activityId]/activity-sheet.tsx:474-478`) | A trilha abre direto na abertura do simulado | "Verifique se compreende o objetivo a partir de um exemplo" | Uma tela com o objetivo no lugar de três toques em “Começar” | Lê as regras uma vez e começa |
| Abrir o simulado (DesafioAbre, DesafioAbrindo, DesafioAbreC) | Inventor | Passa por uma lista de uma linha só (`kids/band-tracks/library-step.tsx:47-139`) e por uma ficha com outro “Começar” (`app/bibliotecas/atividade/[activityId]/activity-sheet.tsx:474-478`) | Igual ao Construtor | "documentação curta" | As regras cabem em quatro cartões, numa tela só | Entende a prova sem passar por telas repetidas |
| Abrir o simulado (DesafioAbre, DesafioAbrindo, DesafioAbreC) | Arquiteto | Passa por uma lista de uma linha só (`kids/band-tracks/library-step.tsx:47-139`) e por uma ficha com outro “Começar” (`app/bibliotecas/atividade/[activityId]/activity-sheet.tsx:474-478`) | Igual ao Inventor, com a escolha de como fazer a prova na abertura | "instruções segmentadas permanecem disponíveis" | Regras e escolhas ficam lado a lado | Monta o próprio jeito de fazer antes de começar |
| Abrir o simulado (DesafioAbre, DesafioAbrindo, DesafioAbreC) | Visionário | Passa por uma lista de uma linha só (`kids/band-tracks/library-step.tsx:47-139`) e por uma ficha com outro “Começar” (`app/bibliotecas/atividade/[activityId]/activity-sheet.tsx:474-478`) | Igual ao Arquiteto | "Use sínteses, modelos de registro, exemplos e consultas" | O resumo da prova fica numa tela | Planeja sem abrir três páginas |
| Abrir o simulado (DesafioAbre, DesafioAbrindo, DesafioAbreC) | Realizador | Passa por uma lista de uma linha só (`kids/band-tracks/library-step.tsx:47-139`) e por uma ficha com outro “Começar” (`app/bibliotecas/atividade/[activityId]/activity-sheet.tsx:474-478`) | Igual ao Visionário | "Apresente partes compreensíveis, demonstrações e material de consulta" | Menos passos até a tarefa | Começa logo, mesmo com pouco tempo |

## 2. O que ficou como está

- **Abertura** (DesafioAbre), nas seis: as mesmas regras de hoje (`bib/explorador-simulado/telas.tsx:28-50`, `modelo-construtor.tsx:63`, `modelo-inventor-telas.tsx:95`, `modelo-arquiteto-telas.tsx:36-116`, `modelo-visionario.tsx:196-253`, `modelo-realizador.tsx:350-433`). O Explorador já abre direto (`app/trilhas/[id]/biblioteca/[libraryId]/page.tsx:48-57`).
- **Questão** (DesafioPassos, DesafioFin, DesafioT, DesafioC), nas seis: pular e próxima, sem Dica nem Conferir (`simulado-do-explorador.tsx:318-345`, `simulado-do-construtor.tsx:309-370`).
- **Número de questões, alternativas e trechos**, nas seis: os de hoje.
- **Plano ao lado** e **rabiscar na figura** (DesafioRabiscar), do Construtor em diante (`pecas-construtor.tsx:373-470`, `624-771`).
- **Tempo só quando a pessoa pede**, do Inventor em diante (`pecas-inventor.tsx:92`). No Explorador e no Construtor não há relógio.
- **Conferi e Vou verificar** (`pecas-inventor.tsx:602-619`) e **itens da 2ª fase** (DesafioNumero, DesafioItens), do Inventor em diante (`modelo.tsx:145-146`).
- **Riscar alternativa, “Conferi por” e segunda volta** (DesafioVolta), do Arquiteto em diante (`telas-arquiteto.tsx:325-410`, `499-601`, `765-795`).
- **Motivo de pular e consulta** (DesafioPular, DesafioConsulta), Visionário e Realizador (`pecas-visionario.tsx:78-130`, `consulta-visionario.tsx:62-151`).
- **Ler em partes, calculadora e quem vê o resumo** (DesafioPartes, DesafioConsulta, DesafioMostrar), Realizador (`pecas-realizador.tsx:60-125`, `calculadora-realizador.tsx`, `modelo-realizador.tsx:498-519`).
- **Pausa** (DesafioPausa, DesafioPausaC), nas seis (`telas.tsx:316`, `telas-construtor.tsx:306`, `telas-arquiteto.tsx:700-750`). Computação não tem pausa, porque a prova é curta (`modelo.tsx:167-170`).
- **Ver tudo e entregar** (DesafioPlano, DesafioFalta, DesafioPlanoC), nas seis: dá para entregar com questão sem resposta (`telas.tsx:487-513`).
- **Resultado e correção** (DesafioFim, DesafioCorrecao, DesafioFimC, DesafioCorrecaoC), nas seis (`telas.tsx:541-601`, `788-822`, `telas-arquiteto.tsx:870-1023`, `1040-1120`).
- **O que o adulto vê** (DesafioMostrar), Arquiteto e Visionário (`modelo-arquiteto-telas.tsx:406`, `modelo-visionario.tsx:274-301`).
- **Sair guarda e não abre janela**, nas seis.
- **Estados** (DesafioNaoAbriu, DesafioTrocado, DesafioNaoGuardou, DesafioOutraTela, DesafioNaoEntregou), nas seis: a mesma situação, com um caminho para seguir (`simulado-do-explorador.tsx:474`).
