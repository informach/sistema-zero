# O computador das atividades no Construtor

Dezesseis aulas e as nove bibliotecas do Construtor usam o computador das atividades: a criança abre programas de verdade para a idade dela, faz a tarefa e confere. Para preparar uma aula, consulte o [guia das 72 aulas](producao.md), que mostra os passos de cada missão com os nomes que aparecem na tela.

Como o computador funciona, como escrever uma missão e como conferir: [guia do computador das atividades](../../../aulas-interativas-tecnico/computador/README.md).

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| [missoes](missoes/) | A fonte. Uma missão se muda aqui: `computacao.ts`, `matematica.ts`, `financas.ts` (as bibliotecas) e `aulas.ts` (as aulas). |
| [bibliotecas](bibliotecas/) | Gerado. Nove lotes, um por matéria e nível, com três paradas de três rodadas. |
| [cursos](cursos/) | Gerado. Os manifestos completos das 16 aulas. Têm prioridade sobre os de mesmo nome nas pastas de origem. |
| [producao.md](producao.md) | Gerado. O passo a passo das 72 aulas para quem grava. |

Os arquivos gerados não se mudam à mão. Na raiz do repositório:

```sh
bun docs/aulas-interativas-tecnico/computador/gerar.ts construtor
bun docs/aulas-interativas-tecnico/computador/validar.ts construtor
```

Para separar as 72 aulas numa pasta só, sem misturar versões, junte `--destino .cache/construtor-v1` ao primeiro comando. A pasta precisa ser nova.

| Matéria | Aulas com o computador | Momentos | O que a criança pratica |
| --- | --- | ---: | --- |
| Computação | 7 a 14 | 10 | Som, cópia sem internet, desenho, slides, fontes, recado, nota, permissão e boletim |
| Matemática | 43 e 45 | 2 | Tabela com gráfico e contagem de uma pesquisa |
| Educação financeira | 3, 5, 6, 7, 12 e 13 | 7 | Carrinhos com frete, meta por semana, juros, parcelas, jornal e uma ação |

As outras etapas continuam com os jogos da matéria.

## No mapa das bibliotecas

As três missões de cada nível ficam numa ilha própria no fim do mapa, depois dos jogos: são paradas como as outras, com estrelas e com o caminho passando por elas. Na trilha, contam na etapa como qualquer parada.

## Na gravação

Mostre a ação inteira, espere o resultado aparecer na tela e deixe a missão da criança para ela resolver no Faça você. Use os nomes que estão nos botões. Os dados são sempre de treino, também nos recados e nos pagamentos.

## O que observar com uma criança

- Ela começa sem ajuda de um adulto? O passo de agora e a fala do Zappy dizem onde tocar; a decisão é dela.
- Um erro que faz sentido ensina? Na aula 8 de Computação, abra o atalho da nuvem sem internet e depois a cópia. Na horta, ponha a área certa com a volta errada.
- Desfazer, Recomeçar, minimizar e voltar devolvem o que ela espera?
- Com teclado, Tab entra e sai do desenho e da horta, as setas andam e Enter escolhe.
