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

Não há migração nova.0039 já publicada é imutável. Publicar o backend e a configuração aditiva permite preparar a rota sem ativar famílias. Antes de conectar BFF/interface, confirmar SHA/ready do Auth e saída dos escritores antigos; não confundir push ou CI com rollout. Convites e cadastro parental seguem sem registro público. Não aplicar backfill enquanto a área dos responsáveis e os demais escritores não estiverem integrados.

## Evidências do bloco

- SQL completo182testes/850asserções, seguido de três casos adicionais15asserções: ponte legada antes/depois da custódia, colisão de recibo parental e expiração durante leitura. Os três passaram; o total185 não foi apresentado como nova execução completa.
- Estudo legado28/151; unidades22/80; HTTP60/241; Gateway65/853.
- Deadlock reproduzido RED0/1 e corrigido GREEN1/5. [Review009](../../../.compozy/tasks/fase1-familias/reviews-009/_meta.md) registra o achado e a revisão independente do código, DI e borda.
- Logs locais em `D:/sistema-zero-review-fase1-20261129-evidencias/p1-02-learner-*.log`. Tipos e suítes globais do SHA publicado rodam no GitHub.

Continuam abertos na etapa: integração das telas, arquivamento canônico, admissão por fonte/capacidade, aferição e remoção adultaV2. Este bloco não fecha a etapa.

## Consumidor preparado, sem ativação

`member-shell/src/routes/learner-profile.ts` prepara GET/PATCH do BFF com sessão Kids de aluno, prova do documento, mesma origem nas escritas, limite4KB e corpo estrito. Confere perfil, pedido e versão do recibo e normaliza erros, sem repassar mensagens privadas. Só renova a claim quando o apelido foi alterado, conservando `afterMutation:true`.

`LearnerProfileForm` mantém os mesmos campos e componentes visuais Kids. Lê as versões ao abrir, conserva o nonce/comando quando a resposta é perdida e exige carregar/conferir dados atuais após conflito. Troca de perfil ou recarga explícita remonta e aborta o formulário anterior. Dados privados parentais não entram nessa leitura.

Factory ainda sem export no shell, sem shim Next e componente não montado no ProfileClient. A consulta Railway confirmou novamente Auth8ad; o consumidor aguarda produtor implantado. Não usar fallback para PATCH financeiro em perfis canônicos. Provas preparadas: BFF/regressões41/237; UI nova e atual19/73. [Review010](../../../.compozy/tasks/fase1-familias/reviews-010/_meta.md) registra o problema de indisponibilidade de sessão corrigido e confirmado. A prova visual em navegador e o corte efetivo ainda precisam ocorrer.

O workflow de interfaces agora executa `tests/learner-profile-browser.mjs`: modal e formulário reais, CSS Kids, cinco larguras, preferência escura, erro de leitura, nonce após resposta perdida e conflito com recarga deliberada. Artefatos ficam em `.cache/fase1-familias/autoedicao-aluno`. O helper de fontes também corrige o harness parental: exige Baloo2/Nunito carregadas e preserva hashes em fontes.json, sem qualificar usando fallback. [Review011](../../../.compozy/tasks/fase1-familias/reviews-011/_meta.md) descreve a correção. Sintaxe, lint e descarga leve das fontes passaram localmente; o navegador roda somente no GitHub e suas capturas ainda precisam ser inspecionadas.

Execução c4e54f5a5 aprovada no GitHub46502544312. Depois de corrigir a fixture para interromper o corpo da resposta após os headers (evitando retry HTTP transparente), passou o cenário de retomada com nonce estável. Capturas do modal768, conflito320 e autorizações parentais390 foram baixadas e inspecionadas: fontes reais, texto legível, campos e ações sem transbordo. Não significa app montado ou rollout do Auth. Tipos de interfaces do b732 encontraram duas tipagens de fixtureUI;2c0c59ab9 corrige com payload unknown explícito e Proxy sobre o fetch real, conservando suas propriedades. Regressão19/73 passou; novos tipos remotos ainda pendentes.
