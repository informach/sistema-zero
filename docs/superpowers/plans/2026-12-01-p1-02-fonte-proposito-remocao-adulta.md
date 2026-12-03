# Fonte privada do propósito confirmado de remoção adulta — P1-02

> **For agentic workers:** usar executing-plans, revisar/corrigir e continuar a etapa. Não compor confirmação, purga ou worker por antecipação.

**Goal:** permitir que outro serviço consulte o propósito adulto realmente persistido pelo Auth, sem aceitar prova administrativa do navegador nem transportar o snapshot pessoal.

**Architecture:** Core/account-removal/purpose define pedido explícito operationId/targetadult e frame Auth readonly com propósito mínimo ou ausência, hash canônico e validade<=2s. Auth lê ledger confirmado real em RRreadonly, verifica record/hashes pelo leitor já existente e projeta metadados mínimos; DI/rota S2S factuais reais. Members prepara gateway+validador de correlação/hash/janela, sem DI até confirmar produtor implantado. O consumidor futuro persiste seu próprio trabalho vinculado a operationId/purposeHash e aplica política somente ao namespace adulto.

**Tech Stack:** Core/Auth/Members, Bun1.3.11/TypeScript/Elysia/Drizzle/PostgreSQL, transporte HTTP existente.

**Spec:** ADR007/008, confirmacao-remocao-adulta.md e P1-02. Confirmação ainda não está exposta operacionalmente; a fonte é somente leitura de dados reais.

## Restrições

- Pedido estrito purpose literal/operationId/targetadult, sem SID/ator/role/proof/allowDeleted/profileIds. Operação existente para outro alvo não é adotada.
- Fonte valida propósito persistido/capturehash/requesthash/case/ator/versão/tempos, depois devolve apenas recibo mínimo+capturehash/scopehash/fencedversion. Não retorna SID, razões, nomes, guardas, payload, credenciais ou financeiros.
- A aceitação administrativa é histórica e durável, não uma sessão a ser reutilizada por worker. Conta/operador podem desaparecer depois; propósito não depende de relogar ou inventar SID. Leitura não renova prazo de captura/aceitação nem materializa identidades/operações.
- RRreadonly/janela2s antes daTX/finalguard/timeout503; hash vincula request e fatos. Ausência explícita não vira permissão/estado terminal presumido. Corrupção/dependência falha não viram missing.
- Token S2S configurado obrigatório, noBearer/noXauth/no-store. SemGateway/browser/execução/cron/purga/finalização. Fato de propósito adulto não autoriza purga infantil ou outra operação.
- Gateway Members falha fechado em token/HTTP/schema/hash/request/janela/cancelamento; conserva monotonicidade e facts congelados. Apenas preparação, sem editar DI/schema/rotas Members/Gateway da frente P1-03.
- SemDDL; Auth<=0046 e Members<=0197 publicados imutáveis. SemSQLcross-service no runtime, sem testes globais locais, semprodução.

## Entregas

- [x] Contratos/canonização/fonte mínima Core e testes de correlação/privacidade/janela.
- [x] Auth port/serviço/erro/repositório/rota/DI reais; SQL positivo usa confirmação real, ausência/corrupção/TTL/clock/timeout e nenhuma mutação; HTTP registro/strictS2S.
- [x] Members port/domínio/gateway preparados semDI e testes de transporte/failclosed/semresurreição/ausência factual.
- [x] Review independente limpo, SQL252/1306/HTTP140/563/Core+gateway20/104/Biome18/diff/docs/checkpoint. Typefixnullabletest semcast/foco1/13; review035 aguarda qualificação estática.
- [ ] Publicação e checks do novoSHA. P1-02/021001/V2 operacional permanecem abertos.
