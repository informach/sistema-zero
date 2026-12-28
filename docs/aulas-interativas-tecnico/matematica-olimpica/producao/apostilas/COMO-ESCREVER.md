# Como escrever uma aula da apostila

Cada aula do curso ocupa **duas páginas**. A frente reconta a aula com os desenhos dela. O verso traz o
engano comum, a frase para lembrar e o "Sua vez". Olhe antes os três modelos prontos e as fotos deles:
`aulas/faisca-08-08.ts`, `aulas/construtor-06-10.ts` e `aulas/visionario-10-10.ts`.

## De onde vem o conteúdo

- `python ler.py aulas <faixa> 9-12` mostra o texto da aula de hoje. **A história e os números da frente
  e do engano são os dessa aula.** Nada de história nova na frente.
- `titulo` é igual ao do curso, letra por letra (o gerador confere).
- `assunto`: uma ou duas palavras simples ("Frações", "Caminhos").
- `ideia`: o que se aprende, em uma ou duas frases que ensinam. Não é "nesta aula você vai ver".
- `partes`: as duas primeiras partes da aula. Título curto (pode ser o da aula). `antes` põe a situação e
  a pergunta em negrito; o desenho mostra os números; `depois` conclui a partir do desenho.
- `engano`: a última parte. O título é o dela. `diz` é a fala de quem se enganou, em primeira pessoa. O
  desenho mostra o erro ou o certo. `p` conversa sobre a causa e dá o caminho. No Faísca, que não tem essa
  parte, use uma dúvida ou aposta da própria aula, com o título "Será?".
- `vez`: três questões novas, só com o que a aula ensinou, da direta à que pede mais. **Números
  diferentes dos da aula.** Questão autoral: nunca copie prova de olimpíada.
- `r`: a resposta com o caminho em uma ou duas frases, com o resultado em negrito.
- `jogo`: `[nível, título]` de uma atividade do mesmo assunto. Procure com `python ler.py jogos <faixa> <palavra>`.
  A página escreve o número e o nome do jogo do mapa que traz essa atividade, que é o que a criança vê.
  Prefira `basico`. Não use título que a busca não mostra.

## O jeito de cada faixa

| Faixa | Quem aparece | Texto | Engano | Sua vez |
| --- | --- | --- | --- | --- |
| Faísca, 5–6 | `dede-crianca`, `debinha-crianca`, Helena, Zappy | um adulto lê em voz alta: frases de até 12 palavras, uma ou duas por bloco | "Será?" | 2 perguntas de apontar, contar ou escolher, com desenho e `linhas: 0` |
| Construtor, 9–10 | `dede-crianca`, `debinha-crianca` | frases curtas, um passo por frase | "Olho no engano…" | 3; a última pede "por quê?" |
| Inventor, 11–12 | `dede-inventor`, `debinha-inventor` | do exemplo para a regra | "Olho no raciocínio…" | 3; a última pede para explicar |
| Arquiteto, 13–14 | `dede-arquiteto`, `debinha-arquiteto` | letra e regra, sempre depois do exemplo | solução em linhas (`solucao`) | 3; a última justifica ou acha contraexemplo |
| Visionário, 15–17 | `dede-visionario`, `debinha-visionario` | afirmação, condição e por que vale | solução em linhas | 3; a última prova ou generaliza |
| Realizador, 18–24 | `andre`, `debora` (adultos: André e Débora) | adulto que volta a estudar: retoma o termo antes de usar; situação da vida adulta | solução em linhas | 3; a última confere ou decide |

- Só a família aparece: Helena (professora), Júlio, Dedé, Debinha e Zappy. Nomes **sem artigo** ("Dedé
  foi", "a casa de Debinha"). No Realizador, André, Débora, Helena e Júlio.
- Ensine como a quem está começando. Diga o motivo antes da regra. Explique o termo na primeira vez.
- Fale com "você". Sem gíria forçada, sem travessão, sem frase de efeito, sem recado de bastidor
  ("nesta aula", "o aluno deve", "registro parcial").
- Tudo se resolve na folha ou de cabeça: nada de pedir objeto, recorte ou ajuda de alguém.
- Dinheiro: `R$ 12,50`. Milhar com espaço: `1 830`; no Construtor, com ponto
  (`1.830`), porque a aula 2 ensina o ponto. Vírgula decimal. Sinal de menos `−`, vezes `×`,
  divisão `÷`. Notação no texto e nos desenhos: `x^{2}`, `a_{n}`, `√{50}`. Fração em pé no texto:
  `{{3|4}}`; no desenho, a peça `fracao`.

## Os desenhos

- As peças estão em `pecas.ts` (família, material dourado, malha, relógio, balança, gráfico, tabela…) e
  `pecas-avancadas.ts` (plano, reta com intervalos, ângulos, sólidos, conjuntos, árvore, solução em
  linhas, conta armada, fração…). Peça que só a sua aula usa fica no seu arquivo.
- Todo desenho mostra os números da questão. Nada de enfeite, e nunca a resposta de uma questão do "Sua vez".
- Trabalhe com 640 de largura (600 no "Sua vez"). Letra 16 a 22. O primeiro texto do `desenho` descreve a
  figura para quem não a vê.
- Confira a figura pela matemática: lados, ângulos e quantidades na proporção certa. Calcule posições e
  contagens no código em vez de escrever cada número à mão.

## Quanto cabe

- **Frente:** `ideia` até 200 letras; em cada parte, `antes` + `depois` até 380 letras (Faísca: 170); cada
  desenho com 150 a 250 de altura.
- **Verso:** `diz` até 75 letras; `p` até 260 letras no total (380 do Arquiteto em diante); desenho até 190
  de altura; `lembre` até 75 letras (110 do Arquiteto em diante). No "Sua vez", cada pergunta em até duas
  linhas (cerca de 150 letras) e no máximo **um** desenho de até 130 de altura (Faísca: um por pergunta).
- `linhas`: 1 para número, 2 ou 3 para explicar, 4 ou 5 para provar.

## Conferir, sempre

1. Calcule com um programa **todas** as respostas do "Sua vez" e as contas da frente e do engano. Leia cada
   enunciado como quem não sabe a resposta: falta dado? Dá para entender de outro jeito?
2. `bun gerar.ts construtor --aulas 9-16` e `python imprimir.py --olhar construtor-9-16`: tem de dar
   **0 problemas**.
3. Abra **cada foto** em `.cache/apostilas/construtor-9-16-fotos/`. Texto em cima de texto ou de linha,
   seta que não chega, número trocado, figura torta, sobra grande em branco: conserte e olhe de novo.
4. Biome no seu arquivo, sem erro nem aviso.
