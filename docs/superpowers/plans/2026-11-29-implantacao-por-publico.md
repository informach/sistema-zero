# Implementação e implantação por público — plano diretor

Versão 1.0 · 29/11/2026 · plano completo de construção; não é declaração de software implementado.

## Decisão de entrega

Construir famílias completas, depois instituições parceiras, depois escolas. Consolidar adoção e ampliar conteúdos na quarta fase. Cada público recebe o serviço integral prometido antes de sua liberação: código, páginas, compra, conteúdo, formação, suporte, financeiro/fiscal e implantação. Fase4 não concentra o primeiro lançamento nem corrige por definição obrigações vendidas incompletas.

Este conjunto implementa a proposta comercial revisão7 e a especificação técnica completa, incluindo decisões posteriores da direção sobre fases, recursos sem uso e separação responsável/aluno adulto. Em conflito de ordem de lançamento, o recorte F1–F4 deste plano substitui a antiga exigência de todas as audiências prontas antes da primeira venda. Em conteúdo/direito/preço prevalecem a matriz R01–R96 e os contratos atuais, com as correções explícitas abaixo.

## Quatro planos autossuficientes

| Fase | Plano completo | Resultado utilizável |
|---|---|---|
| 1 | [Famílias independentes completas](2026-11-29-fase-1-familias.md) | F1: família direta paga mensal/anual, dois perfis/extra, compra biblioteca/jogo/oficina, recebe bolsa, cria/retoma, usa ajuda, recebe nota, cancela e exporta. Todos os fluxos funcionam sem Institutions. |
| 2 | [Instituições parceiras completas](2026-11-29-fase-2-instituicoes.md) | F2: parceira contrata e fatura CNPJ, admite equipe/criança, atribui Jornada ou biblioteca licenciada, atende, modera, organiza oficina40/8, encerra e exporta; família não perde direitos independentes. |
| 3 | [Escolas completas](2026-11-29-fase-3-escolas.md) | F3: escola contrata, importa e associa alunos, planeja o ano, realiza aula40tablets/classroom40 quando contratado, atende a origem escolar, acompanha, fatura e transfere/encerra sem duplicar a criança. |
| 4 | [Consolidação, adoção e expansão](2026-11-29-fase-4-consolidacao.md) | F4: escala, conteúdo adicional, custos reais, ciclo anual, recuperação e manutenção têm evidência e dono. Todos os requisitos da proposta e os três públicos mantêm cobertura operacional. |

## Decisões posteriores incorporadas

- **Main atualizada:** `git fetch origin main` confirmou `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, commit de28/11/2026, consultado em29/11/2026. Worktree `sistema-zero-main-proposta-tecnica` limpo. Somente código dessa base foi lido; propostas novas estão fora da main e são fonte de requisitos, não evidência de implementação. A staging fica fora do levantamento e da estimativa de reaproveitamento destes planos.
- **Recursos sem uso em produção informados pela direção:** oficinas ao vivo, Arquipélago e Python. Substituir modelos/caminhos obsoletos e remover legado sem construir compatibilidade por precaução. A verificação pontual serve para não remover contratos/arquivos compartilhados produtivos. Não exigir evidência de migração de usuários que não existem.
- **Responsáveis:** área permanece no Kids `/pais`, com família, crianças, acompanhamento, compras, controles, ajuda, documentos e guias/cursos para responsáveis. Não é área de aluno adulto.
- **Portal institucional:** reaproveitar `packages/community` em F2 para instituições e em F3 para escolas, com novas rotas/contextos e permissões. Na main ele ainda é o aplicativo de aluno adulto; não existe portal institucional pronto.
- **Aluno adulto:** inventário no início de F1; retirada/conversão da superfície em F2. Quatro compradores e30dias são hipóteses a conferir contra compras/extensões/snapshots, não motivo para corte unilateral. Comparar custo de aguardar término com alternativa aceita individualmente. Se restar direito válido sem acordo, oferecer caminho mínimo até cumprir. Não criar parceria institucional fictícia nem remover infraestrutura necessária ao Kids. Direção poderá conversar com compradores; este trabalho não envia mensagens a eles.
- **Bolsas SZ:** programa próprio no Members, `owner: platform`, sem instituição fictícia, venda ou pagamento artificial. Patrocínio institucional em F2 usa o mesmo domínio de bolsa com outro owner e orçamento.
- **Conteúdo/implantação:** começa editorial cedo e publica antes de cada oferta correspondente. Formação4h e cobertura do ano vendido antecedem venda institucional/escolar; doze briefs são conteúdo a produzir e não limite da biblioteca nem prova de cobertura anual.

## Evidência da main e destino da evolução

| Área | O que existe na main | O que os planos constroem |
|---|---|---|
| Auth | Perfil com proprietário, pending/ready e allowance por conta; refresh familyId é cadeia de sessão | Família durável, guardiões, custódia/vínculos, admissão por fonte; sem confundir os dois familyId |
| Catalog/Funnel | Ofertas, V1 e grant recuperável; assinatura Kids97 e anual antigo | Preços versionados, componentes, V2, alocação e termos próprios; preservar compras familiares efetivas |
| Payments/Fiscal | Cancelamento durável, outbox, refund integral, emissãoCPF | Ledger/crédito/refund parcial, resultado incerto, obrigação por financiamento, CNPJ e ajustes |
| Aprendizagem | Jornada, publicações, avaliadores, runtime local e projetos | Bibliotecas/revisões/tentativas, execução por origem, importação consentida e evidência |
| Oficinas | Motor live, curso live, staff e limite8; sem uso produtivo informado | Um modelo por publicação/ocorrência/owner, oficiais8/20 e institucional40/8, sem camada legada artificial |
| Comunicações | Threads pedagógicas, Helpdesk adulto, Hub moderação global | Rota por origem/principal, privacidade, escalonamento e moderação local por owner |
| Institutions | Pacote inexistente na main analisada | Serviço comum a parceira/escola e portal no community |
| Jogo/Python | Pacotes/runtime existentes, sem uso produtivo informado | Alinhar direito/host/runtime ao modelo final, remover caminhos antigos sem migrar usuário fictício |

O manifesto `baseline-e-caminhos.json` lista cada caminho alvo e, quando existente na main, o hash de conteúdo. A existência de código não comprova deploy. Este plano não confere bancos nem a quantidade real de compradores.

## Identidade visual, referência e acabamento

[Diretrizes visuais completas](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) são normativas para os quatro planos. Referência da direção: `C:/Users/tocha/Downloads/Sistema Zero Famílias e Escolas (1).html`, com 41 telas A–E. Inspeção visual de A1/B5/C2/D2/E2 orienta hierarquia, fluxo e distribuição; texto/regras antigas não voltam ao negócio.

Kids, responsáveis e portal mantêm identidades próprias, com coerência interna. Tokens canônicos estão em `packages/ui/src/tokens`, com CSS/aliases gerados e shells existentes. A implantação exige revisão visual V01–V12 de cada espaço, incluindo tablet físico nas aulas presenciais. Acabamento e UX não são tarefa cosmética opcional de F4.

## Governança, estimativa e trabalho paralelo

Cada tarefa tem dono, dependências, arquivos, contratos, invariantes, persistência/migração, passos, teste de aceite e saída. Tarefas podem ser divididas em PRs menores sem romper unidade funcional/aceite. Não aprovar código de infraestrutura sem o fluxo consumidor e sua operação. Contratos compartilhados são estabilizados antes de dividir implementação entre pessoas.

Papéis de aceite: engenharia/segurança respondem por contrato/dado/isolamento; QA por execução; pedagogia por publicação/variantes/apoios; financeiro por preço, garantia, saldo, nota e encerramento; operação por suporte, formação, observabilidade e recuperação; direção por oferta/capacidade/risco. Design valida experiência presencial em tablet e clareza da área dos responsáveis/portal.

Não há cronograma fictício: estimar por tarefa após delta da main, equipe nominal, dependências externas, acervo e ensaios. Engenharia e produção editorial avançam em paralelo; mídia, fiscal e capacidade física precisam de janelas próprias de homologação. Cada fase tem gate completo, sem limitar a oferta a piloto.

## Gates de liberação por audiência

| Gate técnico | F1 Famílias | F2 Parceiras | F3 Escolas | F4 Consolidação |
|---|---|---|---|---|
| G0 identidade/direitos | Família, perfis, guardiões, fontes e grupos oficiais | Acrescenta tenant/equipe/custódia/multivínculos | Acrescenta secretaria/turma/laboratório escolar | Regressão e escala |
| G1 instituições | Não requerido para operar família independente | Ciclo parceiro completo | Ciclo escolar completo | Expansão de unidades/ano |
| G2 bibliotecas | Catálogo doméstico completo vendido e guias | Catálogo/guia profissional completo vendido | Cobertura curricular/segmentos vendidos | Adições e novos segmentos qualificados |
| G3 família | Assinatura/avulsos/bolsa/saída completos | Programa parceiro e contexto simultâneo | Escola+família+parceira | Renovação/continuidade em escala |
| G4 dinheiro/fiscal | CPF, crédito/refund, garantia/snapshot; schemaCNPJ preparado | CNPJ automático e B2B completo | Ano financeiro escolar no modelo comum | Conciliação/custos reais |
| G5 operação | Conteúdo, suporteSZ, privacidade, backup e carga da família | Gestão/profissional, RLS e formação | Formação/calendário e rede escolar | Adoção e ampliação de capacidade |
| G6 oficinas | Oficiais online8/presencial20/grupo8 completas | Organizador presencial40/online40 ou8 com quota | Contexto escolar40 qualificado | Mais unidades sem mudar limites |
| G7 preço | Todas as ofertas familiares aprovadas | Mínimos/faixas/módulos/quota aprovados | Contrato escolar e tabela coerentes | Revisões futuras sem retroatividade |

## Cobertura requisito por requisito

Uma tarefa pode implementar a fundação de um requisito e outra completar seu recorte institucional/escolar. Estar listado na matriz não declara software pronto: no momento da execução, anexar PR, migração, comando, ambiente, conteúdo e dono do aceite. Regressões finais não substituem as tarefas que constroem o comportamento.

| Requisito | Comportamento da proposta | F1 | F2 | F3 | F4 |
|---|---|---|---|---|---|
| R01 | Jornada é base; biblioteca não substitui postos ou seus requisitos | P1-03 / P1-11 / P1-19 | — | P3-08 | P4-02 / P4-06 |
| R02 | Bibliotecas Escolar e Autonomia têm autoria, revisão e catálogo próprios | P1-10 / P1-19 | P2-07 / P2-14 | P3-04 / P3-08 | P4-02 |
| R03 | Construir, completar e adaptar são formatos válidos e explícitos | P1-10 / P1-19 | P2-14 | P3-04 / P3-08 | P4-02 |
| R04 | Ficha completa, baseline, referência, guias, tempo e alternativas antes da publicação | P1-10 / P1-15 / P1-19 / P1-21 | P2-14 | P3-04 / P3-08 | P4-02 / P4-07 |
| R05 | Revisão e ativos de tentativa são imutáveis e recuperáveis | P1-10 / P1-11 / P1-12 | — | — | P4-02 |
| R06 | Atividade recebe pré-requisito mínimo e ferramentas locais, sem desbloqueio global | P1-03 / P1-11 / P1-12 / P1-13 | P2-07 | — | — |
| R07 | Projeto de cada tentativa é privado e separado do template | P1-11 / P1-12 | — | — | — |
| R08 | Mesmo conteúdo em escola, instituição e família gera contextos separados | P1-03 / P1-11 | P2-03 / P2-08 | P3-04 / P3-05 | — |
| R09 | Retomar, pausar, recomeçar e trocar variante preservam histórico | P1-11 / P1-12 | P2-08 | — | — |
| R10 | Autoria considera contribuição relevante, não percentual de código ou cliques | P1-10 / P1-11 / P1-19 | P2-08 | P3-04 | P4-02 |
| R11 | Testar, jogar e fechar possuem evidência de fonte identificada | P1-11 | P2-08 | P3-04 | — |
| R12 | Prática não infere aquisição de habilidade humana, diagnóstico ou score clínico | P1-11 / P1-14 / P1-19 | P2-08 / P2-14 | P3-04 / P3-08 | P4-02 |
| R13 | Biblioteca não concede XP, moedas, ranking, posto ou promoção | P1-11 | — | — | — |
| R14 | Mapa histórico usa marcação fixada e recorte autorizado | P1-11 | P2-08 | P3-04 | — |
| R15 | Professor atribui curso/atividade a turma ou aluno com prazo e apoios | — | P2-07 / P2-08 | P3-03 / P3-04 / P3-08 | — |
| R16 | Profissional combina Jornada/atividades/partidas em plano e revisa participação | — | P2-07 / P2-08 / P2-14 | — | — |
| R17 | Conteúdo concluído antes pode ter aproveitamento sem duplicar conclusão | P1-11 | P2-08 | P3-03 / P3-04 | — |
| R18 | Dupla/grupo identifica participantes e contribuição sem fingir autoria integral | P1-11 / P1-12 | P2-08 | P3-03 / P3-04 | — |
| R19 | Criança mantém identidade e projeto entre entradas, saídas e planos | P1-02 / P1-03 / P1-16 | P2-03 / P2-13 | P3-02 / P3-09 | P4-05 / P4-06 |
| R20 | Segundo responsável tem login, permissões e revogação próprios | P1-02 / P1-16 / P1-18 | P2-13 | — | — |
| R21 | Escola funciona antes do acesso doméstico com perfil provisório restrito | — | P2-03 / P2-10 | P3-01 / P3-02 | — |
| R22 | Importação e bilhete são idempotentes, expiráveis e não revelam criança indevida | — | P2-03 / P2-10 | P3-01 / P3-02 | P4-05 |
| R23 | Perfil duplicado exige conciliação assistida; não soma pontos ou certificados | P1-02 | P2-03 | P3-02 | P4-05 |
| R24 | Equipe, turmas, substituição e múltiplas instituições têm escopos explícitos | — | P2-01 / P2-02 / P2-03 / P2-05 / P2-08 / P2-09 / P2-11 / P2-13 / P2-15 | P3-01 / P3-03 / P3-05 / P3-09 | P4-01 / P4-05 |
| R25 | Revogação profissional bloqueia leitura imediatamente, mesmo com JWT válido | — | P2-01 / P2-02 / P2-03 / P2-09 / P2-10 / P2-11 / P2-13 / P2-15 | P3-02 / P3-03 / P3-05 / P3-09 | P4-04 / P4-05 |
| R26 | RLS isola tenant e aplicação isola turma/profissional/finalidade | — | P2-01 / P2-02 / P2-15 | P3-01 / P3-05 / P3-09 | P4-04 |
| R27 | Pagamento/código não substitui aprovação de matrícula nem consentimento | P1-05 / P1-16 | P2-03 / P2-05 | P3-02 | — |
| R28 | Dois perfis escolhidos; irmãos não herdam biblioteca institucional | P1-02 / P1-03 / P1-05 / P1-06 / P1-09 / P1-18 | P2-07 | — | — |
| R29 | Direta R$97 inclui Arquipélago; parceria mantém Jornada/criação livre, com jogo avulso; espaços e suporte seguem vínculos, sem encontro obrigatório | P1-03 / P1-04 / P1-06 / P1-13 / P1-18 | P2-04 | P3-07 | — |
| R30 | Último vínculo encerra elegibilidade futura do desconto sem subir cobrança para R$97 automaticamente | P1-06 | P2-04 | — | P4-05 |
| R31 | Extra familiar é componente alinhado e não amplia licença de biblioteca | P1-02 / P1-03 / P1-06 / P1-18 | — | — | — |
| R32 | Biblioteca familiar independente: catálogo completo contratado e adições, dois perfis, mensal ou antecipado sem autorrenovação | P1-04 / P1-05 / P1-18 | P2-07 | — | — |
| R33 | Vínculo inclui pacote contratado somente para crianças vinculadas | P1-03 | P2-03 / P2-05 / P2-07 | P3-02 / P3-07 | — |
| R34 | Compra de continuidade independente é explícita, evitando cobrança duplicada de inclusão | P1-05 / P1-18 | P2-04 / P2-07 | — | — |
| R35 | Saída impede novos inícios, permite concluir por 30 dias e exportar por 90 | P1-03 / P1-09 / P1-11 / P1-12 / P1-13 / P1-16 / P1-17 / P1-18 / P1-20 | P2-03 / P2-07 | — | P4-04 / P4-05 |
| R36 | Snapshot congela entrega, preço, prazo, garantia, perfis e termos | P1-04 / P1-05 / P1-08 / P1-16 / P1-18 | — | — | — |
| R37 | Upgrade para completo pode incluir jogo imediatamente com diferença proporcional; downgrade futuro e aniversário preservado | P1-06 | P2-04 | — | — |
| R38 | Antecipado é pagamento único, cancelamento usa saldo sobre valor pago e lembretes | P1-06 / P1-07 / P1-18 | P2-04 | — | P4-05 |
| R39 | Carência de sete dias/retries não retira fontes independentes | P1-03 / P1-06 / P1-20 | P2-04 | — | — |
| R40 | Refund parcial tem reserva, confirmação, saldo e tratamento de resultado desconhecido | P1-07 / P1-16 / P1-20 | P2-06 | — | P4-03 |
| R41 | Flex mínimo dez para escola/parceira e reserva anual mínimo 50 com blocos são contratos versionados | — | P2-05 / P2-06 | P3-01 / P3-07 | P4-05 |
| R42 | Corte dia 1, demonstrativo dia 3 e Pix dia 10 têm fechamento único auditável | — | P2-06 | P3-07 | P4-03 / P4-05 |
| R43 | Plano familiar não elimina vaga da grade; parceira ajusta próximo corte mantendo piso | — | P2-05 / P2-06 | P3-01 / P3-07 | P4-05 |
| R44 | Expansão, saída, aviso e renovação explícita respeitam o contrato aceito | — | P2-05 / P2-06 / P2-15 | P3-01 / P3-03 / P3-07 | P4-05 |
| R45 | Bolsa tem orçamento/aprovação/período e não depende de vendas; SZ independente em F1 e patrocínio institucional em F2 | P1-09 / P1-18 | P2-14 | — | — |
| R46 | Nota CPF/CNPJ automatizada é homologada, com contingência sem duplicação | P1-08 / P1-20 | P2-06 / P2-15 | P3-07 | P4-03 / P4-07 |
| R47 | Fiscal usa snapshot e estorno parcial não cancela nota integral automaticamente | P1-08 / P1-20 | P2-06 | P3-07 | P4-03 |
| R48 | Dispositivo/crachá são institucionais, limitados e revogáveis | — | P2-10 | P3-02 / P3-06 | P4-04 |
| R49 | Troca de aluno limpa sessão/cache e protege upload pendente | — | P2-10 | P3-02 / P3-06 | P4-04 |
| R50 | Recado e ajuda pedagógica profissional-criança são visíveis ao responsável; não existe conversa clínica privada com a criança | P1-14 | P2-02 / P2-08 / P2-09 | P3-03 / P3-05 | P4-01 |
| R51 | Mural por contexto, consentimento, moderação e entrega privada alternativa | P1-14 | P2-09 | P3-04 / P3-05 | P4-01 |
| R52 | IA por etapa, janela de aula e regra parental mais restritiva; atividade funciona sem IA | P1-13 / P1-17 / P1-20 | P2-10 | P3-01 / P3-05 / P3-06 | P4-04 |
| R53 | Tempo por perfil distingue aula/criação/jogo e sempre permite salvar | P1-13 / P1-17 / P1-20 | P2-10 | P3-05 / P3-06 | P4-04 |
| R54 | Dados/retencão/exportação são por categoria/contexto, sem prontuário na plataforma | P1-08 / P1-12 / P1-14 / P1-17 / P1-20 | P2-06 / P2-09 / P2-10 / P2-13 | P3-05 / P3-09 | P4-04 / P4-05 / P4-06 / P4-07 |
| R55 | APIs/BFF/Gateway validam ator, escopo, versão e idempotência em cada efeito | P1-01 / P1-02 / P1-03 / P1-05 / P1-12 / P1-20 | P2-01 | — | P4-04 / P4-06 |
| R56 | Eventos/operations/outbox/inbox recuperam falhas sem duplicar efeito | P1-01 / P1-05 / P1-07 / P1-08 / P1-20 | P2-01 / P2-06 | — | P4-04 / P4-06 |
| R57 | Operação tem auditoria, métricas, filas, runbooks e suporte definido | P1-01 / P1-09 / P1-14 / P1-18 / P1-20 / P1-21 | P2-01 / P2-09 / P2-12 / P2-13 / P2-14 / P2-15 | P3-06 / P3-07 / P3-09 | P4-01 / P4-03 / P4-04 / P4-06 / P4-07 |
| R58 | Conteúdo anual por segmento e formação de quatro horas antecedem venda correspondente | P1-19 / P1-21 | P2-14 / P2-15 | P3-03 / P3-08 / P3-09 | P4-01 / P4-02 / P4-05 / P4-07 |
| R59 | Direitos históricos, IDs e projetos da main são preservados na migração | P1-01 / P1-02 / P1-03 / P1-05 / P1-12 / P1-20 / P1-21 | P2-13 / P2-15 | P3-02 / P3-09 | P4-06 / P4-07 |
| R60 | Produto completo exige evidência integrada de segurança, dinheiro, conteúdo e operação | P1-01 / P1-20 / P1-21 | P2-13 / P2-15 | P3-09 | P4-01 / P4-04 / P4-06 / P4-07 |
| R61 | Oficina institucional é pacote separado do plano familiar e bibliotecas | — | P2-07 / P2-11 / P2-12 / P2-14 | P3-07 | — |
| R62 | Presencial usa atividade/ferramenta e inicia sem vídeo, câmera ou microfone | P1-15 | P2-11 | P3-06 | — |
| R63 | Online reutiliza transmissão e supervisão, com gravação explicitamente autorizada | P1-15 / P1-17 | P2-11 | P3-06 | — |
| R64 | Professor/tutor/monitor recebe delegação operacional sem staff global | — | P2-02 / P2-11 / P2-13 | — | P4-01 |
| R65 | Sistema Zero cria/publica conteúdo; instituição somente seleciona, agenda e conduz | P1-10 / P1-15 / P1-19 | P2-07 / P2-11 / P2-14 | P3-03 / P3-08 | P4-02 / P4-06 |
| R66 | Oficina fixa publicação e projeto contextual sem colidir com outro espaço | P1-15 | P2-11 | — | — |
| R67 | Members/live controla agenda/quota/reservas/reposição; Institutions solicita segundo o contrato e Payments confirma somente os efeitos financeiros | — | P2-12 | P3-06 | — |
| R68 | Revogação, encerramento, ajuda e exportação das oficinas são completos | P1-15 / P1-17 | P2-11 / P2-12 | P3-06 | — |
| R69 | Arquipélago está incluído no completo direto e disponível avulso fora dele, com fontes independentes | P1-03 / P1-04 / P1-13 / P1-18 | P2-07 | — | — |
| R70 | Oficina oficial Sistema Zero é vendida avulsa à família, com vaga/perfil e lotação próprios | P1-05 / P1-15 / P1-16 / P1-18 | — | — | — |
| R71 | Oficina seleciona curso/atividade existente; online substitui vídeo por transmissão e presencial usa layout adaptativo sem vídeo, adequado ao tablet | P1-15 | P2-11 | — | — |
| R72 | Admin/painel institucional montam oferta sem criar curso novo, com prévia e equivalência de requisitos de mídia | P1-15 | P2-11 | — | — |
| R73 | Presencial prioriza tablet, desktop secundário e celular terciário; gravado/online priorizam desktop e adaptam tablet | P1-15 / P1-17 / P1-19 | P2-10 / P2-11 | P3-06 / P3-08 | P4-02 |
| R74 | Preços têm unidade, mínimo, volume, prazo e adicionais explícitos por comprador | P1-04 / P1-18 / P1-21 | P2-04 / P2-05 / P2-07 / P2-12 / P2-14 | P3-07 | P4-03 / P4-07 |
| R75 | Contagem de famílias é única por programa; vagas/unidades usam blocos progressivos e aceite de alterações | P1-04 | P2-04 / P2-05 / P2-12 | P3-07 | P4-03 |
| R76 | Valores propostos têm hipóteses de custo, contribuição e versão única compartilhada pelas apresentações | P1-01 / P1-04 / P1-21 | P2-04 / P2-14 | P3-07 | P4-03 / P4-07 |
| R77 | Família tem identidade durável independente de login, pagador ou instituição | P1-02 / P1-03 / P1-09 | P2-03 | P3-05 | P4-06 |
| R78 | Mesmo perfil admite escola e instituição simultâneas; principal somente para ajuda geral | P1-03 / P1-14 | P2-01 / P2-02 / P2-03 / P2-04 / P2-09 / P2-13 / P2-15 | P3-01 / P3-05 / P3-09 | P4-05 |
| R79 | Ajuda, recados, escalonamento e moderação seguem origem e espaço, com canais protegidos | P1-14 | P2-02 / P2-09 / P2-13 / P2-15 | P3-05 / P3-09 | P4-01 / P4-05 |
| R80 | Avatar/quarto são nativos; base institucional e módulos adicionais têm direitos separados | P1-02 / P1-03 / P1-04 / P1-13 / P1-18 | P2-05 / P2-07 | P3-07 | — |
| R81 | Biblioteca é catálogo completo e novas publicações na vigência, por audiência e licença | P1-03 / P1-10 / P1-18 / P1-19 | P2-07 / P2-14 | P3-04 / P3-08 | P4-02 |
| R82 | Crédito/reembolso conservam saldo da captura original e respeitam financiador | P1-06 / P1-07 | P2-06 | — | P4-03 |
| R83 | Oficina conserva matrícula/item, fontes e variantes individuais, mesmo com mediação adulta | P1-11 / P1-12 / P1-15 / P1-16 | P2-08 / P2-11 | — | — |
| R84 | Confirmação de turma, gravação e revogação de conexão ativa têm estados e compensação | P1-16 / P1-17 | P2-11 / P2-12 | P3-06 | P4-04 |
| R85 | Curso comum tem execução/origem por atribuição e estudo próprio, sem duplicar progresso global | P1-11 / P1-12 / P1-15 | P2-08 | P3-03 / P3-04 | — |
| R86 | Ficha e instruções de cada etapa são documentos imutáveis completos antes de publicar | P1-10 / P1-19 | P2-08 / P2-14 | P3-04 / P3-08 | P4-02 |
| R87 | Oficina mapeia cada encontro para item/aula/partes e entrega somente encontros licenciados | P1-15 / P1-16 / P1-17 / P1-19 | P2-11 / P2-12 | P3-08 | P4-02 |
| R88 | Snapshot e contrato de adicional têm prazo, aquisição e renovação por componente | P1-04 / P1-05 / P1-06 / P1-16 / P1-18 | P2-04 / P2-05 / P2-06 / P2-07 | P3-07 | P4-03 / P4-05 |
| R89 | Financiamento por crédito e ajuste sem refund bancário acionam reconciliação fiscal | P1-07 / P1-08 | P2-06 | P3-07 | P4-03 |
| R90 | Quota de oficina identifica componente, unidade, modalidade/formato e período | — | P2-12 | P3-06 / P3-07 | P4-03 |
| R91 | Presencial e classroom online suportam 40 alunos; guided_group e oficiais têm limites próprios | — | P2-12 / P2-15 | P3-06 / P3-09 | P4-04 / P4-07 |
| R92 | Preços, mínimos, blocos e cenários econômicos derivam da mesma configuração e são verificados | P1-04 | P2-04 / P2-12 / P2-14 | P3-07 | P4-03 / P4-07 |
| R93 | Arquivos finais, PDF, manifestos e pacotes têm revisão e evidências consistentes | P1-01 / P1-20 / P1-21 | P2-15 | P3-09 | P4-06 / P4-07 |
| R94 | Ajuda sem mediador, principal pendente e canais anteriores ao perfil têm destinos privados explícitos | P1-14 / P1-18 | P2-03 / P2-09 | P3-05 | — |
| R95 | Etapa etária e autoridade familiar verificáveis são proporcionais ao risco, com regularização | P1-02 / P1-14 / P1-20 | P2-03 | P3-01 / P3-02 / P3-05 | P4-04 |
| R96 | Kids, responsáveis e portal institucional mantêm suas identidades visuais, componentes e tokens próprios; UX, acessibilidade e acabamento aprovados por espaço antes de cada liberação | P1-01 / P1-11 / P1-13 / P1-15 / P1-17 / P1-18 / P1-20 / P1-21 | P2-09 / P2-10 / P2-11 / P2-13 / P2-14 / P2-15 | P3-03 / P3-04 / P3-05 / P3-06 / P3-08 / P3-09 | P4-01 / P4-02 / P4-04 / P4-06 / P4-07 |

## Entregas técnicas E00–E21

| Entrega | Tarefas responsáveis |
|---|---|
| E00 | P1-01 / P1-20 / P4-06 |
| E01 | P1-02 / P1-03 / P1-20 / P4-06 |
| E02 | P1-02 / P1-16 / P1-20 / P2-03 / P2-13 / P3-02 / P4-06 |
| E03 | P2-01 / P2-02 / P2-13 / P3-01 / P3-05 |
| E04 | P2-02 / P2-03 / P2-07 / P3-01 / P3-02 / P4-05 |
| E05 | P1-10 / P1-19 / P2-14 / P3-04 / P3-08 / P4-02 |
| E06 | P1-11 / P1-12 / P3-04 / P4-02 |
| E07 | P2-07 / P2-08 / P2-13 / P3-01 / P3-03 / P3-04 / P3-05 / P4-05 |
| E08 | P1-03 / P1-04 / P1-05 / P1-12 / P1-16 / P1-18 / P2-07 / P4-05 / P4-06 |
| E09 | P1-06 / P1-18 / P2-04 / P4-05 |
| E10 | P1-07 / P1-08 / P1-16 / P1-20 / P2-06 / P4-03 |
| E11 | P2-05 / P2-06 / P3-01 / P3-07 / P4-03 / P4-05 |
| E12 | P1-09 / P1-18 / P2-14 |
| E13 | P2-10 / P3-02 / P3-06 / P4-04 |
| E14 | P1-14 / P1-20 / P2-09 / P2-10 / P2-13 / P3-01 / P3-03 / P3-04 / P3-05 / P4-01 / P4-04 |
| E15 | P1-08 / P1-14 / P1-17 / P1-20 / P2-06 / P2-09 / P2-15 / P3-05 / P3-07 / P3-09 / P4-01 / P4-03 / P4-04 / P4-05 / P4-06 / P4-07 |
| E16 | P1-18 / P1-19 / P1-21 / P2-13 / P2-14 / P2-15 / P3-03 / P3-08 / P3-09 / P4-01 / P4-02 / P4-05 / P4-06 / P4-07 |
| E17 | P1-15 / P1-17 / P2-02 / P2-11 / P2-13 / P3-06 |
| E18 | P1-16 / P1-17 / P2-07 / P2-12 / P2-14 / P3-06 / P3-07 / P4-03 |
| E19 | P1-03 / P1-04 / P1-13 / P1-18 / P2-07 |
| E20 | P1-04 / P1-18 / P2-04 / P2-05 / P2-07 / P2-12 / P2-14 / P3-07 / P4-03 / P4-07 |
| E21 | P2-12 / P2-15 / P3-06 / P3-09 / P4-04 / P4-07 |

## Grupos de aceite T01–T37

| Grupo | Fases/tarefas que o constroem ou verificam |
|---|---|
| T01 | P1-01 / P1-02 / P1-03 / P1-09 / P1-13 / P1-20 / P1-21 / P2-07 / P2-15 / P3-09 / P4-06 / P4-07 |
| T02 | P1-02 / P1-03 / P1-05 / P1-06 / P1-09 / P1-18 / P1-21 / P2-07 / P2-15 / P3-09 / P4-05 / P4-07 |
| T03 | P1-02 / P1-16 / P1-20 / P1-21 / P2-03 / P2-13 / P2-15 / P3-09 / P4-07 |
| T04 | P1-02 / P1-16 / P1-21 / P2-03 / P2-10 / P2-13 / P2-15 / P3-01 / P3-02 / P3-09 / P4-05 / P4-06 / P4-07 |
| T05 | P2-01 / P2-02 / P2-15 / P3-01 / P3-05 / P3-09 / P4-04 / P4-07 |
| T06 | P2-01 / P2-02 / P2-03 / P2-09 / P2-13 / P2-15 / P3-01 / P3-02 / P3-03 / P3-05 / P3-09 / P4-04 / P4-05 / P4-07 |
| T07 | P2-03 / P2-05 / P2-07 / P2-08 / P2-15 / P3-01 / P3-02 / P3-03 / P3-09 / P4-05 / P4-07 |
| T08 | P1-10 / P1-19 / P1-21 / P2-14 / P2-15 / P3-04 / P3-08 / P3-09 / P4-02 / P4-07 |
| T09 | P1-11 / P1-12 / P1-15 / P1-21 / P2-08 / P2-11 / P2-15 / P3-03 / P3-04 / P3-09 / P4-02 / P4-07 |
| T10 | P1-11 / P1-12 / P1-20 / P1-21 / P2-10 / P2-15 / P3-06 / P3-09 / P4-02 / P4-04 / P4-06 / P4-07 |
| T11 | P1-11 / P1-19 / P1-21 / P2-08 / P2-15 / P3-03 / P3-04 / P3-08 / P3-09 / P4-02 / P4-07 |
| T12 | P1-14 / P2-02 / P2-08 / P2-09 / P2-13 / P2-14 / P2-15 / P3-03 / P3-04 / P3-05 / P3-09 / P4-01 / P4-07 |
| T13 | P1-01 / P1-04 / P1-05 / P1-16 / P1-18 / P1-20 / P1-21 / P2-07 / P2-15 / P3-09 / P4-06 / P4-07 |
| T14 | P1-06 / P1-18 / P1-21 / P2-04 / P2-15 / P3-09 / P4-05 / P4-07 |
| T15 | P1-06 / P1-07 / P1-16 / P1-20 / P1-21 / P2-04 / P2-06 / P2-15 / P3-09 / P4-03 / P4-05 / P4-07 |
| T16 | P1-08 / P1-18 / P1-20 / P1-21 / P2-06 / P2-15 / P3-07 / P3-09 / P4-03 / P4-07 |
| T17 | P1-09 / P1-21 / P2-05 / P2-06 / P2-07 / P2-14 / P2-15 / P3-01 / P3-07 / P3-09 / P4-03 / P4-05 / P4-07 |
| T18 | P2-10 / P2-15 / P3-02 / P3-06 / P3-09 / P4-04 / P4-07 |
| T19 | P1-11 / P1-12 / P1-13 / P1-14 / P1-17 / P1-20 / P1-21 / P2-09 / P2-10 / P2-13 / P2-15 / P3-01 / P3-05 / P3-06 / P3-09 / P4-04 / P4-05 / P4-06 / P4-07 |
| T20 | P1-01 / P1-08 / P1-17 / P1-20 / P1-21 / P2-01 / P2-12 / P2-13 / P2-15 / P3-06 / P3-09 / P4-01 / P4-03 / P4-04 / P4-06 / P4-07 |
| T21 | P1-15 / P1-17 / P1-21 / P2-02 / P2-11 / P2-13 / P2-14 / P2-15 / P3-06 / P3-09 / P4-01 / P4-07 |
| T22 | P1-16 / P1-21 / P2-12 / P2-14 / P2-15 / P3-06 / P3-07 / P3-09 / P4-07 |
| T23 | P1-03 / P1-13 / P1-18 / P1-21 / P2-07 / P2-15 / P3-09 / P4-07 |
| T24 | P1-15 / P1-19 / P1-21 / P2-11 / P2-15 / P3-06 / P3-08 / P3-09 / P4-02 / P4-07 |
| T25 | P1-15 / P1-17 / P1-19 / P1-21 / P2-10 / P2-11 / P2-15 / P3-06 / P3-08 / P3-09 / P4-02 / P4-04 / P4-07 |
| T26 | P1-04 / P1-18 / P1-21 / P2-04 / P2-05 / P2-07 / P2-12 / P2-14 / P2-15 / P3-07 / P3-09 / P4-03 / P4-07 |
| T27 | P1-02 / P1-03 / P1-14 / P1-20 / P1-21 / P2-01 / P2-02 / P2-03 / P2-04 / P2-09 / P2-13 / P2-15 / P3-01 / P3-05 / P3-09 / P4-01 / P4-04 / P4-05 / P4-06 / P4-07 |
| T28 | P1-06 / P1-07 / P1-21 / P2-06 / P2-15 / P3-07 / P3-09 / P4-03 / P4-07 |
| T29 | P1-03 / P1-04 / P1-05 / P1-10 / P1-13 / P1-18 / P1-19 / P1-21 / P2-05 / P2-07 / P2-14 / P2-15 / P3-04 / P3-07 / P3-08 / P3-09 / P4-02 / P4-07 |
| T30 | P1-11 / P1-12 / P1-15 / P1-16 / P1-17 / P1-21 / P2-08 / P2-11 / P2-12 / P2-15 / P3-06 / P3-09 / P4-04 / P4-07 |
| T31 | P1-10 / P1-11 / P1-12 / P1-15 / P1-19 / P1-21 / P2-08 / P2-15 / P3-03 / P3-04 / P3-08 / P3-09 / P4-02 / P4-06 / P4-07 |
| T32 | P1-15 / P1-16 / P1-17 / P1-21 / P2-11 / P2-12 / P2-15 / P3-06 / P3-07 / P3-09 / P4-02 / P4-03 / P4-07 |
| T33 | P1-04 / P1-05 / P1-06 / P1-07 / P1-08 / P1-16 / P1-21 / P2-04 / P2-05 / P2-06 / P2-07 / P2-15 / P3-07 / P3-09 / P4-03 / P4-05 / P4-07 |
| T34 | P1-01 / P1-04 / P1-18 / P1-20 / P1-21 / P2-04 / P2-12 / P2-14 / P2-15 / P3-07 / P3-09 / P4-03 / P4-06 / P4-07 |
| T35 | P2-12 / P2-15 / P3-06 / P3-09 / P4-04 / P4-07 |
| T36 | P1-02 / P1-14 / P1-18 / P1-20 / P1-21 / P2-03 / P2-09 / P2-15 / P3-01 / P3-02 / P3-05 / P3-09 / P4-01 / P4-04 / P4-07 |
| T37 | P1-01 / P1-11 / P1-13 / P1-15 / P1-17 / P1-18 / P1-20 / P1-21 / P2-09 / P2-10 / P2-11 / P2-13 / P2-14 / P2-15 / P3-03 / P3-04 / P3-05 / P3-06 / P3-08 / P3-09 / P4-01 / P4-02 / P4-04 / P4-06 / P4-07 |


## Fontes, reprodução e limites desta entrega

Fontes normativas: proposta comercial/guia de bibliotecas revisão7; especificação técnica capítulos01–09/contratos; decisões da direção desta conversa; main exclusiva registrada. Códigos P identificam tarefas; E identificam entregas técnicas; R requisitos e T grupos de aceite. Nenhuma atividade ainda não publicada é descrita como disponível.

Gerador: `python docs/familias-e-escolas/planos-implementacao/gerar.py`.

Verificador: `python docs/familias-e-escolas/planos-implementacao/verificar.py`.

O verificador confere cobertura, dependências, coerência de fases, existência/hash dos caminhos da main, contratos de teste documentais, links e renderização. Não executa os testes futuros do aplicativo. Este trabalho não altera aplicativos/bancos, não resolve direitos reais de compradores por suposição, não faz deploy nem contata terceiros.
