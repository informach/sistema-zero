# Implementação da fase 1

03/12: direção vigente da usuária é Root implementar/revisar/integrar e concluir
P1-02/P1-03/P1-05/P1-09; as quatro seguem abertas. Repasses externos anteriores
não transferem os ajustes finais. Relatórios qualificados passaram o probe real
Auth+Members+Gateway+Messaging/PG1/7 sem provedor; criação V2 teve os dois achados
da revisão corrigidos com RED/GREEN. Corte de armazenamento, G3/coortes, jogos,
CI/rollout/aceite integrado continuam gates. Ver checkpoint e coordenação atuais;
notas anteriores sobre responsabilidade externa são históricas.

Direção posterior02/12: usuária determinou retomar agora A1+A2 etapa 2 e
preservar os commits parciais P1-10 7d579dd29/26ea8b8c5/3cb0e8f1e, ainda sem aceite.

02/12: A1+A2 etapa 1 qualificada na staging ceba6c387:18 jobs/CI/deploy46924502736
verdes;72 vínculos classificados e conferidos,3 inativos/20 vínculos com revisões
justificadas. Repasse da etapa 2 registrado e liberado à frente externa.
P1-02 aberta; P1-10/corte de licenças/remoção V2/produção não liberados.

02/12: ceba6c387 passou tipos 46924502504, seteSQL 46924502481,
interfaces 46924503031 e17 jobs/ci46924502736. Deploy143645940837 em execução;
classificação/cobertura ainda pendentes. Etapa2/P1-10 aguardam; P1-02 aberta.

02/12: P1-02 A1+A2 etapa1 entregue f421; root revisou e corrigiu053.0205 oficial,
SQL290/1331 e demais testes dirigidos verdes, revisão limpa. Gates/implantação/
classificação ainda pendentes, P1-02 aberta e etapa2/P1-10 aguardando cobertura.

02/12:9376 fonte publicada; sete SQL verdes, tipos interfaces/CIgeral pendentes.
Banco staging confirma0203 e quatro templates ativos de bolsa, zero envios/
concessões. Produção readonly: dois contratos sem origem recuperável pelo novo
leitor, qualificação pendente antes do corte. P1-05/P1-09 em andamento, P1-02 externa.

02/12: credencial exclusiva comercial revisada na fonte; Members3/30, Gateway
130/778 e probe3/65 verdes. Par staging criado sem deploy; runtime aindaf1e,
novo SHA/gates/convergência pendentes.050 quatro tipos/sete SQL verdes, CIgeral
em fila. CI completof1e verde e serviços confirmados, incluindo Bolsas; P1-09
continua em andamento por seed/corte/integração. P1-02 permanece externa.

02/12:052 unidade2 revisada no código: retry consentido da primeira descontada,
mesma cobrança e prova canônica/preço futuro. SQL34/130; regressão232/978 e
524/1616 verdes, revisão limpa. Novo SHA/gates/rollout e aceite pendentes.
P1-05 em andamento; P1-02 externa, P1-09 segue em conferência.

02/12:052 unidade1 revisada no código: preservação de cobrança recuperável e
configuração com prova explícita.524/1616 +SQL219/941 +probe3/65 verdes. Retry
consentido inicial/unidade2 pendente, gates/rollout sem aceite.336 sete SQL
verdes; RowList do probe corrigido neste delta. P1-05 em andamento, P1-02 externa.

02/12:045004 tem produtor/retomada/probe corrigidos no código,1010/3952 locais
verdes; nova qualificação remota e rollout ainda requeridos. P1-05 continua
em andamento: próximo ajuste root reviews052/001 (setup cancela recusa/24h),
token específico e legados sem origem. P1-02 segue externa até sua entrega.

02/12: P1-05/045004 unidade1 (origem/calendário internos), SQL4/16 e regressão90/291,
dois achados corrigidos/revisão posterior limpa; ainda exige integração completa
dos produtores e retomada PAID na unidade2. P1-05 segue em andamento.

02/12: sete achados complementares P1-05 corrigidos no código. Último bloco
recupera avulsos pela fonte real sem nova cobrança: SQL59/450, contratos112/484
e legado107/478, revisão limpa. Consumidor ainda requer gates remotos;045004 e
aceite integrado permanecem. P1-09 quatro tipos/SQL/interfaces verdes; CI geral
reprovou teste Messaging (corrigido e906) e desktop Windows, sem bypass.

02/12: P1-05 fonte de consulta canônica preparada: HTTP94/346, SQL1/4,
Gateway66/848; revisão limpa. Consumidor e retomada ainda pendentes, sem fechar
o achado. P1-09/5ba passou sete SQL e interfaces; imagens conferidas. Tipos e
CI geral ainda sem aprovação completa. P1-02 segue externa.

02/12: quatro achados da revisão051 corrigidos no código. Final dirigido76/413
(SQL28, HTTP/SDK34, Core7, Admin7), zero falhas/skips. Termos congelados no Admin;
browser de cinco larguras ampliado, execução/tipos/SQL/CI do novo SHA pendentes.
P1-09 permanece in_progress, sem aceite integrado. Repasse externo registrado;
P1-05 antiga não integrada e P1-02 mantida com a outra sessão.

02/12: revisão051 com três de quatro achados corrigidos. Vencimento superado
por renovação não é enviado na retomada; SQL27/363 e HTTP7/39 verdes. Resta
termos congelados na aprovação. CI SQL anterior falhou em teste de desconexão
da P1-02, mantida com a frente externa; nenhum aceite global presumido.

02/12: revisão051 com dois de quatro achados corrigidos no código (privacidade
HTTP e autorização/instante após locks). Último bloco: SQL/probe/legado46/450 e
HTTP/contratos26/106; revisão sem novos achados. Tipos/SQL remotos pendentes.
Restam avisos obsoletos e termos congelados. P1-02 aguarda entrega externa.

02/12: revisão051 da entrega P1-09 tem quatro achados, um corrigido pela root
(privacidade HTTP). SDK/HTTP34/153 + SQL/probe18/243,52 testes sem falhas/skips;
sem aceite completo. Três ajustes restantes são da coordenação. P1-05/55d9ddb6e
aprovou quatro tipos e sete SQL remotos; CI/rollout não presumidos. P1-02 externa.

02/12: ciclo pago sem operação incremental agora fica visível por componente,
sem retirar acesso ou inventar estorno; P1-05 SQL49/384 e contratos152/646,
revisão limpa. Novo bloco aguarda publicação/gates. Seis de sete achados
adicionais têm correção no código; leitura de pagamento perdido e045004 seguem
abertas, assim como aceite integrado. Quatro tipos P1-09/58cf aprovados; não
conclui a etapa. P1-02 segue externa.

02/12, integração: três correções P1-05 publicadas17ae/9b68/5cf8; sete SQL
aprovados no último bloco, CI geral/rollout pendentes. Quatro testes P1-09
ajustados pela coordenação (20testes/247asserções), tipos corrigidos ainda por
confirmar no GitHub. P1-09 passa a in_progress/publicado, sem full review/aceite.
P1-02 segue externa; nenhuma implementação dela retomada pela coordenação.

P1-05,02/12: filas de entrega/retomada financeira separadas, lote de crédito5,
recência SQL antes do RPC para avançar além dos mesmos casos com falha. SQL48/369
e contratos152/646, revisão sem novos achados. Publicação/tipos/SQL/rollout do
novo bloco ainda pendentes; sem DDL, nova cobrança ou aceite completo da etapa.

Atualização financeira02/12: crédito17ae7af32 passou quatro tipos e SQL
Funnel/Payments; CI completo/rollout ainda pendentes. Paginação de atenção
implementada de ponta a ponta na API interna, comSQL47/337, contratos149/637
e revisão/ano0000 corrigido2/24. Novo delta aguarda publicação/tipos/SQL.
Não fecha P1-05. P1-02 segue externa, revisão só após entrega; nenhum arquivo
de sua implementação foi alterado por estes recortes financeiros.

**Direção posterior02/12:** implementação P1-02 fica com a sessão externa;
esta coordenação só a revisa/integra após a entrega. Foco ativo root: correções
financeiras P1-05. Bloco crédito corrigido localmente com recusa durável na
operação Payments e encerramento atômico no Funnel;293 testes/1319 asserções.
Revisão final/tipos/SQL remotos/implantação e demais achados ainda pendentes.
P1-09 já tem publicações parciais observadas c8ce62b4d, sem aceite presumido.

Direção vigente02/12: a frente externa que entregou P1-05 recebe **P1-09 — bolsas
próprias**, conforme docs/implantacao/fase-1/repasse-implementacao-p1-09.md.
Correções/revisão/integração P1-05 ficam exclusivamente com a coordenação;
6bfa7a7f4 não entra inteiro e a Funnel0028 publicada não é substituída. P1-09
está atribuída, ainda sem implementação/aceite comprovados. P1-03 foi entregue,
mas continua aberta para aceite integrado com P1-02; não tratar como inexistente
nem como concluída. Os registros históricos abaixo não alteram esta direção.

Controle detalhado: `docs/implantacao/fase-1/execucao.json`. Uma tarefa só termina com sua integração e seus aceites comprovados.

Diretriz vigente01/12: **esta sessão coordena, revisa, valida, corrige e integra.** A sessão Claude Code da P1-10 assume concluir P1-02 como prioridade, preservando P1-10; a outra sessão Claude Code continua P1-05. Estado WIP integrado por solicitação expressa; nenhuma etapa fechada por isso. Repasse em docs/implantacao/fase-1/repasse-implementacao-p1-02.md e coordenação em coordenacao-frentes.md. Cada etapa exige revisão/aceite e full review integrado ao final. P1-01/P1-04 concluídas; P1-02/P1-03 abertas.

Esclarecimento posterior: Claude Code faz implementação geral e segue à próxima
tarefa. **Todos os ajustes são desta coordenadora**, inclusive correções técnicas
e comerciais; não devolver a fila às implementadoras. Entrega inicial e aceite
final são estados distintos; dependências não são simuladas para fechar etapas.

- [x] P1-01: Fixar baseline, contratos e decisões de transição
- [ ] P1-02: Família durável, responsáveis e admissão por fonte
- [ ] P1-03: Direitos positivos, contexto e recursos nativos
- [x] P1-04: Preço versionado, catálogo e cotações
- [ ] P1-05: Checkout misto, snapshot e entrega idempotente
- [ ] P1-06: Assinatura familiar, extras, trocas e inadimplência
- [ ] P1-07: Razão de crédito e estorno parcial durável
- [ ] P1-08: Obrigações fiscais por financiamento e tomador
- [ ] P1-09: Bolsas próprias do Sistema Zero
- [ ] P1-10: Autoria central e publicação das bibliotecas
- [ ] P1-11: Player de atividades e execução contextual da Jornada
- [ ] P1-12: Salvar, executar e importar projetos com consentimento
- [ ] P1-13: Ferramentas livres, Arquipélago e fronteiras do jogo
- [ ] P1-14: Ajuda familiar, recados e moderação Sistema Zero
- [ ] P1-15: Montador e player de oficinas oficiais em dois modos
- [ ] P1-16: Ingressos, confirmação e grupos exclusivos oficiais
- [ ] P1-17: Mídia oficial, supervisão, gravação e limites
- [ ] P1-18: Oferta familiar, compra e área dos responsáveis completa
- [ ] P1-19: Produzir e publicar o conteúdo vendido às famílias
- [ ] P1-20: Migração familiar, controles, privacidade e operação
- [ ] P1-21: Homologar e implantar a oferta familiar inteira
