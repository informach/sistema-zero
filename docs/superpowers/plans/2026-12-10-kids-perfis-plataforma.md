# Implementação dos perfis pedagógicos na plataforma Kids

Referência: proposta revisada e aprovada na conversa de 10/12/2026 e Guia de Perfis
Pedagógicos do Sistema Zero de 06/12/2026.

## Decisões aprovadas

- Sete apresentações: Faísca, Explorador, Construtor, Inventor, Arquiteto,
  Visionário e Realizador. Preservar a identidade visual e reconstruir a Faísca.
- Idade pessoal orienta a apresentação em casa. A faixa da turma continua
  orientando as trilhas. Apresentação não concede recursos nem altera documentos.
- Admitir novos perfis até os 24 anos completos. Aos 25, avisar e conservar o
  acesso e acervo. Não converter perfil em conta adulta ou responsável.
- Primeiro acesso, retomada, conclusão e indisponibilidade precisam ser distintos.
  Consulta incompleta não comprova ausência de trabalhos.
- A frente de ferramentas entrega os editores; esta frente consome seus contratos.
- Restrições comunitárias precisam valer também nos serviços e acessos diretos.
  Não considerar uma mudança de menu como uma restrição de acesso implementada.

## Estado atual

Lotes 1–8 implementados e revisados. Lote 9 aguarda a conferência autenticada e a comparação publicada; reviews001–016 com 25 achados resolvidos. CI completo da candidata `033ebb2127`: 31 checks aprovados (48662584457; deploy corretamente pulado na branch de trabalho). PR342 integrado à staging em `a61e0cc88e`, árvore idêntica à candidata. CI/deploy canônico48669828649 concluído SUCCESS: 32 jobs na tentativa final. Kids/Auth/Members/Hub/gateway/Família/Admin publicados nesse SHA, com réplicas anteriores retiradas; migradores oficiais Members/Auth/Hub confirmados. Os controles dos navegadores compartilhados ficaram bloqueados; janela isolada preparada para autenticação. Resultados e limites: `docs/qa/kids-perfis-plataforma-20261210/`. MigrationHub0042 foi regenerada antes da publicação: enum nativo, coluna nullable e dois índices; substitui o CHECK descrito nas notas históricas abaixo.

## Regras finais

- Um único Mural e um único Clube, preservando IDs, produtos e licenças. O servidor filtra todas as publicações globais Kids pela faixa pessoal atual; instituição mantém o contrato próprio. Compra não exige conhecer a idade antecipadamente.
- Cada publicação guarda a faixa comprovada da publicação. O perfil público reúne o portfólio histórico aprovado e ainda público, sem abrir rascunhos ou murais privados, respeitando autorização atual e opt-in.
- Ranking mensal e liga semanal existem em todas as faixas sob a regra parental existente: false desliga sem apagar XP; true permite; null usa o padrão pessoal (Faísca/idade desconhecida desligados, demais ligadas). Sem corte11+ ou opt-in infantil adicional. Acesso secundário em Meu espaço.
- Adultos e menores são separados nas comunidades e placares. Completar18 não converte identidade nem move trabalhos. Novos perfis18–24 são admitidos;25+ existente conserva acesso/acervo e pode dispensar aviso.
- Faixa pessoal organiza a apresentação; faixa curricular continua orientando conteúdo da turma. Apoio, exemplos e ajuda não pressupõem habilidade pela idade. Identidade visual preservada.

## Lotes

- [x]1 Contexto privado e preferências persistidas.
- [x]2 Início com fontes reais e começo/retomada/conclusão/retorno/falha distintos.
- [x]3 Aprender, trilhas mapa/lista, cursos e bibliotecas.
- [x]4 Páginas internas, apoios e aviso25.
- [x]5 Integração dos contratos publicados dos quatro editores.
- [x]6 Realizador Kids na autoria e migration0317.
- [x]7 Mural/Clube únicos, coortes e portfólio vitalício; migration0042Hub.
- [x]8 Ranking e liga por coorte factual atual; migration0318Members.
- [ ]9 Navegador, CI completo, desempenho e conferência integrada final.

As rodadas001–012 foram resolvidas. A conclusão dos reviews de código não substitui os gates remotos do lote9. Notas abaixo registram a execução de cada lote; sua numeração de lotes futuros foi sendo ajustada. Prevalecem os nove lotes e as regras finais acima.

## Lote 1 Contexto e preferências

Contexto privado dedicado com prazo de transporte de 1,5 s, independente da gamificação. Preferências de plataforma em namespace próprio no JSONB existente, sem migration, preservando cor e editores em atualizações concorrentes. Leitura não grava defaults; escrita recusa downgrade e dono/faixa no corpo.

Review independente em `.compozy/tasks/kids-perfis-plataforma-20261210/reviews-001/`: dois achados altos, resolvidos e rechecados (diretiva Client Component e prazo de transporte). SQL real: 9 testes passaram em PostgreSQL17 descartável. Core: 10 testes; Members: 19 testes unitários e 8 de integração; BFF: 19 testes. Tipos Core passaram. Tipos Members passaram após corrigir um fake sem o novo método. Controles visíveis das preferências ficam no lote 4.


## Lote 2 Início com estados e fontes reais

Cursos, tentativas e metadados de acervo próprio independentes de licença de edição. Não abrir editor nem baixar blobs no Início. Estado adicional de retorno para histórico encerrado sem alegar conclusão ou primeira visita. Trabalho conhecido continua disponível com falha parcial; páginas só de lápides com cursor continuam incompletas. Acervo sem edição tem destino de consulta no Criar. Preferência guided/explore ordena escolhas.

Review independente reviews-002: 3 achados (2 altos, 1 médio), corrigidos e revalidados. Kids 23 testes (modelo, interface, leitor, fronteiras), Core10 e cliente Members4 passaram. Biome passou. Tipos Kids passaram novamente após as correções finais. Navegador e integração completa continuam no lote6.


## Lote 3 Aprender e trilhas

Orientações distintas nas sete faixas, com exemplos/ajuda/Ouvir também para Realizador. Faixa pessoal não altera currículo da turma. Mapa progressivo e lista nas trilhas; todas etapas recebidas continuam disponíveis. Nos cursos a lista usa buildTrail e conserva travas e baús do mapa. Preferência de visualização salva com guarda do perfil. Cursos fora das trilhas continuam acessíveis em Aprender.

Review independente sem achados comportamentais novos; não criou pasta vazia. Kids25 testes, Core11 e Biome passaram. Tipos Kids passaram após corrigir import Check e tipos dos mocks de fetch. Navegador e full review ficam lote6.


## Lote 4 Páginas internas e apoios

Apresentações de Criar, Meu espaço, Comunidade, Oficinas, Recados, Ajuda, Certificados e Quarto. Apoios opcionais persistidos e aplicados à interface e animações JS; primeiro quadro respeita HTML e preferência do sistema. Troca de perfil limpa preferências visuais. Aviso25 factual e dispensável emInício/Meu espaço mantém acesso/acervo. E-mail18 esclarece18–24 e continuidade25. Acervo metadata paginado com guarda do perfil e recuperação de falha.

Review reviews-003: um achado médio corrigido (aviso25 não deve depender de comunidade/produtos). Kids24 testes, Messaging6 e Biome passaram; tiposKids passaram novamente após todas as correções.

A frente de editores publicou83bffdb85d e aec9c9b60c. A integração passa a ser lote5 separado, antes das regras de comunidade/autoria/ranking e migrations do lote6; lote7 será a qualificação integrada/fullreview. Não copiar alterações sujas do outro worktree.


## Lote 5 Integração dos editores

Commits publicados integrados por mergebd281908d5, preservando contexto/preferências/menu. Inclui0315/0316, Pensaquadro independente de IA, apoios nativos e qualificações de estudo da equipe; nenhum arquivo sujo copiado. Início eCriar agora consultam metadados de quadros Pensa e conservam planejador separado.

Corrigido bug descoberto na integração: updatesparciais deplatform agora mesclam apenas campos enviados emSQLatômico, em vez de apagar outros apoios. Novo testeSQLconcorrente falhou antesepassou apósfix, inclusive false explícito. PostgreSQLreal:10preferências+6Pensa+1migrationessencialsemSkip. Coretipos+46testespassaram. Membros tipos passaram. Kids tipos passaram após atualizar linksworkspace com buninstall--frozen-lockfile; tiposKids passaram novamente após o último ajuste de cursor.

Acervo seguefonteprivadadoMembers: índicelegado, NativeFreecanônico ou Pinta causal. Usa protocolospúblicos existentes e recibosatuais; não mistura gerações, não baixa blobs, não renova cookiesSSR. Página causal prende cursoràépoca; mudança deepocaou adoção doprotocolo reiniciaalistagem. Pausae falha nunca viram primeira visita. Reviews004 (rodapéPlanos) e005 (Pintacausal) resolvidos/revalidados. Kids16testesdirigidospassaram; revisor também30contratoscausais e18NativeFree, BFF23.

Para limitar a revisão de cada mudança de autorização, os próximos lotes separam:6Realizadornaautoria/SQL,7coortescomunitárias,8rankingopcional,9qualificaçãointegrada/navegador/CI/fullreview. Tudo continua bloqueado para publicaçãoaté a revisãofinal.


## Lote 6 Realizador na autoria

A matriz permite trilhas Kids Realizador e mantém as trilhas Família Realizador existentes. A seleção do público é explícita; a faixa não infere o aplicativo. Itens sem trilha informam seus públicos reais, incluindo jornadas compartilhadas. O encadeamento recusa destinos de outro aplicativo. A migration0317, gerada pelo Drizzle, altera somente o CHECK de editorial_tracks, sem mover cursos, atividades, progresso ou dados adultos.

Review independente sem novos achados. Core8, Admin22, Members7 e PostgreSQL real6 testes passaram; o revisor também executou36 testes Admin. Journal anterior e snapshot conferidos. Tipos Core, Admin e Members passaram.


## Lote 7 Mural e Clube únicos

Decisão comercial final: os espaços e as licenças atuais são preservados; posts guardam a faixa pessoal de publicação, com consulta e interação autorizadas no servidor. Não existem sete produtos, spaces alternativos ou inferência pela turma. Portfólio público percorre todo histórico aprovado por ano/faixa comprovada; legado não recebe classificação inventada.

Migration0042 gerada só altera threads e índices. SQL3testes303asserts, HTTP sete faixas, aniversário com reserva antiga e nova intenção, anexos diretos e portfólio paginado aprovados. Reviews006/007 corrigidos e revalidados, inclusive corrida entre prateleira e feed. Tipos dos quatro serviços/apps alterados aprovados; última repetição Kids aprovada. Sem deploy. Lote8 preserva ranking existente em todas as faixas sob chave dos pais, sem opt-in infantil adicional ou corte11+.


## Lote 8 Ranking mensal e liga semanal

Regras existentes preservadas nas sete faixas, com controle parental e coorte factual atual no servidor. Cursor, aniversário18, semana civil, perfis institucionais e privacidade qualificados. Dados próprios conservados quando ranking opcional falha. SQLMembers10/119, SQLAuth8/32, regressõesSQL52/227, UI25/101 e tiposCore/Auth/Members/Kids aprovados. Review0083/3 resolvidos e revalidados. Lote9 inicia navegador/CI/fullreview; ainda sem deploy.
