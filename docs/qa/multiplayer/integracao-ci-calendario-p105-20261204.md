# Prova financeira da compra familiar no CI

O CI geral `47445765269`, fonte `faba17284`, reprovou no produtor de teste `serve-canonical-period-for-p105.ts`. A implementação simulada criava a assinatura sem registrar a observação explícita de cobrança agora exigida por Payments. A criação retornava 500 antes de testar o calendário. A falha não veio do kernel ou dos adaptadores Multiplayer.

## Correção

O produtor fornece as observações da primeira cobrança e da renovação usando `parseCreatedCharge`, o parser real do provedor. A referência vem do pedido recebido, o valor vem da criação e os dois identificadores permitidos mantêm suas datas distintas. Cobrança desconhecida, consulta antes da criação e método diferente de cartão continuam recusados. O calendário continua indisponível até o comando próprio do teste.

Não houve alteração em Payments de produção, na liquidação, nos direitos ou no comportamento padrão do fake. O banco foi exclusivamente o PostgreSQL descartável do runner.

## Evidência

- [Execução SQL `47460031088`](https://github.com/informach/sistema-zero/actions/runs/47460031088), fonte `4013f48d3937776ece72e2481c5e6272e72e559f`: o produtor anterior reproduz o erro de observação ausente; o corrigido aprova 69 testes, 556 verificações e zero falhas nos dois arquivos canônicos da compra familiar. Auth, Members e Payments são reais; somente o provedor externo é simulado.
- [Execução `47459683230`](https://github.com/informach/sistema-zero/actions/runs/47459683230), fonte `69a5a013b79967d0c21ab05ba11f2e270740694c`: tipos completos de Payments e Funnel, além do Biome global, aprovados. O job SQL dessa primeira execução parou por usar `rg` indisponível no runner, depois do controle negativo. A segunda execução corrigiu o comando da bancada e executou a prova positiva; o blob do produtor é idêntico nas duas.
- Blob da fonte comparado com a árvore local antes do commit: `d9cb10d43335770e2574b3a204d183f3e7360488`.

O CI geral anterior permanece reprovado. Estas provas qualificam a correção específica, não representam uma nova execução completa aprovada nem encerram qualquer MP.
