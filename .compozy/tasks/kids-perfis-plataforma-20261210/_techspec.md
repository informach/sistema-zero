# Kids por perfis pedagógicos

A proposta completa está no plano e na conversa aprovada. Implementação em lotes com revisão de cada lote; nenhum lote parcial autoriza implantação.

## Lote 1 Contexto e preferências

GET /members/kids/platform-context usa a identidade própria canônica (suporte somente leitura permitido) e a faixa pessoal, nunca a da turma. Retorna presentationBand e state, sem nascimento/datas da mudança, XP, celebração ou concessão. Borda JWT declarativa e BFF privados. UI usa leitura independente da gamificação.

PUT /members/preferences passa a aceitar {platform: {version:1, trackView?, largeControls?, reducedMotion?, ranking?, goal?, age25NoticeDismissed?}} ou {platform:null}. Nenhum comando escolhe sujeito/faixa/direitos. Plataforma ocupa namespace platform no envelope JSONB já existente, independente de tools e da paleta; sem nova migration. Atualização atômica preserva campos futuros e outros namespaces; versão futura recusa downgrade. GET não grava defaults. UI de escolhas pertence ao lote de páginas internas.

O contrato do lote 1 não implementa ainda a política comunitária nem ranking. Essas políticas são lote 5 e bloqueiam publicação da admissão ampliada. Não confundir preferências com permissões.


## Lote 2 — Início

Revisar somente diff não commitado desde dc55aec292: home-data, home-model, HomeEntry, HomeRetry, page, FaiscaHome, live-today e testes. Agregação readonly de cursos, tentativas e metadados de criações (sem blobs ou abertura de editor). Diferenciar ausência confirmada, retomada, conclusão e leitura incompleta; proposta inicial usa oferta curricular real, curso fora de trilhas continua acessível. Estado em aparelho permanece nas galerias. Preferência guided/explore só ordena ações. Informação opcional de comunidade e rótulo de faixa sob Suspense. Prazo curto para transporte do Início e live catalog. Pensa nativo de criação livre depende da integração publicada da frente de editores no lote 6; não copiar worktree sujo. Lotes 3–6 permanecem fora deste review.


## Lote 3 — Aprender, trilhas e cursos

Escopo diff não commitado desde50a7c810af. Orientação de aprendizagem em sete apresentações (core learning.ts) usando idade pessoal, sem substituir faixa curricular. Mapa/lista em TrackExplorer com exposição progressiva inicial (Faísca3, Explorador4, Construtor5, Inventor6), todas etapas publicadas disponíveis sem travas artificiais. Preferência trackView persistida pelo BFF com x-sz-viewer, somente leitura não escreve. Mesma opção no curso, usando buildTrail e travas do servidor, baús conservados, só monta visualização escolhida. Exemplos/ajuda/Ouvir acessíveis a todas faixas. Aprender mantém cursos adquiridos fora de trilhas, bibliotecas e atividades recebem orientação. Desconhecimento de idade recebe mensagem neutra, sem presumir responsável para adulto. Preferências layout/apoios globais e outras páginas ficam lote4; publicação/coortes/ranking lote5, editor integrado e browser lote6. Não exigir trabalho dos lotes posteriores neste review.


## Lote 4 — Páginas internas, apoios e continuidade

Diff não commitado desdea1d7ae0ba0. Core pages.ts tem linguagem porfaixa para Criar/Meu espaço/Ajuda/Comunidade. Menus permanecem do lote1. Meu espaço reúne acervo/certificados/preferências e ranking como entrada secundária somente11+. Histórico inicial em Faísca não enfatizaXP; percurso e conquistas sob detalhes nas faixas iniciais. Criar inicia por ferramentas concretas disponíveis nas faixas iniciais, metadados de acervo não dependem da licença de editar. ArchiveItems pagina metadados próprios com x-sz-viewer; BFF acervo valida dono da sessão e encaminha o protocolo existente; falha conserva lista. Exportação de arquivos completos e protocolo nativo seguem integração do lote6, não prometer exportação nestaUI. Pensa legacy agora readonly emServerComponent.

PlatformFrame no conteúdo usa provider comdisplaycontents para preservar altura dos editores. Apoios largeControls/reducedMotion persistidos porperfil, só alteram tela após confirmação; rootattrs restaurados na troca deperfil/desmontagem. CSS reduz movimento e hook compartilhado de avatar/quarto observa preferência além do sistema. Ajuda e Ouvir em todas idades. Preferência ranking é sóescolha, permissões/coortes terão execução backend no lote5. Lote4 não deve serpublicado isolado.

Aviso dispensável no Início/Meu espaço começa aos25 reais do próprio perfilautenticado (/auth/me readonly, corpo com nascimento nunca passa a clientcomponent). Usa dias civisSãoPaulo. Não corta/migra acesso ou dados. E-mailopcional que jáexiste aos18 ganha informação18–24/continuidade25, mantém template/jobcontrato anterior (não envia nada duranteimplementação). Comunidade Faísca contém apenas orientação contextual, Explorador direciona Mural, demais linguagem porfaixa; autorização de conteúdo e coortes ficam lote5. Oficinas/Recados/Ajuda/Certificados/Quarto possuem mensagens adequadas; Recadosfalho não vira caixavazia.


## Lote 5 — Integração publicada dos editores

Merge bd281908d5 de aec9c9b60c (inclui83bffdb85d e QA4ad6b356fc), sem conflitos. Não copiou alteraçõesdirty. A frente de editores já possui qualificação e plano próprios emdocs/superpowers/plans/2026-12-10-perfis-ferramentas.md. Review deste lote prioriza pontos de integração: preservação de contexto/menu/preferências/plataforma, home-data-read e CreatorWorks com quadro Pensa livre independente de IA, autoria/namespace de acervo, shared types/rotas/composição e journal0315/0316. Não refazer superficialmente auditoria de265arquivos de outra frente; conferir contratos centrais publicados relevantes e nossos deltas desdec2cb5db014.

Home lê PensaBoardListSchema em /members/pensa/boards, somente metadados, mesmo sem licença paraeditar. Planejador legado é consultado somente com a capacidade correspondente; continua separado de quadro livre. Criar recebe galeria de ideias e planos preservados.

Achado da integração: lotes anteriores interpretavam a preferência platform como PATCH no cliente, mas SQL substituía todos campos conhecidos. Reproduzido em teste PostgreSQL: gravar visualização/movimento/dispensa25 emparalelo apagava largeControls/goal e outras escolhas. Corrigido contrato explícito de atualização somente dos campos enviados (null ainda limpa platform), JSONB merge atômico, fake alinhado, campos desconhecidos preservados e versões futuras ainda recusadas. Novo teste falhou antes e passou após fix;10 testes SQL reais de preferências passaram com todojournal0316 reaplicado.

TiposCore passaram,46 testesCore(presentation28combinações+Pensa+Kids) e Kids26testesdirigidos passaram. SQLPensa6pass; testeisolado migrationessenciais requerTEST_DATABASE_URL e será reexecutado semskip. TiposKids/members emqualificação. Coortes/ranking/Realizadorautoria permanecem lote6, fullbrowser/CI lote7.


### AdendoL5: fonte nativa e Pinta causal

Helpers deacervo usam indicação dafonte. NativeFree.list viafactoryHMACvalidarecibo/ator e não renova cookies. Pinta409protocol-required consulta provaNativeFreeatual; conflitoPintacanonical indica portacanônica; CREATION_REOPEN_REQUIRED comfontelegacy explícita indicaV1causal. Factoriescausaispublicadasconferem token/sessão/provaSSR; transporte1500ms comsignal e adaptadorrefreshSSRsempreunavailable, semgravaçãocookie. SóGallerymetadata éprojetada. Cursoropacofazpin deepoca e fonte; querysóepoch/cursor. EstadohadCursorcomum separado permite reset ao adotarcausal. Pausasnãofazemfallback. MetadataBFFvalidaviewer eSIDdodocumento, depoisconsomeomesmoleitor. Reviews004e005 rechecadosresolvidos. ExportdebytesnãofoiprometidonaUI.


## Lote6 — Realizador na autoria eSQL

Escopo diff não commitado desdee39e2617b9. Core permite Kids+Realizador; adulto mantém somenteRealizador/livre. Adminnãoinferemaisaplicativopelaidade: novaTrilhaRealizador emárealearnerscomeçaKids epermiteescolha explícitaFamília; trilhasexistentes não mudam público. MatrizRealizador incluiambos comrótulos; formulárioKidsinclui7faixas. Itenssemtrilha vêmcomaudiências reais, incluindoambos paraorigemshared_journey eapenasKidsparaatividade. Campoaudiencesaditivoopcionalpara compatibilidade; Realizadorsemfatonãopresumeadulto.

Trilhaseguinteagoraexigemmesmoapp explicitamente no serviço e noeditor (antesnãoeraverificadoporquenãoexistiamdoispúblicosnafaixaseguinteRealizador). AtividadesRealizador continuam noKids; áreasparapais continuamAdult. SQLrelaxasócheckeditorial_tracks_age_band_check, sematualizarlinhas, geradopeloscriptDrizzle db:generate--namekids_realizador_tracks em0317 após0316. RollbackdeappmantémDDLexpansivo; revertercheckantigoexigiriaremoverourecategorizarKidsR novos, portanto nãofazrollbackdestrutivoautomático. Drop/addcheckcurto requertravadatabela; dadosanteriores jápassavamcheckmaisrestritivo.

Provas:Core8testes, Admin22, Membersunit7passaram. SQLreal6pass comtodo históricomigrationaté0317 e migradorreaplicado: KidsRnovoaceito, AdultInventorrejeitado, antigoAdultRigualmenteintacto, arraydeappsnositens. Coortes/ranking ficam lotes7/8, navegadorCI/fullreviewlote9. Nenhumdeploy.


## Lote 7 Comunidades com filtro de servidor e portfólio

Decisão final do usuário: UM Mural e UM Clube, com os mesmos espaços, IDs, produtos e licenças existentes. A compra pode ocorrer antes do cadastro da criança. Faixa não é SKU, espaço, alias nem parâmetro de autorização do navegador. Todas comunidades Kids globais filtram publicações pela faixa pessoal exata atual, atestada pelo Auth na janela original do ator. A turma curricular não substitui esse fato. Instituições conservam seus contratos próprios e não recebem acesso geral por inferência.

Cada tópico novo guarda publishedKidsBand. Alunos não escolhem a faixa por corpo/query; equipe pode escolher a faixa de curadoria explicitamente (fluxo adulto existente sem seleção usa Realizador). Faísca só consulta. Pré-moderação Kids é obrigatória mesmo com override false do canal; edições visíveis voltam a pending sem ressuscitar hidden. Workers aguardam aprovação. CRUD não transfere público Kids/adulto de um espaço existente.

Filtros SQL antecedem fixados, limites, cursores, MAX de atividade e notificações. Autorização dos caminhos diretos cobre tópicos, comentários, anexos, reações, relatos, edição, publicação, atualização e replay de reserva. Faixa compõe hash e expectativa da reserva. Aniversário não reclassifica posts: uma nova intenção cria publicação na faixa atual e preserva a anterior. Cursores aposentam contexto antigo; feed principal e prateleira de desafio verificam o contexto do espaço, inclusive respostas atrasadas em ambas ordens.

O portfólio público é paginado por data SQL com microssegundos e ID, inclui todas as publicações aprovadas e ainda públicas de qualquer época. Agrupa por ano e faixa histórica comprovada; legado sem faixa permanece sem atribuição inventada. Rascunhos, retirados e murais institucionais ficam fora. Não reabre comentários de outra faixa. Opt-in público e autorização atual dos pares são verificados antes dos dados. Faísca/Explorador não navegam perfis alheios; menores e adultos são separados. /jogar conserva contrato público existente.

Migration0042 gerada pelo Drizzle acrescenta somente faixa no tópico, CHECK e índices. Não cria espaços nem move dados. As migrations locais de variantes físicas foram descartadas antes de qualquer commit/publicação. UI conserva identidade visual, tem orientação por faixa e Ouvir, diferencia carregando/vazio/falha e oferece retry.

Provas L7: SQL real3testes303asserts, integração Hub e casos de aniversário/URL direta aprovados; Members pares, Auth público e Kids UI/rotas aprovados. Tipos Hub, Auth, Members e Kids aprovados; checagem final Kids após ajuste do review aprovada. Reviews006(2) e007(1) corrigidos e revalidados. Nenhum deploy.

## Lote 8 Ranking existente e autoridade atual

Preservar regra confirmada no código: ranking mensal XP por faixa, liga semanal por faixa/divisão e controle dos pais por filho. false exclui dos placares e conserva XP; true permite qualquer faixa; null usa padrão pessoal (Faísca/idade desconhecida off, demais on). Remover corte11+ e opt-in obrigatório da criança introduzidos na proposta. Não usar preferência de apresentação como autorização. Preservar XP, histórico, namespace e separar adultos/menores na coorte atual.
