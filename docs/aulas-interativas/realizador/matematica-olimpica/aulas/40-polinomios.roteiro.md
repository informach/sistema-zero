# Aula 40 · Estrutura algébrica para economizar contas

**Objetivo observável:** Achar o resto da divisão de um polinômio por x − a pelo valor do polinômio em a, justificar pela parcela (x − a) · Q(x) que zera, e reconhecer que dois polinômios que coincidem em poucos valores não são, por isso, iguais.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-40.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O resto sem dividir

**Clipe:** `video-40-ideia`

**Na tela:** No "No cursinho, o André chegou a uma questão de polinômios: qual é o resto da divisão de x ao quadrado mais três x mais um por x menos dois?", sala do cursinho; André na carteira com a apostila aberta; no quadro branco, “resto de x² + 3x + 1 por x − 2?”. Helena à esquerda. No "Se faz tempo que você não divide números: dezessete dividido por cinco dá três e sobra dois.", no quadro: 17 = 5 · 3 + 2, com “resto” sob o 2. No "Com polinômios: P de x é igual a x menos dois, vezes Q de x, mais r.", embaixo: P(x) = (x − 2) · Q(x) + r; sob cada parte, o nome: “polinômio”, “divisor”, “quociente”, “resto”. No "Troque x por dois.", na igualdade, x vira 2: (2 − 2) · Q(2) + r; o parêntese vira 0 e a parcela inteira some, sobrando P(2) = r. No "Na questão: quatro mais seis mais um, onze, sem fazer a divisão.", embaixo: P(2) = 4 + 6 + 1 = 11 e “resto = 11”. No "No quadro, uma decisão do simulado: qual é o resto de x ao cubo menos x mais cinco por x mais um?", o quadro de decisão com as três áreas fixas; na área Situação, “resto de x³ − x + 5 por x + 1?”. No "Três caminhos: trocar x por menos um; trocar x por um, o número que aparece no divisor; ou calcular P de zero.", na área Caminhos, três cartões: “x = −1”, “x = 1”, “P(0)”. No "Qual caminho dá o resto, e por quê?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "Trocar x por menos um: ali x mais um vale zero, e a parcela com o quociente some.", na área Razão: “x + 1 = 0 em x = −1”; embaixo, P(−1) = −1 + 1 + 5 = 5; o cartão “x = 1” ganha o rótulo “o divisor vale 2”. No "Explique em voz alta por que o resto da divisão de qualquer polinômio por x menos dois é o valor dele em dois.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a igualdade P(x) = (x − 2) · Q(x) + r ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, o André chegou a uma questão de polinômios: qual é o resto da divisão de x ao quadrado mais três x mais um por x menos dois? [confident, clear, unhurried voice] Se faz tempo que você não divide números: dezessete dividido por cinco dá três e sobra dois. Dezessete é cinco vezes três, mais dois: o resto é o que sobra. Com polinômios: P de x é igual a x menos dois, vezes Q de x, mais r. P é o polinômio, x menos dois, o divisor, Q, o quociente, e r, o resto. [pleased, lively voice] Troque x por dois. Onde o divisor zera, a parcela com o quociente some e sobra o resto: P de dois é igual a r. Vale para divisor da forma x menos um número. [confident, clear, unhurried voice] Na questão: quatro mais seis mais um, onze, sem fazer a divisão. [thoughtful] No quadro, uma decisão do simulado: qual é o resto de x ao cubo menos x mais cinco por x mais um? [engaging, energetic, conversational voice] Três caminhos: trocar x por menos um; trocar x por um, o número que aparece no divisor; ou calcular P de zero. [curious] Qual caminho dá o resto, e por quê? [short pause] [pleased, lively voice] Trocar x por menos um: ali x mais um vale zero, e a parcela com o quociente some. Em x igual a um, o divisor vale dois e nada some. O resto é cinco. [upbeat, encouraging voice] Explique em voz alta por que o resto da divisão de qualquer polinômio por x menos dois é o valor dele em dois. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Trocar x ou dividir

**Clipe:** `video-40-ideia-1`

**Na tela:** No "Na mesa de estudo, a Débora e o André fazem a mesma questão: o resto de x ao cubo mais dois x mais três por x menos dois.", mesa de estudo à noite; Débora e André lado a lado com a lista do cursinho. Helena à esquerda. No "A Débora faz a divisão inteira, pela chave: o quociente é x ao quadrado mais dois x mais seis, e sobra quinze.", na metade esquerda, a divisão pela chave da Débora, passo a passo, com o quociente x² + 2x + 6 e o resto 15. No "O André troca x por dois: dois ao cubo, oito; dois vezes dois, quatro; mais três.", na metade direita, na mesma altura: P(2) = 8 + 4 + 3 = 15, com “x − 2 = 0 em x = 2”. No "E se o divisor fosse x ao quadrado menos quatro?", pausa de 3 s: as duas metades paradas; o divisor muda para x² − 4, com um ponto de interrogação. No "Não.", na direita, a etiqueta “só com divisor de grau 1”; na esquerda, a chave segue valendo com o divisor novo. No "A chave mostra o quociente, que serve quando você precisa dele.", embaixo da esquerda, “Mostra o quociente, vale sempre”; embaixo da direita, “Só o resto, com divisor x − a”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 40; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Zerar o divisor”, “Somar as parcelas”, “Ler o resto”. No "O polinômio é x ao cubo mais seis x mais sete, e o divisor, x menos dois.", visual do jogo: a linha da divisão e a tabela com x de −2 a 3; nenhum x tocado. No "Antes de tocar, aposte: o resto de x ao cubo mais seis x mais sete, por x menos dois, vai passar de trinta?", pausa de 3 s: nenhum x é tocado; o resto fica vazio.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, a Débora e o André fazem a mesma questão: o resto de x ao cubo mais dois x mais três por x menos dois. [engaging, energetic, conversational voice] A Débora faz a divisão inteira, pela chave: o quociente é x ao quadrado mais dois x mais seis, e sobra quinze. [confident, clear, unhurried voice] O André troca x por dois: dois ao cubo, oito; dois vezes dois, quatro; mais três. Quinze, sem dividir. Dividir por x menos a deixa resto igual ao valor do polinômio em a. [curious] E se o divisor fosse x ao quadrado menos quatro? Trocar x por dois ainda dá o resto? [short pause] [reassuring, encouraging voice] Não. Com divisor de grau dois, o resto pode ter x, e um número só não basta. A divisão pela chave da Débora continua valendo. [pleased, lively voice] A chave mostra o quociente, que serve quando você precisa dele. Trocar x pelo número que zera o divisor dá só o resto, e depressa, com uma condição: o divisor é x menos um número. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: zerar o divisor, somar as parcelas e ler o resto. [engaging, energetic, conversational voice] O polinômio é x ao cubo mais seis x mais sete, e o divisor, x menos dois. [curious] Antes de tocar, aposte: o resto de x ao cubo mais seis x mais sete, por x menos dois, vai passar de trinta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Qual é o resto de x³ + 6x + 7 por x − 2? Toque no x que zera o divisor. Rever: “No vídeo: onde o divisor zera, a parcela com o quociente some e sobra o resto.”
2. **Agora outro caso:** Agora x³ + 5x + 3 por x − 2, sem as parcelas. Ache o x e o resto. Rever: “No vídeo: dividir por x menos a deixa resto igual ao valor do polinômio em a.”

**Verificação da apostila:** Qual é o resto de x³+4x+4 na divisão por x−2? Referência para quem acompanha: Pelo teorema do resto, P(2)=8+8+4=20.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: duas fórmulas na planilha

**Clipe:** `video-40-conferir`

**Na tela:** No "No escritório, a Débora quer trocar uma fórmula antiga da planilha por uma nova.", escritório; Débora diante da planilha com as duas fórmulas em colunas; André no balcão de atendimento, de passagem. Helena à esquerda. No "Deu igual nos dois testes, então posso trocar a fórmula da planilha toda.", Débora fala, com o cursor sobre a coluna antiga; nada mais se mexe. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Antiga: 7n + 4.” 2. “Nova: n² + 4n + 6.” 3. “n = 1: 11 e 11; n = 2: 18 e 18.” 4. “Logo, dão sempre o mesmo.”. No "Teste outro valor de n e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Em n igual a zero, a antiga dá quatro e a nova dá seis.", ao lado da linha 4, a tabela com n = 0: 4 e 6, com um X; embaixo, (n² + 4n + 6) − (7n + 4) = (n − 1)(n − 2); a linha 4 ganha contorno. No "O limite: duas fórmulas são a mesma quando dão o mesmo para todo n que interessa.", embaixo, “iguais = o mesmo valor para todo n”. No "A Débora reescreveu a linha quatro: as fórmulas coincidem em n igual a um e a dois, mas não em zero; não troco a antiga pela nova.", Débora risca a linha 4 e escreve “Coincidem em 1 e 2, não em 0: não troco.”; André confere de passagem. No "Diga em voz alta outro valor de n, sem ser o zero, que mostra a diferença entre as duas fórmulas.", pausa de 3 s: a solução reescrita parada, com a tabela de n = 0, 1 e 2 embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora quer trocar uma fórmula antiga da planilha por uma nova. A antiga é sete n mais quatro; a nova, n ao quadrado mais quatro n mais seis. [confident, clear, unhurried voice] Deu igual nos dois testes, então posso trocar a fórmula da planilha toda. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: a antiga é sete n mais quatro. Dois: a nova é n ao quadrado mais quatro n mais seis. Três: em n igual a um, as duas dão onze; em n igual a dois, as duas dão dezoito. Quatro: então dão sempre o mesmo. [curious] Teste outro valor de n e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] Em n igual a zero, a antiga dá quatro e a nova dá seis. A linha quatro usou, sem dizer, que coincidir em dois valores basta. A nova menos a antiga é n menos um, vezes n menos dois: só zera em um e em dois. [confident, clear, unhurried voice] O limite: duas fórmulas são a mesma quando dão o mesmo para todo n que interessa. Dois testes iguais só mostram dois pontos em comum. [pleased, lively voice] A Débora reescreveu a linha quatro: as fórmulas coincidem em n igual a um e a dois, mas não em zero; não troco a antiga pela nova. [upbeat, encouraging voice] Diga em voz alta outro valor de n, sem ser o zero, que mostra a diferença entre as duas fórmulas. [short pause] Quando terminar, clique em Concluir aula.
```
