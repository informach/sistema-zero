# Inventário qualificado da remoção adulta — Members V4 e Hub V3

**Objetivo:** impedir que a ausência das tabelas novas no recibo seja confundida com ausência de resíduos. Este recorte não limpa arquivos nem qualifica a etapa R2.

**Desenho aprovado:** políticas novas com inventário fechado; políticas Members V2/V3 e Hub V2 permanecem exatas para replay histórico. Os pares usam o mesmo propósito e as mesmas travas existentes. Nenhum RPC ocorre sob transação.

## Destinação

- Members 0216: bindings mínimos de adulto são lápides; bindings infantis permanecem operacionais.
- Members 0217: conteúdo, unidades e filas de objetos adultos exigem resolução. Pisos e cabeças mínimos preservam o namespace; criança é separada por `subject_kind`, nunca pela conta criadora.
- Members 0218: planos, itens, decisões e cabeças são inventariados por chave física e decisão factual. Histórico adulto e não classificado exige resolução; histórico infantil permanece operacional. Planos multimembros não são apagados pelo operador. Controles e operações de congelamento são registros globais de governança, não dados pertencentes ao operador/alvo.
- Members 0219: somente guarda da fonte; não muda destinação. A integração da purga geral e dos workers com o congelamento pertence à coordenação.
- Hub 0031: bindings de publicação são lápides; conteúdo e reservas ainda existentes exigem resolução por namespace.
- Hub 0032: interações pessoais tipadas adultas podem ser apagadas; conteúdo, decisões e efeitos adultos ainda retidos exigem resolução. Bindings são lápides. Criança é operacional; legado sem prova continua ambíguo. Decisão administrativa de outro sujeito não vira dado adulto do alvo por `moderator_id`.

## Execução

- [x] Criar RED SQL: dados exclusivamente novos impedem finalização; criança de UUID igual é preservada; replay histórico conserva hash e categorias.
- [x] Executar RED SQL somente na janela serial autorizada, em bancos GUID descartáveis.
- [x] Implementar políticas e helpers de inventário, sem DDL, limpeza de arquivos ou mudança de recibos antigos.
- [x] Provar SQL dirigido, regressão dos pares e Core; Biome somente nos arquivos próprios.
- [ ] Registrar comandos/resultados/manifesto para revisão antes de qualquer publicação pela coordenação.

## Arquivos reservados

`packages/core/src/account-removal/peer-destination.ts`, testes próprios Core; `adult-removal-peer.repository.ts` e novos helpers de inventário/testes próprios nos pacotes Hub/Members; este plano. Workers, purga geral, conversas, schema e migrations ficam fora da reserva.

## Evidência local

- RED SQL Members 0/2 e Hub 0/2, antes das mudanças produtivas. Os arquivos `.tmp/removal-native-inventory-{members,hub}-red.log` preservam o resultado factual.
- Focal final Members 5/32 e Hub 2/17, todos verdes: `.tmp/removal-native-inventory-{members,hub}-final.log`.
- Regressão dos pares Members 14/85 e Hub 4/20, todos verdes: `.tmp/removal-native-inventory-{members,hub}-regression.log`.
- Core 8/34; Biome nos dez arquivos TypeScript; diff sem erro de whitespace. Sem typecheck/build/global/browser local.
- As fixtures de propósito são internas e declaradas. SQL rodou serialmente em bancos GUID removidos ao encerrar. Os workflows canônicos já descobrem os novos arquivos em `tests/db` com as variáveis existentes.
- Inclusão aditiva da tabela 0221 criada pela coordenação: `canonical_creation_retirement_receipts` só retém metadados mínimos por namespace. Nenhuma migration ou schema foi alterado por esta unidade.

## Pendências fora desta unidade

R2 e workers, destinação efetiva de resíduos, purga geral/fonte congelada, gates remotos e aceite de corte. O resultado local não encerra essas barreiras. As versões anteriores continuam próprias; não são recalculadas conforme tabelas novas.
