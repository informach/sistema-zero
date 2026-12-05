# Isolamento das provas SQL da paleta

O CI geral `47433235856`, fonte `91dda6c80`, reprovou apenas o job `ci`, no preparo de `pinta-palette-writes.test.ts`: o banco descartável `kids_journey_pinta_palette_ci` ainda tinha cliente conectado. As duas provas da paleta, HTTP e repositório, usavam o mesmo endereço e o helper corretamente recusava a reutilização. A suíte inteira do Estúdio e os demais jobs passaram; esse resultado não é um CI geral aprovado.

## Correção e prova

Cada arquivo passa a criar um banco próprio pelo `openOwnedKidsJourneyTestDatabase`, já existente. A aplicação HTTP recebe a URL desse banco, inclusive nas partidas de teste que reiniciam o servidor e no caminho opcional de compatibilidade com predecessor. A limpeza continua esperando desconexão real e só remove o banco que a prova criou. Não se termina conexão alheia, não se relaxa a guarda e não se acrescenta espera arbitrária.

[Execução `47458055382`](https://github.com/informach/sistema-zero/actions/runs/47458055382), fonte `d2926d48f4f6e2c82f5e9296fd3631361d103cb7`, aprovada:

- Uma conexão real permanece aberta no endereço originalmente compartilhado durante a execução dos dois arquivos no mesmo processo Bun.
- Com os dois arquivos originais, as duas preparações falham com a recusa de cliente conectado: controle negativo reproduzido.
- Com os bancos próprios, sete testes passam, zero falhas. A execução foi repetida três vezes, mantendo a conexão de controle viva antes e depois de cada rodada.
- O caso opcional com uma versão predecessora não configurada foi pulado uma vez por rodada. Ele não é contado como qualificação de compatibilidade histórica.
- Tipos completos de Members e Biome passaram. Os dois blobs de fonte foram comparados antes do commit.

Não houve alteração no código de produção, em migrations ou em banco compartilhado. O PostgreSQL foi o serviço descartável do runner. O CI completo mais recente `47445765269`, sobre `faba17284`, é separado e ainda não contém essa correção de isolamento.
