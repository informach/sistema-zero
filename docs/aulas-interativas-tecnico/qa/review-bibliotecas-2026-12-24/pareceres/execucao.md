# Como se joga: as oito famílias de tela, em todas as faixas

Revisão de uso, jogando: acertar, errar, pedir dica, desfazer, sair e voltar. Não trata de cor, moldura nem menu.
Os achados estão em `execucao.jsonl`: 11 altos, 12 médios e 1 baixo. Nenhum grave.

## O principal

1. **A pergunta não tem lugar fixo.** Há cinco jeitos diferentes, e em 1.576 rodadas de Educação financeira a primeira frase é trocada por uma segunda pergunta.
2. **A casa já tem o jeito certo.** Na Matemática do Inventor em diante a pergunta fica no balão e o retorno entra embaixo. A regra abaixo só leva isso a todas as telas.
3. **Na trilha, a Matemática do Construtor em diante abre um formulário** no lugar do jogo, com mais da metade das dicas genéricas.
4. **Os simulados de Matemática são o melhor da plataforma.** Os de Educação financeira usam a mesma tela com textos provisórios. Os de Computação (Construtor em diante) e os três desafios da Faísca ainda usam o formulário.

## A regra única

**A pergunta da rodada fica no alto do começo ao fim. Nada a cobre, nada a troca.**

- Dica, erro e aviso aparecem embaixo dela, no mesmo balão.
- Rodada com duas etapas mostra "1 de 2" e "2 de 2". A etapa feita vira uma linha menor, com ✓ e o que a criança fez. Pode ser tocada para reler e ouvir. A etapa nova aparece grande, logo abaixo.
- A segunda pergunta repete os números de que precisa. Não depende de algo que saiu da tela.
- Se um contador daria a resposta, ele mostra "?" até a criança responder.
- "Ouvir" lê a linha com ✓, a pergunta atual e as alternativas. O retorno tem o seu próprio som.

Desenho: balão do Zappy no alto, com uma linha pequena (✓ etapa 1), a pergunta grande (etapa 2) e, só quando há mensagem, uma faixa colorida no pé do balão. O jogo fica embaixo e não muda de lugar.

| Faixa | Exemplo na tela | Se errar, embaixo |
|---|---|---|
| Faísca | "✓ Você colocou o pão na cesta." · "Quantas fichas sobraram?" (contador "Sobram ?") | "Conte só as fichas da carteira." |
| Explorador | "1 ✓ Coloque a maçã na cesta." · "2 Quantas moedas sobraram na carteira?" | "Aponte uma por uma: 1, 2, 3…" |
| Construtor | "1 ✓ Separe 25% das 16 moedas. Você separou 4." · "2 Qual escrita também representa 25% do total?" | "Você dividiu em quatro partes iguais. Quanto é uma delas?" |
| Inventor | "1 ✓ R$ 30 com quatro notas: 2 de R$ 5 e 2 de R$ 10." · "2 E se só houvesse notas de R$ 5? Quantas fariam R$ 30?" | "Quantas vezes o 5 cabe em 30?" |
| Arquiteto | "1 ✓ Microfone R$ 55 + cabo R$ 25. A equipe tem R$ 90." · "2 Se o cabo subir R$ 12, o que acontece?" | "Some o novo cabo ao microfone e compare com R$ 90." |
| Visionário | "1 ✓ Kit R$ 30, cartaz R$ 15, verba R$ 90." · "2 Se um kit subir para R$ 35, cabem dois kits e dois cartazes?" | "Os dois kits subiram. Refaça a soma antes de comparar." |
| Realizador | "1 ✓ Você marcou A e B. Marcos tem R$ 900." · "2 Três mesas a R$ 350: o dinheiro ainda paga?" | "Calcule três vezes 350 e compare com 900." |

## Família por família

| Família | A pergunta continua à vista? | Mostra o gesto? | Botão de conferir |
|---|---|---|---|
| Faísca, Matemática e Finanças básico | Sim. A dica e a contagem cobrem; tocar no Zappy traz de volta | "Veja como joga", com movimento (bom) | Um toque na carta já confere |
| Faísca, Finanças int. e avançado | Int.: 14 de 51 rodadas têm "Parte 1/Parte 2" (dá para reler). Avançado: troca nas 51 | "Ver como" | Desligado, sem dizer o que falta |
| Explorador, Matemática | Sim, e o cartão A–E repete a pergunta (bom) | "Veja como joga" | Um toque na carta já confere |
| Explorador, Vila das Moedas | Troca em 304 de 396 | "Veja como" e "Ver como" | Desligado, sem dizer o que falta |
| Finanças, Construtor ao Realizador | Vai para o lado quando há aviso (bom). 2ª pergunta: Co 132, In 208, Ar 289, Vi 289, Re 289 | "Ver exemplo" (bom) | Ligado, diz o que falta (o melhor) |
| Matemática, Construtor | Some com qualquer aviso (677 casos) | Só uma frase | Ligado, diz o que falta |
| Matemática, Inventor ao Realizador | Sim, com o retorno embaixo (modelo) | Só uma frase | Ligado, diz o que falta |
| Computação | Explorador, Construtor e Realizador: sim. Faísca: a pergunta avança com o jogo. Inventor ao Visionário: some no erro (201 rodadas) | Faísca: lista escrita. Outras: frase | Desligado, sem dizer o que falta |

O que já está bom e vale manter:
- Errar não apaga a montagem em nenhuma família que joguei.
- Sair avisa e guarda. Na Vila e na Matemática do Construtor voltei para a mesma montagem.
- Em Finanças do Construtor avançado em diante, uma ficha guarda o caso resolvido durante a segunda pergunta.
- A Matemática do Explorador e a Computação do Arquiteto e do Visionário dizem o que o erro confundiu.

## A trilha e a Matemática

Confirmado no código e jogando. Computação e Explorador abrem o mapa; do Construtor em diante vem uma lista. Em Finanças a lista leva ao jogo. Em Matemática leva ao formulário.

| Faixa | O que se perde | Dica igual para qualquer conta |
|---|---|---|
| Construtor | relógio, blocos, balança, caixas de montar | 60% |
| Inventor | desenhos, laboratório de mexer | 44%, mais 173 com o nome interno do assunto |
| Arquiteto | desenho e dados arrumados | 61% |
| Visionário | gráfico e dados arrumados | 61% |
| Realizador | situação ilustrada e retorno próprio de número | 56% |

O retorno do erro vem do mesmo corretor. Nos dois lugares ele conta a resposta já no primeiro erro (3.356 de 3.360 alternativas erradas, do Construtor ao Visionário).

## Desafios e simulados

| | Uma por vez | Voltar | Em branco | Correção | Manda treinar |
|---|---|---|---|---|---|
| Faísca (3 matérias) | Abas | Pelas abas | Não tem | Na hora | Não |
| Explorador (3 matérias) | Sim | Na pausa e no fim | "Pular" | No fim, com a certa | Matemática: sim. Finanças e Computação: tema genérico |
| Construtor ao Realizador, Matemática | Sim | Sempre, pelo plano | "Pular" (do Visionário em diante, com o motivo) | No fim, com o porquê de cada engano | Sim, assunto e número do jogo |
| Construtor ao Realizador, Finanças | Sim | Sempre, pelo plano | "Pular" | No fim, mesma frase duas vezes | "Dados da etapa 1", sem jogo |
| Construtor ao Realizador, Computação | Abas | Pelas abas | "Deixar em branco" | No fim, em linhas fechadas | Não |

O Arquiteto é o melhor exemplo de correção: diz o engano, mostra dois caminhos, explica as outras alternativas e fecha com "E se…?".

## Áudio

Conferido só no código, porque a bancada não tem voz.
- Nos simulados e no formulário, "Ouvir" lê o enunciado e as alternativas.
- Nos jogos, lê o que está no balão. Com dica ou erro na tela, a pergunta fica de fora (Vila, Faísca, Explorador, Matemática do Construtor, Computação do Inventor ao Visionário).
- No Construtor básico de Finanças, na segunda etapa, o som do balão lê a pergunta antiga.

## Cobertura desta revisão

| O quê | Quanto |
|---|---|
| Lido por programa | 4.337 casos de Matemática (dica do jogo × dica do formulário), 396 rodadas da Vila, todas as cenas de Finanças do Construtor em diante, 13 desafios de Finanças e Computação |
| Aberto com a montagem feita por programa | 83 das 86 rodadas da Vila básico com segunda pergunta; 35 das 51 da Faísca avançado (só os primeiros toques) |
| Jogado à mão, com erro e dica | cerca de 60 rodadas, ao menos uma de cada família |
| Desafios respondidos até o resultado | 7, com 100 questões: Finanças do Explorador e do Visionário, Computação do Explorador e do Construtor, Matemática da Faísca, provas do Construtor e do Arquiteto |

Os desafios foram refeitos depois que a bancada passou a guardar a resposta e a corrigir só no fim.
Habilidades da BNCC e códigos da olimpíada ficam nos pareceres de cada biblioteca.

## Não deu para conferir

- O som de verdade.
- O botão "Treinar": não aparece na bancada, que devolve 108 bibliotecas de uma vez, e a tela lê no máximo 20 por página. O nome do jogo aparece no resultado.
- O fim do desafio da Faísca com respostas erradas. A bancada só deixa concluir com tudo certo; pelo código do site, basta ter conferido cada questão.
- A segunda pergunta dos níveis intermediário e avançado da Vila: li todas e joguei uma amostra.
