# Cenários do Pinta após a apresentação por faixa

F39. No CI1af5ef/48681034778/job149633653177,18cenários de mapas falharam em desktop/toque. Os traces e screenshots mostram dois estados válidos da interface que o helper não reconhecia:

- Na faixa Inventor e nas seguintes, o mapa já abre completo e não tem botão de expansão das opções. O checkbox real de contornos exatos está disponível.
- A barra já expandida mostra “Recolher ferramentas”; três fluxos tentavam clicar novamente em “Mais ferramentas”. Um deles esperava180s por esse botão ausente.

`expandPintaMapOptions` agora espera a grade real do mapa, abre o disclosure quando existe e confere uma opção avançada real. A expansão da barra é idempotente em `expandPintaMapTools`, reutilizada pelos três fluxos após trocar de camada. Os asserts de pixels, propriedades, histórico, cancelamento e reabertura e os prazos dos casos permanecem.

A rodada dedicada usa a mesma configuração completa de cenários do Pinta, sem retries. Reaproveita o kernel do CI1af5ef apenas depois de conferir seus bytes contra o hash fixado, ABI e fingerprint das fontes atuais pelo verificador oficial. Isso não é alegação de uma nova compilação do kernel. A prova dos cenários corrigidos está em andamento no workflow48685871885, SHAb5e405a3ad.

GREENb5e405/48685871885/job149648345486:60cenários passaram em2,6min, desktop e toque, sem retries. O verificador confirmou o kernel atual (WASM c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6; fontes8e4d1b8af36d6bad2686e83370b231b53e7eb9be9a6bd0921e41ed4b5c431893). Workflow temporário retirado após guardar o log. O CI acumulado da árvore final e a publicação continuam necessários.
