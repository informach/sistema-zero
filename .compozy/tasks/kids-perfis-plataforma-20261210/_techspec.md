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
