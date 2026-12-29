# Aula 32 · Escolher e conferir as quatro operações

**Objetivo observável:** Guardar peças em caixas de tamanho fixo escrevendo o total como tamanho vezes caixas cheias mais o resto, e decidir pelo significado do resto quantas caixas são precisas, sem arredondar.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-32.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Quem fica sem van

**Clipe:** `video-32-ideia`

**Na tela:** No "No grêmio, a Debinha e o Dedé organizam a viagem de formatura do nono ano: cinquenta e dois alunos, em vans de quinze lugares.", sala do grêmio; na mesa, a lista da excursão com 52 nomes e o folheto de uma van de 15 lugares. Debinha com a calculadora, Dedé com a lista. Helena à esquerda. No "A Debinha escreveu a solução em linhas: cinquenta e dois dividido por quinze dá três vírgula quatro e pouco, que arredonda para três.", quadro de investigação, área Hipótese: a solução da Debinha em linhas numeradas: 1. 52 alunos, vans de 15. 2. 52 ÷ 15 ≈ 3,47. 3. Arredondo: 3 vans. No "O critério é simples: todo mundo viaja?", pausa de 3 s: nada se mexe; a linha 3 pulsa. No "Três vans levam três vezes quinze, quarenta e cinco alunos.", área Teste: três vans cheias de bonequinhos, 3 × 15 = 45; sete bonequinhos ficam na calçada, com contorno laranja; a linha 3 fica riscada. No "O Dedé escreveu o total como lugares vezes vans cheias, mais o resto: cinquenta e dois é quinze vezes três, mais sete.", embaixo: 52 = 15 × 3 + 7 e, abaixo, a = b × q + r, 0 ≤ r < b; sob cada letra, a legenda: a = total; b = lugares por van; q = vans cheias; r = quem sobrou. No "O quociente conta só as vans cheias.", uma quarta van chega e leva os sete; ao lado, duas perguntas em cartões: “Quantas vans levam todos?” → q + 1; “Quantas vans ficam cheias?” → q. No "Explique em voz alta: por que o resto tem de ser menor que quinze?", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grêmio, a Debinha e o Dedé organizam a viagem de formatura do nono ano: cinquenta e dois alunos, em vans de quinze lugares. [engaging, energetic, conversational voice] A Debinha escreveu a solução em linhas: cinquenta e dois dividido por quinze dá três vírgula quatro e pouco, que arredonda para três. Então, três vans. [curious] O critério é simples: todo mundo viaja? Confira a linha três. [short pause] [reassuring, encouraging voice] Três vans levam três vezes quinze, quarenta e cinco alunos. Sete ficam sem lugar. Arredondar não é o critério: o que decide é o que sobra. [confident, clear, unhurried voice] O Dedé escreveu o total como lugares vezes vans cheias, mais o resto: cinquenta e dois é quinze vezes três, mais sete. Em geral, a é igual a b vezes q, mais r, com r maior ou igual a zero e menor que b. O a é o total, o b é o tamanho de cada van, o q conta as vans cheias e o r é quem sobrou. [thoughtful] O quociente conta só as vans cheias. Quando o resto não é zero, quem sobrou também precisa de lugar: são quatro vans. Se a pergunta fosse quantas vans ficam cheias, a resposta seria o próprio quociente. [upbeat, encouraging voice] Explique em voz alta: por que o resto tem de ser menor que quinze? [short pause] Com mais quinze unidades já caberia outro grupo.
```

## Parte 2 · Caixinha por caixinha ou a igualdade

**Clipe:** `video-32-aplicar`

**Na tela:** No "Para a festa do grêmio, a Debinha e o Dedé embalam trinta e oito brigadeiros em caixinhas de quatro.", cozinha; na bancada, uma forma com 38 brigadeiros e uma pilha de caixinhas de 4 lugares. Debinha e Dedé de avental; Helena à esquerda. No "A Debinha encheu caixinha por caixinha, contando de quatro em quatro: nove caixinhas cheias, e dois brigadeiros sobraram na forma.", metade esquerda: as caixinhas se enchem uma de cada vez, com o contador 4, 8, 12… até 36; dois brigadeiros ficam na forma, com contorno. No "O Dedé escreveu uma igualdade.", metade direita, mesma altura: 38 = 4 × 9 + 2, com a legenda: 4 = cabe em cada; 9 = cheias; 2 = resto. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado; uma décima caixinha recebe os dois brigadeiros nas duas metades. No "As caixinhas da Debinha mostram cada grupo e a sobra na mão.", embaixo da Debinha, o rótulo “Mostra cada caixinha”; embaixo do Dedé, “Vale para qualquer total”; uma linha nova: 380 = 4 × 95 + 0. No "Agora é a sua vez.", fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Encher caixas”, “Ver a sobra”, “Contar caixas”. No "São quarenta e cinco peças, e cabem seis em cada caixa.", visual do jogo: o montinho de 45 peças à esquerda e nove caixas vazias à direita, com “cabem 6” em cada uma. No "Faça a sua aposta: quarenta e cinco dividido por seis tem quociente sete.", pausa de 3 s: nenhuma caixa se enche.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a festa do grêmio, a Debinha e o Dedé embalam trinta e oito brigadeiros em caixinhas de quatro. [engaging, energetic, conversational voice] A Debinha encheu caixinha por caixinha, contando de quatro em quatro: nove caixinhas cheias, e dois brigadeiros sobraram na forma. [confident, clear, unhurried voice] O Dedé escreveu uma igualdade. O total é o tamanho da caixinha vezes as caixinhas cheias, mais o resto. Trinta e oito é quatro vezes nove, mais dois. [curious] Os dois chegaram a dez caixinhas. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] As caixinhas da Debinha mostram cada grupo e a sobra na mão. A igualdade do Dedé serve para qualquer quantidade, até trezentos e oitenta brigadeiros, e o resto diz na hora se falta mais uma caixinha. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, encher caixas; depois, ver a sobra; e, por fim, contar as caixas. [engaging, energetic, conversational voice] São quarenta e cinco peças, e cabem seis em cada caixa. [curious] Faça a sua aposta: quarenta e cinco dividido por seis tem quociente sete. O número de caixas é o quociente? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Guarde as 45 peças. Cabem 6 em cada caixa. Toque numa caixa para encher. Rever: “No vídeo: o quociente conta só as vans cheias. Quando o resto não é zero, quem sobrou também precisa de lugar.”
2. **Agora outro caso:** Agora são 33 peças e cabem 5 em cada caixa. Guarde todas. Rever: “No vídeo: o total é o tamanho da caixinha vezes as caixinhas cheias, mais o resto.”

**Verificação da apostila:** Guarde 31 peças em caixas que comportam no máximo 5. Qual é a menor quantidade de caixas para guardar todas? Referência para quem acompanha: 6 caixas guardam 30, mas sobra uma peça. É necessária a caixa 7.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
