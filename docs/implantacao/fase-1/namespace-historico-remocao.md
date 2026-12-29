# Histórico preservado na remoção adulta

Correção046001. Preservar a criança e seu histórico é exigência da oferta
comercial: sair um responsável não transforma o trabalho dela em dados adultos.
O perfil legado pode ter o mesmo UUID da conta adulta. Classificação atual do
curso/espaço e conta criadora não provam namespace histórico de um fato.

## Members

A políticamembers-adult-namespace-v2 usa learning_lesson_subjects imutável para
os nove conjuntos de fatos por aula. Só bindingadult_account do alvo autoriza
exclusão. Nos seis conjuntos comaccountId, exige também a origem da própria
linha igual à conta adulta. Binding válido não corrige proveniência contraditória
ouNULL. Fatos infantis com criadorB permanecem mesmo quando o perfil tem UUIDA.

Fatos sem binding ou com origem incompatível comcreatorAccountSnapshotId são
preservados e contados emambiguous_<tabela>. Não recebem namespace inventado.
Certificado só é apagado comsubjectKindadult_account e origem coerente;
null/contradição éambiguous_certificates_issued. Avaliações sem sujeito histórico
sãoambiguous_course_ratings. Bindings adultos permanecem classificados como
metadados emadult_namespace_bindings. Tabelas exclusivamente adultas e audiência
registrada na própria linha mantêm seus predicados anteriores.

## Hub

A políticahub-adult-namespace-v2 apaga somente appeals comspaceAudienceadult,
snapshot histórico próprio. Reações, leitura, silenciamentos, tópicos,
comentários emoderation_seen ainda não têm namespace imutável do sujeito:
permanecem, contados porambiguous_<tabela>. Não se usa audiência atual de
espaços/canais/tópicos para inferir quem produziu esses registros.

Isso é retenção para revisão, sem autorização de finalizar a remoção.046003
precisa destinar resíduos/ambiguidade e qualificar a política;046002 precisa
cercar escritores. Recibos anteriores continuam imutáveis e não ganham aceite
automático de política nova. Não repetir purga para alterar um recibo antigo.

## Provas

RED Members e Hub reproduziu exclusão infantil ao trocar audiência do catálogo.
Outro RED provou que bindingadulto sozinho apagava evidência de origemB/NULL.
GREEN Members4/32 e Hub3/17 no PostgreSQL descartável, sem skips: adulto
histórico excluído, criança/legado preservados, proveniência coerente,
certificados e avaliação ambíguos, consulta de propósito e replay imutável.
Revisão independente final sem novos achados. Nenhuma migration necessária.
SQL/tipos do próximo SHA ainda precisam qualificar a integração.

## Roteiro de staging recebido da direção

ConferênciaREAD ONLY de02/12,00:25UTC (01/12 no Brasil): Auth, Members,
Hub e Gateway estão emd560c24. Auth0048/0049/0050, Members0202 e Hub0030
não constam no journal e suas tabelas não existem nesse ambiente.
Evidência: evidencias/p1-02/adult-removal-staging-readiness.json.

Criadas as referênciasAUTH_BASE_URL/AUTH_INTERNAL_TOKEN no Hub e
HUB_BASE_URL/HUB_INTERNAL_TOKEN no Auth, apenasstaging,skipDeploys:true.
ADULT_REMOVAL_V2_ENABLED=false explícito. Leitura privada confirmou igualdade
dos tokens existentes, URLs privadas corretas e gatefalse; somente booleanos
foram guardados emadult-removal-staging-variables.json. Nenhum serviço reiniciado.
Os nomes do Hub passam a constar em.railway/variables.ts após a criação.
Os cinco nomes A6 ficam somente emextra.staging, pois a leitura de produção
confirmou que lá ainda não existem. Nenhuma variável de produção foi criada.
Regressão da configuração Railway36/232 passou.

Não foi criada/removida uma conta de teste remota nem afirmado que a criança
estuda comB na implantação real. O testeA→B e a limpeza deQA são autorizados
pelo roteiro, mas dependem das migrations/SHA implantados,046002/003 e corte
conjunto dos consumidoresA1+A2. Credenciais configuradas não são homologação.
A7 (consentimentos/interface/corte) eA8 (aceite/entrega) continuam no plano.
