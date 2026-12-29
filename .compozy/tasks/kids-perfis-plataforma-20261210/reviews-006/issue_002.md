---
status: resolved
file: packages/hub/src/application/showcase/showcase.service.ts
line: 370
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Revalidar o destino nos retornos de reservas já finalizadas

## Review Comment

existingSource passou a verificar a coorte atual, mas os retornos de prepareStudioPublication/finalizeStudioPublication podem recuperar uma reserva finalizada e devolver a thread anterior sem conferir o destino atual. reservationView projeta esse resultado diretamente. Os caminhos de finalização dos projetos de aula e livres também devolvem o resultado do repositório sem uma conferência equivalente.

A reprodução pelo pipeline HTTP publicou um projeto livre na faixa Visionário, mudou a faixa pessoal para Realizador e repetiu a preparação da mesma intenção: a resposta foi finalized com a thread e o canal do mural Visionário, apesar de o destino atual já ser Realizador. A consulta de portfólio aprovada pelo usuário pode mostrar jogos públicos antigos; este retorno é de uma operação de publicação e não deve abrir o contexto da conversa antiga nem afirmar que a intenção terminou no destino atual.

Revalidar a thread/canal recuperados em todos os retornos finalized/retired/deduplicados, ou vincular a intenção ao destino de modo verificável. Quando a faixa mudou, preservar o histórico e solicitar uma nova intenção para o destino permitido, sem mover conteúdo automaticamente. Cobrir preparação e finalização repetidas após mudança de faixa.

## Triage

- Decision: `VALID`
- Notes: Corrigido com channelId no hash semântico da intenção e assertPublicationDestination nos retornos de reservas e finalização. Revalidação HTTP fresca no serviço real: publicação e replay na mesma faixa permanecem 200/deduped; após trocar Visionário por Realizador, prepare de finalized/retired retorna 403 POSTING_NOT_ALLOWED e finalize/dedup de finalized/retired retorna 409 CONCURRENCY_CONFLICT, sem thread no corpo. O histórico não é movido. Script externo: $env:TEMP/sz-l7-revalidate-issues001-002.ts, exit 0. Fonte não foi alterada pelo revisor.
