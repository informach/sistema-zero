# Computação do Arquiteto, do Visionário e do Realizador

**Rodadas:** li 207 de 207, mais as 27 questões dos três simulados. Vi as 207 na tela. Joguei 50 (Arquiteto 20, Visionário 15, Realizador 15), quase todas com erro de propósito, e em parte delas também abri a dica e fui até o acerto. Fiz os três simulados inteiros, até o resultado.
**Achados:** 55 (nenhum GRAVE, 11 ALTA, 37 MÉDIA, 7 BAIXA). Refiz as contas e não achei gabarito errado.

## Arquiteto (13–14)
**Funciona bem.** Enunciado curto que não some, botão que mostra "0/2" e retorno próprio para cada erro ("A busca encontrou a primeira Bia. Confira o código da reserva que deveria sair."). O programa errado roda de verdade e mostra a consequência. Melhores: A fila do festival e Entrada e retorno (Básico); A porta do estúdio, Cartaz em viagem e Uma manchete em três meios (Intermediário); A rede da mostra, Duas bilheterias, Qualidade do ar e O gráfico convence? (Avançado).
**Repete-se.** Dica que entrega a resposta (10 rodadas), duas opções com uma absurda, nunca mais de 3 blocos para montar.
**Escada.** Sobe no assunto (fila → autômato → grafo e recursão), não no tamanho do raciocínio.
**Simulado.** 9 de 33 habilidades. As questões 1 e 2 cobram recursão com números e busca binária, que a biblioteca não ensina. As questões 4, 5, 6 e 7 pedem definição.

## Visionário (15–17)
**Funciona bem.** É a melhor das três. Previsão antes de rodar (A previsão da fila), dado real com linha repetida (Dados da mobilidade), custo de preparar a busca, robô com dois limites. Em Uma peça reaproveitável, o programa errado dá o número certo e a tela avisa: "Saída 4 por coincidência".
**Repete-se.** Dica que entrega (11 rodadas); no Avançado, muitas escolhas de duas opções.
**Escada.** Básico e Intermediário sobem. O Avançado cai: 5.2, 6.x e 7.x são mais fáceis do que o Básico 1 e 6.
**Simulado.** 9 de 26. Bom raciocínio nas questões 3, 4 e 6, mas nenhuma tabela, gráfico ou simulação, que são o forte da biblioteca.

## Realizador (18+)
**Funciona bem.** Situações de trabalho (plantão, clínica, cooperativa, licença de áudio) e boas perguntas no Intermediário 1 e 2 e no Avançado 2, 4 e 5 ("A busca não terminou no limite. O que é possível concluir?").
**Repete-se.** Não começa do zero; o mesmo formato 18 vezes; a etapa Simular mostra a resposta antes; o retorno da etapa Decidir é a dica da etapa 1.
**Escada.** Não sobe: ordenar 3, arrastar 1 número e escolher 1 de 3 do Básico ao Avançado.
**Simulado.** 9 de 26. A certa é a mais longa nas 9 questões. A questão 2 não foi treinada.

## 9 questões bastam?
Não. Proposta: 18 por versão e duas versões que juntas cubram tudo, 6 por eixo, metade com figura (programa, tabela, grafo, gráfico), cada tipo treinado antes e erradas que sejam enganos reais. O resultado já mostra o total e a resposta certa; falta dizer o assunto e onde treinar.

## Cobertura: Arquiteto (B, I, A = nível; número = jogo; S = questão do simulado)
| Habilidade | Onde | Situação |
|---|---|---|
| **Pensamento computacional** | | |
| EF08CO01 recursão | A2, S1 | parcial: só pastas |
| EF08CO02 listas | B1 | coberto |
| EF08CO03 algoritmos de lista | I3, S2 | parcial: sem busca binária; não ordena |
| EF08CO04 e EF09CO02 soluções com a estrutura certa | A5, A6 | parcial: 1 tema cada |
| EF09CO01 árvores e grafos | A1 | parcial: sem peso, sem árvore de decisão |
| EF09CO03 autômatos | I1, S3 | coberto |
| EF69CO01 tipos de dado | B2 | coberto |
| EF69CO02 e 03 algoritmo e programa | I2 | parcial: até 3 blocos |
| EF69CO04 decomposição | A3 | parcial |
| EF69CO05 entrada e saída | B3 | coberto |
| EF69CO06 parâmetros | A3 | coberto |
| **Mundo digital** | | |
| EF08CO05 e EF69CO09 paralelo e distribuído | A1, A4, S4 | coberto |
| EF08CO06 e EF69CO10 internet | I4, S5 | parcial: sem nome, endereço, cliente e servidor |
| EF09CO04 ataques | B5, S6 | parcial: só 2 tipos |
| EF09CO05 criptografia | I7 | **falta** cifrar, chave, decifrar |
| EF69CO07 pacotes | I5 | coberto |
| EF69CO08 arquivos e compactação | I6 | coberto |
| **Cultura digital** | | |
| EF08CO07 redes sociais | I10 | parcial: não mostra como o post se espalha |
| EF08CO08 dados pessoais | B4 | coberto |
| EF08CO09 termos de uso | I8 | parcial: 2 termos de uma linha |
| EF08CO10 segurança e privacidade | I8 | parcial: sem senha e duas etapas |
| EF08CO11 fontes e vieses | A7, S7 | parcial: sem amostra |
| EF09CO06 problema da cidade | A8 | coberto |
| EF09CO07 e 08 tecnologia, trabalho, acesso | A9 | parcial: 1 rodada para cada tema |
| EF09CO09 autoria e imagem | I10, S8 | coberto |
| EF09CO10 veracidade e propósito | I9, S9 | coberto |
| EF69CO11 respeito na rede | B6 | coberto |
| EF69CO12 consumo e descarte | A10 | coberto |

## Cobertura: ensino médio (Visionário e Realizador)
| Habilidade (EM13CO) | Visionário | Realizador |
|---|---|---|
| **Pensamento:** 01 reaproveitar | B3, S1 coberto | B1, A1 parcial |
| 02 refinar | I1 coberto | B1, A3, S1 parcial |
| 03 custo do algoritmo | I2, S2 parcial: lista não dobra | I1, S2 parcial |
| 04 programa que gera programa | A1 coberto | A1 parcial |
| 05 limites | A2 **falta** | A2 parcial: a rodada 3 é boa |
| 06 avaliar software | I2, S3 parcial | I1, A5, S3 parcial |
| **Mundo digital:** 07 redes | I3, S4 coberto | I2, A4, S4 coberto |
| 08 segurança | B4, S5 coberto | B3, A4, S5 parcial |
| 09 trabalho | B5 parcial | I4 **quase falta** |
| 10 inteligência artificial | I4, S6 parcial | I3, A2 **falta** |
| 11 simular e prever | B1 coberto | I3, A4, S6 parcial |
| 12 e 13 dados e consulta | B2, I5 coberto | B2, A5 parcial: sem tabela na tela |
| 14 confiabilidade | B6, S7 coberto | B4, S7 parcial |
| 15 experiência de uso | I6 coberto | B5 parcial |
| 16 robótica | A3 coberto | A3 parcial: desenho a corrigir |
| 17 colaborar em rede | I7 coberto | I4, A6 parcial |
| 18 e 19 projeto e proposta | A4, A5 coberto | I5, A6 parcial |
| **Cultura:** 20 publicar | I8, S8 coberto | B4 parcial |
| 21 e 22 comunicar e produzir | B7, A7 coberto | B5, I6, A6 **quase falta**: não produz nada |
| 23 comunidades | I9 coberto | B6 parcial |
| 24 saúde | B8 parcial: só avisos e pausas | B6 **quase falta** |
| 25 respeito e denúncia | I10 coberto | B6, S8 parcial |
| 26 direito digital | A6, S9 parcial: sem lei de dados | B3, I6, S9 parcial |

## O que criar primeiro (os textos estão nos achados)
- **Arquiteto:** Recado cifrado; Ache o ingresso em 4 perguntas; Escada de chamadas; Fichas de ataque; Do nome ao endereço; Como o post chega ao feed; Cinco cláusulas; O atalho que demora.
- **Visionário:** Dá para automatizar?; A frase que soa certa (IA); Dois apps, os mesmos critérios; O app pediu demais; E se a lista dobrar?; O que a tela quer?
- **Realizador:** 6 atividades de entrada (arquivo e nuvem, rotina, valor guardado, lista ou tabela, corrigir o erro, golpes); A IA do atendimento; O texto pronto da IA; Um dia de trabalho; Meu aviso no ar.

## Não deu para conferir
- As outras 157 rodadas foram lidas e vistas, mas não jogadas. Os retornos delas eu li no arquivo do jogo.
- Som (Ouvir, clipe da manchete, áudio da exposição), arquivos baixados e o diário: não testei.
- Links para fora (IBGE e contador da ponte): não abri.
