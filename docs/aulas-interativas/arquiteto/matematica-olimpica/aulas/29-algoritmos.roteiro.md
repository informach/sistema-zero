# Aula 29 · Seguir, desfazer e explicar um procedimento

**Objetivo observável:** Desfazer um procedimento de dois passos com a operação inversa, do último passo para o primeiro, e conferir a entrada rodando a máquina para a frente, na ordem dela.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-29.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Do fim para o começo

**Clipe:** `video-29-ideia`

**Na tela:** No "No jogo do Dedé, um poder multiplica os pontos por quatro e depois cobra nove de taxa.", quarto do Dedé; no notebook, a tela do jogo com o poder “× 4, depois − 9” e o placar “51”; Debinha com o controle, Dedé ao lado. Helena à esquerda. No "Ela quer saber com quantos pontos entrou.", o quadro de investigação ao lado; na área Problema, uma máquina com duas caixas, “× 4” e “− 9”, a entrada “?” e a saída 51. No "Eu desfaço na ordem do poder: primeiro divido por quatro.", Dedé fala, sentado ao lado da Debinha, olhando o notebook; na área Hipótese aparece “51 ÷ 4”; nada mais se mexe. No "Cinquenta e um dividido por quatro não dá um número inteiro.", na área Hipótese, a conta se completa: 51 ÷ 4 = 12,75, com um ponto de interrogação. No "Qual passo deveria ser desfeito primeiro?", pausa de 3 s: nada se mexe; as duas caixas da máquina pulsam. No "O último.", na área Teste, a máquina roda de trás para a frente: a caixa “− 9” vira “+ 9” e 51 vira 60. No "Depois, multiplicar por quatro se desfaz dividindo por quatro: sessenta dividido por quatro, quinze.", a caixa “× 4” vira “÷ 4” e 60 vira 15 na entrada. No "É como abrir um presente: o papel foi o último a entrar, então sai primeiro, e só depois abre a caixa.", um presente embrulhado: o papel sai primeiro, depois a tampa da caixa abre. No "Na notação, quatro xis menos nove é igual a cinquenta e um, e desfazer a máquina é resolver a equação.", embaixo da máquina: 4x − 9 = 51, com “x: os pontos da entrada”; depois 4x = 60, x = 15; e 15 · 4 − 9 = 51 com um visto verde. No "Explique em voz alta por que desfazer na ordem do poder não funcionou.", pausa de 3 s: volta à máquina desfeita e ao quadro de investigação completo, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, um poder multiplica os pontos por quatro e depois cobra nove de taxa. Depois do poder, a Debinha ficou com cinquenta e um pontos. [engaging, energetic, conversational voice] Ela quer saber com quantos pontos entrou. [confident, clear, unhurried voice] Eu desfaço na ordem do poder: primeiro divido por quatro. [thoughtful] Cinquenta e um dividido por quatro não dá um número inteiro. [curious] Qual passo deveria ser desfeito primeiro? [short pause] [confident, clear, unhurried voice] O último. Desfaça do último passo para o primeiro, com a operação inversa. A taxa veio por último, e tirar nove se desfaz somando nove: cinquenta e um mais nove, sessenta. Depois, multiplicar por quatro se desfaz dividindo por quatro: sessenta dividido por quatro, quinze. [interested, animated voice] É como abrir um presente: o papel foi o último a entrar, então sai primeiro, e só depois abre a caixa. [confident, clear, unhurried voice] Na notação, quatro xis menos nove é igual a cinquenta e um, e desfazer a máquina é resolver a equação. A conferência roda para a frente: quinze vezes quatro, sessenta, menos nove, cinquenta e um. [upbeat, encouraging voice] Explique em voz alta por que desfazer na ordem do poder não funcionou. [short pause] Desfaça a última operação primeiro. Depois, teste a volta.
```

## Parte 2 · Os parênteses guardam a ordem

**Clipe:** `video-29-aplicar`

**Na tela:** No "No laboratório, a turma programou uma máquina de números: ela soma seis e depois multiplica por cinco.", bancada; um microcontrolador ligado a um visor com “+ 6, depois × 5” e a saída “70”; Dedé e Debinha diante da bancada. Helena à esquerda. No "O Dedé desfez na ordem escrita: tirou seis, sessenta e quatro, e dividiu por cinco.", na metade esquerda, as contas do Dedé: 70 − 6 = 64 e 64 ÷ 5 = 12,8, com um ponto de interrogação. No "A Debinha desfez do fim para o começo: setenta dividido por cinco, catorze, e catorze menos seis, oito.", na metade direita, na mesma altura: 70 ÷ 5 = 14 e 14 − 6 = 8. No "Para conferir, o Dedé escreveu em linhas: um, a máquina soma seis e multiplica por cinco.", a conferência do Dedé em três linhas numeradas: “1. + 6, depois × 5.”, “2. Entrada: 8.”, “3. 8 × 5 + 6 = 46 ≠ 70: 8 está errado.”. No "Qual linha não passa no critério de rodar a máquina na ordem dela?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; embaixo, (8 + 6) × 5 = 70, com “primeiro o que está dentro” embaixo dos parênteses. No "Desfazer na ordem escrita só dá certo por acaso.", as duas metades lado a lado; embaixo da da Debinha, “do último para o primeiro”; uma seta para a frente sobre a máquina. No "Agora é a sua vez.", fusão para o palco do jogo da aula 29; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. No "A máquina triplica e depois tira sete.", visual do jogo: a máquina com as caixas “× 3” e “− 7”, a saída 32 e a entrada “?”. No "Antes de desfazer, aposte: qual passo você desfaz primeiro?", pausa de 3 s: nenhuma caixa se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No laboratório, a turma programou uma máquina de números: ela soma seis e depois multiplica por cinco. Saiu setenta. [engaging, energetic, conversational voice] O Dedé desfez na ordem escrita: tirou seis, sessenta e quatro, e dividiu por cinco. Não deu inteiro. A Debinha desfez do fim para o começo: setenta dividido por cinco, catorze, e catorze menos seis, oito. Para conferir, o Dedé escreveu em linhas: um, a máquina soma seis e multiplica por cinco. Dois, a entrada é oito. Três, oito vezes cinco mais seis dá quarenta e seis, e não setenta, então oito está errado. [curious] Qual linha não passa no critério de rodar a máquina na ordem dela? [short pause] [reassuring, encouraging voice] A linha três. A máquina soma seis antes de multiplicar, e os parênteses guardam essa ordem: oito mais seis, entre parênteses, vezes cinco, dá setenta. [pleased, lively voice] Desfazer na ordem escrita só dá certo por acaso. Do último passo para o primeiro funciona com qualquer máquina, e a conferência roda na ordem da máquina. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir. [engaging, energetic, conversational voice] A máquina triplica e depois tira sete. Saiu trinta e dois. [curious] Antes de desfazer, aposte: qual passo você desfaz primeiro? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** A máquina triplica e depois tira 7. Saiu 32. Qual era a entrada? Desfaça um passo. Rever: “No vídeo: desfaça do último passo para o primeiro, com a operação inversa.”
2. **Agora outro caso:** Nova máquina: + 8 e depois × 4. Saiu 60. Desfaça os passos e ache a entrada. Rever: “No vídeo: a conferência roda na ordem da máquina.”

**Verificação da apostila:** Uma máquina dobra e depois soma 5. Sua saída foi 17. Qual era a entrada? Referência para quem acompanha: Desfaça na ordem inversa: (17−5)/2=6.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
