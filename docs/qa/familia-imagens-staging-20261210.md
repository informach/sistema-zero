# Bases dos aplicativos em staging

F38. Sondas SSH readonly com nonce, verificação do ambiente e do serviço observaram12 serviços Bun em1.4.5 e Família, Kids e Escola emNode22.24.0. Todos responderam no SHAa61e0cc88e. Os Dockerfiles flutuantes usavam `oven/bun:1` ou `node:22-bookworm-slim`; a mesma fonte podia receber outro runtime num rebuild.

Os19Dockerfiles que usavam essas referências passam a fixar a versão observada e o digest. Os12 serviços Bun usam1.4.5; os7 BFFs Node usam22.24.0 e o instalador Bun1.4.5. As versões específicas já declaradas nos demais serviços permanecem na configuração própria.

| Imagem | Digest do índice oficial |
| --- | --- |
| oven/bun:1.4.5 | sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 |
| node:22.24.0-bookworm-slim | sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 |

Os manifests vieram da API pública do registro Docker Hub, com verificação de que o SHA256 dos bytes recebidos coincide com `Docker-Content-Digest`. O token público de leitura ficou apenas em memória. Recibos locais: `staging-runtime-receipts.json` e `runtime-image-digests.json`, na pasta operacional da revisão.

O smoke remoto deve executar os dois digests e conferir as instruções dos19Dockerfiles. A publicação e a saúde dos aplicativos compilados continuam obrigatórias: conferir apenas a imagem base não prova o aplicativo. O CI de fontes/geração segue seu Bun1.3.11; os testes de imagem e a publicação conferem os runtimes dos containers.

Atualizações dessas bases são mudanças explícitas: verificar a nova versão e o digest no registro oficial, qualificar no CI e conferir em staging antes da promoção. Produção segue seu fluxo próprio de release.

O smoke394c6d executou as duas imagens por digest, mas o check interrompeu no booleano REQUIRE_PARENT_GATE_HMAC_SECRET=1 do Kids, cujo nome parecia conter uma chave. Renomeado para PARENT_GATE_REQUIRED, conservando PARENT_GATE_HMAC_SECRET como segredo de runtime separado. Quatro testes/14asserções do launcher passaram, incluindo exigência da chave e recusa sem configuração. Nenhuma regra do check Docker foi desativada. Repetir o smoke completo após o ajuste.

GREEN99ad2c/48685574133/job149647306785: execução dos dois digests passou e os19Dockerfiles passaram no build --check, sem avisos. Workflow temporário retirado após guardar o log. Build/publicação dos aplicativos continuam pendentes desta correção.
