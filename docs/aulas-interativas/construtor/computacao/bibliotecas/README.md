# Computação • Construtor • Básico

Na Feira das Invenções, crianças de 9 e 10 anos organizam as bancas, montam e testam uma cabine de fotos, comparam fontes e montam um manual ilustrado. Cada atividade tem três rodadas em sequência e termina com uma pergunta para explicar a estratégia.

## Cobertura do nível

| Atividade | BNCC | O que observar |
| --- | --- | --- |
| A planta da feira | EF04CO01 e EF04CO02 | Localiza uma célula e muda o registro da banca certa sem trocar a identidade. |
| A lista muda | EF05CO01 | Insere, retira e reordena os itens. |
| Por dentro da cabine | EF05CO05 | Relaciona entrada, processamento, armazenamento e saída às peças. |
| Cabine em teste | EF15CO06 e EF05CO05 | Prevê e compara o que a cabine exibe e salva quando uma peça falha. |
| Quem publicou? | EF04CO08 | Localiza a origem de uma afirmação e verifica se a segunda fonte fez uma observação independente. |
| Manual da feira | EF04CO06 | Combina texto e figuras, revisa uma instrução e cria a capa do guia. |

O básico contempla as sete habilidades previstas nos três eixos. Das 28 referências da faixa, 11 pertencem ao intermediário e 10 ao avançado. A área do adulto apresenta as evidências e sugere práticas complementares. As páginas são fictícias e a simulação não usa a câmera do aparelho.

## Publicação e verificação

1. Importar [basico.json](./basico.json) no Admin com a chave `computacao-construtor-basico`. Conferir as seis atividades e a variante **Explorar a feira**. [mapa-basico.json](./mapa-basico.json) documenta a ordem, os códigos e as evidências para consulta.
2. Revisar e publicar as atividades e a biblioteca. Vincular a biblioteca inteira à trilha de Computação do Construtor e publicar a trilha. Testar a entrada e a volta à trilha com um perfil autorizado.
3. Conferir a retomada após a segunda rodada, inclusive em outro navegador. As estrelas dependem da confirmação da API de tentativas. Uma falha permite repetir a gravação. O modo **Explorar** após o terceiro teste da cabine e as repetições preservam o total de 18 estrelas.
4. Verificar a abertura do painel da BNCC e os controles de voz se o perfil tiver narração. Ao usar o manual, editar o título e baixar a imagem. As escolhas da capa, as preferências e os rascunhos ficam no navegador por aluno, biblioteca e revisões. Em outro dispositivo, a conclusão libera o guia com a capa padrão.

## Manutenção

O [roteiro da feira](../../../../../packages/community-kids/public/computacao-construtor/roteiro.json) fornece os textos das rodadas e os objetivos. Manter alinhados os identificadores das respostas em `jogos.js` e `gerar.ts`, as fichas do [painel compartilhado](../../../../../packages/community-kids/public/computacao-explorador/bncc.html) e os testes do Core. As fontes e os ícones seguem as [licenças de Computação](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/construtor/computacao/bibliotecas/gerar.ts
bunx biome format --write docs/aulas-interativas/construtor/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-*.test.ts)
```
