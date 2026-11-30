# CT03 — abertura e conflito do documento da aula

Continuação do desenho aprovado em 2026-11-29-ct03-pinta-aulas-design.md. A tela usará a autoridade existente do bloco, com raiz explícita e uma recuperação atômica no mesmo banco. A decisão entre aparelho, conta e entrega continua em decideLessonDraftSeed; não há um segundo algoritmo de prioridade ou fila de upload.

1. Preparar um adaptador de documento completo sobre lessonDocument. Adotar histórico somente por ID conhecido ou quando houver um único desenho; nunca escolher por data. Falha na leitura não significa banco vazio.
2. Ler o rascunho remoto com o transporte já qualificado. Conferir formato e protocolo antes do download. Capturar a base local antes da espera remota e exigir CAS ao substituir ou guardar a recuperação. Só reconhecer a revisão da conta depois da confirmação local.
3. Conservar a versão substituída em replaceRemembering e a alternativa remota em rememberRecovery. A troca usa swapRecovery, sem o segundo banco legado. O banco antigo fica apenas como fonte histórica de migração; nunca recebe novas escritas.
4. No conflito com editor montado, exigir save=true antes de qualquer leitura/troca/marca. Se falhar, manter a instância e sua edição viva. Após gravação confirmada, preservar a alternativa e aplicar a regra existente de primeiro contato. Nunca engolir a falha e remontar por cima.
5. Provar abertura a frio, raiz com peça mais recente, migração ambígua recusada, versões futuras sem download, troca atômica, erro de disco e edição de outra aba durante o download. Usar a persistência e o codec reais; todos os testes e tipos no GitHub.

Esta etapa prepara a ligação do host. Modelo inicial imutável, todos os consumidores e captura de arquivo da edição viva continuam requisitos da CT03 antes da ativação única final.
