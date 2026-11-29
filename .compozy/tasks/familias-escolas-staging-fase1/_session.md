# Estado da revisão · 29/11/2026

Objetivo: revisar os19 lotes antigos, corrigir os achados e entregar levantamento da staging corrigida→21tarefasP1. Não implementar a fase1 inteira nem promoverprodução.

Checkout isolado: C:/Users/tocha/projects/sistema-zero-review-fase1-20261129, HEADdetached a6ac0178fea00254c57fc3c69c2173152eec8ee3. Workspaceoriginalcompartilhado C:/Users/tocha/projects/sistema-zero permanece preservado. Base inicial BECC dos lotes18/19 já incorporada. Sem push ainda. Somente staging canônica pode receber integração; não criar PR/branch remota. Não repetir a ideia antiga de CI em branchreview: LEIA-PRIMEIRO exige apenasstaging/main.

10issues na rodada001:001/009críticas;002/004/005altas;003/006/007/008/010médias. Nove reproduções comportamentais RED noBECC,010TS2353 identificado noCIa6ac. Correções implementadas e focadas verdes, com complementos abaixo. Statusvalid até gates finais.

Equipe:
- Identidade:001/008, protocolo preparado→confirmação local→ativo, fonte versionada, fila/tombstone, sem APIsS2S antigas. Complementos: legadoAna→Bia põe matrícula aguardando novoaceite/históricoprofileNULL; perfil arquivado duranteactive vira tombstone/aguardandocrianca com plano preservado. Dois REDsSQL→2verdes/16asserts. Reexecuta regressãoInstitutions completa49casos após complemento; encerraráformato/imports/docs.
- Financeiro:002/003 jáverdes;009refundintegralCASúnico+GETestrito+workerpaginação+UIpolling todosverdes. NOVAintegração descobre que cicloPAIDcomrefundpending não pode alimentar crédito de troca. Root AUTORIZOU cercaCAS no MESMOPayment entre reserva decrédito da troca e refund. Desenho emexecução: minimizarprotocolo usando comando createSubscription existente se possível; nãoimplementarrazão parcialuniversal. Não basta SQLfilterporquequote→refund→chargeainda correria. Pedidas provas ambasordens eUNKNOWN/retry/desfazimentoda cadeia.
- Aprendizagem:004–007 finalizados;revisouindependentemente009 e001/008, achados enviadoscorrigidos. Semediçãoagora.

Provas recentes:
-002/003:39family-plan-change,6unitresolvedor,1SQLFunnel,0fail.
-004–006:6SQLreal,23asserts, repetido apóscleanup/envHUB_MODERATION_TEST_DATABASE_URL, semwarning.8arquivosregressãoHub=48testes,0fail.
-007:1SQLfocadoverde; rodararquivo completo nofechamento.
-001/008: People27,Enrollment41,Auth13;AuthSQL9/45asserts;InstitutionsSQL47/436antes2complementos;2complementosSQLverdes/16. Gateway31,cliente18,matriculaHTTP10,pessoasHTTP8,BFF31,UI13.
-009final:10novos33asserts,10refund26,3parser4,3SQL13(batch1/2ticks),1AdminReact6. Regressões21Efígateway+15client+21process+27subscription+27Paymentaggregate,0fail. Novofinancial-creditclaim ainda precisaRED/green.
-010: readsChildPlans usa InstitutionLinkClaimCore;10testesKidsverdes;build/typesaguardamCI.
- Logs originais emroot/.tmp/review-19-lotes/testes/, preservarvermelhos/attempts.

Infra:
- PostgresEXCLUSIVOcontainer sz-review-19-lotes-20261129,127.0.0.1:15479,review/review-local-only (credencialsintética). Bancos institutions_review,auth_review_001,payments_review_009,hub_review_round001,funnel_extra_review eMembersauto. Não tocar informach-*.
- Apenasfocadoslocais serializados; SEMtypecheck/build/fullsuite/globalBiomelocal. HeavyCIcanônicoGithub. KidsCWDpacote paraDOMnormal.
- MigrationsAuth0029+0030,Institutions0012+0013,Hub0029,Payments0030 geradasDrizzleclockreal/ordemmonotônica conferida. Custom0013recebeuquarentena nominal. VariávelIDENTITY_SYNC_INTERVAL_MS=30000 criadaSOMENTEInstitutionsstaging,skipDeploys=true viaRailwayMCP; semdeploydessaalteração ainda.
- CIymlrecebeupassosSQLisoladosAuth/Hub/Funnel;Hubtesteusaenvprópriaevita TEST_DATABASE_URLgenéricadomarcomonorepo. Nãoadicionarflagsqueignoremchecks. CIbase46298084911a6ac aindaexecutando;KidsE2EfalhouTS2353(010),demaischecksemprogresso. NenhumCIde nossas correçõesdisparado ainda.

Documentos:
- docs/familias-e-escolas/revisao-staging-fase1/{delta.py,gerar.py,levantamento-fase1.md,matriz-fase1.json,index.html,inventariar.py,inventario-lotes.json,relatorio.md,verificar.py} criados.
-21tarefas/89caminhos, casos/interfaces/refs/deps preservados da matriz original, fontesmain-only intactas. Inventáriocanônico889paths. Verificadorpassou,linksconferidos. LeitorHTMLdesktopvistoe expandir/recolher21funcionam;medidatablet820semoverflow. TentativacapturascreenshotMCPposteriortravou/terminada, nãoébugapp.
- Relatóriotemestado provisório e contagensantigasa atualizarnofechamento;corrigirHub45→48. Proseformat foi corrigidopara nãomudarhrefs/códigos (gerador). Não incluir __pycache emcommit.

Próximo:
1.Terminarreserva créditodetroca009 e prova;terminarregressões001/008;revisardiffs finais.
2.Testesfocados finais/casosSQLmudados;Biome sóarquivosmodificados;gitdiff--check.
3.Integrarstagingatualizadasemalteraroriginais;commitporcaminhos,conferirSHApush. Evitarpublicarfontesdocumentaisdeoutrasfrentes semrevisão: cópiasproposta/planos estão untrackednoisolado. Código+reviewdocs podem sercommits próprios;relatórioslocaisfinalespelhadosoriginal.
4.CIcanônicopesado e acompanhartodosfalhos, nenhumaalegaçãogreenantesprova. Deploystagingautorizadopelasregras,produçãoNÃO. ProtocoloAuth/Institutionsprecisaonda coordenada/cuidadocomcutover.
5.Atualizarissues/meta/relatório/evidências/matrizSHA;espelharentregáveisoriginais;entregarlinksconcisosPortuguês. Manterevidências/limiteshonestos. Removersócontainerdescartávelpróprioaoencerrar.