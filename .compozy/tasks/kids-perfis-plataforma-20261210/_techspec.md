# Kids por perfis pedagógicos

A proposta completa está no plano e na conversa aprovada. Implementação em lotes com revisão de cada lote; nenhum lote parcial autoriza implantação.

## Lote 1 Contexto e preferências

GET /members/kids/platform-context usa a identidade própria canônica (suporte somente leitura permitido) e a faixa pessoal, nunca a da turma. Retorna presentationBand e state, sem nascimento/datas da mudança, XP, celebração ou concessão. Borda JWT declarativa e BFF privados. UI usa leitura independente da gamificação.

PUT /members/preferences passa a aceitar {platform: {version:1, trackView?, largeControls?, reducedMotion?, ranking?, goal?, age25NoticeDismissed?}} ou {platform:null}. Nenhum comando escolhe sujeito/faixa/direitos. Plataforma ocupa namespace platform no envelope JSONB já existente, independente de tools e da paleta; sem nova migration. Atualização atômica preserva campos futuros e outros namespaces; versão futura recusa downgrade. GET não grava defaults. UI de escolhas pertence ao lote de páginas internas.

O contrato do lote 1 não implementa ainda a política comunitária nem ranking. Essas políticas são lote 5 e bloqueiam publicação da admissão ampliada. Não confundir preferências com permissões.


## Lote 2 — Início

Revisar somente diff não commitado desde dc55aec292: home-data, home-model, HomeEntry, HomeRetry, page, FaiscaHome, live-today e testes. Agregação readonly de cursos, tentativas e metadados de criações (sem blobs ou abertura de editor). Diferenciar ausência confirmada, retomada, conclusão e leitura incompleta; proposta inicial usa oferta curricular real, curso fora de trilhas continua acessível. Estado em aparelho permanece nas galerias. Preferência guided/explore só ordena ações. Informação opcional de comunidade e rótulo de faixa sob Suspense. Prazo curto para transporte do Início e live catalog. Pensa nativo de criação livre depende da integração publicada da frente de editores no lote 6; não copiar worktree sujo. Lotes 3–6 permanecem fora deste review.
