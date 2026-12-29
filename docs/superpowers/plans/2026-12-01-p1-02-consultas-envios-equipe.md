# Consultas nativas dos envios da equipe — P1-02

> **For agentic workers:** usar executing-plans; implementar, revisar e corrigir nesta sessão, continuando a etapa principal autorizada.

**Goal:** fornecer listagem e detalhe paginado de broadcasts nativos para substituir as consultas que ainda expõem conta criadora no diretório legado.

**Architecture:** port existente recebe list/detail. Reader PostgreSQL readonly usa a própria autorização read atual da equipe, com janela até a projeção final. Lista por cursor UTC6/UUID; destinatários por UUID, nomes públicos e status/motivo/namespace explícito. Agregações em lote evitam N+1. A confirmação continua exclusiva do autor e exige manifesto da prévia/detalhe atual.

**Tech Stack:** TypeScript/Zod, PostgreSQL/Drizzle/Bun1.3.11; sem DDL.

**Spec:** ADR007/008; envios-duraveis-equipe.md; leitura global da equipe já existente no fluxo anterior. Nenhuma concessão institucional ou formação comercial de público.

## Entregas

- [x] Contratos estritos de consultas/cursors e DTOs públicos sem provas/SID/custódia/origem/pagador.
- [x] Extrair a validação pura da linha do ledger sem mudar as condições do worker. Reader RRreadonly, próprio staffread, cercas/prazo/timeout, agregações por lote e paginação estável com UTC6.
- [x] Serviços validam/capturam antes de rede e conservam correlação/prazo. Read global não concede manage sobre envio de outro autor. Sem DI/rotas/cron.
- [x] SQL real: paginação em empates de microssegundos/UUID, cursor e ausência de repetição, resumo antes de cursor/filtros, status/motivos/read real, leitura por outra pessoa da equipe sem confirmação, privacidade, corrupção/expiry, nenhum efeito porGET.
- [x] Regressões focadas, revisão independente/correções, Biome/diff e guias/checkpoint/execução. Staging, tipos/globais no GitHub. Não encerrar P1-02/021001 ou liberar promoção do journal.

Evidências: arquivoSQL26/106; regressãoSQL288/1286 em2 arquivos; serviço8/38, regressão28/119 em10 arquivos. Revisão independente limpa; semDDL/DI/rotas/cron. Guia consultas-envios-equipe.md. Qualificação remota própria apóspublicação; P1-02/021001 e gatejournal abertos.
