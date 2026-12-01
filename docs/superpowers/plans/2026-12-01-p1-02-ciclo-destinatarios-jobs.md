# Estado atual dos destinatários para entregas duráveis — P1-02

> **For agentic workers:** usar executing-plans, implementar nesta sessão e
> revisar/corrigir antes de publicar; continuar a etapa principal autorizada.

**Goal:** permitir que o worker confira o estado atual dos perfis sem reutilizar
uma sessão de professor ou criar uma credencial infantil fictícia.

**Architecture:** contrato Core/learning-identity exclusivo de conversation_delivery
correlaciona operação e seleção de até50 perfis. Auth devolve fatos mínimos em
snapshot readonly com janela<=2s, protegido por token S2S configurado. Members
terá gateway/captura preparados; o futuro worker deverá conferir o comando
confirmado real no seu ledger antes de produzir qualquer efeito.

**Tech Stack:** Bun1.3.11, TypeScript/Zod, Elysia, PostgreSQL/Drizzle; sem DDL.

**Spec:** ADR007/008; destinatarios-atuais.md e conversas-por-sujeito/unidade2.

## Regras

- Fatos não são aprovação de job, licença, classificação histórica ou grant de
  atendimento. Auth não conhece o ledger Members: a validação do propósito
  durável confirmado será responsabilidade do worker, sob locks e antes do efeito.
- Request estrito purpose=conversation_delivery, operationId UUID e profileIds
  únicos1..50. Sem ator, SID, papel, allowDeleted ou qualquer booleano de autoridade.
- Source fixo, request ecoado, registros ordenados com ausência explícita,
  checkedAt/validUntil<=2s e digest versionado request+records. Perfil contém só
  id/origem/status/admission/detailsVersion/createdAtSQLUTC6/custody nullable.
  Sem nome, email, telefone, DOB, usuário criador, pagador ou lista de guardiões.
- Estado archived/pending/missing é devolvido intacto para o worker negar a
  entrega ou encerrar a pendência; não criar ou reativar perfil. Criador bloqueado
  ou ausente não exclui a criança. Não converter custódiaNULL em família.
- Auth usa token interno configurado e recusa Bearer/x-auth/no-store. Não é rota
  pública do Gateway. Snapshot readonly e prazo até depois da projeção; timeout
  não produz fatos vazios. Nenhum HTTP ocorrerá sob locks do futuro worker.
- Extrair somente o SQL puro da custódia (alias p), compartilhado com diretório
  da equipe; manter sua projeção e digest v1 exatamente iguais. Não reutilizar
  prova staff ou o bootstrap de coorte como propósito do job.
- Members valida pedido/operação/seleção/hash/janela e congela cópia antes de
  retornar. Falha deixa job pendente para retomada; nunca fabricar inexistência.
  Sem DI do gateway até confirmar produtor realmente implantado.
- Migrations Auth0044/Members0196 imutáveis, sem alterações de schema, grants,
  mensagens, filas operacionais ou consumidores públicos nesta preparação.

## Entregas e provas

- [x] Core: schemas/canonização e testes de propósito, seleção, limites, ordem,
  privacidade, correlação, janela e ausência explícita.
- [x] Auth: port/serviço/repositório/rota/DI reais, erro503 próprio; compartilhar
  custodySQL preservando protocolo do diretório. SQL/HTTP de criador ausente/
  bloqueado, UUIDigual, archived/pending/missing, µs/NULL/sem efeitos, limite50,
  prazo/timeout e fronteira privada. Sem alegar prova de remoção física V2.
- [x] Members: port/captura/gateway semDI e testes de operação/seleção trocadas,
  hash/forma/prazo, mutação externa e falha sem fallback.
- [x] Regressões focadas Core/gateways, Authfamília e HTTP, Biome/diffcheck,
  revisão independente/correções e docs/checkpoint/execucao; staging. Tipos/
  globais/browser no GitHub. Worker/broadcasts/V2/licença/UX/corte continuam abertos.

Evidências: Auth208/1009, foco6/36, HTTP137/536; Core/4gateways34/168,
novos8/35. Revisão independente limpa; Biome/diffcheck. Review031 de fixtures
do diretório foi corrigido em commitisolado e confirmado nas lanes antes
reprovadas46658085737. SemDDL/worker/efeitos/consumidorDI. NovoSHA terá sua
qualificação remota própria.
