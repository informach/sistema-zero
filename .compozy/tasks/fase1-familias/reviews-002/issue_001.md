---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/parent-controls.repository.ts
severity: medium
author: codex
provider_ref: spec_identidade_instituicoes
---

# Issue 001: Escrita aguardando lock ultrapassa validade da autoridade

## Review Comment

O serviço validava a resposta atual do Auth, mas devolvia apenas a requisição. O repositório perdia validUntil e podia concluir um UPSERT depois de esperar um bloqueio por mais de dois segundos. Isso convertia uma autorização curta numa permissão de duração indefinida para aquela escrita.

## Resolution

O prazo e a versão são preservados até a persistência. A transação local limita espera por lock, serializa a primeira gravação, adquire a linha e verifica a validade depois dos locks e depois do UPSERT. Expiração ou timeout devolve indisponibilidade e provoca rollback integral. Não há consulta externa sob lock nem renovação implícita. Controles e uso revalidam o prazo antes de devolver leituras privadas.

RED: uma gravação aguardou lock real e terminou salva com o prazo vencido. GREEN: seis testes SQL, 16 asserções, incluindo duas conexões e uma espera dentro de um trigger do UPSERT; valor e autor anteriores preservados. Relógio controlado avança após a espera ser observada em pg_stat_activity, sem sleep. Aplicação/HTTP/transporte: 32 testes, 106 asserções. Revisão independente conferiu o delta sem novos achados. Código permanece fora do push até a API produtora Auth estar implantada na staging; não é qualificação global nem encerramento da fase.
