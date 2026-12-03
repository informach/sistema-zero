# Inventário de remoção adulta: Members V4 e Hub V3

As políticas novas acrescentam categorias obrigatórias às tabelas de namespace. Não alteram os recibos Members V2/V3 ou Hub V2: o replay conserva política, categorias e hash originais. A qualificação histórica usa o inventário daquela versão; não acrescenta categorias novas a um recibo já aceito.

Um resultado `peer_purged` registra o trabalho do par. Só a destinação qualificada permite avançar: conteúdo, auditoria privada ou objetos pendentes em `requires_resolution` continuam impedindo a finalização. Este recorte não confirma exclusão em R2, não executa limpeza externa nem ativa a remoção em ambiente.

## Members

| Tabelas | Destinação neste recorte |
|---|---|
| `learning_creations`, `learning_pinta_causal_units` | Conteúdo adulto: `requires_resolution`; permanece intacto. |
| `learning_pinta_causal_objects`, `learning_studio_sealed_objects` | Filas adultas pendentes: `requires_resolution`; não apagar a fila sem confirmar a destinação externa. |
| `learning_creation_inventory_floors`, `learning_studio_sealed_heads` | Metadados mínimos de namespace: `namespace_tombstone`. |
| `creation_subject_bindings` | Vínculos mínimos adultos: `namespace_tombstone`; não concedem acesso nem restauram conteúdo. |
| `canonical_creation_retirement_receipts` (0221) | Recibos mínimos adultos: `namespace_tombstone`. Um recibo não sobrepõe objetos ainda presentes nas filas. |
| `creation_history_plans`, `creation_history_items`, `creation_history_heads` | Chaves físicas, contagens, UUIDs e hashes mínimos: `namespace_tombstone`. Não classificam a obra pela audiência. |
| `creation_history_decisions` | Decisões adultas ou sem classificação: `requires_resolution`, pois o registro pode conter referência livre de revisão. Decisão infantil permanece operacional. |
| `creation_source_controls`, `creation_source_operations` | Governança global. Não pertencem ao alvo da remoção por terem sido operadas por ele; não apagar nem alterar o controle ou a auditoria pelo `actor_id`. |

As tabelas canônicas são filtradas por `subject_kind` e ID do sujeito. `creator_account_snapshot_id=A` não torna infantil um dado pertencente ao adulto A. Os registros infantis cujo perfil tenha UUID A permanecem e entram em `creation_child_operational_records`. Outros perfis com criador A também não são apagados. O inventário de histórico físico é metadado retido: um plano com vários sujeitos não é apagado pelo operador nem por conter uma chave A.

As guardas da migration 0219 continuam intactas. Integração da purga geral com congelamento e execução dos workers são unidades separadas da coordenação.

## Hub

| Tabelas | Destinação neste recorte |
|---|---|
| `reactions`, `read_state`, `mutes_bans`, `general_moderation_seen` | Apagar somente `adult_account` do alvo sob a mesma trava de sujeito. Preservar `learner_profile` de UUID igual. NULL legado continua separado e retido. |
| `learning_publication_subjects`, `general_content_subjects` | Vínculos mínimos adultos: `namespace_tombstone`; a existência do conteúdo correspondente continua sendo verificada separadamente. |
| Threads, comentários, anexos, denúncias, recursos e reservas com vínculo adulto | `requires_resolution`. Conteúdo infantil qualificado é operacional; o legado sem prova não recebe namespace inventado. |
| `general_moderation_decisions` | Auditoria privada do sujeito adulto e decisões sem prova atribuível: `requires_resolution`. O operador de moderação não é proprietário dos dados do sujeito atingido. |
| `general_moderation_outbox` | Efeito adulto retido: `requires_resolution`, inclusive enquanto a destinação do payload ainda não tiver sido qualificada. Nenhuma decisão/efeito é apagada por este recorte. |

Vínculos de thread contraditórios entre publicação e conteúdo geral são uma categoria explícita de resolução; não se escolhe silenciosamente uma fonte. As categorias infantis são contagens de registros preservados, não contagens de pessoas.

## Provas e limites

Os testes próprios usam PostgreSQL descartável, migrations reais e recibos persistidos. A janela do propósito nesses ensaios é uma fixture interna declarada, não a fonte Auth real. Os testes dos pares mantêm as provas existentes de correlação do propósito, concorrência, expiração com rollback e replay histórico. O CI global, a autoridade integrada e o aceite da remoção continuam obrigatórios.
