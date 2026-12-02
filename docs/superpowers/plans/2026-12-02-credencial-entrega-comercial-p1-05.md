# Credencial exclusiva da entrega comercial — P1-05

## Objetivo e limite

Impedir que um serviço com o token geral do Members conceda compras declarando
`x-consumer-id:funnel`. Somente Gateway autenticando o HMAC do Funnel e usando
credencial exclusiva pode entregar componentes ou selecionar beneficiários.
Não mudar autoridade familiar, admissão, outras rotas/direitos ou a P1-02 externa.
Sem DDL, concessão real, seed, ativação de venda ou mudança de produção.

## Contrato

`MEMBERS_COMMERCE_DELIVERY_TOKEN` vive somente no Members e no api-gateway do
mesmo ambiente. Mínimo32 caracteres; diferente do INTERNAL_API_TOKEN do Members
(MEMBERS_INTERNAL_TOKEN no Gateway). Não reutilizar as credenciais de admissão
ou direitos. O Gateway continua removendo x-internal-token enviado pelo cliente
e injeta o dedicado somente nas duas rotas exatas, depois do HMAC/allowlist já
existentes. Cabeçalho reutilizado, sem segredo novo no Funnel, Auth ou Hub.

Ausência no Gateway: não injeta token algum; Members recusa. Ausência no Members:
as duas rotas recusam em todos os ambientes, inclusive dev/test. Não há fallback.
Configuração explícita inválida ou reaproveitada falha no boot, sem registrar
valores. Manter nome no manifesto Railway; valores só no painel/secret store.
Produção só recebe a configuração durante o corte aprovado desta fase.

## Execução

- [x] RED: rota composta usa somente a credencial dedicada; geral+consumer forjado
  não entrega. Ausência/configuração inválida/segredos iguais recusados.
- [x] DI comercial Members troca env dedicado; contrato próprio da rota evita
  propriedade ambígua. Env valida tamanho e separação, não exige para todo serviço.
- [x] Gateway passa transformação dedicada só às duas rotas. Prova com pipeline
  real: HMAC Funnel, identidade removida/reinjetada, token forjado substituído;
  outros consumidores/navegador recusados; falta de segredo não conserva token.
- [x] Probe três serviços configura separado o token comercial e o genérico;
  continua provando recibo/licença reais em SQL, sem concessão remota.
- [ ] Revisão independente, regressão dirigida e tipos/SQL/CI no GitHub. Registrar
  SHAs e limites separadamente do rollout; não inferir implantação pelo push.
- [ ] Provisionamento do par staging sem expor valores, conferir convergência de
  binários/configuração e negativas HTTP antes de fechar gate operacional.

Fonte revisada sem achados: RED0/2→Members3/30, Gateway130/778, probe3DB3/65
e exit0. Sem DDL/efeitos financeiros. Par provisionado02/12 somente no staging,
skipDeploys=true: Members recebe segredo aleatório96hex; Gateway referencia
`${{members.MEMBERS_COMMERCE_DELIVERY_TOKEN}}`. Nomes confirmados nos dois;
valores não expostos. Manifesto preserve somente staging, produção intocada.
As duas caixas finais continuam abertas: novo SHA precisa gates e runtime.

Conferência Railway: Members fb656595, Gateway c0f42fcc, Payments b1a84d20 e
Funnel80bb1848 estão SUCCESS, todos em f1e2417e6. Novo segredo não reiniciou
serviços e não prova que os binários já exigem a credencial. Convergência após
CI/deploy continua obrigatória. f1e teve CI46866229637 verde e deploy concluído;
050c847a7 teve quatro tipos46886191503 e sete SQL46886191544 verdes, mas seu
CI geral46886191425 aguardava a execução fe7/46880606700, sem bypass/cancelamento.

Context7 Elysia consultado02/12: onTransform precede validação e handler; hooks
locais da instância não vazam às outras rotas. Reutilizar guard/token existentes,
sem mecanismo paralelo de autenticação ou autorização por cabeçalho público.
