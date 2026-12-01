---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/adult-removal-peer.repository.ts
line: 76
severity: high
author: codex
provider_ref: adult-removal-v2-integrated
---

# Catálogo mutável não prova o namespace histórico de uma linha

Members usa courses.audience atual para apagar progresso, evidências, tentativas,
certificados sem sujeito e avaliações. Hub deriva espaços/canais/tópicos atuais
para apagar reações, leituras e bloqueios. Perfil Kids legado pode ter o mesmo
UUID da conta adulta; reclassificar curso/espaço antes da purga apaga o histórico
infantil. Nem a audiência atual nem o criador são prova de autoria histórica.

Usar sujeito/namespace histórico imutável. Preservar registros ambíguos com
revisão explícita; não fabricar classificação pelo catálogo atual. No Members,
considerar learning_lesson_subjects. No Hub, a audiência histórica de appeals
é uma prova diferente: não remover esse discriminador correto. Provar com
reclassificação Kids→adult, UUID igual e certificado legado sem sujeito.

