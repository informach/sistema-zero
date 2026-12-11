# Publicação das quatro ferramentas em staging

Solicitação: implantar em staging e manter o código na branch staging local e remota.

## Candidata e integração

- Código candidato: `3ca3f4038cc2086d8a5c4fac0df3670388245b6d`.
- Base remota integrada: `a61e0cc88e202713382f2b419b3cd511c374cf3a` (PR #342).
- A junção preserva a entrega Kids da outra frente e os ajustes finais das ferramentas.
- Os conflitos de cenários de mapa usam o helper idempotente validado em staging, conservando
  a ausência do seletor de nível. Estudo normal e prévia editorial têm testes distintos.
- A leitura de celebração conserva `source=course` e recebe também o orçamento de leitura do
  Kids. A leitura de paleta continua usando a união de curso e faixa.
- Não há SQL de migration nem mudança de schema adicionais em relação à base remota.
  As migrations 0315/0316 da implementação já fazem parte dessa base, junto das 0317/0318.

## Verificação antes da publicação

424 testes focados passaram após a junção: 182 Members, 46 member-shell, 9 Kids,
71 Core, 5 de edição/gravação Pensa e 111 das guardas de CI/entrega.
Biome dos arquivos conciliados e diff-check passaram. Nenhum limite de teste foi ampliado.

O merge do PR #340 dispara o CI completo da staging. Só o job canônico `deploy-staging`,
após todos os gates, publica os serviços afetados. O SHA final e a seleção exata são os
do recibo desse workflow. Core e bibliotecas compartilhadas alcançam backends e BFFs;
Members, Gateway e os consumidores Família/Kids/Escola estão entre os fluxos a conferir.
Nenhuma origem, variável ou configuração de produção será alterada por esta solicitação.

## Sequência e recuperação

1. Preservar a onda de staging já em andamento; a próxima execução aguarda na fila existente.
2. Integrar pelo merge commit do PR, sem force-push. Atualizar um checkout local próprio de
   staging por fast-forward, preservando o checkout e os arquivos locais da outra frente.
3. Aguardar CI e a onda canônica, incluindo healthchecks e retirada das réplicas anteriores.
4. Conferir os deployments publicados pelo SHA do workflow e exercitar as ferramentas no
   ambiente de staging: abrir, editar, guardar e reabrir; conferir Família e faixa do perfil.
5. Registrar medidas e condições de navegação do ambiente anterior estável e do publicado,
   distinguindo primeira abertura de uso aquecido. A janela com versões em transição não
   constitui uma comparação de desempenho válida.

A recuperação de código usa os deployments saudáveis anteriores e a base remota registrada,
mantendo as regras canônicas de rollout. Não há reversão automática de dados nem exclusão de
trabalhos. Uma falha interrompe a sequência e é diagnosticada antes de qualquer repetição de POST.
O recibo do CI e as versões lidas do Railway constituem a evidência da publicação; a conclusão
depende também da conferência funcional. Produção está fora desta entrega.
