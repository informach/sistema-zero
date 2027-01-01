# Recado 2: o que falta nas telas do Plano Telas Aliadas

Conferi as fotos da rodada 53178323717 e o código da sua branch no commit `0869d88afe`. Dos ajustes do primeiro recado, sobrou um acerto em
"Ele exercita" (parte 2). "Os dias", "A semana" e "Hoje" estão aprovadas na organização. **Ainda não leve o plano para a staging:** corrija a
parte 1 e a parte 2 antes.

As regras do pedido original e do primeiro recado continuam valendo, inclusive a lista de arquivos em que você não mexe.

## 1. Defeitos que impedem a entrega

1. **Dois botões principais estão invisíveis.** Ficam com fundo branco e letra branca, no Chromium e no WebKit:
   - "Mandar a mensagem" e "Copiar a mensagem", em "Hoje", com filho de 12 anos ou mais (foto `menina13-360`);
   - "Guardar a frase", em "Mudar do meu jeito" (fotos `editar-360` e `editar-768`).

   A causa está em `plan.css:337`: `.pl-sun .pl-actions button { background: white; }` é mais forte que `.plan .sz-btn`. Deixe essa regra só
   para o que não é `.sz-btn`. A prova tocou no botão e passou, porque ele existe. Ela precisa também comparar a cor da letra com a do fundo
   em todo botão visível, no `plano-browser.mjs`, e reprovar quando o contraste for menor que 4,5.
2. **Vão vazio entre "Já tentou? Conte como foi" e os três botões**, em 768 e 1440 px. A causa está em `plan.css:1145`:
   `.pl-today .pl-story { grid-row: 6; }` pega também o `.pl-story` de dentro da caixa e empurra os botões quatro linhas para baixo. A regra
   é só para o filho direto de `.pl-today`.
3. **O aviso "Guardado" fica parado em cima do conteúdo.** Em 1440 px ele cobre a ponta de "Tá bom assim". E aparece em "Como foi?" antes de a
   pessoa guardar, porque sobrou da ação anterior. Ele some sozinho depois de uns 3 segundos, some ao abrir outra tela e não cobre botão.
4. **A medida na staging deu verde sem medir nada.** Na execução 53184990552, o registro diz "Página indisponível para esta conta", e o
   trabalho terminou como aprovado. `scripts/qa/plano-qa.spec.ts` precisa falhar quando não consegue as três medidas do curso. Quando a
   ferramenta ainda não está na staging, a da frase sai escrita como "não medida", e não como aprovada. Enquanto isso, não escreva no relatório
   que o tempo foi conferido.

## 2. O que ficou diferente do desenho

**Mudar do meu jeito (print 08).** O campo abre espremido dentro da caixa amarela, embaixo de "Ouvir" e "Outra frase", e a tela de "Hoje"
continua inteira embaixo. No desenho é uma tela própria: cabeçalho, "A frase de terça" com "Voltar", o campo, a hora, as duas frases prontas e
"Guardar a frase". Faça assim nos três tamanhos, também quando a pessoa abre por "A semana". "Voltar" devolve para onde ela estava.

**Como foi? (prints 09, 10, 11 e 31).**

- O botão escolhido leva o sinal de certo, como no desenho. Hoje só a cor muda.
- Em 360 px, "Deu certo" cabe em uma linha. Centralize o texto embaixo do desenho. Em 768 e 1440 px, desenho e texto ficam lado a lado, como no
  print 31.
- **Deu certo:** o quadro fala do que já aconteceu: "A tela **permitiu**" e "Ele **exercitou**". Em "Hoje", continua "permite" e "exercita".
- **Deu certo, "Na próxima terça":** mostre a frase que vem, entre aspas, com "Outra frase". É ela que a pessoa confirma em "Tá bom assim", e
  hoje ela confirma sem ver. Trocar o interesse troca a frase na hora. A frase guardada tem que ser a mesma que apareceu.
- **Ele não quis:** volte a linha que explica cada escolha, com o que vai acontecer: "A hora / Espero o vídeo acabar e falo depois", "O uso da
  tela / Na terça ele prefere jogar. O interesse continua avião", "O interesse / Continua assistindo, agora com animais", "Nada, foi só um dia / A
  mesma frase volta na próxima terça". Os nomes saem do dia e da escolha.
- **Não deu tempo:** "Amanhã / Quarta ainda não tem nada no plano" e "A próxima terça / Entra no lugar da que ia vir". Sem data com barra e sem
  "No mesmo dia da semana". Se amanhã já tiver plano, a primeira opção leva o nome do próximo dia livre, com a mesma explicação.

**"Ele exercita", em "Hoje".** Começa com maiúscula, porque é o começo da linha: "Comunicação e explicar como pensou." A minúscula é só
para o meio da frase, como em "Treina atenção". O ponto final está certo.

**A semana que passou (prints 12 e 32).**

- Cada dia leva o desenho do uso e o do resultado, e fica curto: o dia, uso e interesse, o resultado e "Nesta semana", com o que muda.
- "Na próxima, animais." não se entende sozinho. Escreva a frase toda: "Continua em assistir, agora com animais."
- A data sai. "Segunda" basta. Ela continua em "O que já fizeram".
- Falta "Mudar os dias" ao lado de "Ver a semana nova".
- "Trocar resposta" e "Contar agora" ficam.

**O que já fizeram (prints 13 e 33).**

- Os cinco usos voltam a ser cinco cartões coloridos, cada um com a cor do seu uso. Em 1440 px, os cinco ficam lado a lado. Em 360, um embaixo
  do outro. Uso sem registro também leva a cor.
- O cartão mostra **uma** coisa: o que a pessoa contou. Se ela não escreveu, a primeira opção marcada. Hoje ele junta tudo com pontinhos no meio
  e fica ilegível. Tudo junto aparece só na lista aberta.
- Tocar em "Ver as 4 vezes" abre a lista daquele uso embaixo dos cartões, na largura toda.
- A linha de cima volta: "Em um mês, ele treinou atenção, planejamento e explicar como pensou.", com as três habilidades mais repetidas nos dias que
  deram certo. Sem nenhum dia assim, use "Abra um uso pra rever as datas e contar como foi."
- **"Do que mais ele tá gostando agora?"** mostra hoje os interesses que já estão no plano, e eles não respondem ao toque. Mostre quatro que
  ainda **não** estão, com o desenho de cada um. Um toque acrescenta. "Procurar outro" continua.

**Os dias (prints 05, 21 e 24).** Falta a linha "Pra quê: Usar a tela a favor dele no dia que você tem, e ajustar com o que aconteceu.", nos
três tamanhos, e o botão "Ouvir" no celular. É a primeira vez da pessoa, e é ali que ela entende para que serve. Só em "Os dias".

**Sem poder parar.** A sugestão da idade diz "Uma sugestão pra quem tem 8 anos. Olhe uma rodada antes.", com a idade do filho, no lugar de "Uma
sugestão pra idade."

**Uma palavra só.** Em toda a ferramenta é "interesse". Troque "Muda só o assunto." por "Muda só o interesse." e "Procure um assunto" por
"Procure um interesse".

## 3. O que mandar

Uma rodada só, com a última versão do código. As execuções das últimas versões foram canceladas pelo envio seguinte: junte as correções, envie uma
vez e espere terminar.

Em 360, 768 e 1440 px, no Chromium, e em 360 px no WebKit:

- "Os dias" e "Hoje" nos três tipos de dia;
- "Mudar do meu jeito" aberto por "Hoje" e por "A semana", **com "Falar em vez de escrever" na foto** (falta a pessoa no perfil de teste);
- "Hoje" com a filha de 13 anos, mostrando "Mandar a mensagem" e "Copiar a mensagem";
- "Como foi?" nas três respostas, "A semana que passou", a semana nova e "O que já fizeram", fechado e com um uso aberto;
- o que ainda não teve foto: o lembrete ligado e a escolha da hora, sem internet, a ferramenta ainda fechada, a ficha vazia e "Apagar o plano";
- as duas folhas em PDF, o e-mail do lembrete e as páginas de parar de receber.

Ponha no perfil de teste pelo menos um registro em cada um dos cinco usos, para "O que já fizeram" aparecer cheio. Mande também uma foto com o
perfil vazio.

**Pare depois dessa rodada.** A ida para a staging fica para depois da aprovação.
