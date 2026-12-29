# Cerca dos escritores exclusivos de perfil e Jornada adulta

**Objetivo:** impedir que preferências, concessões individuais e captura coletiva
da Jornada recriem fatos depois da purga adulta, mantendo a Jornada Kids intacta.
**Especificação:**046002, inventário corte-escritores-remocao.md e plano P1-02.
**Execução:** inline com executing-plans/no-workarounds/verificação dirigida.
**Stack:** Bun1.3.11, Drizzle/PostgreSQL16; sem migration, licença ou API nova.

## Arquitetura e ordem

Extrair o predicado de ciclo adulto (cerca antiga de conta inteira OU recibo
terminal do adulto) para adult-namespace-lifecycle.ts. Reusar no ramo adulto do
armazenamento nativo e nos escritores exclusivamente adultos: profile.save e
journey.freezeGranted. A chave/coorte é explicitamente adulta; não aplicar esse
predicado a owner/audience desconhecidos nem ao criador de learner_profile.
freezeGranted mantém retornofalse quando encerrado; profile.save recusa403.

Captura coletiva não pode tomar conta depois dos locks de tabelas. Acrescentar
adult_removal_peer_receipts como PRIMEIRA tabela do lock SHARE das fontes e
excluir alvos encerrados antes da paginação da coorte. A purga precisa tomar
ROW EXCLUSIVE nessa mesma tabela ANTES dos locks conta/quota/DELETEs. Assim a
captura anterior termina antes da limpeza, e a posterior espera e enxerga o
recibo. Não adicionar conta/quota à captura nem depender de retry de deadlock.
ROW EXCLUSIVE permite outras purgas e leitores normais; SHARE fica restrito à
publicação rara da política. O recibo e a política durável não são reescritos.

## Entrega testável

Arquivos Members: adult-namespace-lifecycle.ts (novo), learning-storage-context,
adult-profile.repository, adult-journey.repository, adult-journey-capture e
adult-removal-peer.repository. Provas no adult-removal-peer.test.ts existente.

- [x] RED SQL de save adulto tardio; prova de freezeGranted depois de purga real.
- [x] RED SQL de captura depois do recibo, com entitlement preservado mantendo o
  alvo na coorte antiga; comprovar captura do adulto ativo e exclusão do removido.
- [x] RED SQL de ambas as ordens concorrentes captura/purga, observando locks
  reais. Liberar e drenar todos os participantes em finally; preservar replay.
- [x] Implementar predicado, guardas e barreira de tabela na ordem descrita.
- [x] GREEN da suíte de remoção e regressão nativa; provas anteriores de captura
  e Jornada em bancos descartáveis próprios, inclusive publicação sem esperar
  lock de conta do aluno. Não habilitar opt-ins em banco compartilhado.
- [x] Revisão independente e Biome/diff; sem novo achado concreto no delta.
- [ ] Publicar e qualificar novo SHA no GitHub.

Provas locais: RED4falhas/0pass; GREEN12pass/80asserts no peer, regressão nativa
274pass/1220asserts, Jornada/captura14pass/76asserts. Sem falhas/skips nas três
baterias finais. Dois bancos de Jornada de nome aleatório próprio foram
removidos só após confirmar desconexão; nenhuma alteração em banco compartilhado.

## Limites

046002 permanece aberta para gamificação, avatar/quarto, legados de aprendizagem,
criações/jobs/R2/Pensa/IA e Hub. Não inferir encerramento de criança por origemA.
Nenhuma ativaçãoV2, política comercial nova, purga remota, limpeza de QA ou
fechamento de A7/A8/A1+A2/P1-02.046003 tem destinação de retidos separada.
