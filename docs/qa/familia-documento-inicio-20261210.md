# Sessão documental no Início

F40. A conta de teste entrou legitimamente pelo navegador conectado. O Início abriu, mas as duas leituras de uso e as duas de limites dos filhos retornaram409. Os cartões mostraram semana/tempo indisponíveis. Não foram coletados cookies, credenciais ou identificadores nominais para este recibo.

As rotas usam `currentParentProfile` e exigem a sessão documental regular antes de consultar a guarda no Auth. `sessionFetch` lê a meta `sz-session`, que só era publicada nos layouts de Minha família, bibliotecas, cursos/oficinas e Mural. O Início, que também chama essas rotas, não a publicava.

A meta passa para o layout autenticado comum, usando a régua existente `parentSessionOf` sobre a sessão já carregada. As quatro publicações internas repetidas saíram; Bilhete conserva sua publicação porque fica fora desse layout. Não há RPC adicional nem relaxamento de autorização. Os limites de guarda e a recusa de documentos de outra sessão permanecem nos serviços/BFF.

Reprodução local com Bun1.3.11: o layout de produção e o cartão real, com transporte `sessionFetch` e régua documental reais, não conseguiam mostrar25min antes da alteração. Depois, o mesmo caso recebe200 nas duas leituras e mostra o tempo. Ao trocar a sessão autenticada simulada no transporte, o documento original continua recusado409/SESSION_CHANGED. Outros dois casos confirmam ausência da prova para suporte e sessão sem sid verificado. Somente serviços remotos e invólucros visuais estão substituídos, em subprocesso isolado.

Comando focal: `bun --no-env-file test tests/home-document-session.test.ts tests/child-week-unavailable.test.tsx tests/child-week.test.ts`, no pacote Família:7testes externos passaram; a fixture isolada executou3casos. CI remoto, publicação e reconferência autenticada no navegador continuam necessários. O conector parou de responder às leituras seguintes; nenhuma medida autenticada posterior foi inventada.

Integração concorrente: staging avançou para d1093518ea (PR343), com ajuste equivalente dos helpers Pinta. Merge3d4c9d0e86 preserva o helper já qualificado nos60cenários, inclusive expansão idempotente após troca de camada, e incorpora o plano recebido. A árvore produtiva desse merge é a mesma de b6af, além da documentação recebida.

CIb6af: SQL48686893826 passou todos os13grupos; interfaces48686902452 passou. O completo48686890740 ainda estava em execução. O job149651904517 falhou antes dos testes por download parcial do Chrome no servidor Google: curl92/HTTP2 INTERNAL_ERROR. Tentativa de retomar só esse job foi recusada porque a rodada ainda estava em execução; não houve retomada nem supressão do check.

Cloudflare: o usuário orientou continuar sem login por enquanto. As leituras públicas/CLI disponíveis continuam; a auditoria anterior do painel não substitui uma leitura autenticada atual.
