# A Tartaruga: proposta do extra do Construtor

29/11/2026 · **Proposta de autoria.** Define a autoria; não declara mídia produzida nem publicação
realizada.

## 1. O que é

Fonte no currículo ([`creator-journey-curriculum.json`](../../../../packages/members/src/infrastructure/config/creator-journey-curriculum.json),
extras do Construtor): "Primeiro contato opcional com Python: ler, prever, alterar e criar
desenhos. Sua linguagem é ensinada do início." Origem: os exemplos Turtle Race, Starry e Spinner
da galeria do Estúdio. Extra opcional: não conta para subir de posto, e o Explorador não o
pressupõe.

A criança já monta jogos com os blocos do Estúdio. Aqui ela conhece outra linguagem sem largar os
blocos: o Estúdio fica no **modo Ponte**, com os blocos Python e o `main.py` à vista juntos (abaixo de
1024 px viram as abas Blocos e Código Python, então a fala nomeia os painéis, sem dizer o lado).
Cada bloco de comando é uma linha do programa, e mudar um bloco muda a linha.

## 2. Duas aulas

**Aula 1 · A estrela da tartaruga (ler, prever e mudar).**

1. **Uma tartaruga que desenha** (explicação): o vídeo roda a estrela pronta e lê o programa de cima
   para baixo, bloco e linha: `import turtle`, as configurações `PONTAS`, `TAMANHO` e `COR`, a
   tartaruga `t`, o repetir e a virada `180 - 180 / PONTAS`. A Debinha pergunta se vai conseguir sem
   saber Python e o que acontece se mudar o 5; a resposta fica para a parte seguinte.
2. **O seu Passo a passo do projeto** (material).
3. **Adivinhe antes de rodar** (explicação, quiz): sete pontas, metade do tamanho, qual linha é o
   **andar para frente**, e a cor. A previsão vem antes da mudança.
4. **Mude a estrela** (entrega): PONTAS ímpar maior que 5, a cor se quiser (em inglês; um nome em
   português dá o erro `bad color`, e a fala e a dica mandam voltar para gold), **desenhar ponto**
   logo abaixo do repetir e, se quiser, TAMANHO 50 para conferir o palpite do quiz. Verificar,
   enviar e Concluir aula.

**Aula 2 · O meu spinner (criar).**

1. **Um spinner feito de repetições** (explicação): o spinner pronto, um braço (andar, ponto,
   voltar) e a virada `360 / REPETICOES`. O Dedé pergunta por que dividir 360 e se dá para ter
   mais braços. Gravada no projeto de demonstração (o spinner como a criança monta, sem a função
   `braco` da referência).
2. **Monte o seu spinner** (entrega): de um começo mínimo (só a tartaruga e `REPETICOES = 1`), a
   criança monta o repetir com a variável, o braço e a virada com o calcular. O bloco variável
   chega com `valor` e o definir a função e o chamar com `minha_funcao`: a fala diz em que clicar e
   o que escrever, com letras maiúsculas, e a dica cobre o `NameError` de um nome mal escrito. O desafio extra (o
   braço numa função `braco`) fica no Passo a passo. Verificar e enviar.
3. **O que o seu spinner faz** (fechamento, quiz): os 60 graus, oito braços e por que voltar ao
   centro.

## 3. O ambiente Python

Projetos Python clássicos (formato 3, só `main.py`), modo Ponte, extensão `python-turtle@1.0.0`,
na release `2026-10-25-integrated-games-2` (`AMBIENTE_PYTHON_C02`), a ativa em staging e produção
e a mesma dos desafios Python do Arquipélago. O bloco do Estúdio: `purpose: 'submission'`,
`pythonLevel: 1`, `allowedModes: ['blocks', 'bridge']`, sem revelar níveis, e uma paleta explícita
(`blocos.json`) com os blocos que a aula usa e poucos a mais para mudar o desenho (virar para o
outro lado, círculo, espessura). Os `main.py` têm os comentários de área do Estúdio, na ordem que
o Organizar blocos escolheria, e o teste confere que o Estúdio não os reescreve e que tudo vira
bloco (nada fica como código solto).

## 4. Objetivos (projeto Python, no servidor)

- **Aula 1:** `PONTAS` maior que 5 (roda o programa e lê a variável; recusa o 5 da entrada, o 1 e
  o 3, que vira um triângulo; o "ímpar" fica na fala, porque nenhuma regra confere); o programa
  chama `t.dot` (a regra não sabe a ordem: a dica diz que o ponto fica abaixo do repetir); extra:
  chama `t.circle`. Envio em dia.
- **Aula 2:** usa repetição; chama `t.forward`, `t.dot` e `t.back` (um quadrado não passa);
  `REPETICOES` maior que 2 (roda e lê); extra: define a função `braco`. A virada não é objetivo:
  `t.left` recusaria quem vira com `t.right`, que também faz o spinner. Envio em dia.

O projeto de entrada não cumpre nenhum obrigatório; a referência cumpre todos, inclusive o extra
(`qa/tartaruga.test.ts`, com os fatos de estrutura do analisador CPython do Estúdio e uma execução
local com uma tartaruga de mentira). A execução real é a do executor: **Testar agora** no Admin.

## 5. Decisões editoriais

- **Gravação à mão nas partes do Estúdio.** O palco de gravação ainda não monta blocos Python. O
  Na tela dessas partes é prosa com as deixas da fala; só os gestos de página têm colchetes. Por
  isso o curso não entra no `faisca-padrao.test.ts` (que exige as marcas do robô nas montagens do
  Estúdio JavaScript); as regras de fala que valem (Debinha e Dedé, frases de verificar e enviar,
  citações do Na tela) são conferidas pelo `validar-roteiros.py` e pelos testes comuns.
- **"Desenho" no lugar de "jogo"** nas frases de verificar e enviar ("Se algo não funcionou no seu
  desenho…").
- **Sem experiência.** O "prever" é um quiz sem cena: a previsão é sobre o programa que a criança
  acabou de ler, e a conferência é rodar de novo.
- **Cores em inglês** (`gold`, `deeppink`, `deepskyblue`): o Turtle só entende nomes em inglês ou
  códigos; o vídeo traduz cada uma.
- **A tartaruga com forma de tartaruga e a caneta grossa.** `turtle.Turtle(shape="turtle")` (sem
  ela, o Turtle desenha uma seta) e `t.pensize(3)` nos projetos de entrada, para a estrela dourada
  aparecer no fundo branco.
- **O caderno não responde o quiz.** A página da parte "Adivinhe antes de rodar" só pergunta.

## 6. Fora do escopo

Teclado e eventos da tela (`onkey`, `ontimer`), o laço do jogo, várias tartarugas e a Corrida das
Tartarugas inteira, Python escrito à mão (modo Código) e publicação no Mural.

[Posto Construtor](../README.md) · [Regras da jornada](../../../jornada-do-criador.md)
