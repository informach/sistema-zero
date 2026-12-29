# P1-02 — edição do próprio perfil no estudo

API aditiva registrada no Auth e na borda. Este bloco não ativa custódias, convites, backfill nem a nova oferta. A interface Kids ainda precisa consumir a API depois da confirmação do produtor implantado. P1-02 continua aberta.

## Escopo e identidade

`GET/PATCH /auth/kids/profile/details` exige JWT de aluno, Bearer original e token interno configurado. O alvo vem exclusivamente do token assinado. Headers de identidade ou IDs no corpo não escolhem a criança. Responsável, suporte e desktop não usam essa entrada.

A leitura devolve apelido, telefone, rótulo e versões de cadastro e autorização; não expõe nome completo, nascimento ou conta financeira. A alteração permite somente apelido público e telefone, como o formulário infantil atual. Avatar, voz, visibilidade, consentimentos e licenças conservam seus fluxos próprios.

Sessão real, aparelho, grant, custódia ativa e guarda/prova de quem autorizou o estudo são revalidados. Os predicados de custódia e sessão são compartilhados com a validação do estudo, sem segunda política. A ponte legada só funciona sem custódia e sem qualquer histórico de guarda.

## Concorrência e auditoria

O comando leva `requestId`, `expectedDetailsVersion` e `expectedAuthorizationVersion`, obtidos na leitura que abriu a edição. A interface deve conservar essa versão até salvar; buscar uma versão nova apenas para sobrescrever elimina a proteção pretendida. Conflito exige releitura e revisão pelo usuário.

Travas seguem conta, usuário, perfil, aparelho, SID infantil e grant. O SID é relido depois das travas e deve manter o aparelho/grant observado. Essa ordem respeita suspensão e troca anônimas, que travam aparelho antes do SID. Há prova PostgreSQL concorrente reproduzindo o deadlock anterior e confirmando sua correção.

O mesmo ledger0039 guarda recibo mínimo e hash com domínio próprio, impedindo confusão com pedidos parentais. Replay revalida autorização atual. Cadastro, versão, recibo e auditoria são atômicos; expiração de sessão, aparelho, grant, guarda, prova ou janela de dois segundos até o final desfaz tudo. Não há consentimento de voz atribuído artificialmente ao responsável: a persistência recebe explicitamente ausência de ator de voz e recusa alteração de voz nesse modo.

## Publicação e retomada

Não há migração própria da autoedição.0039 já publicada é imutável. O consumidor
pode fazer parte do mesmo SHA do produtor, desde que a implantação confirme o
produtor antes da onda dos aplicativos. A verificação do CI atual exige deployment
Auth SUCCESS no SHA esperado, instância única, anteriores REMOVED e prova SSH.
O preDeploy aplica as migrações; `/readyz` precisa passar. Push/CI parcial não
comprovam rollout. Convites e cadastro parental seguem sem registro público.
Não aplicar backfill enquanto os responsáveis e demais escritores não estiverem integrados.

Para esta integração automática, o intervalo desde Auth8ad contém mudanças em
Core/Auth/Gateway. Core seleciona Institutions quando configurada, e a onda
existente coloca Gateway primeiro, depois Members/Auth verificados, depois os
aplicativos. Código e ordem conferidos em ci.yml1302/1311 e kids-journey-rollout.mjs121.
Isso é evidência da seleção automática atual; não é garantia geral para uma
seleção manual CSV/before_sha que omita produtores. Não usar seleção manual para
liberar este consumidor sem comprovar a compatibilidade de Auth/Gateway.

## Evidências do bloco

- SQL completo182testes/850asserções, seguido de três casos adicionais15asserções: ponte legada antes/depois da custódia, colisão de recibo parental e expiração durante leitura. Os três passaram; o total185 não foi apresentado como nova execução completa.
- Estudo legado28/151; unidades22/80; HTTP60/241; Gateway65/853.
- Deadlock reproduzido RED0/1 e corrigido GREEN1/5. [Review009](../../../.compozy/tasks/fase1-familias/reviews-009/_meta.md) registra o achado e a revisão independente do código, DI e borda.
- Logs locais em `D:/sistema-zero-review-fase1-20261129-evidencias/p1-02-learner-*.log`. Tipos e suítes globais do SHA publicado rodam no GitHub.

Continuam abertos na etapa: integração das telas, arquivamento canônico, admissão por fonte/capacidade, aferição e remoção adultaV2. Este bloco não fecha a etapa.

## Consumidor integrado no código

`member-shell/src/routes/learner-profile.ts` prepara GET/PATCH do BFF com sessão Kids de aluno, prova do documento, mesma origem nas escritas, limite4KB e corpo estrito. Confere perfil, pedido e versão do recibo e normaliza erros, sem repassar mensagens privadas. Só renova a claim quando o apelido foi alterado, conservando `afterMutation:true`.

`LearnerProfileForm` mantém os mesmos campos e componentes visuais Kids. Lê as versões ao abrir, conserva o nonce/comando quando a resposta é perdida e exige carregar/conferir dados atuais após conflito. Troca de perfil ou recarga explícita remonta e aborta o formulário anterior. Dados privados parentais não entram nessa leitura.

`shell.routes.learnerProfile` usa a factory real com sessão/gateway/refresh do
shell. O shim Next GET/PATCH `/api/study/profile` é exclusivo do aplicativo Kids;
o shell adulto recusa com404. `ProfileClient` monta o formulário novo e remove
o escritor antigo da interface. O cartão recebe somente id/nome público/telefone,
sem serializar nascimento ou nome completo para esse componente. Não há fallback
para PATCH financeiro. A página conserva os avisos de ranking e a identidade Kids.

Provas da montagem: shell composto com JWT e SID de documento reais de teste,
mais factory34/187; interface19/89. A fixture de navegador passou a usar o próprio
ProfileClient, com seu cabeçalho, modal e formulário; requalificar no GitHub e
inspecionar as capturas novas. Auth continuava8ad no último preflight: não há
declaração de rollout concluído. [Review010](../../../.compozy/tasks/fase1-familias/reviews-010/_meta.md)
registra a correção da indisponibilidade de sessão; a integração respeita a ordem
de implantação acima e ainda exige a qualificação do novo SHA.

O workflow de interfaces agora executa `tests/learner-profile-browser.mjs`: modal e formulário reais, CSS Kids, cinco larguras, preferência escura, erro de leitura, nonce após resposta perdida e conflito com recarga deliberada. Artefatos ficam em `.cache/fase1-familias/autoedicao-aluno`. O helper de fontes também corrige o harness parental: exige Baloo2/Nunito carregadas e preserva hashes em fontes.json, sem qualificar usando fallback. [Review011](../../../.compozy/tasks/fase1-familias/reviews-011/_meta.md) descreve a correção. Sintaxe, lint e descarga leve das fontes passaram localmente; o navegador roda somente no GitHub e suas capturas ainda precisam ser inspecionadas.

Execução c4e54f5a5 aprovada no GitHub46502544312. Depois de corrigir a fixture para interromper o corpo da resposta após os headers (evitando retry HTTP transparente), passou o cenário de retomada com nonce estável. Capturas do modal768, conflito320 e autorizações parentais390 foram baixadas e inspecionadas: fontes reais, texto legível, campos e ações sem transbordo. Não significa app montado ou rollout do Auth. Tipos de interfaces do b732 encontraram duas tipagens de fixtureUI;2c0c59ab9 corrige com payload unknown explícito e Proxy sobre o fetch real, conservando suas propriedades. Regressão19/73 passou; novos tipos remotos ainda pendentes.

Após a montagem, o browser0228d4314 passou no GitHub46522172557 usando o
ProfileClient real. Capturas768/320 e conflito320 foram baixadas e inspecionadas:
identidade Kids, fontes carregadas, campos/ações legíveis e sem transbordo.
Artefatos em `D:/sistema-zero-review-fase1-20261129-evidencias/browser-0228d43`.
Isso qualifica a interface integrada na fixture; a onda de implantação e a prova
no ambiente continuam separadas.
