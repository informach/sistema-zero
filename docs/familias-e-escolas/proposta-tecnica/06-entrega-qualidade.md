# 06 · Execução, migração e qualidade

## 1. Plano de entrega com dependências

A entrega comercial é por público: F1 famílias independentes completas; F2 instituições parceiras completas; F3 escolas completas; F4 consolidação e expansão. Conteúdo, formação, financeiro/fiscal, suporte e implantação acompanham F1–F3. F4 amplia e consolida, sem concentrar obrigações indispensáveis já vendidas. Os planos detalhados e a matriz estão em `docs/superpowers/plans/2026-11-29-implantacao-por-publico.md`.

Cada entrega é uma unidade revisável com domínio, migração, APIs, interface necessária, testes, observabilidade e documentação. Não considerar pronta uma tabela sem o fluxo que a usa. As referências de aceite `T01`–`T36` abaixo são detalhadas na seção 5.

| Entrega | Escopo concreto | Depende | Evidência de saída |
|---|---|---|---|
| E00 | Fixar baseline, requisitos, políticas e contratos públicos; inventário da main e de direitos históricos | — | Matriz completa, amostras legadas e validação dos schemas |
| E01 | Resolver direitos positivos, fontes, ações, validade e observabilidade em sombra | E00 | T01/T02; nenhum guard depende de inferência comercial negativa |
| E02 | Responsáveis adicionais, custódia provisória e admissão contextual | E00/E01 | T03/T04; perfil provisório e familiar preservam ID |
| E03 | Serviço institucional, tenant/RLS, unidades, equipe e convites | E00 | T05/T06; duas instituições isoladas no papel SQL real |
| E04 | Matrículas, importação, bilhetes, aprovação e revogação | E02/E03 | T04/T06/T07; ativação/saída recuperáveis |
| E05 | Editor de ficha, revisão imutável, variantes e coleção editorial | E00 | T08; baseline/soluções/ativos recuperáveis |
| E06 | Player contextual, tentativa, projeto, evidência e runtime local | E01/E02/E05 | T09/T10/T11; fluxos antigos continuam funcionando |
| E07 | Turmas, atribuições, plano combinado, sessão e relatórios contextuais | E04/E06 | T07/T09/T12; recortes por papel e duas instituições |
| E08 | Snapshots V2, licença avulsa, cobertura por perfil e continuidade | E01/E05/E06/E20 | T02/T13/T29; biblioteca sem plano base funciona |
| E09 | Ciclos/componentes familiares, condição direta/parceira e carência | E01/E08 | T14/T15; aniversário preservado e sem cobrança dupla |
| E10 | Refund parcial durável, reserva, confirmação e fiscal por snapshot | E00/E08 | T15/T16; timeout e concorrência seguros |
| E11 | Contratos, capacidade, ocupação, fechamento, Pix e obrigação fiscal integrada | E03/E04/E08/E10/E20 | T17/T28; memória de cálculo e nota rastreada |
| E12 | Bolsas SZ e patrocínios por orçamento e concessões independentes | E01/E02 | T02/T17; nenhuma dependência de indicação/vendas |
| E13 | Laboratório, dispositivo, crachá, troca de aluno e contingência | E02/E04/E06 | T18; fila/cache privado não vaza |
| E14 | Recados, mural contextual, moderação, controles/tempo e políticas de IA | E01/E07 | T12/T19/T27; atividade concluível sem social/IA; ajuda por origem e preferência geral |
| E15 | Fiscal CNPJ automatizado, exportação, retenção, runbooks e painéis operacionais | E10/E11/E14 | T16/T19/T20; recuperação e exclusão demonstradas |
| E17 | Seleção de conteúdo e oficinas institucionais: delegação, modalidade, execução e projetos | E03/E04/E06/E07/E13 | T21; presencial sem mídia e educador externo sem staff |
| E18 | Pacote separado, agenda, reserva, quota, reposição e cobrança de oficinas | E08/E11/E17/E20 | T22/T30; concorrência, cancelamento e direitos completos |
| E19 | Arquipélago incluído no completo e avulso: cobertura, concessão e gate no jogo/host/APIs | E01/E02/E08/E10 | T23; união de fontes e direitos anteriores preservados |
| E20 | Fundação de preços: tabela versionada, faixas, volume familiar, blocos e contrato de cotação; integrada por cada consumidor | E00 | T26; valores rastreáveis e totais coerentes |
| E21 | Formatos institucionais para turmas de 40, fila de palavra, turnos de áudio e qualificação de capacidade por unidade/modalidade | E13/E17/E18/E20 | T32/T35; 40 alunos e quatro educadores, projetos e mídia isolados |
| E16 | Conteúdo, formação, homologação e implantação completos por público; consolidação final | Recortes aplicáveis de E00–E15/E17–E21 | Gate F1, F2 e F3 sem pendências do público vendido; aceite final F4 |

E02, E03 e E05 podem evoluir em paralelo após estabilizar contratos. E09/E10 podem avançar paralelamente após o modelo financeiro, com release conjunto quando a oferta exigir ambos. Produção de conteúdo inicia em E05 e acompanha E06; não esperar o fim da engenharia para descobrir que não há atividades utilizáveis.

Exportação e auditoria acompanham cada módulo desde o início; E15 consolida a qualificação final dessas capacidades e do fiscal automatizado. E20 é a fundação de preços após E00; compras, vagas e oficinas integram essa fundação em suas entregas, sem depender de um lançamento prévio. E00–E21 são etapas de construção do mesmo produto completo, não versões comerciais reduzidas. Não há liberação dependente de piloto, conteúdo incompleto ou operação manual cobrindo falta de automação.

## 2. Preparação da implementação

Antes de iniciar código, atualizar a main e registrar divergências desde este baseline. O levantamento para os quatro planos usa somente a main atualizada, conforme reforço da direção. Qualquer análise futura de reaproveitamento da staging é trabalho separado e não constitui evidência destes planos nem altera automaticamente requisitos.

Transformar E00–E21 em tarefas com arquivos alvo, migrações, contratos e critérios da matriz. Estimar esforço por equipe depois de definir integrações e conteúdo a produzir. Não há cronograma ou custo fechado nesta especificação; não é responsável prometer uma data a partir de contagem de telas. Os critérios abaixo verificam a prontidão integral antes do lançamento, sem reduzir escopo para acelerar a venda.

## 3. Migração da base existente

Nos recursos com dados, direitos e consumidores produtivos, usar expandir → compatibilizar → preencher → comparar → trocar escritores/leitores → restringir → retirar legado. Oficinas ao vivo, Arquipélago e Python nunca foram usados em produção, segundo a direção; nesses módulos substituir o modelo e remover caminhos antigos sem compatibilidade artificial, conferindo somente dependências compartilhadas produtivas e destino de dados de teste. Não exigir migração de usuários inexistentes. Toda migração tem plano de verificação e retomada; identificadores, condições pagas e evidências são preservados.

| Área | Migração proposta | Verificação e retorno |
|---|---|---|
| Perfil/custódia | Acrescentar discriminador, backfill familiar dos perfis atuais; permitir provisório somente após leitores compatíveis | Contagem/constraints; desligar criação provisória sem remover perfis criados |
| Identidade de sessão | Evoluir contexto confiável para custódia/perfil/conta opcional; preservar claims de sessões familiares atuais | Nenhum cliente envia cabeçalho de autoridade; sessão institucional nunca chega à área dos pais |
| Responsáveis | Criar relação principal para cada proprietário atual; adicionar convites depois | Comparar acesso antigo e novo para principais; revogação testada |
| Direitos | Inventariar grants, compras, concessões manuais e direitos atuais/futuros prometidos; criar equivalente explícito | Modo sombra com diferenças explicáveis; não congelar contrato amplo em lista menor de cursos |
| Snapshots | Introduzir V2; parser V1 preservado; novas vendas só V2 quando módulo ativo | Replay de compras históricas; snapshot inválido vai à operação, sem catálogo como fallback silencioso |
| Projetos de aula | Preservar IDs existentes e resolver aulas pelo adaptador legado | Amostras reais anonimizadas retomam e exportam; nenhum rename massivo de blob |
| Evidências | Acrescentar contexto/versionamento de forma compatível; registros antigos mantêm proveniência de aula | Não fabricar instituição/tentativa retroativa; marcar origem legada conhecida |
| Refund | Criar operações/ledger; mapear integral confirmado somente com evidência | Estado incerto exige conciliação; não reenviar devolução durante backfill |
| Fiscal | Discriminar tomador e origem do snapshot; legados continuam CPF válido | Documento histórico não é reemitido; CNPJ automatizado após homologação, manual somente em contingência autorizada |

Backfills têm cursor/checkpoint, lote limitado, métricas, dry run e idempotência. Índices grandes e validações de constraints são planejados para não bloquear aula/checkout. Respeitar schema e journal por pacote e gerar migrações com timestamps reais na implementação. Evitar novos enums PostgreSQL de difícil evolução para estados extensíveis; preferir texto com CHECK conforme convenção vigente. Não escrever números de migração futuros antecipadamente.

Não consultar diretamente tabelas de outro serviço para decidir acesso. Exceções de migração têm ferramenta dedicada, acesso temporário auditado e expiração; não viram dependência de runtime. Não manter duas rotinas concorrentes concedendo o mesmo direito durante transição.

## 4. Flags, compatibilidade e reversão

Flags são por capacidade e coorte: `institutional_access`, `provisional_profiles`, `activity_library`, `activity_execution`, `collection_sales`, `family_plan_changes`, `institutional_billing`, `institutional_social` e `school_ai`. Toda flag tem dono, validade e critério de remoção. Não criar flag por criança ou para esconder erro de domínio.

Flag desligada impede novos efeitos da capacidade, preserva consulta/retomada segura do que já foi adquirido e não modifica contrato pago. Kill switch de IA, publicação e vendas é separado de autosave. Runtime com revisão insegura pode ser bloqueado sem apagar projeto.

Rollback operacional desativa novos inícios/vendas e retorna leitores compatíveis. Dados e pagamentos já criados não são revertidos por `DROP TABLE`. Se houver efeito externo, a recuperação é compensação de domínio registrada, não rollback fictício. Manter pelo menos uma versão compatível de leitor durante a janela de implantação. Remover adaptadores somente após tráfego e dados legados estarem cobertos por prova.

## 5. Testes por risco

| ID | Família de teste | Casos obrigatórios e resultado esperado |
|---|---|---|
| T01 | Direitos/ações | Plano, coleção, vaga, bolsa, legado, origem desconhecida, fontes simultâneas, validade exata e falha de dependência; nenhuma concessão por ausência de classificação |
| T02 | Cobertura/continuidade | Dois perfis escolhidos, terceiro negado, concorrência na última vaga, extra familiar sem ampliar coleção, fim de uma fonte preservando outra, 30/90 dias nas bordas |
| T03 | Responsáveis | Convite errado/reemitido/expirado, aceite concorrente, consentimentos conflitantes, revogação em sessão aberta, exclusão do principal com outras fontes válidas e financeiro separado |
| T04 | Provisórios/claim | Aula antes do lar, política escola/parceira, admissão interrompida, reemissão versus aceite, custódia encerrada, claim mantém projeto e disputa sem merge automático |
| T05 | RLS/tenant | Leitura/escrita sem filtro, insert cruzado, FKs, views/exportação, conexão devolvida ao pool e papel SQL sem bypass |
| T06 | Equipe/vínculos | Convite/removal concorrentes, profissional revogado com JWT ainda válido, substituição e negação de turma indevida |
| T07 | Matrícula/tarefa | Compra não prova pertença, ativação pendente, encerramento concorrente, novos alunos após publicação, prazos/versões e curso anterior com nova resposta de variação |
| T08 | Editorial | Schema/ficha, solução ausente, baseline já atende tudo, alternativa válida, erro plausível, ativo sem licença, publicação concorrente e retirada |
| T09 | Tentativa/contexto | Mesma atividade em duas instituições e família, retomada, reinício explícito, sucessora de variante incompatível, dupla com projeto compartilhado e contribuição separada |
| T10 | Salvamento/runtime | Reserva sem upload, commit repetido, revisão antiga, duas abas, baseline forjado, hash divergente, decisão expirada, runtime fora do escopo e queda do executor |
| T11 | Evidência/aprendizagem | Declaração versus check, partida obrigatória ainda pendente, variação sem duplicar curso, sem XP/posto implícito, marcação histórica e ajuda sem punição |
| T12 | Recorte/recados/social | Professor/financeiro/coordenador, duas instituições, thread escolar visível ao responsável, sem conversa clínica privada profissional-criança; ajuda pedagógica visível ao guardião permitida, mural privado, moderação e destino único |
| T13 | Compra/entrega | Webhook duplicado/reordenado, snapshot alterado no catálogo, pagamento sem licença, escolha tardia dos perfis, licença sem assinatura e compra simultânea |
| T14 | Ciclos/componentes | Upgrade para completo com jogo R$13,55 no caso 15/30 dias a preços 69,90→97; downgrade futuro, licença avulsa independente, calendários, cupons e confirmação tardia |
| T15 | Falhas financeiras | Refunds concorrentes, queda entre cancelamento/revogação/reserva e provedor, pagamento tardio, timeout desconhecido, múltiplos parciais, carência e cancelamento não confirmado |
| T16 | Fiscal | CPF/CNPJ automático, pagador diferente do tomador, garantia por snapshot, contingência manual versus webhook, parcial sem cancelamento integral indevido e conciliação |
| T17 | Contrato/vagas/bolsa | Flex/Anual/Parceira, mínimos, expansão, corte, fechamento repetido, Pix expirado/reemitido, recebimento tardio/duplicado, crédito excedente, saldo zero e orçamento esgotado |
| T18 | Laboratório | Crachá em aparelho não admitido, perda/revogação, troca de aluno online/offline, cache/upload pendente, sem acesso financeiro/familiar |
| T19 | IA/controles/dados | Até 5º sem IA, autorização de aula expira, negativa parental vence, limite permite salvar, material profissional ausente de prompt/exportação e exclusão por categoria |
| T20 | Operação/carga/recuperação | 40 inícios em dez segundos por turma e até quatro educadores, 100 sessões distribuídas, fila saturada, dead-letter, restauração de backup com tombstones e runbook executável |
| T21 | Oficinas/modos/delegação | Educador externo organiza/conduz sem staff, não edita/publica curso, presencial inicia sem mídia e nega token de vídeo, online supervisionado, dois tenants e revogação de ajuda/gravação |
| T22 | Oficinas/contrato/agenda | Pacote separado, seleção só do acervo permitido, quota/agenda concorrente, reposição, expiração, cobrança, projeto contextual e exportação sem duplicar progresso; grupo exclusivo online até oito, própria família+convidados, pagador sem guarda dos convidados, aceite pelo guardião e fonte local sem plano extra; corrida aceite/revogação/expiração não duplica vaga ou criança; retirada individual preserva os demais e sua cobertura; conjunto de duas datas iniciado não aceita troca de convidado entre elas, mesmo antes da segunda; compra independente tem sua própria composição |
| T23 | Arquipélago/adicionais | Completo direto concede jogo nos perfis cobertos; parceria/vaga exigem avulso; avulso sem base concede só jogo; expirar uma fonte preserva outra, patrimônio, controles e legados |
| T24 | Montador/projeção de oficinas | Curso gravado ou atividade como fonte sem novo curso; mesma divisão/atividades; online com um palco de transmissão; presencial com layout adaptativo para tablet, sem mídia; requisito de vídeo convertido por política e sem aprovação automática dos objetivos |
| T25 | Tablet como aparelho principal | Tablets físicos iPad/Android: toque/arraste, alternativas, controles de jogo, teclado virtual, retrato/paisagem, safe areas, rolagem, suspensão/retomada, rede escolar, salvamento e troca de aluno; desktop/telefone por modalidade |
| T26 | Preços e faixas | Limites 1/9/10/29/30/99/100 famílias, mínimo dez vagas Flex, reserva 50/51/100/101/250, unidades/blocos, preços sem lacunas, cotação/aceite, volume único por família e total progressivo nunca decrescente |
| T27 | Identidade, atendimento e moderação | Um perfil escola+clínica+família; ajuda por origem; principal só geral; trocar/encerrar uma não revoga outra; família/R$97 não muda roteamento; guardião vê ajuda pedagógica; denúncia do responsável não vai ao denunciado; isolamento e ausência de destinatário falsificado |
| T28 | Conservação de recursos financeiros | Crédito aplicado/reservado + reembolso confirmado/reservado nunca excede captura por origem; cancelamento de pedido pago com crédito volta às fontes corretas; pagadores independentes; corridas e replays não duplicam saldo |
| T29 | Direitos modulares e catálogo completo | Base institucional sem biblioteca/criação livre/jogo/oficinas; todos os cursos publicados da Jornada e ferramentas na aula; avatar/quarto nativos; catálogo atual+adições na vigência por biblioteca/audiência; sem limite seis; não recomprar licença equivalente |
| T30 | Oficina, mediação e mídia | Evidência de curso na oficina; retomada por matrícula/item entre encontros; variante por criança; adulto não vira autoria da criança; importação consentida mantém origem; turma não formada devolve; gravação opt-in e revogação SFU ativa com confirmação |
| T31 | Jornada com origem | Mesma aula pela escola, clínica e estudo próprio; executionId/recipientId resolvidos no servidor, manifesto fixado, projetos/IA/help separados e conclusão global sem XP duplicado; proposta de importação autorizada para tentativa/Jornada, negativa e prazo de 24 horas; criança não aprova; corrida consumo/revogação e replay geram um único alvo; queda entre banco/armazenamento retoma ou compensa sem revelar origem ou fabricar autoria |
| T32 | Conteúdo e quota por encontro | Plano ocorrência→item/aula/partes e matrículas com encontros comprados; ingresso não abre curso inteiro; duração por ocorrência/janela sem meses fictícios ou pai artificial; reposição conserva unidade; quota por componente/unidade/formato/período não é gasta ou liberada duas vezes |
| T33 | Componentes e fiscal por financiamento | Plano mensal+biblioteca anual+oficina por encontro no mesmo pedido, com oferta/revisão, termos/aceite, calendários e garantia por componente; acordo recorrente só agrupa compatíveis; 100% crédito e crédito+cartão geram obrigação fiscal; ajuste sem refund bancário reconcilia origem/destino; contrato/aditivo revalida estado inicial/final; fechamento não exclui vaga por compra pendente ou carência sem cobertura paga; confirmação tardia ajusta sem reescrever fechamento nem duplicar cobrança/direito; grupo exclusivo cobra uma vez o valor do snapshot, sem multiplicá-lo por convidado ou exigir seis compradores; desistência individual não gera refund/cancelamento integral, e apenas comprador financeiro cancela a compra conforme política |
| T34 | Preços derivados e entrega documental | Mutação de parâmetros em memória muda cartões/tabelas/capítulo e simuladores; pisos vêm da configuração; unidade marginal, bloco extra e custo anual atendem meta hipotética; fontes/HTML/PDF/ZIP são reproduzidos e conferidos |
| T35 | Turma de 40 | Presencial institucional40 tablets, classroom online40 alunos+4 educadores; 41º aluno negado; sem teto oito herdado; professor em destaque, handraise, áudio um por vez, mic/câmera off, ingresso simultâneo, autosave, reconexão, rede limitada e revogação ativa; guided_group institucional8, oficial online8 e oficial presencial20 independentes, com negação do 9º/21º conforme modalidade |
| T36 | Ajuda privada e aferição proporcional | Estudo próprio sem mediador usa ajuda geral; sem principal válida fica privado até escolha; financeiro antes de perfil; moderação não segue principal; decisão etária inconclusiva limita ações de risco e oferece regularização sem coleta biométrica indiscriminada |
| T37 | Identidade visual e UX | Comparar telas antigas/novas do mesmo espaço Kids/pais/portal, tokens e componentes canônicos; navegação, tipografia, ícones, hierarquia, alinhamento, estados, contraste, teclado, zoom, tablet físico e responsividade; revisão humana de V01–V12 registrada antes de cada público, sem copiar regras antigas dos mockups |

Testes de domínio usam relógio controlado; testes monetários incluem propriedades e limites de saldo/arredondamento. Integração usa PostgreSQL real com migrações reais e RLS, além de object storage/executor em ambiente de teste. Contratos HTTP verificam validação, headers, erros e listas do Gateway. E2E exercita os papéis reais em Community/Kids/Admin, sem mensagens externas reais.

Testar crash nos limites de transação e efeitos externos, incluindo depois de o provedor aceitar e antes de gravar a resposta. Fakes não provam idempotência do provedor. Teste marcado skip por falta de banco/credencial não é evidência verde de integração.

## 6. Conteúdo e formação como entregas

Produzir e homologar os 12 briefs definidos, com variantes adequadas, guias e ativos completos. São conteúdo inicial a produzir, não limite da licença. Biblioteca concede o catálogo publicado abrangido e as adições publicadas durante a vigência, também para famílias; cada item doméstico oferecido precisa de variante e guia aprovados. Os percursos institucionais precisam de cobertura completa do segmento contratado. Não apresentar protótipos ou promessas como atividades disponíveis. Coleções editoriais e direitos legados continuam identificáveis.

Para escola, mapear por segmento o calendário contratado. Um planejamento pode ter 32 sessões, combinando Jornada, revisão e apresentação; atividades da biblioteca somente quando o módulo e os alunos estiverem cobertos. Nenhum contrato base pressupõe oito sessões de biblioteca incluídas. Cada sessão tem conteúdo publicado ou roteiro aprovado, objetivo, tempo, pré-requisito, alternativa e docente preparado. Só contratar cobertura anual completa quando essa capacidade estiver comprovada.

Formação de mediadores precisa de curso/material, lista de participantes, ensaio real de aula, planejamento validado e canal de suporte. O sistema registra habilitação; acesso ao portal não prova preparo. O plano inicial cobre 3º–9º ano; ensino médio só após revisão de conteúdo/política própria. Família 5–17 usa adequações e apoio informados na oferta.

## 7. Critérios de prontidão do produto completo

| Área | Resultado completo | Exigência para o lançamento |
|---|---|---|
| G0 · Fundação | Identidade, direitos e isolamento | Todos os papéis, fontes e revogações demonstrados |
| G1 · Instituições | Escola e parceira de cadastro a encerramento | Matrícula, turma, plano, atividade, recados, laboratório, relatórios e exportação integrados |
| G2 · Bibliotecas | Catálogo ampliável de bibliotecas e atividades publicadas | Cadastro de novos temas pelo Admin e acervo definido para a oferta inicial, com variantes/guia, autoria, testes, partida, retomada e licenças funcionando; os 12 exemplos são referências de produção |
| G3 · Família | Planos, extras e coleções independentes | Cobertura, segundo responsável, elegibilidade, trocas, carência, cancelamento e continuidade homologados |
| G4 · Dinheiro/fiscal | Cobrança, contrato, refund e nota completos | Fechamento, contestação, CPF/CNPJ automático, reconciliação e contingência sem duplicação |
| G5 · Operação | Serviço preparado para funcionar continuamente | Carga/custo medidos, formação, suporte, retenção, monitoramento, runbooks e restauração testados |
| G6 · Oficinas | Plataforma suporta organizar e conduzir os dois modos | Conteúdo exclusivo do Sistema Zero, seleção institucional, educadores delegados, pacote separado, agenda, quota e execução completos nos formatos 40/8, com mídia e salvamento qualificados |
| G7 · Preços | Todas as ofertas têm tabela, mínimo, unidade e condição explícitos | Valores aprovados após revisão das hipóteses; snapshots, simuladores e cobrança coincidem |

A liberação exige os recortes G0–G7 aplicáveis ao público e modalidade da fase, conforme abaixo. Não exigir G1 institucional ou organizador40 para a F1 familiar, nem adiar obrigações familiares até F4. CNPJ automático e o ciclo B2B completos são obrigatórios antes da F2. A família exige CPF, snapshots, crédito/refund e fiscal por financiamento na F1.

| Fase | Gate completo | Conteúdo e implantação |
|---|---|---|
| F1 Famílias | Família direta, bolsas SZ, responsáveis, bibliotecas domésticas, jogo, oficiais online8/presencial20 e grupo exclusivo | Publicações e suporte domésticos prontos, deploy e provas próprias sem Institutions |
| F2 Instituições | Contrato/CNPJ, equipe/vínculo, atividades/planos, ajuda/moderação, laboratório, módulos e organizador40/8 | Guias profissionais, formação4h e portal community implantados; retirada adulta após solução dos direitos |
| F3 Escolas | Secretaria/importação, calendário/turmas, currículo/relatórios, rede e tablets40 | Cobertura dos segmentos/ano vendido, docentes formados e implantação escolar |
| F4 Consolidação | Adoção, conteúdo adicional, custos medidos, ciclo anual e escala | Expansão dos públicos já completos, sem primeira entrega de promessa anterior |

 Operação humana prevista — aprovação de pertença, revisão editorial, contingência autorizada e decisão de bolsa — tem fila, permissão, prazo e auditoria. Suporte não faz inserts manuais para abrir aula e uma integração pendente não é apresentada como serviço pronto.

## 8. Riscos e controles de projeto

| Risco | Controle e dono |
|---|---|
| Escopo maior que uma adaptação de tela | Engenharia decompõe E00–E21; direção recebe o produto completo com prontidão G0–G7 |
| Conteúdo atrasado | Pedagogia trabalha com engenharia desde E05 e valida antes da venda |
| Quebra de direitos antigos | Produto/engenharia inventariam promessa histórica e comparam em sombra |
| Custo de IA/executor | Engenharia/operação medem consumo e configuram orçamento antes de ativar |
| Promessa anual sem cobertura | Coordenação valida mapa de 32 sessões por segmento |
| Dados entre contextos | Segurança exige matriz de papéis + RLS + testes de leitura/exportação |
| Cobrança/estorno duplicado | Financeiro/engenharia exigem ledger, reserva e operação durável |
| Suporte absorvendo exceções infinitas | Operação mede filas, prazos e causa raiz; bloqueia escala sem capacidade |

## 9. Definição de pronto

Código revisado, contratos validados, migrações ensaiadas, testes necessários executados, riscos resolvidos, métricas e runbook disponíveis, conteúdo publicado, formação e suporte preparados, termos/oferta coerentes e fluxo de saída demonstrado. A prova é por modalidade e por ambiente; um build verde não comprova matrícula, SQL de isolamento ou liquidação de refund.

Esta entrega é a especificação para construir e revisar esse resultado. Não é uma afirmação de que as funcionalidades foram implementadas ou homologadas.

## 10. Identidade visual e experiência como condição de entrega

Preservar a identidade de cada espaço: Kids, responsáveis no Kids e portal community/institucional. Reutilizar registro canônico de tokens em packages/ui/src/tokens, CSS/aliases gerados, shells e componentes existentes. Não uniformizar os três espaços nem criar outro padrão por módulo. O HTML de referência fornecido pela direção orienta distribuição e hierarquia; suas regras comerciais antigas não são reintroduzidas. Aplicar V01–V12 de docs/familias-e-escolas/planos-implementacao/diretrizes-visuais.md e revisão humana de acabamento/UX por fase. Padrão visual inclui loading, erro, pendência, bloqueio, reconexão, salvamento e acessibilidade, não apenas a tela inicial.
