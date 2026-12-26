# Família na Comunidade adulta

Levantamento inicial de 25/12/2026 (Brasília) em `informach/sistema-zero`, a partir de `staging` em `9d541134`. Referência de `main` em `76159362`. Nenhum deploy, alteração de ambiente, cobrança ou escrita nos bancos remotos foi realizado no levantamento inicial.

**Decisão recomendada — aguardar para promover.** O ensaio com o código de produção reproduziu uma falha de migração. A correção foi ensaiada localmente. Para liberar, é necessário confrontar o histórico e as compras reais, validar a configuração e completar a homologação autenticada com a revisão instalada.

## Homologação após a integração em staging

Os PRs [701](https://github.com/informach/sistema-zero/pull/701) e [702](https://github.com/informach/sistema-zero/pull/702) entraram em staging. Os identificadores na tabela de ambientes abaixo são do levantamento inicial. Para um novo corte, ler os deployments de cada serviço novamente.

- Na versão publicada do Família `54a252fd7`, uma conta de teste sem pagamento salvou e releu as três preferências de entrada. O cadastro imediato abriu a inclusão da criança. Adiar e estudar por conta própria levaram ao Início. Foram verificadas as telas e as cotações, sem criar pedidos ou aceitar termos.
- As provas locais de comunicação cobrem 103 e-mails e 11 mensagens de WhatsApp. Repetir a carga em base de teste atualizou as 114 chaves sem duplicatas. Conferir os canais e remetentes ativos e testar o recebimento em destinatários controlados, inclusive os links de acesso e recuperação, antes de liberar.
### Conferência de 26/12/2026

- O Admin de staging já tinha os 68 tutoriais publicados, inclusive Minha família. A comparação na aplicação confirmou os títulos e os 333 passos. Não reimportar a lista antiga de pendências. No corte, comparar novamente com o destino e seguir o [procedimento de publicação](como-fazer-adulto/README.md) para preservar edições e imagens.
- Na Efí em sandbox, o avulso foi pago e o e-mail chegou. No anual, foi possível estudar primeiro e preencher depois as duas vagas com perfis fictícios. O mensal ficou aguardando a primeira cobrança. O estado ativo do contrato sozinho não confirma pagamento nem autoriza as vagas. Exigir confirmação do primeiro ciclo, conferir a liberação e verificar a baixa no cancelamento.
- No serviço de mensageria, conferir o evento de inicialização e o acompanhamento periódico. Em `whatsapp.queue.blocked`, verificar configuração do gateway e quantidades de instâncias registradas, habilitadas e conectadas. `connected` considera apenas as habilitadas, segundo os webhooks locais. Conferir o destino das mensagens em fila antes de ligar um número exclusivo de teste. Exigir confirmação do recebimento pelo destinatário controlado. Um evento de enfileiramento ou de conexão não comprova entrega.
- A restauração local com compras fictícias exercitou ofertas de um, seis e doze meses e vitalícias, inclusive vencimento pelo teto e reversão. Ainda falta conciliar as compras históricas em cópia isolada e anonimizada.

## Experiência e regras verificadas

| Situação | Resultado esperado e implementado | Como conferir na homologação |
| --- | --- | --- |
| Pessoa com um avulso | Pode começar pelo próprio curso e conhecer outros. Sem exigência de perfil infantil. Um ou mais cursos só para o adulto não concedem vagas infantis por padrão. O Início e Aprender dão prioridade aos cursos da conta. | Entrar pelo e-mail da compra, iniciar e concluir uma aula. Sair e entrar pelo celular. Conferir retomada, progresso e acesso direto pelo link antigo. |
| Dois avulsos ou recompra | O ID do curso reúne catálogo, progresso e lista. O curso iniciado ganha prioridade. Cada compra tem seu próprio período. | Comprar um segundo curso em ambiente de teste, salvar, alternar, terminar o primeiro e verificar que o segundo segue aberto. Simular uma renovação antecipada. |
| Assinante que prefere esperar | Pode estudar logo após pagar e adiar o cadastro. O Início respeita a escolha e mantém o caminho para Minha família. | Reabrir em outro navegador. Conferir a ordem escolhida em Conta, alterar a preferência e cadastrar mais tarde sem pagar novamente. |
| Assinante com filhos | O adulto continua os próprios estudos e acompanha cada criança. Uma falha no diretório não sugere cadastrar a criança outra vez. | Cadastrar uma e depois duas crianças. Verificar vagas, faixa, consentimento, autorização do aparelho, alternância, limites, recados, decisões, progresso e relatórios por criança. Conferir separação das contas. |
| Fim, pausa ou estorno | A assinatura cobre Família e Kids durante a vigência do plano. Um curso avulso ainda válido tem direito independente. | Verificar o instante anterior e o do vencimento, cancelamento ao fim do período, estorno, pagamento duplicado e renovação. Conferir o cenário inverso com avulso expirado e assinatura ativa. |
| Bibliotecas | Incluídas no pacote. Retirados checkout, rotas de vitrine e cotação pela conta e os respectivos contratos no Funil e Gateway. Sem migração de supostos compradores de biblioteca, conforme informado na revisão. | Conferir leitura, demonstrações e sugestões na assinatura. Não deve aparecer venda por biblioteca. Testar recusa de cotação isolada. |

A venda avulsa no Família se limita aos cursos individuais para adultos, conforme [decisão comercial](cursos-avulsos.md). Os acessos adultos anteriores continuam em escopo, inclusive de cursos fora da vitrine atual. Não se criam ofertas Kids ou de bibliotecas. Permanecem o catálogo interno, os controles de publicação e as validações de benefícios compartilhadas entre serviços.

## O que foi testado

- O build de produção da Família concluiu com 168 páginas. As verificações de tipos de Família, Auth e Members passaram. Foram aprovados 994 testes da Família em 153 arquivos, 38 roteiros de navegador com dados controlados e sete testes integrados do adulto e do Kids em Chromium. Os roteiros incluem compra, perda de resposta, consentimento, entrega do aparelho, gestão de perfis, escola, recados e acompanhamento. Os testes integrados usaram o build da Família, o servidor de desenvolvimento do Kids, Gateway, Auth, Members, Hub e PostgreSQL locais.
- Com quatro contas sintéticas no celular, conferi um curso, dois cursos na mesma conta, vencimento de apenas um deles, a escolha de adiar salva no próximo login e o caminho imediato para adicionar a criança. Repeti o acesso com os dois cursos depois de corrigir a concessão indevida de vagas infantis. Uma sessão infantil real de teste teve o curso do adulto recusado. As quatro contas usaram direitos simulados no Members. O fluxo de vários filhos em navegador foi testado com dados controlados. A conferência posterior em sandbox está registrada acima.
- Passaram 3.170 testes unitários do Members, com um caso de outra plataforma ignorado, e as seleções de PostgreSQL para migrações, matrículas, devoluções, acesso, progresso e identidade. Também passaram as seleções de Catálogo (323), Payments (310), Funil (168 de integração e 73 unitários), Gateway (5), Auth (16), Core (251) e Member Shell (306). Esses resultados não substituem a CI completa.
- No staging publicado, login, criação de conta e recuperação responderam com HTTP 200 em 390 e 1.366 px, sem transbordamento horizontal. Em produção a raiz da Comunidade redirecionou para login. Sem sessão autenticada remota nem acesso de leitura aos bancos reais, a validação dos compradores e do histórico continua pendente.

## Serviços em execução observados no Railway

O domínio `comunidade.sistemazero.com.br` continua no serviço `community`, que em staging usa `packages/familia/Dockerfile`. O nome da branch não comprova qual revisão cada serviço executa. A tabela usa o último sucesso observado no levantamento. Houve novo build de Kids durante a revisão. Atualizar os identificadores antes do corte.

| Serviço | Produção | Staging | Diferenças de configuração a conferir em produção |
| --- | --- | --- | --- |
| community | 14257737 | 23275f9d | KIDS_COMMUNITY_URL, origens do Estúdio e recursos opcionais de voz |
| community-kids | 14257737 | 6fa40612 | COMMUNITY_URL e retorno ao adulto |
| members | c2daf84a | b241afac | MEMBERS_COMMERCE_DELIVERY_TOKEN, acesso privado R2 e Vimeo conforme recursos liberados |
| api-gateway | 01ef34e3 | c327550d | Mesmo token de entrega do Members, rotas, limites e segredos internos dos serviços habilitados |
| catalog | 8e24c452 | fa6d7329 | FAMILY_CHECKOUT_TERMS_VERSION, FAMILY_COMMERCE_ENABLED, MEMBERS_BASE_URL e MEMBERS_INTERNAL_TOKEN |
| funnel | 16a89d79 | fa6d7329 | FAMILY_COMMERCE_ENABLED e destino das portas comerciais |
| payments | 8e24c452 | fa6d7329 | Confirmar webhooks, Pix, cartão, recorrência, reembolso, conciliação e envio de eventos |
| auth | c2daf84a | fa6d7329 | Verificar dependências das funções de perfis, junção e remoção habilitadas |
| hub | 7fe1073a | 3666b7ea | AUTH_BASE_URL e AUTH_INTERNAL_TOKEN |

A comparação verificou nomes declarados e versões, sem ler valores secretos. Nem toda variável exclusiva do staging deve ser copiada. Conferir `.railway/variables.ts`, os serviços que usam `extra.staging`, domínios, tokens próprios do ambiente e o plano do Railway. Recursos opcionais de multiplayer, escolas e automações precisam de decisão separada. Manter as vendas novas fechadas até o teste integrado. Preservar as confirmações de pagamentos em trânsito.

### Banco e ensaio obrigatório

O diff entre as branches inclui 176 arquivos SQL novos e dois removidos em Members, 38 novos em Auth, 19 em Funil, 15 em Payments, oito em Catálogo e 22 em Hub, além de outros pacotes. São diferenças de arquivos. A lista de pendências vem do histórico de cada banco. Promover a branch inteira também levaria trabalhos de outras áreas.

1. Registrar as versões efetivamente implantadas. Fazer backup consistente, provar restauração isolada e registrar o ponto de recuperação. Ler os históricos dos dois ambientes. Em Members, usar `bun run db:journal-preflight --environment production` e repetir em staging com as respectivas conexões. Salvar os JSON sem credenciais.
2. No ensaio local, o Members de produção terminou com 179 migrações e marca `1796110731368`. A execução direta pulou as entradas 0177 a 0189 e falhou em `members.access_grant_sources`. A 0177 de certificados é idêntica à 0184 atual. A 0178 do Molda acrescentou dois valores de enum. A 0178 atual trata de tempo de uso e continua necessária.
3. Executar `tests/db/familia-migration.test.ts` contra PostgreSQL local descartável. A prova reconstrói os arquivos antigos e confirma o rollback da tentativa direta. Confere o hash dos arquivos, executa o SQL de 0177 a 0183 e de 0185 a 0189 em ordem, cada um com seu registro na mesma transação, e preserva os registros antigos. A 0179 tolera os dois valores já existentes. O verificador só reconhece o registro extra com arquivo, data, âncora atual aplicada e ambos os valores no schema.
4. O migrador oficial segue a partir de 0190. Após duas execuções o ensaio terminou com 353 entradas atuais reconhecidas, um registro histórico adicional, zero pendências e zero omissões. Repetir em cópia restaurada com dados. A prova local é exclusiva para banco descartável. Revisar o plano operacional contra o resultado real antes de aplicar. Interromper se houver outro hash, ordem, coluna, restrição ou quantidade divergente. Nunca editar o histórico publicado ou adicionar marcações sem executar o SQL.
5. Conferir os demais serviços e as dependências de cada migration. Verificar dados, tempos de bloqueio, versões dos direitos, vínculos de perfis, concessões escolares e capacidade. Guardar a evidência de reexecução sem alterações. Ver também o [procedimento do Members](implantacao/fase-1/reconciliacao-journal-members.md).

### Contas, conversas e ativação

- No Auth, seguir o [roteiro de vínculos familiares](implantacao/fase-1/roteiro-backfill-familias-staging.md). Começar com `bun run db:backfill-family-identity --environment staging --dry-run` em `packages/auth`. Revisar ambiguidades e vínculos ausentes antes de ativar o acesso por família. Conferir que a remoção segue desativada durante o ensaio. Usar um identificador único por execução e um plano próprio para produção.
- Recados respondeu 503 no banco local sem fonte ativa. Com a fonte vazia de teste ativada, a leitura e o contador funcionaram. Nunca usar esse atalho nos ambientes com conversas. Seguir [backup](implantacao/fase-1/backup-conversas.md), [classificação](implantacao/fase-1/classificacao-conversas.md), [importação](implantacao/fase-1/importacao-conversas.md), [pausa e drenagem da origem](implantacao/fase-1/pausa-fonte-conversas.md), [reconciliação e ativação](implantacao/fase-1/reconciliacao-conversas.md). Antes de liberar, conferir mensagens antigas, anexos, destinatários e contagem de não lidas em `GET /members/teacher-threads` e `GET /members/teacher-threads/unread-count`.
- A [ativação de homologação](implantacao/fase-1/ativacao-homologacao-familia.md) cobre dois planos e dois adicionais em sandbox. O endpoint `/api/catalog/family-prices/activate-staging` é exclusivo de staging. Aprovar preços, documentos, revisões e procedimento de ativação próprios de produção antes de abrir a venda. Não copiar identificadores do teste.

### Compras da Comunidade adulta

O [levantamento anterior de 27/11](reviews/2026-11-27-ofertas-avulsas-seis-meses/producao-leitura-2026-11-27.md) registra ofertas adultas de 30 dias e de 12 meses e seis pagamentos históricos ligados ao Desafio vitalício. Ele não determina quantas compras adultas de prazo longo estão ativas hoje. Conferir os termos aceitos, inclusive compromissos de manutenção vitalícia, o tratamento jurídico e a comunicação antes de reduzir qualquer prazo.

- Usar o começo da vigência original ou diferida, em UTC. Aplicar o menor entre o término contratado e seis meses de calendário, ajustando o fim do mês. Exemplo de 31/08/2027 às 15h até 29/02/2028 às 15h UTC. Não reiniciar a contagem na promoção nem no primeiro login. A regra é `paidCourseExpiry` em `members/src/domain/entitlement/purchase-expiry.ts`.
- Inventariar por pagamento, produto, oferta, comprador e curso. Comparar os aceites do Funil e o contrato congelado, inclusive cupons, compras em trânsito, cancelamentos e reembolsos. Conferir também pagamentos sem contexto do Funil, matrículas inativas, cursos retirados da vitrine e compradores sem conta vinculada. A prévia não certifica esses casos.
- Em `packages/members`, com acesso de leitura aos schemas members, payments, catalog e funil, usar `bun scripts/familia-avulsos.ts production` no ambiente correspondente. A saída só traz totais e a impressão digital do plano. `semMatricula` procura pagamentos avulsos de curso reconhecíveis via lead e oferta sem matrícula do produto. `revisar` separa inconsistências. Ambos devem zerar. Conferir a lista protegida de exceções e separar assinaturas, presentes, brindes, instituições, licenças manuais, itens adicionais e cursos infantis.
- Ensaiar em cópia, depois em staging, antes de projetar os direitos. Comparar o total a limitar e quantos venceriam imediatamente. Direitos já projetados que precisariam mudar exigem conciliação pelo Members. Na janela aprovada suspender alterações concorrentes, gerar prévia nova e conferir o ambiente. O modo de escrita exige `--apply <digest>` e `AVULSOS_RECEIPT_PATH` absoluto, novo e privado em volume persistente. A transação revalida o plano e as versões. O recibo é criado antes do primeiro UPDATE e só prova o plano. Confirmar o commit pelo resultado e pela nova leitura. Não houve execução remota.
- Repetir a prévia e exigir zero ajustes. Conferir no produto o acesso por titular, curso e perfil, o progresso, as aulas, os certificados e o crédito de assinatura. Preservar integralmente a evidência comercial. Não liberar com compra paga e válida sem acesso.

### Publicação e reversão

1. Revisar o PR para staging, obter CI verde e homologar a revisão implantada. Usar contas isoladas, caixa de correio de teste e provedor em sandbox. Executar a tabela acima em celular e desktop com Pix, cartão, cupom, pagamento pendente, perda de resposta, reentrega de webhook e estorno. Verificar login, recuperação, links antigos da Comunidade, sessão entre domínios, saída da criança e retorno à conta correta.
2. Conferir o catálogo, SKUs e seis pares de produto e oferta dos cursos avulsos, preços, termos e prazo das ofertas mensais e anuais. A 0020 pode encontrar produtos existentes. Conferir o resultado publicado, a 0021, as aulas, anexos e vídeos. Comparar as ofertas do Admin, Funil, confirmação, e-mail, Compras e autorização do Members.
3. Somente após aprovação, promover pelo fluxo de [ambientes e CI](ambientes-e-fluxo.md). Revisar todo o diff de staging para main e o plano de infraestrutura. Coordenar alterações compatíveis de banco, Auth, Catálogo, Members, Payments, Funil, Hub e Gateway antes dos clientes. Confirmar as duas áreas e só então abrir as vendas gradualmente.
4. Acompanhar pagamento confirmado sem acesso, pedidos duplicados, filas de entrega, recusas de sessão, erros de aula e falhas de isolamento entre famílias. Diante de cobrança duplicada, perda de acesso válido ou dados de outra família, fechar novas vendas e interromper a expansão. Manter o processamento idempotente de confirmações. Repor versões compatíveis dos serviços. Reverter dados por recibo e versão ainda coincidente, reconciliar projeções e revalidar compras. Preservar transações recebidas depois do corte.
