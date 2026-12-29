# Continuidade do estudo durante recuperação financeira — P1-02

> **For agentic workers:** usar executing-plans e systematic-debugging; provar falha de negócio antes de corrigir, revisar e continuar a etapa autorizada.

**Goal:** a perda explícita do principal financeiro não invalida a delegação atual de estudo de outro guardião da mesma criança.

**Architecture:** FamilyAccountAggregate.losePrincipal já representa recuperação financeira com principalNULL. Os predicados compartilhados do estudo aceitarão família active ou recovery_pending com principalNULL, preservando os requisitos independentes de perfil ativo/pronto, custódia family_account, vínculo de aparelho/grant, sessão e guarda atual por finalidade. Recuperação da custódia do perfil não é recuperação financeira. Nenhum novo direito comercial ou financeiro será inferido.

**Tech Stack:** Auth/PostgreSQL/Drizzle/Bun1.3.11; semDDL.

**Spec:** ADR007, cenário obrigatório P1-02 de exclusão do comprador preservando a criança com outro responsável; domain/family/family-account.ts.

## Limites

- Não alterar authorizeMember financeiro, não promover B a principal/membro financeiro, não alterar origem ou custódia do perfil, não criar licença/admissão.
- Não permitir família closed, recovery_pending com principal ainda presente ou perfil com custody_kind=recovery_pending.
- Reusar predicados em entrada, reconhecimento, JWT/refresh e fonte privada de armazenamento; sem allowDeleted ou bypass de delegação.
- O teste de remoção física de A será somente no banco descartável, com desligamento financeiro explícito pelo agregado; não é implementação nem qualificação do protocolo remoto V2 ou de purgas externas.
- Sem DI pública nova, novos produtos, ativação ou operação em produção. P1-02/021001 e V2 continuam abertos.

## Entregas

- [x] SQL RED: guarda real B, aparelho/grant/sessão reais; desligar principal via modelo existente e persistir estado, remover registro A no banco próprio, demonstrar falha de estudo enquanto B continua autorizado.
- [x] Corrigir raiz nos predicados compartilhados e nomes operacionais, atualizando os dois consumidores sem duplicar regra.
- [x] SQL GREEN: reconhecimento/entrada/refresh/introspecção/armazenamento B preservam perfil/origem/guarda/credencial; sem promoção financeira. Casos negativos de família fechada, recuperação não financeira, guarda revogada, perfil arquivado ou custódia pendente continuam negados.
- [x] Regressão Auth família/estudo apropriada, Biome/diff, reviewindependente/correções e documentação/checkpoint/execução; staging e tipos/globais no GitHub.

Evidências locais: RED0/1; foco4/37 e fullAuth212/1046, políticas10/44; revisão independente inicial e delta limpa. SQLdeletouA sófixture; nenhum protocoloV2 remoto qualificado. Docs em continuidade-recuperacao-financeira.md. FixMembers f3b758e98/review032 qualificado na laneaprendizagem46668177516 (identidade/financeiro também verdes; interfaces ainda emexecução), SQL46668177226 aprovado. NovoAuth aguarda seus checks próprios. Guard explícito do código sem cast conferido com foco1/2 final.
