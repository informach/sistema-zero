# Computação • Arquiteto • Básico

**Festival em Código** reúne seis atividades para estudantes de 13 e 14 anos. O mapa permite escolher a atividade. As três rodadas de cada uma seguem em ordem. Antes de executar, peça uma previsão. Depois, mude uma condição e procure um caso em que a solução deixe de funcionar.

| Atividade | BNCC | Evidência a observar |
| --- | --- | --- |
| A fila do festival | EF08CO02 | Insere sem apagar homônimos, cancela pelo código e preserva a fila ao procurar uma reserva ausente. |
| Cadastro do evento | EF69CO01 | Preserva os zeros de 007, soma quantidades e separa um valor inválido para revisão. |
| Entrada e retorno | EF69CO05 | Define as entradas e o retorno, testa o limite e corrige uma regra que aceita reservas de zero lugares. |
| Para que esse dado? | EF08CO08 | Justifica por que portaria e equipe de saúde precisam de acessos diferentes. |
| Um alerta inesperado | EF09CO04 | Reconstrói um incidente fictício, distingue programa malicioso de engano por mensagem e busca ajuda por canal independente. |
| Debate do evento | EF69CO11 | Revê o horário das oficinas para permitir o embarque e responde à objeção com respeito. |

O Básico trabalha seis das 33 habilidades previstas para a faixa. A busca por código introduz EF08CO03. A prática completa inclui a ordenação por inserção no Intermediário. Para observar a participação em debate, combine uma negociação em dupla após a simulação. Troquem os papéis e comparem as duas propostas no diário. Usem somente dados fictícios.

## Cadastro e verificação

1. Importar [basico.json](basico.json) no Admin com a chave `computacao-arquiteto-basico`. Conferir o [mapa das rodadas e evidências](mapa-basico.json), a faixa e a variante **Explorar o Festival em Código**. Publicar as seis atividades e a biblioteca e vinculá-la à trilha de Computação do Arquiteto.
2. Abrir pelo catálogo e pela trilha. Conferir a retomada das estrelas pela conta após recarregar e em outro navegador. O diário, os testes dos laboratórios e as respostas livres ficam no navegador por aluno, biblioteca e revisões. Baixar o diário antes de trocar de dispositivo.
3. Em **Para o adulto**, abrir a conferência da BNCC. As observações são temporárias e podem ser baixadas. Os registros de observação e os textos livres não compõem a resposta enviada ao avaliador.

## Manutenção

O [roteiro](../../../../../packages/community-kids/public/computacao-arquiteto/basico/roteiro.json) alimenta o mapa e o gerador. Ao mudar uma rodada, conferir a resposta em `jogos.js`, a solução em `basico.ts` e a evidência no [painel da BNCC](../../../../../packages/community-kids/public/computacao-explorador/bncc.html). As fontes e os ícones seguem as [licenças compartilhadas](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

```sh
bun docs/aulas-interativas/arquiteto/computacao/bibliotecas/basico.ts
bunx biome format --write docs/aulas-interativas/arquiteto/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-*.test.ts)
```
