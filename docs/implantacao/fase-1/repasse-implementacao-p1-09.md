# Repasse da P1-09 — bolsas próprias do Sistema Zero

## Responsabilidade e referências

Decisão da coordenação em02/12/2026, após a direção pedir a próxima tarefa da
frente que implementou P1-05: assumir a implementação geral da **P1-09 inteira**.
As correções, revisão e integração da P1-05 permanecem com a coordenação. Não
integrar6bfa7a7f4 inteiro nem retomar seus arquivos financeiros/migration0028.

Ler antes de implementar:

- `docs/superpowers/plans/2026-11-29-fase-1-familias.md`, seção P1-09, cenários e
  requisitos R28/R35/R45/R57/R77; o plano completo e os contratos prevalecem.
- Proposta comercial em
  `output/proposta-familias-escolas-2026-11-29` e técnica em
  `output/proposta-tecnica-familias-escolas-2026-11-29`. A comercial é o alvo.
- `docs/implantacao/fase-1/coordenacao-frentes.md`, `direitos-acesso.md`,
  `execucao.json` e contratos reais de identidade/admissão/direitos já publicados.

Trabalhar em checkout próprio, sobre origin/staging atualizada; não alterar o
checkout, índice ou HEAD da coordenação nem de outra frente. Preservar commits
e arquivos locais existentes da P1-05; não misturá-los na entrega das bolsas.

## Fluxo completo a construir

1. Programa próprio do Sistema Zero, sem instituição obrigatória: critérios,
   escopo, elegibilidade, vigência, renovação, aprovador e justificativa restrita.
   O modelo futuro de patrocinador institucional segue a união discriminada do
   plano; não implementar a operação das fases2/3 nem usar instituição sentinela.
2. Orçamento em quantidade e/ou valor; reservar, aprovar, conceder, recusar,
   cancelar e encerrar com concorrência e replay seguros. Aprovação e concessão
   não podem consumir a mesma reserva duas vezes nem ultrapassar o orçamento.
3. Beneficiário e origem de acesso próprios. Gerar fonte positiva de bolsa pelo
   contrato da P1-03, com identidade/autoridade reais da P1-02. Não criar compra,
   pagamento, assinatura, nota fiscal ou família pagante fictícios para liberar.
4. Revogação e término alcançam somente a fonte da bolsa. Preservar plano
   comprado, outras fontes, perfil, projetos e continuidade aplicável. Avatar e
   quarto continuam recursos nativos do perfil admitido, conforme a proposta.
5. Painel administrativo utilizável: programas, orçamento, concessões, análise,
   prazo, renovação e histórico. Separar justificativa restrita da visão familiar,
   financeira e dos logs. Implementar respostas mínimas próprias para cada papel.
6. Experiência da família e comunicação de concessão, vencimento e renovação,
   conforme o plano. Implementar os efeitos duráveis e seus testes; não enviar
   mensagens reais nem conceder bolsas reais durante o desenvolvimento.
7. APIs, persistência, autorização, interface e operação integradas; cobrir vazio,
   erro, indisponibilidade, retomada e conflito de versão. Preservar a identidade
   visual atual de cada espaço e conferir responsividade/acessibilidade.

## Arquivos e fronteiras

Áreas principais previstas no plano:

- `packages/core/src/scholarships/` e export específico do contrato;
- `packages/members/src/domain/scholarships/`;
- `packages/members/src/application/scholarships/`;
- adapters e rotas próprios de bolsas no Members;
- `packages/admin/src/app/scholarships/` e transportes/BFF correspondentes;
- testes unitários, SQL, HTTP, interface e `tests/proposta/p1-09.test.ts` real.

Criar módulos próprios. Nos arquivos compartilhados de schema, composição,
server, navegação e Gateway, fazer somente hooks/imports/exportações/rotas
necessários às bolsas, identificados separadamente na entrega. Não reescrever
esses arquivos nem alterar fluxos de identidade, aprendizagem ou comércio.
Registrar previamente no coordenacao-frentes.md os arquivos compartilhados que
precisar tocar; essa reserva vale somente para os hooks das bolsas.

Não alterar `packages/funnel/**`, `packages/payments/**`, recuperação financeira,
0028 do Funnel, contratos do checkout, cancelamento de assinaturas ou calendário
de ciclos. Não assumir P1-06/07/08, P1-10 ou outra etapa em paralelo.

Members0202 é a última migration na base conferida deste repasse. Conferir o
remoto e as reservas novamente ANTES de gerar: registrar a próxima migration
livre para bolsas, pelo gerador oficial, sem editar SQL/journal/snapshot já
publicados. Não reservar o número cegamente a partir deste documento. Se houver
rascunho antigo, regenerar sobre o histórico atual; não restaurar journal antigo.
Nenhum DDL, backfill ou dado de staging/produção sem a integração operacional.

## Dependências reais e aceite

P1-09 depende de P1-02/P1-03/P1-04. A P1-04 está concluída; P1-02 e P1-03 ainda
têm aceite integrado aberto. Usar portas/produtores reais e declarar o que ainda
depende da implantação. Uma dependência indisponível recusa sem gerar direito.
Não substituir admissão, autoridade familiar, licença ou orçamento por flags,
IDs inventados, mocks de produção ou concessões manuais que simulem integração.

A implementação pode avançar agora; a etapa não fica concluída enquanto os
aceites dependentes e o percurso integrado não forem comprovados.

Provas obrigatórias, além das do plano:

- duas aprovações disputam a última vaga: somente uma concessão;
- replay, ACK perdido e retomada não duplicam reserva, consumo ou grant;
- programa próprio funciona sem tenant institucional;
- revogar/vencer bolsa preserva compra, outras fontes e trabalho da criança;
- bolsa não entra no volume de famílias pagantes nem em faturamento fictício;
- autorização insuficiente, perfil indevido, orçamento esgotado e dependência
  indisponível não produzem efeito parcial;
- justificativa restrita não sai nos DTOs familiares/financeiros nem nos logs.

SQL em PostgreSQL descartável com migrations reais, sem considerar skip como
aprovação. Testes rápidos durante a construção; tipos/build/browser pesados no
GitHub, conforme as regras do projeto. Não cancelar CI, reduzir gates ou liberar
venda para acelerar. Registrar SHA, ambiente, comandos, resultados e limitações.

## Entrega à coordenação

Entregar o fluxo inteiro, revisão própria, testes e relatório dos arquivos/hooks,
migrations e dependências. Atualizar somente P1-09 no controle, preservando todas
as demais evidências. Não marcar completed por código isolado ou testes com
doubles. A coordenação revisa a entrega, corrige os achados, integra e valida
aderência comercial/técnica; os ajustes não voltam para a fila da implementadora.
Nenhuma cobrança, concessão real, mensagem real ou publicação em produção.
