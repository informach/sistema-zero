# 07 · Matriz de requisitos e aceite

Esta matriz é o checklist de cobertura. Requisitos derivam da nova proposta e da direção; entregas E00–E21 e testes T01–T37 estão definidos no capítulo 06. A implementação deverá anexar a cada linha a evidência executada e o ambiente. A coluna de testes indica o que deve provar o comportamento, não um teste já realizado.

| ID | Requisito e comportamento esperado | Dono principal | Capítulo | Entrega | Aceite |
|---|---|---|---|---|---|
| R01 | Jornada é base; biblioteca não substitui postos ou seus requisitos | Members | 03 | E06 | T11 |
| R02 | Bibliotecas Escolar e Autonomia têm autoria, revisão e catálogo próprios | Members | 03 | E05 | T08 |
| R03 | Construir, completar e adaptar são formatos válidos e explícitos | Members | 03 | E05 | T08/T11 |
| R04 | Ficha completa, baseline, referência, guias, tempo e alternativas antes da publicação | Members/Pedagogia | 03 | E05/E16 | T08 |
| R05 | Revisão e ativos de tentativa são imutáveis e recuperáveis | Members | 03 | E05/E06 | T08/T10 |
| R06 | Atividade recebe pré-requisito mínimo e ferramentas locais, sem desbloqueio global | Members | 03 | E01/E06 | T01/T10 |
| R07 | Projeto de cada tentativa é privado e separado do template | Members | 03 | E06 | T09/T10 |
| R08 | Mesmo conteúdo em escola, instituição e família gera contextos separados | Members/Institutions | 02/03 | E06/E07 | T09/T12 |
| R09 | Retomar, pausar, recomeçar e trocar variante preservam histórico | Members | 03 | E06 | T09/T10 |
| R10 | Autoria considera contribuição relevante, não percentual de código ou cliques | Members/Pedagogia | 03 | E05/E06 | T08/T11 |
| R11 | Testar, jogar e fechar possuem evidência de fonte identificada | Members | 03 | E06 | T11 |
| R12 | Prática não infere aquisição de habilidade humana, diagnóstico ou score clínico | Members/Institutions | 03 | E06/E07 | T11/T12 |
| R13 | Biblioteca não concede XP, moedas, ranking, posto ou promoção | Members | 03 | E06 | T11 |
| R14 | Mapa histórico usa marcação fixada e recorte autorizado | Members | 03 | E06/E07 | T11/T12 |
| R15 | Professor atribui curso/atividade a turma ou aluno com prazo e apoios | Institutions | 02/05 | E07 | T07/T09 |
| R16 | Profissional combina Jornada/atividades/partidas em plano e revisa participação | Institutions | 02/05 | E07 | T09/T12 |
| R17 | Conteúdo concluído antes pode ter aproveitamento sem duplicar conclusão | Members/Institutions | 03 | E07 | T07/T11 |
| R18 | Dupla/grupo identifica participantes e contribuição sem fingir autoria integral | Members | 03 | E06/E07 | T09/T12 |
| R19 | Criança mantém identidade e projeto entre entradas, saídas e planos | Auth/Members | 02 | E02/E04 | T03/T04 |
| R20 | Segundo responsável tem login, permissões e revogação próprios | Auth | 02 | E02 | T03 |
| R21 | Escola funciona antes do acesso doméstico com perfil provisório restrito | Auth/Institutions | 02 | E02/E04/E13 | T04/T18 |
| R22 | Importação e bilhete são idempotentes, expiráveis e não revelam criança indevida | Institutions/Auth | 02 | E04 | T04/T07 |
| R23 | Perfil duplicado exige conciliação assistida; não soma pontos ou certificados | Auth/Members | 02 | E02/E04 | T04/T11 |
| R24 | Equipe, turmas, substituição e múltiplas instituições têm escopos explícitos | Institutions | 02 | E03/E07 | T05/T06 |
| R25 | Revogação profissional bloqueia leitura imediatamente, mesmo com JWT válido | Auth/Institutions | 02 | E03/E04 | T06/T12 |
| R26 | RLS isola tenant e aplicação isola turma/profissional/finalidade | Institutions | 02 | E03 | T05/T06 |
| R27 | Pagamento/código não substitui aprovação de matrícula nem consentimento | Institutions | 02/04 | E04 | T07/T13 |
| R28 | Dois perfis escolhidos; irmãos não herdam biblioteca institucional | Members | 02/04 | E01/E08 | T02 |
| R29 | Direta R$97 inclui Arquipélago; parceria mantém Jornada/criação livre, com jogo avulso; espaços e suporte seguem vínculos, sem encontro obrigatório | Members/Catalog | 02/04 | E01/E09 | T01/T14 |
| R30 | Último vínculo encerra elegibilidade futura do desconto sem subir cobrança para R$97 automaticamente | Payments/Funnel | 04 | E09 | T14/T15 |
| R31 | Extra familiar é componente alinhado e não amplia licença de biblioteca | Payments/Members | 02/04 | E08/E09 | T02/T14 |
| R32 | Biblioteca familiar independente: catálogo completo contratado e adições, dois perfis, mensal ou antecipado sem autorrenovação | Catalog/Members | 03/04/09 | E08/E20 | T02/T13/T29 |
| R33 | Vínculo inclui pacote contratado somente para crianças vinculadas | Institutions/Members | 02/04 | E04/E08 | T01/T02 |
| R34 | Compra de continuidade independente é explícita, evitando cobrança duplicada de inclusão | Funnel | 04 | E08 | T13 |
| R35 | Saída impede novos inícios, permite concluir por 30 dias e exportar por 90 | Members | 02/03 | E01/E08 | T02/T19 |
| R36 | Snapshot congela entrega, preço, prazo, garantia, perfis e termos | Funnel/Catalog | 04 | E08 | T13/T16 |
| R37 | Upgrade para completo pode incluir jogo imediatamente com diferença proporcional; downgrade futuro e aniversário preservado | Payments/Funnel | 04 | E09 | T14/T15 |
| R38 | Antecipado é pagamento único, cancelamento usa saldo sobre valor pago e lembretes | Payments/Funnel | 04 | E09/E10 | T14/T15 |
| R39 | Carência de sete dias/retries não retira fontes independentes | Payments/Members | 04 | E09 | T02/T15 |
| R40 | Refund parcial tem reserva, confirmação, saldo e tratamento de resultado desconhecido | Payments | 04 | E10 | T15 |
| R41 | Flex mínimo dez para escola/parceira e reserva anual mínimo 50 com blocos são contratos versionados | Institutions | 04/09 | E11/E20 | T17/T26 |
| R42 | Corte dia 1, demonstrativo dia 3 e Pix dia 10 têm fechamento único auditável | Institutions/Payments | 04 | E11 | T17 |
| R43 | Plano familiar não elimina vaga da grade; parceira ajusta próximo corte mantendo piso | Institutions | 04 | E11 | T17 |
| R44 | Expansão, saída, aviso e renovação explícita respeitam o contrato aceito | Institutions | 04 | E11 | T17 |
| R45 | Bolsa tem orçamento/aprovação/período e não depende de vendas; SZ independente em F1 e patrocínio institucional em F2 | Members/Institutions | 04 | E12 | T02/T17 |
| R46 | Nota CPF/CNPJ automatizada é homologada, com contingência sem duplicação | Fiscal/Institutions | 04 | E11/E15 | T16/T17 |
| R47 | Fiscal usa snapshot e estorno parcial não cancela nota integral automaticamente | Fiscal | 04 | E10/E15 | T16 |
| R48 | Dispositivo/crachá são institucionais, limitados e revogáveis | Auth | 02/05 | E13 | T18 |
| R49 | Troca de aluno limpa sessão/cache e protege upload pendente | Auth/member-shell | 02/05 | E13 | T10/T18 |
| R50 | Recado e ajuda pedagógica profissional-criança são visíveis ao responsável; não existe conversa clínica privada com a criança | Institutions | 05 | E14 | T12 |
| R51 | Mural por contexto, consentimento, moderação e entrega privada alternativa | Hub | 05 | E14 | T12/T19 |
| R52 | IA por etapa, janela de aula e regra parental mais restritiva; atividade funciona sem IA | Members | 05 | E14 | T19 |
| R53 | Tempo por perfil distingue aula/criação/jogo e sempre permite salvar | Members/Auth | 05 | E14 | T19 |
| R54 | Dados/retencão/exportação são por categoria/contexto, sem prontuário na plataforma | Todos | 05 | E15 | T12/T19/T20 |
| R55 | APIs/BFF/Gateway validam ator, escopo, versão e idempotência em cada efeito | Gateway/Todos | 05 | E00/E03/E06 | T01/T05/T13 |
| R56 | Eventos/operations/outbox/inbox recuperam falhas sem duplicar efeito | Todos | 05 | E00/E08/E10/E11 | T13/T15/T20 |
| R57 | Operação tem auditoria, métricas, filas, runbooks e suporte definido | Todos/Operação | 05/06 | E15/E16 | T20 |
| R58 | Conteúdo anual por segmento e formação de quatro horas antecedem venda correspondente | Pedagogia/Operação | 06 | E16 | T08/T20 |
| R59 | Direitos históricos, IDs e projetos da main são preservados na migração | Todos | 06 | E00/E01/E02/E08 | T01/T04/T13 |
| R60 | Produto completo exige evidência integrada de segurança, dinheiro, conteúdo e operação | Direção/Engenharia | 06 | E16 | T01–T37 |
| R61 | Oficina institucional é pacote separado do plano familiar e bibliotecas | Institutions/Catalog | 08 | E18 | T22 |
| R62 | Presencial usa atividade/ferramenta e inicia sem vídeo, câmera ou microfone | Members/live | 08 | E17 | T21 |
| R63 | Online reutiliza transmissão e supervisão, com gravação explicitamente autorizada | Members/live | 08 | E17 | T21 |
| R64 | Professor/tutor/monitor recebe delegação operacional sem staff global | Auth/Institutions | 08 | E17 | T21 |
| R65 | Sistema Zero cria/publica conteúdo; instituição somente seleciona, agenda e conduz | Members/Institutions | 08 | E17 | T21/T22 |
| R66 | Oficina fixa publicação e projeto contextual sem colidir com outro espaço | Members/live | 08 | E17 | T09/T22 |
| R67 | Members/live controla agenda/quota/reservas/reposição; Institutions solicita segundo o contrato e Payments confirma somente os efeitos financeiros | Members/live | 05/08 | E18 | T22 |
| R68 | Revogação, encerramento, ajuda e exportação das oficinas são completos | Members/Institutions | 08 | E17/E18 | T21/T22 |
| R69 | Arquipélago está incluído no completo direto e disponível avulso fora dele, com fontes independentes | Catalog/Members/Jogo | 04 | E19 | T23 |
| R70 | Oficina oficial Sistema Zero é vendida avulsa à família, com vaga/perfil e lotação próprios | Catalog/Payments/Members | 08 | E18 | T13/T22 |
| R71 | Oficina seleciona curso/atividade existente; online substitui vídeo por transmissão e presencial usa layout adaptativo sem vídeo, adequado ao tablet | Members/live | 08 | E17 | T24 |
| R72 | Admin/painel institucional montam oferta sem criar curso novo, com prévia e equivalência de requisitos de mídia | Members/Institutions | 08 | E17/E18 | T24 |
| R73 | Presencial prioriza tablet, desktop secundário e celular terciário; gravado/online priorizam desktop e adaptam tablet | member-shell/Ferramentas | 05/08 | E06/E13/E17 | T25 |
| R74 | Preços têm unidade, mínimo, volume, prazo e adicionais explícitos por comprador | Catalog/Comércio | 09 | E20 | T26 |
| R75 | Contagem de famílias é única por programa; vagas/unidades usam blocos progressivos e aceite de alterações | Members/Institutions | 09 | E20 | T26 |
| R76 | Valores propostos têm hipóteses de custo, contribuição e versão única compartilhada pelas apresentações | Direção/Catalog | 09 | E20 | T26 |
| R77 | Família tem identidade durável independente de login, pagador ou instituição | Auth | 02/05 | E01/E02 | T01/T27 |
| R78 | Mesmo perfil admite escola e instituição simultâneas; principal somente para ajuda geral | Auth/Institutions | 02/05 | E01/E03 | T27 |
| R79 | Ajuda, recados, escalonamento e moderação seguem origem e espaço, com canais protegidos | Institutions/Hub | 02/05 | E03/E14 | T27 |
| R80 | Avatar/quarto são nativos; base institucional e módulos adicionais têm direitos separados | Members/Catalog | 02/04/09 | E02/E08/E20 | T29 |
| R81 | Biblioteca é catálogo completo e novas publicações na vigência, por audiência e licença | Members | 03/04/09 | E04/E05/E08 | T29 |
| R82 | Crédito/reembolso conservam saldo da captura original e respeitam financiador | Payments/Orders | 04 | E09/E10 | T28 |
| R83 | Oficina conserva matrícula/item, fontes e variantes individuais, mesmo com mediação adulta | Members/Studio | 03/08 | E06/E07/E17 | T30 |
| R84 | Confirmação de turma, gravação e revogação de conexão ativa têm estados e compensação | Members/Auth | 05/08 | E17/E18 | T30 |
| R85 | Curso comum tem execução/origem por atribuição e estudo próprio, sem duplicar progresso global | Members/Auth | 02/03/05 | E06/E07 | T31 |
| R86 | Ficha e instruções de cada etapa são documentos imutáveis completos antes de publicar | Members/Pedagogia | 03 | E05 | T08/T31 |
| R87 | Oficina mapeia cada encontro para item/aula/partes e entrega somente encontros licenciados | Members | 08 | E17/E18 | T32 |
| R88 | Snapshot e contrato de adicional têm prazo, aquisição e renovação por componente | Catalog/Payments | 04/09 | E08/E09/E20 | T33 |
| R89 | Financiamento por crédito e ajuste sem refund bancário acionam reconciliação fiscal | Payments/Fiscal | 04/05 | E10/E15 | T33 |
| R90 | Quota de oficina identifica componente, unidade, modalidade/formato e período | Members/Institutions | 08/09 | E18/E21 | T32 |
| R91 | Presencial e classroom online suportam 40 alunos; guided_group e oficiais têm limites próprios | Members/live/Ferramentas | 05/08/09 | E21 | T35 |
| R92 | Preços, mínimos, blocos e cenários econômicos derivam da mesma configuração e são verificados | Catalog/Operação | 09 | E20 | T26/T34 |
| R93 | Arquivos finais, PDF, manifestos e pacotes têm revisão e evidências consistentes | Direção/Engenharia | 06 | E00/E16 | T34 |
| R94 | Ajuda sem mediador, principal pendente e canais anteriores ao perfil têm destinos privados explícitos | Auth/Institutions | 02/05 | E14 | T27/T36 |
| R95 | Etapa etária e autoridade familiar verificáveis são proporcionais ao risco, com regularização | Auth/Segurança | 02/05 | E02/E14 | T36 |
| R96 | Kids, responsáveis e portal institucional mantêm suas identidades visuais, componentes e tokens próprios; UX, acessibilidade e acabamento aprovados por espaço antes de cada liberação | Design/Frontend/QA | 05/06 | E06/E07/E16/E17 | T25/T37 |

## Evidências exigidas na execução

Cada requisito deverá receber link para PR/tarefa, versão da migração, teste executado, resultado, ambiente e responsável pelo aceite. Testes de segurança financeira e isolamento exigem execução real do cenário correspondente. Observação de ensaio editorial registra contexto, público e limitações; não será transformada em estatística de eficácia sem estudo apropriado.

## Conferência dos exemplos

O arquivo `catalogo-exemplos-bibliotecas.json` da revisão 7 é a referência dos 12 briefs. A produção deverá vincular cada brief a `activityId`, revisões aprovadas, variantes, materiais e ensaios. Permanecer como exemplo de concepção não satisfaz R04, R32 ou R58.
