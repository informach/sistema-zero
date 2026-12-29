# Desafio final e simulados: conferência

Foram olhadas 168 telas: 12 da Faísca (desafio final) e 156 das outras seis faixas (simulados de Matemática, Computação e Educação financeira).

Nas linhas do app, S é `member-shell/src/components/activity-library/explorador-simulado` e K é `community-kids/src/components/kids`. Tudo dentro de `packages`.
"Proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t6b-simulado.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Quem vê o quê | desafio final | simulado | simulado | simulado | simulado | simulado | simulado | S/modelo.tsx:150-175 |
| Prova de Matemática | desafio de 6 perguntas | Mirim 1 | Mirim 2 | OBMEP 1 | OBMEP 2 | OBMEP 3 | OBMEP 3, Canguru S, base e intermediária | K/realizador/provas.ts, S/modelo*.tsx |
| Computação: perguntas | 6, com 3 respostas | 15, na tela de simulado | 9, com 4 respostas; tela de simulado é proposta | igual | igual | igual | igual | S/modelo.tsx:162-172 |
| Educação financeira | 6, com 3 respostas | Revisão final, 15 ou 20 | igual | igual | igual | igual | igual | S/modelo.tsx:172 |
| Dica e Conferir durante a prova | sim | não | não | não | não | não | não | S/simulado-do-explorador.tsx:318-345 |
| Pular por agora | não | sim | sim | sim | sim | sim | sim | S/telas.tsx:410-513 |
| Plano da prova ao lado | não | não | sim | sim | sim | sim | sim | S/pecas-construtor.tsx:373-470 |
| Marcar para rever | não | não | Revisar depois | Conferi e Vou verificar | igual | igual | igual | S/pecas-construtor.tsx:595-623, S/pecas-inventor.tsx:602-619 |
| Rabiscar na figura | não | não | sim | sim | sim | sim | sim | S/pecas-construtor.tsx:624-771 |
| Mostrar o tempo, se a pessoa quiser | não | não | não | sim | sim | sim | sim | S/pecas-inventor.tsx:92 |
| Itens a, b, c; escrever, desenhar ou falar | não | não | não | sim | sim | sim | sim | S/telas-inventor.tsx:60-372 |
| Riscar resposta, "Conferi por", segunda volta | não | não | não | não | sim | sim | sim | S/telas-arquiteto.tsx:325-410, 499-601, 765-795 |
| Meta de tempo por trecho | não | não | não | não | 30, 38 ou 45 | sim | Sem meta, 30 ou 45 | S/modelo-arquiteto-telas.tsx:27-116, S/modelo-realizador.tsx:350-433 |
| Consulta e motivo de pular | não | não | não | não | não | sim | sim | S/pecas-visionario.tsx:78-130, S/consulta-visionario.tsx:62-151 |
| Ler em partes | não | não | não | não | não | não | sim | S/pecas-realizador.tsx:60-125 |
| Calculadora | não | não | não | não | não | não | só na prova olímpica | S/modelo-realizador.tsx:38-43 |
| O que o adulto vê | não | não | não | não | Mostrar o processo | três níveis | a pessoa escolhe quem vê | S/modelo-arquiteto-telas.tsx:406, S/modelo-visionario.tsx:274-301, S/modelo-realizador.tsx:498-519 |
| Pausa | não | sim, menos em Computação | sim | sim | sim | sim | sim | S/telas.tsx:316, S/telas-construtor.tsx:306, S/telas-arquiteto.tsx:700-750 |

As questões das telas são exemplos. Nada das provas reservadas aparece.

## 2. Corrigido

**Do Explorador ao Realizador**

- **DesafioPausa, DesafioPausaC e DesafioAbre:** faltava "Mostrar o tempo", do Inventor em diante, e, do Arquiteto em diante, a meta por trecho que se pode mudar.
- **DesafioComp, Arquiteto ao Realizador:** saiu "Conferi por". As perguntas de Computação não são de conta.
- **DesafioFalta, DesafioVolta, DesafioFim e DesafioCorrecao, seis faixas:** os números não batiam de uma tela para outra. Agora questões feitas, puladas, marcadas e certas contam a mesma prova.
- **DesafioNumero e DesafioItens, Inventor ao Realizador:** o plano da 2ª fase mostrava questões demais. São 6. Voltou a frase do app que diz quanto vale cada item.
- **DesafioConsulta, Visionário:** entrou a frase do app que avisa que consultar não tira ponto.
- **DesafioAbre e DesafioMostrar, Realizador:** entraram a pergunta inicial e a frase "Quem vê o seu resumo, você escolhe no fim e muda quando quiser", que o app tem.
- **DesafioFim, Realizador:** o botão diz "Ver o seu resumo".
- **DesafioRabiscar, Construtor ao Realizador:** a cor do rabisco é a do app, e "Limpar" e "Apagar" ganharam figura.
- **DesafioPassos e DesafioC, Arquiteto:** as respostas riscadas agora são duas que dão para descartar pela conta.
- **DesafioC, Arquiteto:** "Próxima" ocupa a linha inteira, sem espaço vazio ao lado.
- **DesafioAbreC, seis faixas:** os quatro cartões de regras aparecem também no celular.

**Faísca**

- **DesafioC:** faltavam "Recomeçar" e "Para o adulto". Os números das histórias ficaram maiores.
- **DesafioQuase:** faltava "Recomeçar", que o jogo da mesma faixa mostra.
- **DesafioAbre:** o balão não apontava para o Zappy. Agora aponta, e a mão mostra o toque, como nos jogos.
- **DesafioFim:** "Voltar para a trilha" usa a seta, como nas outras faixas.

`mudancas/t6b-simulado.md` e as notas das pranchas foram acertados junto.

## 3. Ficou, com motivo

- **"Próxima" verde no simulado:** é a mesma peça Próxima da aula (PADRAO.md, linhas 1035 e 2829).
- **"Voltar para a trilha" amarelo em DesafioFim, Faísca, e "Começar" amarelo em DesafioAbre, Explorador:** cada um é o botão principal da sua tela.
- **"Pular" e "Plano" com nome curto no celular:** o nome inteiro não cabe em duas colunas.
- **Sem janela ao sair, seis faixas:** o app guarda e sai na hora.
- **Ouvir do Arquiteto em diante:** o app tem no simulado dessas faixas.
- **Celular sem "Para o adulto" no simulado, seis faixas:** no app também não há esse botão durante a prova.

A conferência automática não achou contraste fraco, botão pequeno nem função fora da faixa.

## 4. Peça comum e dúvida

**Peça comum, para o coordenador**

- Gaveta da direita com 540 px (DesafioMostrar, DesafioConsulta): fora das três larguras da régua. É a mesma gaveta dos jogos.
- Cantos de 20 e 26 px nos botões da Faísca: vêm de `lib.mjs` da Faísca.

**Pede trabalho no app**

- **Dica no desafio final da Faísca:** a tela mostra "Dica" nas três matérias. No app só as perguntas de Matemática têm dica escrita. Faltam 12: 6 de Computação e 6 de Educação financeira. Enquanto não existirem, o botão não aparece nessas duas.
- **Desafio final de Computação da Faísca, pergunta 3:** cita "Lia", que não é personagem. Proposta: trocar por Debinha.
- **Computação do Construtor ao Realizador:** hoje abre num formulário comum. A tela de simulado depende de uma mudança em S/modelo.tsx:165.

Nenhuma dúvida para a Helena nesta página.
