# Gestão de responsáveis e convites — fluxo da P1-02

**Objetivo:** ligar os casos de uso persistidos de guarda e convite à área dos
pais, com APIs reais, listagem paginada, convite opaco, prévia privada, aceite e
retirada. Este é trabalho da P1-02, sem antecipar etapas comerciais.

**Público e experiência:** o responsável principal organiza quem acompanha cada
criança. Um acompanhante vê suas permissões e as crianças sob sua guarda, sem
ganhar gestão financeira ou poderes do principal. Reutilizar ParentShell,
ParentSection, cores, tipografia e formulários atuais do Kids. A gestão fica
junto da criança; ações sensíveis mostram estado atual, confirmação e necessidade
de autenticação recente. Sem nova identidade visual.

**Direção visual:** família, criança, jornada, acompanhamento, permissões e
convite orientam a hierarquia. Usar os tokens existentes de fundo, cartão, tinta,
menta, amarelo e ação do Kids; manter Baloo/sz-display, cartões de 24px e ações
de 44px. A assinatura é a criança acima dos responsáveis e suas permissões em
linguagem comum. Não acrescentar contadores de dashboard, tabela de RBAC ou
painel global de usuários: a seleção é por criança, com cartões e confirmação
contextual. Tipografia, cores e navegação vêm dos componentes atuais dos pais.

O convidado sem conta pode criar uma conta comum e receber diretamente uma
sessão parental Kids pelo cadastro existente; isso não cria perfil, guarda,
família financeira ou assinatura. O aceite vem depois, com prévia e nova
validação do convite. Nenhum token de sessão é devolvido ao JavaScript do app.

**Arquitetura:** Core publica contratos estritos. Auth confere a sessão parental
atual e a autoridade específica em SQL, inclusive prazo até a resposta/commit.
Leituras não criam família/guarda/perfil. Gestão de terceiros exige principal
atual com manage_consents, igual aos casos de uso existentes. Convite é vinculado
ao email destinatário, mantém apenas hash e é usado uma vez. O link de entrega
é exibido uma vez para copiar; não se promete email automático. Perda da resposta
permite reemissão explícita e versionada, sem recuperar segredo antigo.

O segredo fica no fragmento do link, nunca em query/path/log. A página de aceite
remove o fragmento e o guarda somente na sessão da aba durante login; transmite
o token por POST após sessão própria. Prévia privada mostra criança, convidante,
permissões e prazo; não altera a guarda nem substitui nova validação no aceite.

## Implementação e provas

- [x] Contratos de diretório paginado e prévia, schemas dos comandos compartilhados.
- [x] Leitores Auth com sessão e autoridade atuais, ausência uniforme, prazos e
  nenhuma exposição de segredo/evidência bruta. Testes SQL reais de principal,
  acompanhante, invasor, expiração, revogação, paginação e token/email.
- [x] APIs Auth de diretório/emitir/retirar/prévia/aceitar e DI real, com limites,
  schemas estritos, no-store e sessão/recência próprias. Rotas Gateway revisadas.
- [x] BFF Kids com sessão do documento, CSRF, corpos limitados, parser estrito e
  erros de conflito, indisponibilidade e reautenticação sem fallback financeiro.
- [x] Telas implementadas, estados vazio/carregando/erro/repetição, permissões explícitas,
  confirmação de retirada, reemissão e recuperação de resposta perdida. Entrada de
  acompanhante sem assinatura própria não depende de lista financeira.
- [ ] Testes de aplicação/BFF e navegador no GitHub; revisão, correções e integração.

Evidência local dirigida: SQL276/1451, HTTP141/570, BFF/Gateway/link32/225,
Biome52 sem erro. Review038 corrigiu a retirada da sessão recém-emitida quando
o pedido aborta ou a escrita de cookies falha; revisão independente do delta limpa.
Esses números não comprovam tipos, navegador ou implantação. Prova de componentes
reais em cinco larguras adicionada ao workflow de interfaces, ainda não executada
no GitHub para este bloco; transporte controlado não substitui o SQL real.

Nenhuma emissão de convite ou contato real será feita pelas ferramentas. Não
alterar schema/journal Members enquanto a outra frente implementa P1-03. Não
fechar P1-02 antes dos consumidores, admissão, remoção distribuída e corte completos.
