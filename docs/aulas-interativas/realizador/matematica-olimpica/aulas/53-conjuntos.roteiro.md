# Aula 53 · Conjuntos que se sobrepõem

**Objetivo observável:** Representar dois grupos que se sobrepõem em regiões (só A, os dois, só B), contar quem está em pelo menos um somando os grupos e tirando uma vez a interseção, achar a interseção quando o total é conhecido e dizer quando não se tira de novo.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-53.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · As duas listas de clientes

**Clipe:** `video-53-ideia`

**Na tela:** No "No escritório, a Débora organiza como os clientes mandam as notas fiscais: quarenta e um mandam pelo aplicativo, vinte e seis por e-mail, e nove usam os dois.", escritório da Débora; no monitor, duas listas: “Aplicativo: 41” e “E-mail: 26”, com 9 nomes marcados nas duas. Débora à mesa. Helena à esquerda. No "Fácil: somo as duas listas e tenho todos os clientes.", o Zappy entra voando e pousa ao lado do monitor, longe das listas. No "Boa tentativa, Zappy.", dois círculos que se cruzam: no meio, os 9; só aplicativo, 32; só e-mail, 17. No "Em símbolos, ene de A união B é igual a ene de A mais ene de B menos ene de A interseção B.", embaixo do desenho: n(A ∪ B) = n(A) + n(B) − n(A ∩ B), com “n( ): quantos há”, “A ∪ B: pelo menos um” e “A ∩ B: os dois” embaixo de cada símbolo. No "Quantos clientes mandam nota por pelo menos um caminho?", pausa de 3 s: nada se mexe; o espaço do total, vazio, pulsa. No "Cinquenta e oito: quarenta e um mais vinte e seis, menos os nove contados duas vezes.", embaixo: 41 + 26 − 9 = 58; ao lado, “com só A e só B: não se tira de novo”. No "No quadro de decisão, a pesquisa do condomínio da Débora: quarenta e cinco moradores responderam, trinta e um querem bicicletário, vinte e quatro querem academia, e cada um quer pelo menos um dos dois.", o quadro de decisão com as três áreas fixas; na área Situação: “45 responderam; 31 bicicletário; 24 academia; todos querem algum. Quantos querem os dois?”. No "Três caminhos: somar os dois grupos e tirar quem respondeu; ficar com o menor grupo; ou contar quem não respondeu.", na área Caminhos, três cartões: “Somar e tirar os 45”; “Ficar com o menor grupo”; “Contar quem não respondeu”. No "Qual caminho acha os que querem os dois, e por quê?", pausa de 3 s: nada se mexe; a área Razão, vazia, pulsa. No "O primeiro: trinta e um mais vinte e quatro dá cinquenta e cinco, dez a mais do que as pessoas, e esses dez foram contados duas vezes.", na área Razão: “31 + 24 = 55; 55 − 45 = 10 nos dois”; no segundo cartão, “só se um grupo estiver dentro do outro”; no terceiro, “outra pergunta”. No "Explique em voz alta por que a interseção sai uma vez só.", pausa de 3 s: volta ao diagrama dos clientes e ao quadro de decisão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora organiza como os clientes mandam as notas fiscais: quarenta e um mandam pelo aplicativo, vinte e seis por e-mail, e nove usam os dois. [confident, clear, unhurried voice] Fácil: somo as duas listas e tenho todos os clientes. [reassuring, encouraging voice] Boa tentativa, Zappy. Quem usa os dois aparece nas duas listas, então a soma conta essas nove pessoas duas vezes. [confident, clear, unhurried voice] Em símbolos, ene de A união B é igual a ene de A mais ene de B menos ene de A interseção B. Ene de quer dizer quantos há; a união é quem está em pelo menos um grupo, e a interseção, quem está nos dois. [curious] Quantos clientes mandam nota por pelo menos um caminho? [short pause] [thoughtful] Cinquenta e oito: quarenta e um mais vinte e seis, menos os nove contados duas vezes. Se a lista já viesse separada em só aplicativo e só e-mail, nada se tiraria de novo. No quadro de decisão, a pesquisa do condomínio da Débora: quarenta e cinco moradores responderam, trinta e um querem bicicletário, vinte e quatro querem academia, e cada um quer pelo menos um dos dois. [engaging, energetic, conversational voice] Três caminhos: somar os dois grupos e tirar quem respondeu; ficar com o menor grupo; ou contar quem não respondeu. [curious] Qual caminho acha os que querem os dois, e por quê? [short pause] [reassuring, encouraging voice] O primeiro: trinta e um mais vinte e quatro dá cinquenta e cinco, dez a mais do que as pessoas, e esses dez foram contados duas vezes. O menor grupo só seria a resposta se toda a academia quisesse também o bicicletário. [upbeat, encouraging voice] Explique em voz alta por que a interseção sai uma vez só. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O desenho e a conta das vendas

**Clipe:** `video-53-aplicar`

**Na tela:** No "Na loja, oitenta e dois clientes compraram tinta no mês, sessenta e cinco compraram pincel, e quarenta compraram os dois.", loja de materiais; no computador do caixa, o relatório: “Tinta 82 · Pincel 65 · Os dois 40”. André no caixa, Débora ao lado. Helena à esquerda. No "A Débora desenhou as regiões: no meio, os quarenta; só tinta, quarenta e dois; só pincel, vinte e cinco.", na metade esquerda, dois círculos que se cruzam: 40 no meio, 42 só tinta, 25 só pincel; embaixo, 42 + 40 + 25 = 107. No "O André fez a conta de uma vez: oitenta e dois mais sessenta e cinco, menos os quarenta contados duas vezes.", na metade direita, na mesma altura: n(T ∪ P) = 82 + 65 − 40 = 107. No "E se a dona perguntasse quantos compraram só pincel, qual dos dois responde na hora?", pausa de 3 s: as duas metades paradas; a região “só pincel” pulsa na da Débora. No "O desenho da Débora já mostra a região.", embaixo da da Débora, “cada região”; embaixo da do André, “o total direto”; ao lado, três círculos que se cruzam, só como esboço. No "Agora é a sua vez.", fusão para o palco do jogo da aula 53; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”. No "Cinquenta e dois usam A, trinta e nove usam B e dezessete usam os dois.", visual do jogo: os dois aros, A e B, vazios, e o cartão “17 usam A e B” embaixo. No "Antes de tocar, aposte: quem usa pelo menos um passa de noventa?", pausa de 3 s: o cartão não sai do lugar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, oitenta e dois clientes compraram tinta no mês, sessenta e cinco compraram pincel, e quarenta compraram os dois. A dona quer saber quantos clientes foram atendidos. [engaging, energetic, conversational voice] A Débora desenhou as regiões: no meio, os quarenta; só tinta, quarenta e dois; só pincel, vinte e cinco. Somando as três regiões, cento e sete. O André fez a conta de uma vez: oitenta e dois mais sessenta e cinco, menos os quarenta contados duas vezes. Também dá cento e sete. [curious] E se a dona perguntasse quantos compraram só pincel, qual dos dois responde na hora? [short pause] [thoughtful] O desenho da Débora já mostra a região. O desenho mostra cada região; a conta junta tudo de uma vez. A conta do André vale para quaisquer números e vai direto ao total; com três grupos, ela ganha mais termos, e o desenho continua mostrando cada região. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: os dois juntos, só A e só B, e todos. [engaging, energetic, conversational voice] Cinquenta e dois usam A, trinta e nove usam B e dezessete usam os dois. [curious] Antes de tocar, aposte: quem usa pelo menos um passa de noventa? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** 52 usam A, 39 usam B e 17 usam os dois. Onde ficam os 17? Toque na região. Rever: “No vídeo: Quem usa os dois aparece nas duas listas.”
2. **Agora outro caso:** Agora: 76 usam A, 63 usam B e 31 usam os dois. Quantos usam pelo menos um? Rever: “No vídeo: O desenho mostra cada região; a conta junta tudo de uma vez.”

**Verificação da apostila:** 13 pessoas usam A, 11 usam B e 3 usam ambos. Quantas usam pelo menos um? Referência para quem acompanha: Some e retire a interseção: 13+11−3=21.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
