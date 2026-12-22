# Aula 24 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Listar todos os retângulos que dá para montar com uma quantidade de quadradinhos, medir o contorno de cada um e justificar qual é o menor.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-24.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Olhar todas as escolhas

**Clipe:** `video-24-ideia`

**Na tela:** No "O Dedé vai pôr no mural da sala dezoito fotos quadradas, todas do mesmo tamanho, formando um retângulo.", sala de aula; Dedé de uniforme diante do mural de cortiça, com dezoito fotos quadradas soltas na mesa e um rolo de fita colorida. Helena à esquerda. No "Que formato gasta menos fita?", pausa de 3 s: nada se mexe. No "Eu ponho todas numa fila comprida e pronto!", o Zappy aparece ao lado do mural, longe das fotos, e fala. No "Mas, para ter certeza de qual gasta menos, vamos listar todos os retângulos possíveis, mudando o número de linhas, uma de cada vez.", uma tabela vazia aparece ao lado, com as colunas linhas, colunas e contorno. No "Uma linha de dezoito.", as fotos se arrumam em cada formato, um de cada vez, e cada formato que fecha entra na tabela; com 4 e com 5 linhas sobram fotos penduradas e o formato fica tracejado. No "Agora o contorno de cada um, somando os quatro lados: o comprido dá trinta e oito lados de foto, o de duas linhas dá vinte e dois, e o de três linhas dá dezoito.", a fita percorre a borda de cada retângulo, um de cada vez, e a coluna do contorno se enche: 38, 22 e 18. No "O de três linhas gasta menos fita.", o 18 da coluna do contorno ganha contorno; as outras linhas da tabela ficam mais claras. No "É como procurar uma chave perdida: você só pode dizer que ela não está em casa depois de olhar em todos os cômodos.", desenho de 2 a 3 s: a planta de uma casa com quatro cômodos; cada cômodo ganha um visto, um de cada vez. No "Com as mãos, mostre a forma do mural que gasta menos fita: comprida ou mais parecida com um quadrado?", pausa de 3 s: volta ao mural vazio, com as fotos ainda soltas na mesa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai pôr no mural da sala dezoito fotos quadradas, todas do mesmo tamanho, formando um retângulo. Depois, ele vai contornar o retângulo com uma fita. [curious] Que formato gasta menos fita? [short pause] [interested, animated voice] Eu ponho todas numa fila comprida e pronto! [engaging, energetic, conversational voice] Dá para fazer assim, Zappy. Mas, para ter certeza de qual gasta menos, vamos listar todos os retângulos possíveis, mudando o número de linhas, uma de cada vez. [confident, clear, unhurried voice] Uma linha de dezoito. Duas linhas de nove. Três linhas de seis. Com quatro e com cinco linhas, as fotos não fecham um retângulo. Agora o contorno de cada um, somando os quatro lados: o comprido dá trinta e oito lados de foto, o de duas linhas dá vinte e dois, e o de três linhas dá dezoito. [pleased, lively voice] O de três linhas gasta menos fita. E só dá para dizer que é o menor depois de olhar todas as escolhas. [engaging, energetic, conversational voice] É como procurar uma chave perdida: você só pode dizer que ela não está em casa depois de olhar em todos os cômodos. [upbeat, encouraging voice] Com as mãos, mostre a forma do mural que gasta menos fita: comprida ou mais parecida com um quadrado? [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando a lista termina

**Clipe:** `video-24-aplicar`

**Na tela:** No "A Debinha quer arrumar quinze vasinhos iguais numa prateleira, em fileiras certinhas, formando um retângulo.", varanda; Debinha de jardineira com o regador e quinze vasinhos no chão; Dedé ao lado da prateleira. Helena à esquerda. No "O Dedé foi arrumando do jeito que vinha na cabeça: achou cinco fileiras de três e depois uma fileira só de quinze.", Dedé arruma os vasinhos em dois formatos, um depois do outro, sem ordem. No "Achei dois jeitos, então não tem mais nenhum!", Dedé fala, de braços cruzados diante dos vasinhos; nada mais se mexe. No "Será que faltou algum formato?", pausa de 3 s: nada se mexe. No "A Debinha fez uma lista em ordem, testando uma fileira, duas, três, quatro e cinco.", uma tabela cresce linha a linha: 1, 2, 3, 4 e 5 fileiras; as de 2 e de 4 ficam riscadas, com vasinhos sobrando. No "E ela sabe quando parar: cinco fileiras de três é o mesmo retângulo que três fileiras de cinco, só que virado.", o retângulo de 5 por 3 gira e cai em cima do de 3 por 5: os dois são o mesmo. No "Com a lista completa, a Debinha pode medir o contorno de cada um e ter certeza de qual é o menor.", lado a lado: os dois formatos soltos do Dedé e a tabela completa da Debinha. No "Agora é a sua vez, com quadradinhos.", fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”. No "São doze quadradinhos, e o retângulo de uma linha de doze já está na lista.", visual do jogo: doze quadradinhos soltos e a tabela com só uma linha preenchida, 1 por 12. No "Quais retângulos faltam, e qual deles tem o menor contorno?", pausa de 3 s: nenhum retângulo novo entra na tabela.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha quer arrumar quinze vasinhos iguais numa prateleira, em fileiras certinhas, formando um retângulo. [engaging, energetic, conversational voice] O Dedé foi arrumando do jeito que vinha na cabeça: achou cinco fileiras de três e depois uma fileira só de quinze. [interested, animated voice] Achei dois jeitos, então não tem mais nenhum! [curious] Será que faltou algum formato? [short pause] [engaging, energetic, conversational voice] A Debinha fez uma lista em ordem, testando uma fileira, duas, três, quatro e cinco. Deu uma de quinze, três de cinco e cinco de três, e com duas e com quatro fileiras sobra vasinho. [pleased, lively voice] E ela sabe quando parar: cinco fileiras de três é o mesmo retângulo que três fileiras de cinco, só que virado. Quando as fileiras passam do tamanho de cada fileira, os retângulos começam a se repetir virados. [engaging, energetic, conversational voice] Com a lista completa, a Debinha pode medir o contorno de cada um e ter certeza de qual é o menor. A lista do Dedé podia ter esquecido um. [upbeat, encouraging voice] Agora é a sua vez, com quadradinhos. O plano tem três passos: listar todos, medir o contorno e escolher o menor. [engaging, energetic, conversational voice] São doze quadradinhos, e o retângulo de uma linha de doze já está na lista. [curious] Quais retângulos faltam, e qual deles tem o menor contorno? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos.

1. **Como no vídeo:** Com 12 quadradinhos, que retângulos dá para fazer? 1 × 12 já está na lista. Mude as linhas e guarde. Rever: “No vídeo: só dá para dizer que é o menor depois de olhar todas as escolhas.”
2. **Agora outro caso:** Agora são 24 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: quando as fileiras passam do tamanho de cada fileira, os retângulos começam a se repetir virados.”

**Verificação da apostila:** Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro? Referência para quem acompanha: Os pares de lados são 1×12, 2×6 e 3×4, com perímetros 26, 16 e 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
