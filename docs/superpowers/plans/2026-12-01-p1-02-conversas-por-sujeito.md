# Conversas por sujeito — implementação dentro da P1-02

> **For agentic workers:** Use `executing-plans` para executar e revisar cada
> unidade. Esta frente continua a P1-02; não delegar implementação sem autorização.

**Goal:** preservar recados e separar identidade, origem, autoria e autoridade.

**Architecture:** três tabelas canônicas declarativas, portas com sujeitos
qualificados e um corte único de leitores/escritores. Migração auditada preserva
os mesmos IDs. Nenhum fallback por pedido ou dual writer.

**Tech Stack:** Bun 1.3.11, TypeScript, Drizzle/PostgreSQL, Zod.

**Spec:** `.compozy/tasks/fase1-familias/adrs/008-conversas-por-sujeito.md`, ADR007,
plano integral da fase 1 e decisões comerciais/técnicas já consolidadas.

## Restrições

- Só P1-02 nesta sessão; P1-04 em outra sessão, conforme coordenacao-frentes.md.
- Manter UUIDs reais, histórico e identidade visual de cada espaço.
- SQL/snapshot/journal somente por `bun run db:generate`; não alterar publicadas
  até Members0189. Índices apenas nas tabelas novas nesta migração.
- Sem atribuir identidade pelo catálogo, vitrine Kids ou igualdade de UUIDs.
- Nenhuma classificação em GET, preenchimento pelo autorizador atual, StudySID
  fabricado ou flag genérica para ignorar exclusão.
- Testes focados sequenciais; SQL em banco descartável próprio. Suítes globais,
  tipos e browser somente GitHub. Produção somente leituras já autorizadas.
- Não encerrar P1-02,021001 ou liberar comercial por componente preparado.

## 1. Persistência canônica e contrato de aprendizagem

Arquivos: novos `domain/conversations/learning-conversation.ts`,
`domain/ports/learning-conversation-repository.port.ts` e
`infrastructure/persistence/drizzle/learning-conversation.repository.ts`;
alterar `infrastructure/persistence/drizzle/schema.ts`. Os caminhos são relativos
a `packages/members/src`.

- [x] Inventariar somente contagens/índices reais e registrar a ADR008.
- [x] Demonstrar colisão no repositório antigo em banco próprio: RED0/1.
- [x] Definir contexto pessoal/vitrine, comandos/recibos e leitura sem IDs do
  guardião atual. A origem vem do contexto Auth, não do pedido.
- [x] Criar conversas, mensagens e watermarks com CHECKs e unicidade completos.
  Gerar migration oficial e conferir o delta; não mexer nos índices antigos.
- [x] Implementar leitura/postagem/readmark do aprendiz com namespace, ciclo de
  vida e prazo até o efeito. Postagem e watermark/ordem atômicos; nonce integral.
- [x] Provar mesmo UUID em namespaces/vitrines diferentes, troca de autorizador,
  login do criador cercado, contexto de outra pessoa, concorrência, nonce alterado,
  prazo no INSERT e terminal infantil. Preservar ordem estável e marca de leitura.
- [x] Provar upgrade populado189→nova migration sem alterar conversas antigas,
  mensagens, datas, referências ou watermarks. Regressão apropriada e review.

Evidência da unidade preparada:0190_thankful_baron_strucker, SQL145/684 e journal
3/3. Review027 resolvido e confirmado,1/1/0. Não houve DI/rota/cutover ou importação
de dados reais; as unidades2/3 permanecem obrigatórias antes de ativar o conjunto.

## 2. Escrita interna e leitura por finalidade

- [ ] Extrair SQL compartilhado onde houver a mesma regra; sem adaptar identidade
  pelo formato legado. Staff, responsáveis e jobs recebem portas próprias.
- [ ] Emitir os efeitos duráveis de entrega na mesma unidade de trabalho; worker
  usa recibo e finalidade persistida, nunca uma sessão de estudo inventada.
- [ ] Converter broadcasts e leitura de resposta da entrega, badges, relatórios,
  moderação, webhooks e histórico. Preservar idempotência e paginação reais.
- [ ] Integrar UI e BFFs com a identidade visual existente; validar leitura,
  estados, recados, erros e retomada com navegador na qualificação GitHub.

## 3. Classificação, importação e corte

- [ ] Implementar plano/preview/importação resumível por coorte e hashes; fonte
  histórica para namespace/origem. Prova com origens ausentes e conflitantes.
- [ ] Preservar IDs e timestamps exatos via SQL; comparar conteúdo e órfãos.
- [ ] Preparar freeze/drain de writers, delta final, troca conjunta e retiro dos
  antigos, com ensaio real isolado. Sem exclusão de histórico como atalho.
- [ ] Converter remoção adulta V2/terminal infantil e provar efeitos atrasados.
- [ ] Registrar verificações e corrigir review; só integrar a borda pública quando
  Auth READY, licença real e todo o conjunto de consumidores estiverem qualificados.

As três unidades são verificações internas da P1-02, não novas etapas completas
ou autorização para terminar o turno entre elas. Continuar até os aceites da
etapa e o full review previstos no plano principal.
