# Lote 1 — contratos e persistência

Implementação e revisão do protocolo concluídas; qualificação integrada no CI/PostgreSQL ainda pendente. Não implantado.

- Novo `pensa` na aula e `lesson-pensa` no armazenamento canônico; formato `pensa_board_document` v1 sem partes.
- Escritor existente mantém autorização pela aula, identidade/geração, CAS, idempotência e confirmação dos bytes. Sem licença do Pensa livre.
- Transporte comum a tablet, perfil escolar em casa e sujeito canônico; a implementação legada não ganha um escritor Pensa.
- Limpeza e junção reconhecem a nova pasta. Migração 0327 gerada por Drizzle, adicionando enums e ampliando CHECKs sem transformar dados existentes.
- Revisão corrigiu dois pontos: comparação de enum por texto nos CHECKs gerados (valor novo na mesma transação) e validação canônica do quadro na publicação, além do envelope HTTP.
- Revisão verificou que o nome/tipo declarados correspondem ao quadro, que versões futuras não são lidas e que quadro inválido, gzip ou fingerprint divergente não geram confirmação.

Verificações locais: 35 testes Core/Members em seis arquivos; 14 testes de BFF; 16 testes do transporte escolar, incluindo Pensa. Todos passaram. O teste SQL novo verifica intenção/objeto da aula, impedimento de partes e sujeito estrangeiro; executar no PostgreSQL real do CI. Os testes de protocolo usam fontes de autoridade sintéticas, não qualificam a autoridade real do Auth.

Tipos de Members identificaram a incompatibilidade do envelope HTTP com o documento canônico; corrigida com parse do schema compartilhado, sem cast do quadro. Reexecução e tipos dos consumidores entram no gate integrado.
