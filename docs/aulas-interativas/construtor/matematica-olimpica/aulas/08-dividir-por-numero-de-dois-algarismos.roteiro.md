# Aula 8 · Dividir por número de dois algarismos

**Objetivo observável:** Dividir por um número de dois algarismos, estimando antes entre quais dezenas a resposta fica e tirando grupos de dez e de um até a sobra ficar menor que o grupo.

**Pré-requisitos e apoio:** Dividir em etapas, com grupos grandes e resto (aula 7). Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-08.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Pensar antes de dividir

**Clipe:** `video-8-ideia`

**Na tela:** No "No hortifrúti, o Dedé ajuda a guardar trezentos e setenta e dois ovos em caixas de uma dúzia.", hortifrúti; Dedé de avental verde ao lado de cestas de ovos, com 372 em cima, e de uma caixa aberta com 12 lugares. Helena à esquerda. No "Antes de encher as caixas, ele pensa em grupos de dez.", uma pilha de 10 caixas aparece, com 120 embaixo. No "Vinte caixas guardam duzentos e quarenta.", mais uma pilha de 10 e depois outra; embaixo, 240 e 360. No "vão ser mais de trinta ou menos de trinta?", pausa de 3 s: as três pilhas, com 360 embaixo, e as cestas com 372 ao lado; nada se mexe. No "Mais de trinta, porque trinta caixas ainda não guardam todos os ovos.", uma reta com 30 e 40 nas pontas; o trecho entre eles acende. No "Agora a conta.", o quadro “sobram” muda de 372 para 12; mais uma caixa enche e entra ao lado das pilhas; “sobram” muda para 0; em cima, 31. No "O jeito é esse: pense quantos grupos de dez cabem e só depois tire de um em um.", Helena ao lado das três pilhas e da caixa sozinha. No "Mostre com os dedos quantos grupos de dez caixas couberam.", pausa de 3 s: as três pilhas de dez pulsam, uma de cada vez, e param.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No hortifrúti, o Dedé ajuda a guardar trezentos e setenta e dois ovos em caixas de uma dúzia. Uma dúzia são doze. [engaging, energetic, conversational voice] Antes de encher as caixas, ele pensa em grupos de dez. Dez caixas de doze guardam cento e vinte ovos. [confident, clear, unhurried voice] Vinte caixas guardam duzentos e quarenta. Trinta caixas guardam trezentos e sessenta. [curious] Sem encher nenhuma caixa ainda: vão ser mais de trinta ou menos de trinta? [short pause] [pleased, lively voice] Mais de trinta, porque trinta caixas ainda não guardam todos os ovos. E menos de quarenta, porque quarenta já passariam. Chegar perto assim, antes da conta, se chama estimar. [confident, clear, unhurried voice] Agora a conta. Trinta caixas usam trezentos e sessenta ovos, e sobram doze. Doze ovos enchem mais uma caixa. São trinta e uma caixas, e não sobra nenhum ovo. [engaging, energetic, conversational voice] O jeito é esse: pense quantos grupos de dez cabem e só depois tire de um em um. [upbeat, encouraging voice] Mostre com os dedos quantos grupos de dez caixas couberam. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando ainda sobra alguma coisa

**Clipe:** `video-8-ideia-1`

**Na tela:** No "Para enfeitar o pátio, a turma da Debinha recortou duzentas e noventa bandeirinhas.", pátio da escola; Debinha de uniforme com uma caixa de bandeirinhas, 290 em cima, e um cordão com 13 lugares. Helena à esquerda. No "Primeiro, os grupos de dez.", dois blocos de 10 cordões sobem e ficam pendurados; embaixo, 130 e 260. No "Quantas bandeirinhas ainda estão na caixa?", pausa de 3 s: o quadro “sobram” com 290 menos 260 e um espaço vazio. No "Trinta.", o quadro “sobram” mostra 30; um cordão sobe e o quadro muda para 17; outro sobe e o quadro muda para 4. No "Com quatro bandeirinhas, dá para fazer mais um cordão?", pausa de 3 s: quatro bandeirinhas ao lado de um cordão com 13 lugares vazios. No "Não dá, porque quatro é menor que treze.", os 22 cordões pendurados no pátio, com 22 em cima; as quatro bandeirinhas na caixa, com “resto 4”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos de dez”, “Grupos de um”, “O que sobra”. No "Quantos pacotes dá para fazer?", pausa de 3 s: visual do jogo: o estoque com 480 e os botões “10 grupos de 15” e “1 grupo de 15”; nenhum grupo sai.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para enfeitar o pátio, a turma da Debinha recortou duzentas e noventa bandeirinhas. Cada cordão leva treze. [engaging, energetic, conversational voice] Primeiro, os grupos de dez. Dez cordões usam cento e trinta bandeirinhas. Vinte cordões usam duzentas e sessenta. [curious] Quantas bandeirinhas ainda estão na caixa? [short pause] [confident, clear, unhurried voice] Trinta. Agora, de um em um: mais um cordão, e sobram dezessete. Mais outro, e sobram quatro. [curious] Com quatro bandeirinhas, dá para fazer mais um cordão? [short pause] [pleased, lively voice] Não dá, porque quatro é menor que treze. O que sobra é sempre menor que o grupo. Então são vinte e dois cordões, e o resto é quatro. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: grupos de dez, grupos de um e o que sobra. [curious] São quatrocentas e oitenta figurinhas em pacotes de quinze. Quantos pacotes dá para fazer? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** 480 figurinhas em pacotes de 15. Quantos pacotes? Comece pelos grupos de 10. Rever: “No vídeo: pense quantos grupos de dez cabem e só depois tire de um em um.”
2. **Agora outro caso:** 1.000 lápis em caixas de 24. Tire os grupos e descubra quantos sobram. Rever: “No vídeo: o que sobra é sempre menor que o grupo.”

**Verificação da apostila:** Uma padaria assou 750 pãezinhos e põe 35 em cada cesto. Depois de encher todos os cestos que der, quantos pãezinhos sobram? Referência para quem acompanha: 20 cestos usam 700 pãezinhos e sobram 50. Mais 1 cesto usa 35 e sobram 15. Como 15 é menor que 35, a conta acabou.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: o zero que sumiu

**Clipe:** `video-8-conferir`

**Na tela:** No "Para a corrida do parque, chegaram mil duzentas e vinte e quatro garrafinhas de água, em caixas de doze.", entrada do parque com caixas empilhadas; Dedé de roupa de educação física ao lado de uma placa com 1.224. Helena à esquerda. No "Ele partiu o número ao meio, doze e vinte e quatro, e dividiu cada pedaço por doze.", o 1.224 se parte em 12 e 24; embaixo do 12 aparece 1, e embaixo do 24, 2. No "Um e dois, então são só doze caixas!", Dedé fala, com o 1 e o 2 num balão sobre ele; nada mais se mexe. No "Doze caixas dão conta de mais de mil garrafinhas?", pausa de 3 s: doze caixas pequenas ao lado da placa com 1.224; nada se mexe. No "Não dão: doze vezes doze são só cento e quarenta e quatro.", o 12 da frente volta a ter os zeros e vira 1.200; embaixo dele, o 1 vira 100. No "As outras vinte e quatro enchem mais duas.", 100 e 2 se juntam: 102, em três casas. No "O zero guarda a casa das dezenas.", lado a lado, com as casas alinhadas: 102, com o zero aceso, e 12, sem a casa das centenas. No "Explique em voz alta para o Dedé o que o zero faz no cento e dois.", pausa de 3 s: a cena parada no 102, com o zero aceso.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a corrida do parque, chegaram mil duzentas e vinte e quatro garrafinhas de água, em caixas de doze. O Dedé vai contar as caixas. [thoughtful] Ele partiu o número ao meio, doze e vinte e quatro, e dividiu cada pedaço por doze. No primeiro deu um. No segundo, dois. [interested, animated voice] Um e dois, então são só doze caixas! [curious] Doze caixas dão conta de mais de mil garrafinhas? [short pause] [reassuring, encouraging voice] Não dão: doze vezes doze são só cento e quarenta e quatro. O pedaço da frente não era doze. Eram mil e duzentas garrafinhas, que enchem cem caixas. [confident, clear, unhurried voice] As outras vinte e quatro enchem mais duas. Cem mais duas: cento e duas caixas. [engaging, energetic, conversational voice] O zero guarda a casa das dezenas. Sem ele, cento e dois vira doze. Por isso, pense antes: a resposta tinha que passar de cem. [upbeat, encouraging voice] Explique em voz alta para o Dedé o que o zero faz no cento e dois. [short pause] Quando terminar, clique em Concluir aula.
```
