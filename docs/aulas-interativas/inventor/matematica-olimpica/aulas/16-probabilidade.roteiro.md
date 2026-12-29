# Aula 16 · Contar chances sem supor igualdade indevida

**Objetivo observável:** Escrever a chance de uma retirada como casos favoráveis sobre casos possíveis, contar a urna de novo depois de cada retirada sem devolução e achar a chance de duas retiradas seguidas como uma fração da chance da primeira.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-16.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A urna muda

**Clipe:** `video-16-ideia`

**Na tela:** No "No sorteio de brindes do grêmio, o saco tem cinco papéis: dois premiados e três em branco.", sala do grêmio; o saco de pano na mesa e, ao lado, cinco papéis desenhados, 2 com estrela e 3 em branco. Debinha com a mão no saco; Dedé esperando. Helena à esquerda. No "Na primeira retirada, são dois papéis premiados entre cinco.", os 2 papéis com estrela acendem entre os 5; ao lado, a fração 2/5, com “favoráveis” em cima e “possíveis” embaixo. No "A Debinha tirou um premiado e ficou com ele.", um papel com estrela sai do grupo e vai para a mão da Debinha. No "E agora, qual é a chance de o Dedé tirar um premiado?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação pulsa. No "Conte de novo: sobraram quatro papéis, e só um é premiado.", os 4 papéis que sobraram acendem e só 1 tem estrela; a fração 1/4 aparece ao lado da 2/5, as duas na mesma escala de barra. No "Sem devolver, a urna muda: conte de novo antes da segunda retirada.", na área Teste do quadro, a urna antes (5 papéis) e a urna depois (4 papéis), lado a lado. No "Se a Debinha devolvesse o papel, a urna voltaria a ser a mesma, e a chance também.", Helena de volta; ao lado dela, o papel premiado voltando para o saco com um ponto de interrogação. No "Diga em voz alta a chance do Dedé se a Debinha tivesse devolvido o papel.", pausa de 3 s: o saco com os papéis e as duas frações, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No sorteio de brindes do grêmio, o saco tem cinco papéis: dois premiados e três em branco. A Debinha tira um primeiro, e o Dedé tira outro depois, sem devolver. [confident, clear, unhurried voice] Na primeira retirada, são dois papéis premiados entre cinco. A chance é casos favoráveis sobre casos possíveis: dois em cinco, que se escreve dois quintos. [engaging, energetic, conversational voice] A Debinha tirou um premiado e ficou com ele. [curious] E agora, qual é a chance de o Dedé tirar um premiado? [short pause] [pleased, lively voice] Conte de novo: sobraram quatro papéis, e só um é premiado. A chance do Dedé é um em quatro, menor que a da Debinha. [confident, clear, unhurried voice] Sem devolver, a urna muda: conte de novo antes da segunda retirada. [thoughtful] Se a Debinha devolvesse o papel, a urna voltaria a ser a mesma, e a chance também. [upbeat, encouraging voice] Diga em voz alta a chance do Dedé se a Debinha tivesse devolvido o papel. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Todos os casos ou uma fração da fração

**Clipe:** `video-16-ideia-1`

**Na tela:** No "Num saquinho, há quatro fichas: duas douradas e duas cinzas.", laboratório maker; na bancada, um saquinho e 4 fichas, 2 douradas e 2 cinzas; Debinha e Dedé sentados. Helena à esquerda. No "A Debinha escreveu todos os casos numa tabela: a primeira ficha nas linhas, a segunda nas colunas, sem a mesma ficha duas vezes.", na metade esquerda, a tabela da Debinha, 4 por 4, com a diagonal riscada; 12 casas válidas; as 2 casas dourado com dourado acendem; embaixo, 2/12. No "O Dedé foi por etapas: a primeira dourada sai em metade das vezes.", na metade direita, na mesma altura, uma barra inteira; metade acende; dessa metade, um terço acende mais forte. No "Um terço da metade é a mesma coisa que dois em doze?", pausa de 3 s: as duas metades paradas. No "É: os dois dão um sexto.", o 2/12 da tabela vira 1/6; na barra, o pedaço mais forte ganha o rótulo 1/6; os dois rótulos acendem juntos. No "Por que na segunda o Dedé usou um terço, e não metade de novo?", o Zappy aparece no canto da barra do Dedé, longe da tabela e dos rótulos, e fala. No "Boa pergunta, Zappy: porque a urna mudou depois da primeira retirada.", a urna de 4 fichas vira uma urna de 3, com 1 dourada. No "Agora é a sua vez.", fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A 1ª retirada”, “A 2ª retirada”, “As duas”. No "Na urna há duas peças A e cinco peças B.", visual do jogo: a urna com 2 peças A e 5 peças B, nenhuma retirada. No "Antes de tirar, aposte: tirar duas A seguidas é mais ou menos provável do que tirar uma A só?", pausa de 3 s: nenhuma peça sai.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Num saquinho, há quatro fichas: duas douradas e duas cinzas. Tirando duas, sem devolver, qual é a chance de as duas serem douradas? [engaging, energetic, conversational voice] A Debinha escreveu todos os casos numa tabela: a primeira ficha nas linhas, a segunda nas colunas, sem a mesma ficha duas vezes. São doze casos, e só dois têm as duas douradas. O Dedé foi por etapas: a primeira dourada sai em metade das vezes. Depois, sobram três fichas, e uma é dourada: um terço. Então as duas juntas são um terço da metade. [curious] Um terço da metade é a mesma coisa que dois em doze? [short pause] [pleased, lively voice] É: os dois dão um sexto. A tabela mostra cada caso, e a barra mostra o motivo: a chance das duas juntas é uma fração da chance da primeira. [curious] Por que na segunda o Dedé usou um terço, e não metade de novo? [thoughtful] Boa pergunta, Zappy: porque a urna mudou depois da primeira retirada. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: a primeira retirada, a segunda retirada e as duas juntas. [engaging, energetic, conversational voice] Na urna há duas peças A e cinco peças B. [curious] Antes de tirar, aposte: tirar duas A seguidas é mais ou menos provável do que tirar uma A só? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração. Rever: “No vídeo: a chance é casos favoráveis sobre casos possíveis. Sem devolver, a urna muda: conte de novo antes da segunda retirada.”
2. **Agora outro caso:** Agora 4 A e 4 B. A 1ª ser A: 4/8. Tire uma A da urna. Rever: “No vídeo: a chance das duas juntas é uma fração da chance da primeira.”

**Verificação da apostila:** Uma urna tem 4 peças A e 4 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Referência para quem acompanha: Primeira A: 4/8. Segunda A, após A: 3/7. Multiplique.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: metade vezes metade

**Clipe:** `video-16-conferir`

**Na tela:** No "O Dedé tem seis figurinhas viradas para baixo: três raras e três comuns.", quarto do Dedé; 6 figurinhas viradas na escrivaninha; Dedé de mão estendida; Debinha observando. Helena à esquerda. No "Ele quer saber a chance de tirar duas raras.", Dedé olha as seis figurinhas viradas, pensando. No "Moleza: metade são raras, então é metade vezes metade, um quarto.", Dedé fala, com a mão sobre as figurinhas; um balão de pensamento sobre ele com ½ × ½ = ¼; nada mais se mexe. No "Em que retirada a conta do Dedé escorregou?", pausa de 3 s: nada se mexe. No "Na segunda.", uma figurinha rara sai do grupo; as 5 que sobram acendem, 2 raras e 3 comuns; a fração 2/5 aparece. No "As duas raras juntas são dois quintos da metade: um quinto, um pouco menos que o um quarto do Dedé.", uma barra inteira; metade acende; dessa metade, dois quintos acendem mais forte e ganham o rótulo 1/5; ao lado, uma marca de 1/4 um pouco maior. No "Metade vezes metade só valeria se ele devolvesse a primeira figurinha.", o balão do Dedé some; ele faz cara de descoberta; Debinha aponta a barra. No "Explique em voz alta, como se fosse para o Dedé, por que a segunda chance não é mais metade.", pausa de 3 s: a cena parada na barra com o um quinto aceso.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé tem seis figurinhas viradas para baixo: três raras e três comuns. Ele vai tirar duas, sem devolver. [thoughtful] Ele quer saber a chance de tirar duas raras. [confident, clear, unhurried voice] Moleza: metade são raras, então é metade vezes metade, um quarto. [curious] Em que retirada a conta do Dedé escorregou? [short pause] [reassuring, encouraging voice] Na segunda. A primeira rara sai mesmo em metade das vezes. Mas, depois que ela sai, sobram cinco figurinhas, e só duas são raras: dois quintos, que é menos que metade. [confident, clear, unhurried voice] As duas raras juntas são dois quintos da metade: um quinto, um pouco menos que o um quarto do Dedé. [engaging, energetic, conversational voice] Metade vezes metade só valeria se ele devolvesse a primeira figurinha. Sem devolver, a urna muda. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que a segunda chance não é mais metade. [short pause] Quando terminar, clique em Concluir aula.
```
