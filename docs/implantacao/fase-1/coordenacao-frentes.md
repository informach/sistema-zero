# Coordenação das frentes — fase 1

Decisão da direção em 01/12/2026: outra sessão pode executar a P1-04 enquanto a
sessão atual continua a P1-02. Cada frente conclui a própria etapa, revisa e
corrige os achados antes de assumir outra. Continua obrigatório o full review
integrado ao final. Paralelismo não altera critérios de aceite ou libera venda.

## Integração em 01/12/2026

Os commits P1-04 `3c15ddc2d` e `f0b43a29c` foram incorporados por fast-forward
pela sessão P1-02, sem conflito com seu trabalho local. O CI de tipos do commit
integrado `85d530e82` (run `46609368261`) identificou pendências da P1-04 no
Catalog: `tests/family-pricing-schedules.test.ts:229` recebe `number | undefined`;
`tests/proposta/p1-04.test.ts:145,180,184,185` usa respostas `unknown` sem validar
os respectivos contratos. A frente P1-04 deve corrigir e qualificar esses testes;
esta sessão não alterou os arquivos comerciais. O mesmo CI apontou três IDs de
fixture possivelmente ausentes no teste de inbox Members, tratados na P1-02.
Esses registros não constituem aceite ou fechamento de nenhuma das etapas.

Após integrar as correções P1-04 `474f9431f` e publicar o componente parental
`bea5ad62b`, os grupos de tipos aprendizagem, identidade/comunidade e financeiro
passaram no run `46612746818`; interfaces ainda em andamento na consulta. Isso
qualifica a correção dos erros citados nesses três grupos, sem presumir o aceite
integral da P1-04. A publicação Morada `1ecf3ae13` foi incorporada sem conflito;
esta frente não alterou sua implementação.

| Frente | Escopo autorizado | Limite |
|---|---|---|
| Sessão atual | P1-02: família durável, responsáveis, admissão e separação entre aprendiz, origem e autorizador | Integração completa dos consumidores e remoção preservando o perfil; P1-02 permanece aberta. |
| Outra sessão | P1-04: preço versionado, catálogo e cotações | Aproveitar código parcial; concluir o contrato Catalog/Core, persistência, APIs, provas e review previstos no plano. Sem iniciar checkout ou cobrança. |

## Trabalho separado e integração

- Usar um checkout/worktree próprio. A sessão P1-02 trabalha em
  `C:/Users/tocha/projects/sistema-zero-fase1-20261129`; não alterar seus arquivos,
  índice, HEAD ou trabalho local. Os checkouts original e de revisão também
  não devem ser usados para descartar ou sobrescrever trabalho preservado.
- A base da execução é a staging atualizada. O plano compara a proposta com a
  main congelada, mas o levantamento já identifica o que existe na staging.
  Ler plano, proposta, levantamento e evidências da P1-04 antes de implementar.
- A P1-04 é dona do Catalog e dos contratos comerciais específicos em
  `core/family-commerce`. Mudanças em contratos de identidade, autorização,
  aprendizagem, configuração do Gateway ou composição do Members exigem
  coordenação com a P1-02; não alterar esses arquivos para fabricar dependências.
- Registrar migrations somente pelo gerador oficial do serviço dono. Não
  sobrescrever journal/snapshot com versões antigas nem alterar migration
  publicada. Alteração necessária em outro serviço precisa de coordenação.
- A P1-04 ainda não publica ofertas reais, aceita hipóteses financeiras pela
  direção nem executa cobrança/seed comercial em produção. Modela preços e
  condições explícitos conforme a proposta; registra aceites pendentes.
- Antes de integrar na staging, atualizar referências, conferir se a outra
  frente publicou mudanças e integrar sem perder trabalho. Publicar somente o
  delta revisado, sem force-push ou inclusão de arquivos da outra sessão.
- Cada frente registra seus testes, commits e limitações. Nos arquivos comuns
  de acompanhamento, preservar as evidências da outra frente e atualizar apenas
  sua etapa. Nenhum estado `completed` por preparação interna isolada.

O plano completo permanece em
`docs/superpowers/plans/2026-11-29-fase-1-familias.md`; o controle dos aceites,
em `execucao.json`. A P1-03 continua dependente da P1-02. A P1-10 continua
dependente da P1-03. Preparação editorial da P1-19 pode ser feita à parte, mas
não constitui autorização para nova frente de implementação ou publicação.
