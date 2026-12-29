# Repasse: concluir a P1-02 sobre a staging integrada

**Fonte principal de aceite:** proposta comercial em
`C:/Users/tocha/projects/sistema-zero/output/proposta-familias-escolas-2026-11-29/`,
apoiada pela técnica em
`C:/Users/tocha/projects/sistema-zero/output/proposta-tecnica-familias-escolas-2026-11-29/`.
Atender o produto prometido no recorte da fase, não apenas o código/plano.
Ler [critérios e precedência de revisão](criterios-revisao-propostas.md).

Decisão da direção em01/12/2026: esta sessão passa à coordenação, revisão,
validação, correções e integração. A sessão Claude Code que estava na P1-10
assume a implementação e fechamento da P1-02 como prioridade. Preservar seu
trabalho da P1-10; não disputar duas etapas ao mesmo tempo. A outra sessão Claude
Code continua P1-05. A coordenação não tem acesso direto a essas sessões:
mensagens passam pela direção e por coordenacao-frentes.md.

A direção esclareceu depois: a implementadora entrega o que construiu e segue
para a próxima tarefa; **todos os ajustes ficam com a coordenadora**, sem devolver
fila de correções. Este repasse orienta a implementação geral; suas pendências
e aceites continuam sendo conferidos e corrigidos pela coordenação.

## Base e documentos obrigatórios

O estado local antes preservado foi incorporado no commit40d90efad. O merge
1828706d63fbe9deff095ff5de73bcbca43af829 incorpora a P1-05 atéfff917c90;
conflito de imports do composition-root Members foi resolvido mantendo os dois
módulos. Não reaplicar patches antigos: esse trabalho agora está no Git.
Atualizar origin/staging e usar o seu HEAD vigente, que pode incluir novos commits.

- Plano completo: [Fase1, P1-01 a P1-21](../../superpowers/plans/2026-11-29-fase-1-familias.md), especialmente P1-02.
- [Proposta técnica](../../familias-e-escolas/proposta-tecnica/README.md) e [precedência das fases](../../superpowers/plans/2026-11-29-implantacao-por-publico.md).
- [Controle de execução](execucao.json), [checkpoint](../../../.compozy/tasks/fase1-familias/_checkpoint.md), [coordenação](coordenacao-frentes.md).
- [ADR007: sujeito e proveniência](../../../.compozy/tasks/fase1-familias/adrs/007-sujeito-e-proveniencia-da-aprendizagem.md).

O plano foi originalmente elaborado sobre main. A ordem posterior da direção
é executar sobre a staging e aproveitar/revisar os lotes1–19. Não voltar à main
para descartar a implementação integrada, nem presumir que staging está liberada.

P1-01/P1-04 concluídas. **P1-02 continua in_progress; P1-03 não tem aceite
integrado.** P1-05 pode avançar, mas não fechar suas dependências por simulação.
P1-10 tem trabalho parcial próprio da sessão sucessora, não um aceite presumido.

## O que já existe e deve ser aproveitado

Auth tem família durável, guardas e permissões, convites opacos com CAS/replay,
aferição etária/consentimentos, leitores de identidade/armazenamento, criação por
fonte e materialização preparados. Existem fontes reais para identidade histórica,
equipe, propósito confirmado de remoção e ciclo de entrega de conversas. Ver os
guias locais: presença do código ou de uma porta não prova composição/deploy.

Gestão de responsáveis está ligada a Core/Auth/Gateway/BFF/Kids: crianças sob
guarda independem de lista financeira; diretório por criança, convite/reemissão,
prévia privada, aceite e retirada. Entrada pública usa fragmento, não query;
cadastro comum emite sessão parental Kids sem comprar/criar família/perfil. O
convidado aceita explicitamente. Não se promete envio automático de email.

Auth0045/0046/0047 preparam caso, confirmação/cerca e encerramento de vínculos
adultos. Desvinculação preserva criança/guarda de B, história e dispositivo
cadastrado por A. Fonte do propósito lê o ledger confirmado real. Isso ainda
não é remoção distribuída operacional: faltam composição/peers/finalização.

320cfa2dc publica sid=ID real da família de refresh para sessão regular, rotação
estável, anti-spoof/redação no Gateway e finalidade privada access_rights_admin.
O Auth lê papel/sessão/cerca atuais, exige refresh regular atual positivo, nega
perfil inclusive no intervalo de rotação e limita atestação a2s. Não confundir
essa autoridade de equipe com a D1 parental da P1-03.

P1-03 tem direitos positivos, worker30/90, jogo com fonte positiva e Admin.
e194579ad/reviews039 corrigem segurança de continuidade, namespace tipo+UUID,
prazo Auth/licença no lote, replay manual após vencimento e escalada comercial→
segurança. 0200 oficial corrige dois CHECKs de0198 por avanço. Esses recortes não
eliminam D1–D4 nem o restante dos consumidores.

## Estado exato do trabalho integrado antes do repasse

1. **Preferências nativas:** composição Members usa LearningPreferencesService,
   DrizzleLearningPreferencesRepository e ResolveLearnerExecutionService; rota de
   preferências usa contexto de armazenamento. LearningService, PlatformAction e
   SectionProgression recebem o provider. Foram removidas a porta/serviço/repo/fake
   legados de ProfilePreferences; a tabela não foi apagada. Avatar/quarto e os
   demais writers ainda exigem avaliação do seu namespace e autorização.
2. **Consumidor administrativo preparado:** novo domínio/porta/gateway de
   staff-access-rights-authority e access-rights-admin-context. Serviço e rotas
   exigem ator regular com SID; comandos levam atestação efêmera, timeout SQL e
   guarda final com rollback. Leituras conferem o prazo após projeção. Hash/ACK
   não dependem do SID nem do relógio de uma repetição.
3. **DI administrativa incompleta de propósito:** access-rights.composition.ts
   ainda cria AccessOperationsService sem admin. Ausência é negada (503); não
   fabricar autoridade para fazer a tela passar. Confirmar produtor Auth real,
   compor o gateway e provar o fluxo inteiro. Portanto reviews039/issue_002
   continua aberta. O repasse solicitado é do estado atual, não de uma release.

## Pendências: ordem de retomada e saída observável

### 1. Concluir consumidores e fechar reviews021/issue_001

Preferência lida com scope atual ainda pode virar evidência de cor gravada pelo
caminho legado saveSectionProgress após vencer o prazo. Levar a mesma identidade,
proveniência e janela à transação de progresso; conferir depois do SQL e fazer
rollback integral, sem renovar a prova para salvar um resultado antigo. Reproduzir
com lock real. Não fazer HTTP sob locks. O fato de os testes comuns passarem não
resolve esse achado: falta a prova adversarial de expiração durante a escrita.

Concluir a troca dos demais consumidores/escritores de aprendizagem, arquivos,
conversas, projeções e efeitos que ainda dependem do login/criador como sujeito.
As portas nativas e readers preparados não bastam enquanto o caminho público
continua legado. Não substituir globalmente resolveAccountId.

### 2. Fechar admissão por fonte e dependências reais D1–D4

Ler admissao-por-fonte.md, tentativas-admissao.md e ADRs004–007. Compor a reserva/
confirmação/cancelamento com tentativa e materialização reais, repetíveis, sem
vagas duplicadas e sem exigir assinatura quando a fonte válida for bolsa ou
ingresso oficial. Perfil novo pending só fica ready após cumprir o protocolo.

D1: Auth atesta o responsável real, sem converter comprador/guardião em ator
infantil fictício. D2: autoridade financeira da família para escolher perfis
cobertos, distinta de guarda e manage_consents. D3: ponte explícita perfil→família
durável→conta financeira antiga, sem recriar adulto apagado. D4: admissão pronta
dos novos perfis. Coordenar essa fronteira com P1-05; contrato comercial não cria
autorização de identidade por conta própria.

### 3. Fechar preservação da criança na remoção adulta

Ler preflight-remocao-adulta.md, casos-remocao-adulta.md,
confirmacao-remocao-adulta.md, fonte-proposito-remocao-adulta.md e
desvinculacao-auth-remocao-adulta.md. Concluir peers Members/Hub, recibos por
namespace, auditoria e finalização durável. Só depois ligar fluxo operacional
mutador/worker. Não chamar DELETE legado como atalho nem tratar DELETE da fixture
como implementação. Propósito confirmado é a fonte, não SID antiga do operador.

A exclusão de A não elimina criança com guarda B ou financiamento independente.
UUID igual em namespaces adulto/perfil não autoriza apagar o outro sujeito.
Principal financeiro ausente fica recovery_pending com principalNULL; B mantém
estudo, sem ser promovido automaticamente a dono financeiro ou criador histórico.

### 4. Terminar integração, migração e corte

Concluir UX/rotas/casos restantes do plano, ligar produtores/consumidores apenas
com versões reais confirmadas, executar backfill com coorte/checkpoint/relatório e
reconciliar ausências sem fallback permissivo. Provar os cinco cenários obrigatórios
da P1-02 em operações reais, inclusive capacidade concorrente, ingresso sem plano
familiar e revogação com sessão aberta. Verificar que assertP102 está ligado a
teste executável e conector real, não somente exportado como exemplo.

Preservar identidade visual de cada espaço, área dos responsáveis no Kids e
histórico produtivo. Não retirar área adulta agora com base em quatro compras
estimadas: inventário real encontrou seis contratos até28/05/2027; decisão de
substituição do portal pertence à fase institucional.

## Provas disponíveis e limites

| Recorte | Evidência | Limite |
|---|---|---|
| Auth até produtor320 | SQL282/1489; HTTP/token/Gateway190/742; review040 corrigida | Não comprova deploy ou consumidor Members |
| Gestão de responsáveis02a | Browser46719336418 e SQL46719336275 success; capturas tablet/celular/aceite inspecionadas | Browser usa transporte controlado, autoridade qualificada separadamente |
| Correções P1-03 | SQL20/93, unitários74/246; reviews036/039 resolvidas nos recortes descritos | Admin atual e D1–D4 ainda sem aceite integrado |
| Estado Members do repasse | SQL20/93 com dublê explícito da porta Auth; seis arquivos dirigidos52/327; Biome22 sem erro | Não prova Auth real através de Members nem reviews021/001 |

Logs locais: D:/sistema-zero-review-fase1-20261129-evidencias. Revisões e resumos
estão versionados; para evidência portátil, usar também os runs do GitHub.
Tipos/build/browser pesados só no GitHub. SQL dirigido em banco local próprio e
descartável é permitido; rodar processos de teste sequencialmente. Não usar
expect(SQLpromise).rejects: no Bun1.3.11 pode travar a TX; usar rejectionOf/failure.

Última leitura real do Auth staging: deployment97526526-0a96-4d5f-b99e-3bbadbccbf6f,
SUCCESS, commitd560c24ac392defef16cc81b2cf37235bad954d2, criado01/12 às12:56UTC.
Reconsultar: não presumir 320cfa2dc implantado por estar no Git. Não compor
consumidor de contrato novo supondo que uma versão antiga do endpoint é suficiente.

## Migrações, compartilhamento e entrega

Auth até0047, Members até0200 e Payments até0031 estão publicados: imutáveis.
Consultar staging novamente e coordenar o próximo número antes de gerar DDL.
Usar db:generate oficial; não editar journal/when/hash para forçar aplicação.
O gate de [reconciliação do journal Members](reconciliacao-journal-members.md)
permanece obrigatório: watermark produtivo observado pode pular178–184 e quebrar
185. Não considerar o banco novo local como prova desse banco produtivo.

Não editar o checkout/índice/HEAD desta coordenação nem descartar outros worktrees.
P1-02 assume Auth/identidade/consumidores nativos; P1-05 assume comércio. Mudanças
em Core compartilhado, Gateway, Members/schema/composition-root/server e journals
exigem coordenação pelo documento comum. Integrar conflitos preservando ambos os
domínios. Cada frente atualiza somente sua etapa no controle.

Sem ações em produção, cobranças, contato com pessoas, exclusões reais, force-push,
cancelamento manual de CI ou deploy que dispense os gates. Staging integrada
continua em homologação. Ao entregar, informar SHA, arquivos, testes, pendências
e demonstrar os aceites; a coordenação revisa/corrige antes de concluir a etapa.

## Mensagem para encaminhar à sessão da P1-10

> Assuma a implementação geral da P1-02 como prioridade, preservando o trabalho
> da P1-10 para retomada posterior. Atualize sua base pela staging; o estado local
> da sessão anterior já foi integrado. Leia este repasse, o checkpoint, o plano
> completo da fase1 e a coordenação. Conclua os fluxos e as pendências listadas,
> incluindo reviews021/001, admissão/D1–D4, preservação da criança e corte real.
> Não recomece o levantamento nem simule dependências. Coordene arquivos e DDL
> compartilhados com a frente P1-05. Entregue código, testes, revisão e evidências
> para a sessão coordenadora conferir, corrigir, ajustar e integrar. Após a entrega
> inicial, siga para a próxima tarefa do plano; todas as correções ficam com a
> coordenadora. Não declare aceite da etapa antes da conferência integrada.
