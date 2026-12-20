# Computação · Explorador · Básico

A **Vila dos Comandos** reúne seis missões para crianças de 7 e 8 anos. Cada missão tem três rodadas em sequência. A criança pode apontar, tocar ou usar o teclado, acompanhar a execução e refazer uma escolha. No fim de cada missão, o Zappy convida a criança a mostrar ou explicar o que descobriu.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| O carteiro da praça | Programa movimentos em uma malha de três por três e identifica o destino pelo sino depois da pintura. | EF02CO01 e introdução a EF02CO02 |
| O mapa sem enfeites | Retira detalhes e compara dois mapas que preservam a pista da entrega. | EF02CO01 |
| Duas máquinas na oficina | Escolhe comandos da impressora e do carrinho, acompanha o resultado e corrige uma instrução. | EF02CO03 |
| O que dá para tocar? | Usa o teclado, cria uma imagem no programa e recupera a figura depois de trocar a tela. | EF02CO04 |
| A escola e a praça | Escolhe foto e gravação conforme a finalidade. A simulação usa imagens e sons locais, sem acessar sensores. | EF02CO05 |
| O número sem legenda | Interpreta o mesmo número como idade ou temperatura com a ajuda da fonte e da unidade. | EF03CO04 |

O básico trabalha cinco habilidades principais. A repetição contada de EF02CO02 continua no intermediário.

## Cadastro e conferência em staging

1. No Admin, importar [basico.json](./basico.json) como biblioteca com a chave `computacao-explorador-basico`. Conferir as seis atividades, as variantes **Explorar a vila** e os critérios. Revisar e publicar as atividades e a biblioteca. [mapa-basico.json](./mapa-basico.json) documenta a sequência e fica fora do importador.
2. Incluir a biblioteca inteira na trilha de Computação do Explorador, publicar a trilha e confirmar o acesso com um perfil da faixa. A seta do mapa retorna à trilha.
3. No carteiro, experimentar as três ordens de duas setas para a direita e uma para cima. Voltar após a segunda estrela e conferir se a rota reaparece com as cores novas. Na oficina, trocar a primeira ordem e desfazer a edição. No computador, carimbar uma figura e recuperar o mesmo desenho depois de trocar a tela.
4. Conferir **Ouvir**, **Parar**, **Dica** e o controle da narração automática em **Para o adulto**. Ao concluir, reabrir a biblioteca e conferir as 18 estrelas. Jogar novamente preserva o total.

O Kids confirma as estrelas pela API de tentativas. A rota e o carimbo da segunda rodada são recuperados pelo identificador da etapa. Os comandos ainda em edição, o histórico de desfazer e a preferência de narração ficam no navegador, separados por aluno, biblioteca e revisões. Se o envio falhar, a criança pode repetir a gravação.

## Manutenção

O [roteiro](../../../../../packages/community-kids/public/computacao-explorador/roteiro.json) reúne as falas, pistas e perguntas. O mapa usa [o componente de Computação](../../../../../packages/community-kids/src/components/kids/computacao/mapa.tsx) e a narração do Zappy. As fontes Baloo 2 e Nunito e os ícones Lucide seguem as [licenças usadas em Computação](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Para gerar, validar e testar na raiz do repositório, execute

```sh
bun docs/aulas-interativas/explorador/computacao/bibliotecas/gerar.ts
bunx biome format --write docs/aulas-interativas/explorador/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-explorador.test.ts tests/computacao-faisca.test.ts)
```
