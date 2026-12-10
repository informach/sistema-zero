# Multiplayer: adequação à proposta Família, Kids e Escola

> Revisão normativa de 03/12/2026. Aplicar `executing-plans` e `no-workarounds`. Este documento atualiza os critérios das 64 tarefas existentes; não cria aceite por documentação nem substitui as provas de integração.

**Objetivo:** concluir o Multiplayer completo no produto Família/Kids, preservando o trabalho já validado e preparando o contexto Escola para sua etapa própria.

**Arquitetura:** três aplicações com sessões e dados delimitados; módulos comuns e uma autoridade por domínio. Auth resolve pessoa, sujeito, guarda e sessão; Members resolve benefícios e escopo; Hub resolve publicação e visibilidade; Multiplayer controla salas e kernel. Pagador, responsável, autor, anfitrião e participante são papéis distintos.

**Fonte comercial:** [proposta consolidada de 03/12](../../../propostas/sistema-zero-familia-2026-12-03/index.html) e [decisões técnicas preservadas](../../../propostas/sistema-zero-familia-2026-12-03/decisoes-tecnicas-preservadas.md), copiadas de `origin/staging` sem modificações. O HTML indicado em Downloads pela dona tem o mesmo texto após normalizar CRLF/LF. A decisão posterior sobre execução no Mural está na seção de prazos abaixo.

**Precedência:** esta revisão prevalece sobre os pressupostos comerciais e de identidade de novembro. Os contratos históricos continuam evidências dos artefatos antigos, não autorização para gravar dados novos no modelo anterior. Preços não são alterados em produção por este documento.

## 1. Produto e sequência

- Família evolui a experiência adulta, conserva aprendizagem, Jornada, projetos e compras e recebe a gestão dos responsáveis que hoje existe no Kids. Não se transforma num portal de instituições.
- Kids conserva a experiência infantil, o mesmo perfil e sua própria sessão de aparelho. Não recebe cobrança, credencial adulta ou dados privados dos responsáveis.
- Escola é uma aplicação futura, com contrato, vagas, funções e formação próprios. Não há produto de clínicas ou instituições parceiras, nem autoridade parental derivada de contrato escolar.
- A abertura familiar não depende de uma escola ainda não contratada. Os testes do contexto escolar ficam em um aceite separado, antes de habilitá-lo. Isso não reduz a matriz dos dez motores ou dos três modos do Multiplayer.
- Jornada, player, ferramentas, contratos e componentes comuns têm uma implementação compartilhada com contexto e tema validados. Não copiar os motores ou criar outra fonte de direitos por aplicação.
- O remoto já renomeou `packages/community` para `packages/familia`, com o pacote `@sistemazero/familia`. Usar esse caminho na integração e nos scripts. Não manter outro app adulto legado nem inventar pacote Escola antes de sua etapa. Retirar os caminhos substituídos após aceite.

## 2. Pacote, benefícios e compras existentes

| Tema | Regra para a implementação |
| --- | --- |
| Pacote familiar | Uma base: dois adultos responsáveis e duas crianças, até três extras. As duas portas de venda concedem os mesmos direitos. Vaga livre não exige criança ou adulto fictício. |
| Catálogo digital | Assinatura ativa inclui todo o catálogo digital publicado e novidades durante a vigência. Multiplayer não vira complemento digital pago separado; limites de uso justo continuam centrais e transparentes. |
| Preços de direção | R$ 297/mês ou R$ 3.190 por 12 meses; extra R$ 49,90/mês ou referência de R$ 539 por 12 meses. Usar a oferta aceita e suas datas, nunca preços constantes na autorização. Não cadastrar ou mudar produção automaticamente. |
| Avulsos | Conservar contrato, preço, prazo, beneficiários, materiais, recursos locais e Mural realmente adquiridos. Curso/biblioteca não concede criação livre ou comunidade completa por consequência. O prazo de seis meses discutido antes não pode virar regra universal para novas ofertas. |
| Biblioteca de atividades | Licença libera construção, teste, jogo, gravação e retomada dentro da atividade. Não cria licença geral de editor ou de jogo independente. Se uma atividade prometer Multiplayer, qualificar sua execução no contexto da licença, com prova própria e sem publicação pública fictícia ou assinatura extra para concluir o que foi vendido. Exigir contribuição significativa da criança; demonstração adulta não conclui pelo filho nem produz XP/posto/ranking da biblioteca. |
| Oficina | Serviço por vaga contratado separadamente. Participar não atribui autoridade parental ao pagador nem ao educador. Conteúdo local depende do ingresso correspondente. |
| Compra redundante | Quem já tem cobertura não compra de novo o mesmo escopo. União de fontes conserva cada origem; cancelar a base não encerra avulso válido. |
| Crédito | Um avulso elegível, de um dos responsáveis confirmados, na primeira base; titular autoriza quando outro adulto contrata. Uso único, reserva durável, conciliação de resultado desconhecido, base zero sem captura fictícia. Não transfere curso ou autoria ao pagador. |
| Anual e extras | Renovação anual exige novo aceite; devolução proporcional usa dinheiro e intervalo reais de cada componente. Extra acompanha o fim da base, sem cobrança órfã. Cancelamento comum conserva o período pago; carência só existe se explicitamente admitida pela fonte vigente. |
| Testes e bolsas | Não presumir assinantes pagantes antigos: inventariar. Testes ficam fora de faturamento e bônus. Bolsas próprias são expansão posterior e não requisito para o convidado jogar gratuitamente. |

O mapa das dezessete ofertas usado pela MP-12 é histórico e não deve ser aplicado ao catálogo novo. A união de benefícios precisa conferir pacote, sujeito coberto, geração, contexto e prazo reais. Ações de gestão não são benefícios de aprendizagem.

## 3. Pessoa, autoria, família e escola

Usar o `LearningSubjectSchema` que já existe no remoto: `adult_account` com `accountId`, ou `learner_profile` com `profileId`. Uma criança conserva esse sujeito ao mudar de responsável, cobertura, família ou escola. O autor não é inferido de quem pagou, de um UUID coincidente ou da sessão que enviou o arquivo.

A publicação e as cotas precisam de identidade tipada de autor e proveniência conferida no servidor. O alvo do binding passa a ser versionado com sujeito; a mudança exige readers, storage e eventos compatíveis antes dos escritores. O antigo par conta/perfil não pode ser convertido por substituição textual ou usado como fallback de autoria. Inventariar consumidores e migrar apenas registros cuja origem foi demonstrada.

O [lote do contrato de leitura](../2026-12-03-multiplayer-autoria-tipagem.md) implementa a representação v2, a correlação do recibo integral e a leitura explícita dos dois formatos. O escritor operacional continua no formato histórico até que persistência, fontes e consumidores nativos estejam integrados. As [provas do lote](../../../qa/multiplayer/MP-09-10-autoria-v2-contratos.md) não constituem aceite integral das MP-09/10.

Os dois adultos com aprendizagem coberta possuem contas, progresso, perguntas privadas e projetos próprios. Gestão da criança depende de guarda atual e permissão específica. Terceiro responsável legítimo pode ter gestão necessária sem receber uma terceira vaga paga. Saída do pacote, guarda restrita, maioridade e exclusão têm tratamentos próprios, sem transferir obra ou apagar criança de outro sujeito.

No remoto, a fonte de controles está em `packages/core/src/guardian-subject-context/index.ts`, `packages/auth/src/application/internal/read-guardian-subject-context.service.ts` e no adaptador de Members. Consumir a finalidade e a permissão que essa fonte realmente comprova; ela não concede automaticamente outras ações do Multiplayer. Propagar a janela original e versões sem renová-las no consumidor. Vínculo escolar e matrícula não substituem guarda nem dão acesso ao histórico doméstico.


**Atualização remota lida em 04/12/2026:** `origin/staging` está em `634ee7ea7`. O `24ea4e912` implementa no Auth a pertença do segundo adulto, convites e saídas, além do apelido público; não tratar mais essa pertença como um contrato inexistente. O `634ee7ea7` centraliza `readParentSession` no member-shell, aceitando os portadores `kids_parent` e `regular` pela regra do Core, sem tornar sessão uma prova de guarda ou de benefício pago. Integrar essas implementações, em vez de criar versões locais ou escolher os dois primeiros adultos. Elas foram lidas, mas ainda não incorporadas à branch desta adequação. A projeção financeira da cobertura e a autorização de cada finalidade continuam exigindo suas provas próprias; a pertença sozinha não as substitui.

## 4. Prazos independentes, confirmados pela dona

Após o esclarecimento nesta conversa, a dona manteve a decisão anterior sobre o Mural. Para cada publicação/projeto, resolver o fim efetivo da última fonte aplicável ao seu escopo, chamado **T**. Fontes independentes permanecem independentes; não usar o fim de qualquer assinatura da conta como T universal.

| Capacidade | Regra |
| --- | --- |
| Multiplayer hospedado | Encerra em T, inclusive sala aberta. Cancelar renovação não antecipa T. Prorrogação/carência só vale quando demonstrada pelo contrato vigente; lease não cria prazo. |
| Jogo individual hospedado | Pode executar até T + 12 meses de calendário, conforme a decisão anterior mantida. Depois adormece. A cauda não autoriza sala Multiplayer, edição ou acesso ao acervo. |
| Editar trabalho iniciado | Até T + 30 dias no mesmo escopo, sem começar trabalho novo nem publicar sem direito próprio. |
| Consultar e exportar | Até T + 90 dias, contados do mesmo T, sem somar 30 e 90. Não concede edição depois dos 30 dias. |
| Retenção interna | Até 12 meses segundo a política da proposta, aviso e demais finalidades aplicáveis. Não é promessa de acesso integral ou exploração pública. |
| Arquivos de jogo ainda executável | GC não pode remover artefato, revisão, ativo ou dependência necessários antes do fim da execução autorizada. Autoria, download do projeto e leitura de artefato pelo host são autorizações distintas. |
| Segurança, exclusão e lei | Tratamento próprio. Revogação por segurança não cria carência de uso; preservação restrita de evidência não autoriza acesso público. |

Conferir ano bissexto, fim de mês, limites exatos T/30/90/12 meses, fontes simultâneas, jogo com várias revisões e restauração. Renovar permite novas execuções quando autorizado; sala encerrada continua terminal. Não interpretar os 90 dias de exportação como prazo de execução pública nem usar os 12 meses para reabrir o editor.

## 5. Sessões, aparelhos e privacidade

- Família usa sessão regular do adulto. Kids usa aparelho autorizado por código temporário, de uso único e vinculado à criança. Código infantil e OTP adulto são propósitos diferentes.
- Reutilizar `resolveGuardianSessionCarrier`, confirmação de identidade recente e os comandos parentais reais do remoto. A existência de portador não comprova guarda. Sessão de suporte, de criança ou de desktop não vira sessão de responsável por header ou audience.
- A transição admite o portador parental antigo somente pelo contrato já existente e até sua aposentadoria. Não criar cookie amplo entre aplicações ou cópia paralela de autenticação.
- Entregar o aparelho à criança bloqueia as abas adultas; retomada exige confirmação. Revogar aparelho encerra participação afetada. Convite de sala não concede acesso à conta adulta.
- Nome completo permanece privado e pode servir ao certificado; apelido identifica a publicação. Nunca gerar apelido público a partir de nome ou e-mail. Não incluir escola, localização ou dados privados em convite, URL, telemetria ou cartão público.
- Comunidade adulta e Mural familiar têm visibilidade própria. O Mural familiar reúne referências a publicações autorizadas dos integrantes, sem publicar rascunhos ou ampliar o público. Criança não recebe o acervo adulto ao ser convidada.

## 6. Regras do Multiplayer preservadas

Uma extensão principal e somente Multiplayer como complemento; cinco motores JavaScript e cinco Python; cooperação, turnos e competição combináveis; três salas por sujeito autor somadas entre jogos; quatro participantes; anfitrião autorizado pode ser outra pessoa. O segundo adulto não cria outra cota das obras da criança nem herda sua autoria. Cada adulto autor tem a cota de suas próprias criações.

Uma família pode cobrir sete autores (dois adultos e cinco crianças), portanto até 21 salas lógicas se todos tiverem jogos e anfitriões autorizados. Isso não reserva capacidade física por família. MP-54/58 precisam medir esse cenário, convidados abrindo obras de autores ausentes e fontes sobrepostas, respeitando o orçamento global sem reduzir silenciosamente as três salas por autor ou vender complemento digital de infraestrutura.

Convidado gratuito ocupa vaga da sala autorizada e não vaga comercial de aprendizagem da família. Reutilizar identidade real quando existir. A autorização de participação não concede curso, biblioteca, editor livre, fonte financeira ou acesso doméstico/escolar. Não criar uma bolsa paga fictícia nem contornar a verificação de responsável.

Preservar o kernel, regras canônicas, privacidade de turnos, replay, budgets, convites fechados e ausência de chat livre/voz/câmera. Revisão de identidade não justifica reimplementar física, ocultar blocos ou reduzir os ensaios.

## 7. Impacto nas tarefas existentes

| Tarefas | Adequação e prova obrigatória |
| --- | --- |
| MP-01 a MP-08 | Reaproveitar as provas técnicas. Repetir os consumidores afetados por contratos, formato ou bindings; código compatível não equivale à homologação da nova composição. |
| MP-09 | Inventariar schemas e journals das duas frentes; persistir autor tipado/contexto e proveniência sem colisão de identidades ou renumeração manual de migrations. Provar fresh/replay/rollback e concorrência no banco descartável. |
| MP-10 | Resolver autoria por sujeito e origem canônicos. Transferir cobertura ou responsável não transfere publicação. Inventário de publicações individuais preserva IDs, URLs e fonte; ambiguidades não recebem autor inventado. |
| MP-11 | Separar execução, edição, consulta/exportação e retenção; unir somente fontes de escopo compatível e preservar as datas. Provar as fronteiras da seção 4 e a recusa de autoridade expirada. |
| MP-12 | Novo plano read-only de benefícios para pacote, dois adultos, duas crianças/extras e contexto de avulsos. Não aplicar o mapa antigo ou criar compra redundante. |
| MP-13 | Integrar dinheiro e benefício do sujeito coberto ao modelo novo: autorização entre os dois adultos, base única, crédito, base zero, carência demonstrada, anual por novo aceite e extras sem cobrança órfã. Preservar idempotência e valores originais. |
| MP-14 a MP-16 | Supervisão por guarda/permissão vigente, dois adultos e aparelhos segregados. Contexto Escola fica desabilitado até seu aceite próprio; nenhum produto de instituição/cortesia é necessário para abrir Família. |
| MP-17 a MP-25 | Cotas por autor tipado, admissão por sujeito/sessão/contexto, revogação da participação correta e união real de fontes. Pagador, autor ausente, anfitrião e responsável não se confundem. |
| MP-26 a MP-28 | Todos os players, APIs, artefatos retidos, exportação e limpeza aplicam capacidades separadas. Migrar publicações e compras reais; assinaturas de teste não geram cronograma financeiro ou bônus de cliente antigo. |
| MP-29 | Reaproveitar o aceite dos blocos JavaScript. Autoria liberada continua dependente de curso/ambiente e direito contextual atuais. |
| MP-30 | Aprovar ids, release Python e autoria com o host real no sujeito correto. Biblioteca ou aula não pode abrir criação livre. Fonte, blocos, diagnósticos e configurações infantis permanecem íntegros. |
| MP-31 | Salvar/importar/duplicar não transfere autor, guarda, compra, sala ou credencial. Publicação revalida direito, sujeito, contexto e hashes no servidor; demonstração adulta é obra do adulto. |
| MP-32 e MP-33 | Simulador offline e harness usam os motores e bindings reais, com paridade contra o serviço. Não cobram slot, não criam licença e não recebem dados privados de outra pessoa. |
| MP-34 a MP-43 | Reaproveitar adaptadores técnicos e conferir lifecycle de fim de acesso/aparelho/guarda/revisão. Os cinco JavaScript locais não são declarados novamente homologados apenas por este plano. |
| MP-44 a MP-50 | Interfaces próprias de Família/Kids; supervisão escolar futura separada. Export/nativo conservam identidade e âmbito, sem segredo embutido, editor indevido ou atalho de direito. |
| MP-51 a MP-55 | Conteúdo, Zappy, custo e privacidade seguem pacote completo e uso por sujeito. Bibliotecas não produzem XP/ranking nem inferência clínica. Assinante não recebe cobrança adicional digital por esses recursos. |
| MP-56 a MP-64 | Ensaios de família com dois adultos, fontes independentes, 30/90/12 meses e reversão preservando trabalho/dinheiro. Aceite escolar adicional antes de abrir Escola; não bloqueia o produto familiar completo. |

Os aceites locais de MP-09 a MP-13 são preservados como história e reabertos para adequação e integração no novo modelo. Permanecem nove aceites técnicos sem reabertura: MP-01 a MP-08 e MP-29. Isso não descarta as implementações financeiras ou de dados; evita apresentar evidências do modelo anterior como prova do produto novo.

## 8. Sincronização contínua com o remoto

Bases remotas inicialmente inspecionadas: `10b760a47` e `6600156b8`. Os três commits adicionais renomeiam o app para `packages/familia` / `@sistemazero/familia`, atualizam referências e mudam a entrada do funil para Família/Kids, retirando a página pública do código institucional. Código Multiplayer preservado em `f03e086ae`. A [conferência inicial](../../../qa/multiplayer/sincronizacao-familia-20261203.md) distingue recebimento, integração e qualificação. A integração posterior incorporou o remoto até `52fbf1701` no checkout próprio, pelos merges `db9d53af9` e `62a0ee608`; o [relatório de integração](../../../qa/multiplayer/integracao-familia-20261203.md) registra conflitos, migrations, correções e limites da qualificação. Nenhuma mudança foi aplicada à staging compartilhada ou à produção nesta rodada.

Antes de cada lote e de seu fechamento:

```powershell
git fetch origin --prune
git log --oneline HEAD..origin/staging -- packages/auth packages/core packages/members packages/hub packages/studio packages/studio-runtime docs/propostas
git merge-tree --write-tree --name-only HEAD origin/staging
```

Registrar o SHA recebido, os caminhos afetados, a decisão de integração e o SHA que os testes realmente executaram. `fetch` não integra código. Mudança nova durante uma bateria não invalida a evidência dos bytes antigos, mas exige análise antes do aceite da release nova. Não editar arquivos em qualificação nem usar CI verde de outro SHA como prova desta composição.

Integração em worktree própria, preservando a branch qualificada. Conferir ambos os lados de cada conflito; não aceitar `ours`/`theirs` globalmente. Resolver por responsabilidade, sem restaurar conta pagadora como autor ou produto de instituições removido. Não integrar WIP como se fosse aceite.

O ensaio inicial encontrou 104 caminhos conflitantes, 50 em migrations/metadados. Inventariar quais migrations chegaram a cada ambiente. Conservar história aplicada; gerar adequações e snapshots pelos geradores oficiais a partir da base correta. Não renumerar, editar snapshot ou inventar `when` para esconder colisão. Banco descartável percorre a sequência integral e verifica hashes/constraints antes de qualquer aplicação remota.

## 9. Ordem de execução para fechar MP-30 a MP-38

- [x] Conferir a proposta e o estado remoto; fixar esta revisão e a decisão de execução pública.
- [ ] Integrar a base remota em checkout isolado e resolver conflitos por domínio, com recibo por SHA. Reaproveitar os contratos de sujeito/guarda/sessão, sem fork local.
- [ ] Requalificar MP-09 a MP-13 no modelo novo e concluir os pré-requisitos de família, admissão, servidor, SDK e artefatos das MP-14/15/17 a MP-28. Só consumir finalidades e permissões realmente implementadas na outra frente.
- [ ] Fechar MP-30 com release Python aprovada e autoria infantil integrada; revisar antes de passar à MP-31.
- [ ] Fechar MP-31 com publicação imutável no servidor, migração explícita de referências e preservação de r1 ao publicar r2; revisar.
- [ ] Fechar MP-32 e MP-33 com prévias e serviço reais, paridade, privacidade, ciclo de vida e qualificação assinada no alvo prometido; revisar cada uma.
- [ ] Fechar MP-34, MP-35, MP-36, MP-37 e MP-38 individualmente, resolvendo os itens específicos de cada motor e suas evidências online; revisar antes de avançar.
- [ ] Fazer revisão completa da composição, atualizar matriz e recibos; manter implantação e dados comerciais separados do aceite de código.

## 10. Casos que impedem um aceite indevido

1. Adulto A paga, adulto B confirmado aprende e administra somente as crianças autorizadas; B não lê perguntas ou rascunhos de A.
2. Responsável com gestão legítima e sem vaga paga não recebe o catálogo nem hospedagem de obra própria por exercer a guarda.
3. Criança muda de cobertura/família ou ganha fonte escolar: ID, autoria e três slots de autor permanecem; dados domésticos não aparecem na escola.
4. Participante sem assinatura entra por aprovação válida e não alcança editor, curso ou outra publicação pelo mesmo ticket.
5. Curso/biblioteca avulso conserva recursos locais e Mural contratado, sem criação livre e sem nova compra para o assinante coberto.
6. Encerrar uma fonte mantém outra válida; base e extras têm prazos reais e não são reativados por evento financeiro antigo.
7. Fim do acesso remove Multiplayer em T; individual, edição e exportação obedecem a prazos distintos. Consulta direta, cache, revisão antiga e dispositivo aberto não os contornam.
8. Revogar aparelho ou guarda não abre área adulta, transfere autoria, apaga obra ou congela colegas da sala.
9. Publique r2 durante r1, renove, revogue, encerre e execute GC: sala encerrada não volta e artefato ainda autorizado não some.
10. Conta sem assinatura pode preservar avulso e gestão necessária. Não existe migração de assinante pago ou escola produtiva apenas porque há fixture ou registro de teste.

## 11. Gates próprios de Escola

Manter a possibilidade de contexto escolar no desenho, sem habilitá-lo pela assinatura familiar. Antes de abrir: contrato/vagas/bibliotecas explícitos, funções atuais, dados por turma, mesmo sujeito infantil, autoridade escolar separada da guarda, aparelhos escolares e isolamento em leitura/gravação/arquivos/relatórios/Multiplayer. A escola não recebe projetos domésticos, perguntas parentais ou limites familiares.

Marcar o aceite familiar e o escolar separadamente nas MP-14/47/56/57/64. Um campo `school` no schema não significa que Escola foi implementada. Nenhuma referência histórica a `institution` concede acesso escolar ou exige conservar um produto que foi retirado da proposta.

O registro `MP-64/FK` exige o produto familiar completo, todos os dez motores, três modos, SDKs, exportação, segurança, carga e operação aplicáveis. O registro `MP-64/Escola` acrescenta a composição escolar. Esses nomes são escopos de aceite, não novas tarefas ou substitutos das 64. As caixas globais não declaram Escola concluída a partir do aceite familiar. Dependências familiares consomem o entregável `FK` qualificado das tarefas mistas, como a MP-14, sem esperar a operação escolar; o relatório precisa identificar exatamente qual escopo foi provado.
