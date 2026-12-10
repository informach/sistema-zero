# Maioridade: encerramento da gestão infantil

**Decisão aprovada em 10/12/2026:** filhos permanecem no pacote e nos extras com os mesmos preços até 24 anos completos; saem ao fazer 25. Autonomia e consentimento do titular aos 18. O titular confirma contato próprio, os pais confirmam o vínculo do perfil e ele escolhe as permissões parentais revogáveis. Fluxo normal automático; equipe apenas nas exceções. A experiência Kids pode permanecer na faixa Realizador até a mudança para o Família aos 25. Não aplicar a cerca sem a continuidade própria nem inventar consentimentos anteriores.

**Objetivo:** encerrar a autoridade automática dos responsáveis no aniversário de 18 anos sem apagar ou transferir autoria; continuar o benefício familiar até os 25 mediante identidade própria e delegação opcional do titular.

**Arquitetura:** a idade civil de São Paulo limita a autoridade no Auth. Um predicado SQL compartilhado exclui maiores de idade; prazos factuais terminam na meia-noite do aniversário. Cadastro, autoria e histórico permanecem preservados. Não confundir acesso do aprendiz com gestão dos responsáveis.

**Tecnologias:** TypeScript, Bun, Drizzle/PostgreSQL. Fonte: proposta Família, página 15; o guia pedagógico substitui Jornada por faixas e não substitui a regra de guarda.

## Restrições

- Nenhuma cobrança, criação de conta ou transferência de autoria automática.
- Data ausente no legado não inventa nascimento nem confirmação de identidade.
- Não desativar leitores factuais nem contornar as verificações de sessão e guarda.
- Testes pesados e PostgreSQL descartável somente no GitHub.

## Entrega 1: limite factual de autoridade

- [x] Centralizar os marcos em `core/family-continuity/policy.ts` e seus prazos em `drizzle/guardian-age-state.ts`, reutilizando o calendário e o primeiro instante civil real de São Paulo, inclusive horário de verão.
- [x] Criar `guardianMinorAgePredicate` e `guardianParentalAgePredicate`: nenhuma guarda automática depois dos 18; delegação adulta atual somente até 25. Data ausente não inventa maioridade, data futura não concede autoridade e titularidade já confirmada não regride à guarda por correção de cadastro.
- [ ] Aplicar o predicado e limitar os prazos nos leitores de autorização, diretório e cadastro parental, roster do Mural e contexto de consentimentos. Não aplicar a leitores históricos próprios do aprendiz.
- [ ] Bloquear edição e arquivamento pelo antigo dono no caminho legado depois da maioridade, lendo a data sob lock; preservar edição própria do aprendiz onde já permitida.
- [ ] Provar o limite em São Paulo, 29/02, instante anterior e exato da expiração, ponte legada e guarda canônica. SQL deve conferir que o perfil permanece ativo, com o mesmo criador e registros.
- [ ] Retirar a mensagem que promete continuidade da gestão infantil. Mostrar o procedimento automático aprovado; equipe somente para divergências, recuperação ou fraude, sem cobrança ou transferência de autoria automática.
- [ ] Rodar testes focais e CI remoto; registrar evidências na auditoria.

## Entrega 2: continuidade automática e exceções assistidas

Não encerrar F08 somente com a cerca etária. A continuidade exige consentimento do titular autenticado, confirmação complementar do vínculo pelos pais, decisão auditável e direito familiar compatível até os 25. O código de uso único prova posse do contato, não identidade civil isoladamente. Divergências e recuperação vão à equipe. A autoria infantil mantém seu identificador; o titular pode retirar permissões sem depender do pagador.

## Implementação isolada e critérios de integração

Worktree `sistema-zero-review-continuity-20261210`, branch `qa/familia-continuidade-20261210`. A preparação não está composta no Auth nem publicada. Não integrar uma mudança que só corte a guarda sem disponibilizar o acesso próprio.

- [x] Política única: autonomia aos 18 e saída financeira aos 25; calendário real, 29/02 e início de dia com meia-noite suprimida pelo horário de verão. Sete testes focais passaram, incluindo contratos.
- [x] Contratos estritos: convite nominal, código próprio, confirmação expressa, permissões opcionais e retirada por versão. Não delegar `manage_consents`, exclusão ou titularidade.
- [x] Preparar persistência de convite, titular e delegações, sem alterar `profiles.account_user_id`. Migration Auth `0061_absurd_celestials` gerada pelo comando oficial, sem backfill nem aceite inferido.
- [x] Preparar comando transacional com sessão própria atual, locks de conta/perfil, código de contato de uso único, tentativas confirmadas e auditoria. Confirmação do vínculo pelos pais é um fato de finalidade específica, não autorização para atividade privada adulta.
- [x] Qualificar SQL real: titular nominal, errado/ausente, OTP, replay, retirada e janela vencida; oito casos passaram no Auth do workflow `48544030396`, candidato `302d9aaa05`, sem depender de testes pulados.
- [ ] Compor serviço/rotas no Auth e Gateway, incluindo observação própria, diretório mínimo de continuidade e retirada de convite. Dados privados não entram no diretório parental depois dos 18.
- [ ] Aplicar limite etário/delegação a TODOS os leitores e escritores parentais, canônicos e legados. Limitar prazos factuais ao aniversário/retirada. Um titular já confirmado não volta à guarda automática por correção posterior do nascimento.
- [ ] Criar fonte factual de estudo próprio e emissão pelo próprio titular. Não fabricar `GuardianAuthorizationDecision` para quem é titular; compartilhar só a persistência mecânica de código/aparelho. Revogar delegação dos pais não revoga o estudo próprio.
- [ ] Cortar o benefício familiar aos 25 por fonte/alocação, preservando outros direitos e edição/exportação 30/90. Não usar a mudança de interface como controle financeiro.
- [ ] Implementar telas de confirmação, contato e permissões; estudo próprio 18–24; Família aos 25 com acesso ao histórico do mesmo perfil. Nenhuma duplicação de conta, projeto ou autoria automática.
- [ ] Tratar remoção e recuperação do titular: inventário próprio, revogação, exportação e purga dos dados ligados; excluir o antigo responsável não exclui a continuidade adulta. Não deixar nova FK bloquear a remoção sem tratamento.
- [ ] Tratar exceções pela equipe com prova atual e decisão auditável; recusa/ausência dos pais não é veto à autonomia do titular.
- [ ] Executar CI remoto, SQL e E2E; integrar com a revisão geral; implantar pelo fluxo oficial e conferir os fluxos e limites em staging.

## Evidências intermediárias

- A preparação `57d627d185` passou no job Auth do workflow SQL `48536839600` e no workflow de tipos `48536845854`. A prova inclui emissão/resgate/ativação do estudo próprio e manutenção da autoria quando a família financeira fecha.
- A etapa seguinte aplica limites etários e delegações nas leituras parentais e no estudo legado. A identidade privada não entra em `organize_activities`, mesmo com delegação adulta. A sessão regular do titular pode resolver o mesmo histórico, sem se passar por sessão infantil.
- Dez testes focais de política, contratos e projeção parental passaram (37 asserções). Os casos SQL novos ainda precisam executar remotamente: limite exato dos 18, retirada, 25, identidade privada, correção do nascimento e conversão do legado. Esta etapa continua isolada, sem rotas públicas ou deploy.
- O job Auth `149143284543`, workflow `48544030396`, passou para `302d9aaa05`. Inclui os oito casos de continuidade: limite civil exato dos 18, guarda canônica, conversão legada, bloqueio de cadastro privado adulto, retirada/CAS, 25 e correção do nascimento sem restaurar guarda, sessão regular própria e preservação da origem financeira histórica quando a família fecha. O primeiro ensaio identificou serialização de `Date` no SQL bruto; corrigida com instante ISO tipado, sem relaxar prazos ou predicates.
- A etapa seguinte permite ler/editar o próprio apelido na sessão regular, reutilizando a persistência existente, e encerra o estudo Kids aos 25 enquanto a mesma identidade continua no Família. Seus casos novos de PostgreSQL precisam executar; a preparação permanece sem composição nem publicação.
- A etapa `73b1f65040` passou no Auth SQL `149152277106` do workflow `48546592561`; os tipos da implementação `01ca678ff0` passaram em `48545613018`. A prova inclui leitura/edição própria do apelido e saída do diretório Kids aos 25, enquanto a sessão regular continua resolvendo a mesma autoria e o histórico. A primeira expectativa do diretório foi corrigida: ele oculta o perfil que perdeu a autorização, em vez de anunciar sua presença como indisponível.
- A próxima regressão trata comandos que começam antes dos 25 e terminam no aniversário: código expira no marco real, a resposta mostra esse prazo, emissão/delegação revertem se o aniversário ocorrer durante a transação e retirada continua permitida. Ainda depende de SQL remoto.
- Essa regressão passou em `412a584309`, Auth SQL `149159309625` / workflow `48548615422`: código expira no marco, os dois comandos revertem integralmente ao atravessá-lo e retirada continua possível. Os nove casos SQL de continuidade passaram.
- Preparadas observação do próprio vínculo (uma consulta, sem expor dados do titular ao antigo responsável), retirada/reemissão de convite e rotas HTTP com Bearer mais origem interna. O segredo antigo não recupera validade; retirar convite concluído não desfaz titularidade. Nova prova SQL/HTTP real usa o emissor JWT e as sessões reais da fixture. Essas rotas ainda não estão compostas no servidor/Gateway; o corte financeiro, as telas, consentimentos e a remoção/recuperação continuam obrigatórios antes de integrar F08.
- O Auth SQL `149166321286`, workflow `48550615511`, passou para `81b2eb9f73`, incluindo retirada/reemissão, observação própria e HTTP com JWT/SQL reais. Tipos `48550623849` encontraram somente acesso a propriedade de JSON `unknown` na fixture; corrigido usando a asserção estrutural, sem cast.
- O leitor efetivo de consentimentos tinha uma consulta própria de guardas. A próxima etapa limita sua validade aos 18 e deixa de aplicar decisões parentais ao contexto adulto, inclusive negativas antigas; o histórico físico permanece. Não equivale a registrar consentimento adulto. Antes de integrar, implementar a autoridade própria no ledger comum, sem fabricar referência de guarda, e verificar também os indicadores legados de voz/perfil público.

- O candidato `29e6f3f231` passou no Auth SQL `149175186718` / workflow `48553139027` e nos cinco grupos de tipos `48553146008`.
- Preparado consentimento próprio no ledger compartilhado, sem autor/prova de guarda inventados. Políticas distinguem responsável e titular; decisões antigas continuam parentais. Duas migrations geradas oficialmente (`0062_lumpy_lucky_pierre`, `0063_loose_spot`) criam primeiro a chave composta referenciada e só depois trocam a FK. A publicação corrente por público usa chave única com slot calculado (NULL nas versões inativas); a chave antiga é removida somente depois da nova proteção existir. Não há CREATE INDEX em tabela ativa nem edição manual de SQL/journal gerados. O migrador oficial já limita lock/statement timeout.
- Provas locais desta etapa: 29 testes focais, 143 asserções; Biome e segurança de migrations passaram. Os casos novos de PostgreSQL — atualização populada desde 0061, consentimento próprio, texto separado, CAS/replay, negativa parental histórica, versão do titular, saída aos 25 e revogação de sessão — ainda precisam executar remotamente. Nenhum texto ou aprovação legal foi publicado em staging; toda publicação nova de teste fica em banco descartável. Ainda faltam composição HTTP/UI, legado de voz/perfil público, remoção/recuperação e corte financeiro antes de integrar F08.

- A etapa de consentimento próprio passou no Auth SQL `149195999931`, workflow `48559026080`, SHA `0e0f825c60`, incluindo atualização de histórico populado e as 12 provas de continuidade. Tipos de identidade, aprendizagem, operação e financeiro passaram em `48559032418`; interfaces ainda em andamento nessa conferência. As duas falhas iniciais eram nas fixtures (ator estrito recebia campos extras da sessão e comparação exigia array sem metadados do driver), corrigidas sem relaxar contratos.
- Próxima preparação: rotas próprias de revisão/decisão reutilizam portador regular; projeções de voz/perfil público para adulto passam a ler o mesmo ledger e resolutor de consentimentos. Indicadores parentais físicos e sua trilha permanecem históricos. Consulta por lote usa três leituras para todos os perfis/finalidades, no mesmo snapshot; evita N+1. Leitores infantis continuam com as escolhas parentais e prazo limitado pelos 18. Não escrever ator parental falso na trilha antiga. Novos testes SQL/HTTP e de projeção estão preparados, ainda sem qualificação remota.

- A projeção de privacidade e as rotas próprias passaram no Auth SQL `149201498257` / workflow `48560574069`, candidato `f6fc1461a7`. Tipos de identidade, financeiro, operação e aprendizagem passaram em `48560579901`; interfaces ainda pendentes na última consulta. A prova lê escolhas próprias mesmo quando os indicadores parentais físicos dizem o contrário; lê lote misto adulto/criança e invalida publicação retirada sem apagar histórico.
- Preparado: a guarda de proteção da exclusão legada reconhece o vínculo próprio e devolve `ACCOUNT_REMOVAL_REQUIRED` antes de bloquear/apagar a conta ou atingir uma FK. A regra de único responsável passa a contar apenas menores, usando o predicado etário comum, preservando sua proteção para crianças. Cinco testes focais/14 asserções passaram; caso novo SQL ainda precisa executar. Isso não conclui a remoção própria: integrar inventário da titularidade, propósito próprio e exclusão dos dados do mesmo sujeito pelos pares antes da finalização do login.
- Achado adicional no caminho de exclusão infantil a tratar antes de integrar: pedido feito como menor pode atravessar o aniversário de 18 durante os 7 dias de espera; o worker atual não relê esse limite. Também revisar cancelamento/leitura que usam a guarda nominal diretamente. O prazo precisa respeitar a autoridade do titular, sem exclusão parental adulta e sem restaurar perfil parcialmente apagado. A remoção financeira dos pais não muda `profiles.custody_kind`: ela fecha a família financeira. O acesso próprio já independe desse estado; não inventar uma mutação de custódia inexistente.
