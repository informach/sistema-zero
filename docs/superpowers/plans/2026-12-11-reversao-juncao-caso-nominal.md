# Reversão nominal de junções — plano de implementação

> Execução nesta sessão pela skill executing-plans, com verificação em cada etapa.

**Objetivo:** substituir a reversão por staffId por caso de disputa/recuperação
confirmado pela sessão própria atual da equipe, preservando a compensação técnica.

**Arquitetura:** contratos Core estritos; repositório Auth focado na conferência e
confirmação sob a transação compartilhada da governança; serviço de junções apenas
orquestra e acorda seu worker. Gateway/BFF/Admin preservam a identidade original.

**Stack:** Bun1.3.11, TypeScript, Zod, Elysia, Drizzle/PostgreSQL, Next/React.

**Desenho:** [Caso nominal](../../plans/2026-12-11-reversao-juncao-caso-nominal-design.md).

## Restrições

- Preparação privada; produção somente leitura. Não publicar F08/F17 parciais.
- SQL/builds/tipos/navegadores somente remotos; focais leves sem env locais.
- Sem casts, supressões, chamadas remotas sob lock ou identidade humana inventada.
- Gerar migração oficial e preservar a ordem pública/privada existente.
- Revalidar estado atual e clock físico/civil antes de SQL e depois do commit.

## Etapas

- [x] Mapear/reutilizar sessão nominal e step-up, ordem das travas e disparo do worker.
- [x] Adicionar RED SQL: staffId inexistente não autoriza. Prova5677835791,
  execução48867601120/job150275060365: a chamada aceitou o identificador e devolveu
  sucesso. A tentativa74fa131743 parou numa fixture mal formada e não conta como RED.
- [x] Criar contratos em core/profile-merge/staff-revert.ts e testes de correlação,
  validade, campos privados/inesperados e finalidade.
- [x] Acrescentar tabela de casos ao schema Auth, FK com remoção do run, índices
  por operador/requestId e run; gerar migration0071 se ainda for o próximo número.
- [x] Implementar profile-merge-staff.repository.ts: preparo repetível, snapshot
  conferido, sessão/papel atuais, impedimento pessoal e confirmação atômica.
- [x] Substituir requestRevert(staffId,runId) no serviço/repositório pela operação
  nominal; retirar o caminho inseguro e conservar o kick/lease automático.
- [x] Atualizar rotas Auth e testes reais; incluir preparo e confirmação com
  contratos declarados, corpo limitado e cache privado.
- [x] Expor rotas JWT explícitas no Gateway com limites e sem gestão no Kids.
- [x] Implementar BFF e tela Admin com step-up, conferência visível, comando
  idempotente e consulta após resposta perdida; usar componentes existentes.
- [x] Qualificar PostgreSQL: revogação/papel, contexto pessoal, nonce/par errado,
  expiração, alteração concorrente, replay, lock e commit fora da janela.
- [ ] Qualificar interface nativa320–1280 e todas as baterias oficiais no SHA
  integrado. Registrar a migração, rollback aditivo, evidências e limites.
- [ ] Integrar ao fechamento F17 e ao rollout conjunto, sem perder o restante da
  revisão, a transição histórica F08 ou a qualificação geral de staging.

## Implementação candidata e qualificação parcial

Repositório de casos acrescentado; assinatura insegura por staffId removida. O
serviço passa ator/comando e só acorda o trabalhador com estado atual reverting.
Auth expõe preparo, consulta e confirmação pela sessão própria; Gateway tem rotas
JWT explícitas. Testes reais adicionais cobrem replay concorrente, revogação,
rebaixamento de papel, impedimento pessoal, escopo alterado, nonce, sessão e prazo.
Focais atuais:58 testes367 asserções aprovados. SQL fb66187ad1/48875901031 chain
passou17 testes112 asserções da junção; só tipos Gateway falhou numa tupla de teste,
já corrigida. BFF/Admin implementados; provas de janela física e qualificação
nativa/ampla no novo SHA ainda obrigatórias. Ver audit familia-reversao-nominal.
Nada desta implementação privada foi implantado em staging.

## Preparo inicial (substituído pela candidata qualificada24eb783975)

Contratos staff-revert.ts implementados, cinco testes/18 asserções aprovados;
exportação Core, tabela Auth e migração0071 gerados, ainda sem commit de implementação
ou aplicação. SQL3309e48cbfa0de620a26c04458193ceeaf461932730a957a36df8b19e1947fe5;
snapshot.prevId confere com0070. O protocolo inseguro antigo ainda precisa ser
substituído; não considerar esta preparação como autorização corrigida.

## Interfaces internas decididas na inspeção

- Criar um repositório focado de casos, com projeção do resumo e travas do run
  fornecidas pelo DrizzleProfileMergeRepository. Seu viewOf já projeta os dados;
  acrescentar beforeSql opcional antes das consultas, sem duplicar a projeção.
- lockPair deve receber budget opcional entre as duas travas. A ordem da escola
  reutiliza lockMergeSchoolOn antes dos perfis; junção antes do caso.
- A janela Core é aberta antes da primeira leitura de equipe. O preparo local de
  writeGuardianProfiles/writeGuardianProfileState aceita essa mesma instância;
  readAuthSnapshot também distingue janela factual de instância física compartilhada.
  Não converter a instância em metadados para começar novos2s.
- Fazer a leitura inicial da sessão/papel antes de descobrir o run, e reler sob
  as travas antes do efeito. Exigir senha preparada, superadmin atual e autenticação
  recente. O protocolo de step-up existente usa PARENT_REAUTH_REQUIRED também no
  Admin; conservar compatibilidade e usar texto próprio da equipe.
- Impedimento pessoal reutiliza reviewStaffConflict e inclui profileAdultOwners.
  O hash abrange estado/passos/consentimento do run e dados/versões dos perfis,
  titulares e responsáveis atuais. Serializar Date corretamente antes de ordenar
  as chaves: não permitir que datas virem objetos vazios no hash.
- Persistir somente o resumo limitado (nomes, passos, contagens), nunca duplicar
  todos os itens/recibos. A tabela limita o JSON a64KiB. A visão Core correlaciona
  run/par, três serviços, todos os passos, caso15min e janela factual2s separados.
- Preparo repetido com o mesmo pedido/SID devolve o mesmo caso, sem renovar sua
  validade. Confirmação consome o caso atomicamente com a fila. Repetir caso já
  confirmado devolve recibo/status, sem transformar uma nova failed em reverting;
  retomar outra falha exige conferência nova.
- Atualizar a prova567 ao novo ator/comando quando a API mudar, preservando a
  negação à conta/sessão inexistentes. Remover a assinatura staffId; não manter
  overload ou fallback para ela. A compensação técnica continua com seu lease.
