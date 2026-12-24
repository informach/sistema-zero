# Varredura da Faísca: o que a criança de 5-6 anos vê hoje

Só leitura de código: nada foi rodado nem alterado. Branch `staging`, HEAD d52d05f8ec. O que não foi confirmado está marcado.

**Raízes dos caminhos**
- K = `packages\community-kids\src`
- APP = K`\app\(app)`; CK = K`\components\kids`
- MS = `packages\member-shell\src\components`
- UI = `packages\ui\src`; CORE = `packages\core\src`

**Situação:** (a) própria da Faísca; (b) de outra faixa ou compartilhada entre faixas; (c) comum com pele CSS; (d) comum sem tratamento. ⚠ = mais precisa de redesenho. "~" = linha aproximada.

## Resumo
1. **A pele CSS só vale dentro de `<main data-sz-pagina>`** (CK\main-container.tsx:103,113). O que é montado fora do `<main>` sai com o desenho comum: menu do avatar, aviso de novidade, festas e fim do tempo (APP\layout.tsx:268,308,318,351-357). O `<main>` das ferramentas embutidas (main-container.tsx:71) também não tem o atributo: telas trancadas, avatar e quarto.
2. **O Explorador já tem versão própria de quase todas as janelas** (o padrão no código é `explorador ? X : comum`). A Faísca cai no comum. É a origem da maior parte das lacunas.
3. **Prontas:** Início, Aprender, trilha, mapa da biblioteca, Criar, topo e fim da aula, jogos da biblioteca, "Me ajuda", Chame um adulto, erro de tela e o esqueleto de carregando.
4. **Mais defasadas:** miolo do Meu espaço e janela Editar perfil, menu do avatar, festas, fim do tempo, Para fazer, atividade e biblioteca genéricas, aula trancada, certificados, ranking, quarto, avatar, tutoriais, pedido de ajuda e avaliação do curso.

## 1. Páginas do menu
O menu da Faísca tem só Início, Aprender, Criar e Meu espaço (CORE\kids-platform\index.ts:70-90).

| Tela | Rota | Arquivo:linha | Sit. | Textos principais | Incoerência |
|---|---|---|---|---|---|
| Início | `/` | APP\page.tsx:265-276; CK\home\faisca-home.tsx:49 | a | "Oi, X", "Vamos continuar?", "Continuar/Abrir/Rever", "Aprender/Criar/Meu espaço", "Novidade!", "Minhas criações", "Ver todas", "Faça sua primeira criação" | "Ver todas" é fx-botao encolhido (min-h-14, :390) |
| Início, primeira vez | `/` | faisca-home.tsx:225-293 | a | "Começar", "Quero desenhar" ou "Quero criar", "Um adulto fica com você.", "Toque em Ouvir para escutar.", "Errou? Dá para voltar." | nenhuma notada |
| Aprender | `/trilhas` | APP\trilhas\page.tsx:88-95; CK\faisca\faisca-aprender.tsx:507 | a | "Aprender" e os pedidos | nenhuma notada |
| Trilha | `/trilhas/[id]` | APP\trilhas\[id]\page.tsx:202, 217-256 | a | Extras: "Nesta trilha você vai", "Quer ir além? Tem desafio!", "Ver desafios" | Extras só em texto; voltar é o KidsBackButton comum (:49) |
| ⚠ Desafio | `/trilhas/desafio` | APP\trilhas\desafio\page.tsx:95-200 | a+c | "Para ir além", "Como funciona", "O que você fizer aqui não se perde…", "Escolhidos da faixa seguinte. Valem XP em dobro." | Texto demais, conceito de XP, voltar comum (:50) |
| Curso | `/cursos/[slug]` | APP\cursos\[slug]\page.tsx:122-132, 214-217 | a | Herói e aulas próprios | Voltar comum (:124); prazo de acesso em texto (:149-158) |
| ⚠ Publicação pendente | curso com aulas feitas | mesma página:162-165, 173-209 | c | "Aulas concluídas · publicação pendente", "Seu projeto também faz parte da conquista", "Abrir projeto para publicar" | Parágrafo longo, sem Ouvir nem figura |
| Criar | `/criar` | APP\criar\page.tsx:210-245; CK\faisca\faisca-criar.tsx:60-102 | a | Blocos das ferramentas, "Agora não abre", Chame um adulto | nenhuma notada |
| ⚠ Meu espaço | `/perfil` | APP\perfil\page.tsx:149-430 | a no topo, c no resto | ver seção 2 | Mistura três linguagens visuais |

## 2. Meu espaço, peça por peça ⚠

| Peça | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|
| Topo (avatar, quarto, faixa) | page.tsx:149-171; CK\faisca\faisca-espaco.tsx:34 | a | "Meu espaço", "Editar perfil" | nenhuma notada |
| Pílula do ranking | APP\perfil\profile-client.tsx:164-196 | c | "O ranking está desligado para você agora" | min-h-8, text-sm; anuncia algo que nasce desligado na Faísca |
| ⚠ Minhas conquistas | page.tsx:247-263; CK\badge-showcase.tsx:~25-120 | c | "Minhas conquistas" (título repetido), "Continue criando para desbloquear todas!", "Selos de trilha", "Medalhas" | text-xs/sm, bloqueadas a 55% de opacidade, iniciais no lugar de figura, sem Ouvir |
| Minhas faixas | CK\my-bands.tsx:56 | c | "Você está aqui · N trilhas começadas", "A próxima faixa · 0 desafios dela feitos" | Cartão dentro de cartão, só texto |
| Portas | page.tsx:305-363 | b (FaixaCartao) | "Minhas criações", "Certificados", "Ranking e liga" | "Ranking e liga" aparece mesmo com o ranking desligado |
| ⚠ Do seu jeito | CK\platform-preferences.tsx:18-149 | c | "Escolha o que ajuda você.", "Botões maiores", "Menos movimento", "Ao abrir o Início", nota longa sobre ranking e liga (:140-143) | Duplica parte dos Apoios; sem Ouvir; nota é para adulto |
| ⚠ Proteja sua sequência | CK\streak-protection.tsx:36-192 | c | "Faltar um dia acontece. A contagem recomeça…", "Vou viajar, ativar o modo férias", "Ativar férias", "Cancelar" | Botão de min-h-8 com 13px; escolha entre 14 dias; decisão de adulto |
| Cores | page.tsx:392-428 | c | "As cores da plataforma" | Sem Ouvir |
| Minhas ferramentas | page.tsx:430; CK\my-tools.tsx:~41-122 | c | "Você conquistou N gavetas com N blocos no seu Estúdio.", "Abrir o Estúdio" | Texto e sanfona (`details`) |
| ⚠ Janela Editar perfil | profile-client.tsx:137-156; APP\perfil\learner-profile-form.tsx:216-260 | d | "Apelido", "É assim que os colegas veem você no Mural, no Clube e no ranking…", "Telefone", "Opcional", "Salvar" | Formulário de digitar para quem não lê; pede telefone; sem Ouvir; botão da base |

## 3. Páginas ligadas ao Meu espaço

| Tela | Rota | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|---|
| ⚠ Certificados | `/certificados` | APP\certificados\page.tsx:20-45; MS\own-certificates.tsx:188-282 | a no cabeçalho, c na lista | "‹ Meu espaço", "Os certificados já emitidos ficam aqui, mesmo depois do fim do acesso ao curso.", "Nenhum certificado emitido foi encontrado.", "Baixar PDF", "Carregar mais certificados" | Vazio, erro e espera sem Zappy nem Ouvir; sem capa |
| ⚠ Ranking e liga | `/ranking` | APP\ranking\page.tsx:94-131; ranking-hub.tsx:81-173 | a no cabeçalho, c no miolo | "Ranking do mês", "Minha liga", "O placar está só começando!", "O ranking está desligado para você agora", "Ver mais" | Abas, pódio e "N XP" em texto; "Ver mais" h-10. Por padrão a Faísca só encontra a tela "desligado" (CORE\age-bands\index.ts:165; CORE\parent-controls\index.ts:235-240) |
| ⚠ Quarto | `/quarto` | APP\quarto\page.tsx:27-46; MS\cosmetics\room\room-builder.tsx:21-30; room-builder-view.tsx | d | "Salvar quarto", "Salvando…", "Não salvou. Tentar de novo", "Seu quarto ainda está vazio. Escolha peças em Decorar.", "Toque numa peça, aqui ou no quarto, para mexer nela." | Quatro categorias por linha com nome cortado; sem Ouvir. Explorador tem vista própria |
| ⚠ Meu avatar | `/meu-avatar` | CK\avatar3d\configurator-client.tsx:16-23; MS\cosmetics\avatar3d\configurator.tsx:145-705 | d | "Surpreenda-me", "Tirar foto", "Desfazer", "Comprar por N", "Escolha a pose e clique em Tirar foto lá em cima", "Não consegui carregar seu avatar." | Ícones de 16-20px, "Peças de" em text-xs, sem Ouvir. Explorador tem editor próprio |

## 4. Aula

| Tela ou bloco | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|
| Topo, respostas, aula concluída | APP\cursos\[slug]\aulas\[lessonId]\lesson-player-client.tsx:586, 667-673, 818-831 | a | "Você conseguiu!", "O que você fez", "Continuar", "Ver meu jogo" | A frase de conclusão vem do texto comum |
| Rodapé | lesson-player-client.tsx:487-502 | c | "Concluir aula", "Aula concluída" | Verde de 4rem; na mesma aula há azul e contorno |
| ⚠ Aula trancada | página da aula:98; CK\kids-locked-lesson.tsx:55-81 | c | "Uma aula de cada vez", "Aula trancada", "Esta aula abre quando você concluir a anterior. Confira o que falta nela.", "Voltar ao curso" | Sem Ouvir e sem caminho direto para a aula que falta (o Explorador tem os dois) |
| ⚠ Preciso de ajuda | MS\lesson-sections.tsx:1291-1355; janela própria só no Explorador (lesson-player-client.tsx:411-418) | c | "Onde você precisa de ajuda?", caixa de digitar, "Enviando…", "Ver conversa" | Tem Ouvir da pergunta e microfone em destaque só com a voz ligada; "Ver conversa" é link sublinhado |
| Lista de aulas | lesson-player-client.tsx:693-717; MS\lesson-ui\outline.tsx:46-139 | c | "Progresso do curso" | text-xs, números de 24px, cadeado de 12px |
| Retomar | CK\faixa\esperas.tsx:354 | a | "Achando onde você parou", "Não achei onde você parou." | nenhuma notada |
| Selo de todo bloco | MS\lesson-ui\blocks.tsx:84-105 | c | "O Zappy fala", "Responda", "Assista", "Escute", "Crie", "Desenhe", "Modele", "Organize suas ideias", "Leia o livro", "Conquiste", "Consulte", "Jogue", "Em breve" | text-xs em maiúsculas com ícone de 14px |
| Texto, imagem, áudio, vídeo, embed | blocks.tsx:~341-450 | c | "Escute", "Assista" | Áudio é o tocador nativo; não vi Ouvir no bloco de texto |
| ⚠ Quiz | MS\lesson-ui\quiz.tsx:185-498 | c | "Hora do desafio!", "Meta: N% de acertos", "Só para treinar", "Próxima pergunta", "Responder", "Quase lá!", "Pausa rápida!" | Pergunta é fala do Zappy com Ouvir (bom). Porcentagem não serve à idade; voltar h-11 text-sm; não vi Ouvir em cada opção |
| Revisão do quiz | MS\lesson-ui\quiz-review.tsx:32-105 | c | "Respostas", "Isso! Por quê:" | Tem Ouvir |
| Faça você (jogos da Faísca) | MS\faisca-game-lesson.tsx:199; MS\learning-activity.tsx:272-392 | a | "Faça você" | nenhuma notada |
| Jogo do projeto | MS\project-play-activity.tsx:63, 255 | c com ajuste | "Jogue" | Só os controles de toque são da faixa |
| Estúdio na aula | MS\studio\studio-block.tsx:1437-1917 | c com ajustes | "Como foi montar o seu jogo?" | Erros e recuperação em texto comum ("Baixar recuperação anterior", :190-193) |
| Pinta e Molda na aula | MS\pinta\pinta-block.tsx; MS\molda\molda-block.tsx:736-829 | c por fora, editor recebe a faixa | "Enviar de novo" | Botões pequenos (`size="sm"`); escolha entre duas versões só é própria no Explorador (:82/:79) |
| Pensa na aula | MS\pensa\pensa-block.tsx:312-356 | c | "Enviar quadro", "Não foi possível abrir o quadro desta aula." | Botões pequenos |
| ⚠ Certificado na aula | MS\certificate-block.tsx:98-197 | c | "Certificado de Conclusão", "Antes de emitir, peça ao responsável para abrir Família e confirmar seu nome completo…" | Recado de adulto; sem Ouvir |
| Livro e materiais | MS\ebook\ebook-block.tsx:51-68; MS\materials-block.tsx:104-268 | c | "Material acessado. Você pode continuar!", "Obrigatório para avançar" | Texto; avisos no canto |
| Conheça | MS\conheca\conheca-block.tsx:30-88 | estilo por faixa | "Ver de novo" | Tem Ouvir |
| Vídeo obrigatório | MS\lesson-video-gate.tsx:74-80 | c | "Assista ao vídeo primeiro" | Tem o Zappy |
| Em breve | blocks.tsx:~266-285 | c | "Essa aula ainda está sendo preparada" | Não vi Ouvir |
| Presente e compra | MS\commerce\commerce-card.tsx:231-620 | d | "Ativar presente", "Ver oferta e continuar" | Texto de venda; se aparece para criança: não confirmado |
| ⚠ Avaliar o curso | MS\lesson-ui\course-rating-flow.tsx:56-85, 292-395 | d | "O que você achou deste curso?", "Conte mais pra gente (se quiser).", "Quem ensina entende do assunto?", "Compartilhar este curso", "Salvar e sair", "Copiar" | Várias etapas, seis perguntas escritas, compartilhar link. Explorador tem versão própria (:129, 269) |
| ⚠ Seu jogo está no Mural | MS\lesson-ui\mural-celebration.tsx:67-95 | d | "Seu jogo está no Mural!", "Copiar link de jogar" | Sem Ouvir |

## 5. Bibliotecas e atividades

| Tela | Rota | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|---|
| Biblioteca da trilha | `/bibliotecas/[id]` e `/trilhas/[id]/biblioteca/[id]` | APP\bibliotecas\[libraryId]\library-activities.tsx:154-163 | a | Mapa da Faísca | nenhuma notada |
| Computação e Finanças | mesma rota | library-activities.tsx:98, 111 | b | não lidos por inteiro | não confirmado |
| ⚠ Qualquer outra biblioteca | mesma rota | library-activities.tsx:164-180 | c | "Bibliotecas", "Atividades", "Cada atividade tem construir, testar, jogar e contar como foi.", "Ver a atividade" | Cartões só de texto; "voltar" vai a uma rota que redireciona |
| ⚠ Avaliações | `.../avaliacoes` | página:19-39 | c | "Diagnósticos e simulados", "Responda no seu ritmo. Você vê a devolutiva depois de encerrar." | Linguagem de adulto |
| Jogo da Faísca | `/bibliotecas/atividade/[id]` e `/tentativa/[id]` | activity-sheet.tsx:384-408; attempt-player.tsx:244-260 | a | "Vamos!" | nenhuma notada |
| ⚠ Atividade genérica | `/bibliotecas/atividade/[id]` | activity-sheet.tsx:410-490 | c | "Cerca de N minutos", "N etapas", "Como você quer fazer", "O que você vai fazer", "Começar", "Continuar de onde parei" | Botões de rádio nativos, botão da base, sem Ouvir |
| ⚠ Tentativa genérica | `/bibliotecas/tentativa/[id]` | attempt-player.tsx:261-273 | c | não lidos por inteiro | Voltar comum (:264) |
| ⚠ Para fazer | `/atividades` ("Ver tudo" dos pedidos) | APP\atividades\page.tsx:53-66; CK\para-fazer\para-fazer.tsx:268-369 | c | "Para fazer", "As atividades da escola, as sugestões da família e o que você começou.", "Da escola", "Nada para fazer agora", "Ver as trilhas", "Cada coisa no seu lugar" | Sem cabeçalho da Faísca nem Ouvir; selos text-xs. Já existe o cartão próprio `PedidoFaiscaCartao` (:553) e não é usado aqui |

## 6. Ajuda, recados e convivência

| Tela | Rota | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|---|
| Me ajuda | `/como-fazer` | página:70-123 | a | "Precisa de alguém?", "Chame um adulto. Ele faz junto com você.", "Quero brincar nas ilhas", "Escolha um assunto" | Muitos passos escritos |
| ⚠ Assunto da ajuda | `/como-fazer/colecao/[slug]` | página:57-108 | c | "Como fazer", "Ainda não tem tutorial aqui" | Lista em text-sm, sem Ouvir nem figura |
| ⚠ Tutorial | `/como-fazer/[slug]` | página:139-173 | c | Artigo comum | Sem Ouvir por passo (Explorador tem); voltar é outro botão azul min-h-11 |
| Recados | `/recados` | APP\recados\page.tsx:67-127 | a no cabeçalho, c na lista | "A equipe fala com você aqui.", "Tudo tranquilo por aqui" | Lista em texto, sem Ouvir por item |
| ⚠ Pedir ajuda e contar algo | `/recados` | APP\recados\help-center.tsx:303-510 | c (retorno é a) | "Preciso de ajuda", "Quero contar algo que me incomodou", "Qual é a sua dúvida?", "O que aconteceu?", "Só a equipe de proteção lê…", "Enviar" | Precisa digitar; microfone só na ajuda e **não na denúncia**; X pequeno; ícones de 18px |
| Conversa | `/recados/[threadId]` | recado-thread-client.tsx:151-321 | b/c | "Ouvir o recado", "Ver mensagens anteriores", "Escreva uma resposta…", "Recado não encontrado" | Enviar tem 44px e só ícone; "Ver mensagens" h-10 |
| Oficinas | `/oficinas` (só por endereço) | página:56-77; MS\live\live-catalog.tsx:234-432 | c | "Oficinas ao vivo", "Próximos encontros", "Ver mais encontros", "Sua próxima oficina vai aparecer aqui" | Datas em texto. Sala `/oficinas/aulas/[id]`: c/d |
| Comunidade | `/comunidade` (só por endereço) | página:96-118 | a | "Criar junto", "Aprender", "Falar com a equipe" | Sem figura nem Zappy |
| Mural | `/mural-dos-criadores` (fora do menu) | página:71-91; CK\kids-space-sections.tsx:345; kids-space-read-error.tsx:15 | a no cabeçalho, erro e carregando; c no miolo | "O mural não veio agora." | Cartões e detalhe comuns, voltar comum (kids-space-detail.tsx:628); trancado é genérico |
| Clube | `/clube-dos-criadores` (fora do menu) | página:50-68 | c | não lidos por inteiro | Desligado e trancado genéricos |
| Perfil público | `/crianca/[id]` | página:44-46; CK\public-profile-view.tsx:46-139 | c | "Perfil de criador", "N XP", "Nº lugar", "O quarto", "Conquistas" | Números e texto pequeno; Explorador tem o seu (:35) |

## 7. Ferramentas

| Tela | Rota | Arquivo:linha | Sit. | Observação |
|---|---|---|---|---|
| Galerias e editores | `/pinta` `/molda` `/pensa` `/estudio` | marcadores em K\app\faisca.css | a | Não reli cada janela interna dos editores: não confirmado |
| Não abriu | idem | CK\kids-access-unavailable.tsx:40; kids-pensa-unavailable.tsx:27 | a | nenhuma notada |
| ⚠ Trancada por assinatura | idem | CK\kids-locked-product.tsx:68-148 | d | "Parte da Comunidade", "Com a assinatura, …", "Ver com o meu responsável". Texto longo e link externo; devia ser Chame um adulto |
| ⚠ Fora da faixa | idem | CK\kids-band-locked-tool.tsx:43 | d | "Próxima faixa", "Ver as minhas trilhas" |
| ⚠ Estúdio sem blocos | `/estudio` | CK\kids-studio-without-tools.tsx:12-37; APP\estudio\page.tsx:87 | d | "Suas ferramentas vêm dos cursos", "Ir para as trilhas". Sem Ouvir |

As três trancadas aparecem sobretudo por endereço direto, porque o Criar esconde ou trata esses casos.

## 8. Camadas globais

| Camada | Arquivo:linha | Sit. | Textos | Incoerência |
|---|---|---|---|---|
| Menu lateral e barra de baixo | CK\app-sidebar.tsx:52; CK\mobile-nav.tsx:224-284 | a | Quatro partes, "Me ajuda", "Recados" | nenhuma notada |
| ⚠ Dias, XP e moedas | MS\lesson-ui\streak-widget.tsx:21-110; montado em app-sidebar.tsx (rodapé) e mobile-nav.tsx:76 | d | "N XP", "N moedas" | Aparece para a Faísca em 38px/text-sm. O Meu espaço esconde esses números de propósito (page.tsx:185, 269): incoerente |
| Topo do celular | mobile-nav.tsx:63-86 | c | Ícones de ajuda e recados | Só pele |
| ⚠ Menu do avatar | CK\user-menu.tsx:288-367 | d | "Trocar de perfil", "Meu perfil", "Meus certificados", "Área dos pais", "Sair", "Esquecer este aparelho" | text-sm, ícone de 16px, linhas de ~40px, "Sair" fácil de tocar. Explorador tem o seu (:210-287) |
| ⚠ Esquecer aparelho | user-menu.tsx:371-402 | d | "Só seu perfil perde o acesso neste navegador…", "Continuar aqui" | Texto longo; ação de adulto |
| Apoios | CK\apoios-da-pagina.tsx:~19-37; UI\components\ui\apoios-menu.tsx:28-216; UI\styles\band-controls.css:532 | b com estilo da faixa | "Botões maiores", "Menos movimento", "Palavras junto aos ícones", "Botão para ouvir" | Frases curtas (bom); sem Ouvir na janela; nota para adultos em letra de criança |
| Tutorial de boas-vindas | CK\child-guide.tsx; CK\guide-ui.tsx | não montado | "Como funciona?" | Não achei nenhuma página que monte o provedor: parece código sem uso |
| ⚠ Aviso de novidade | CK\platform-renovation-notice.tsx:60-89 | d | "Tem novidade por aqui!", "Abrir a ajuda", "Continuar" | Três parágrafos, sem Ouvir; ligado por variável de ambiente |
| ⚠ Faixa nova / aniversário | CK\track-celebrations.tsx:178 | d | "Faixa nova", "Ver minhas trilhas novas", "Gastar no quarto" | Sem Ouvir nem Zappy |
| ⚠ Trilha completa | track-celebrations.tsx:261 | d | "Você completou a trilha!", "+N XP", "Selo novo", "Ver no quarto" | Letras no lugar de figura |
| ⚠ Foi além | track-celebrations.tsx:351 | d | "Você foi além!", "Ver outros desafios" | Idem |
| Ferramenta nova | CK\tools-celebration.tsx:37 | d | "Já está no seu Estúdio, e é sua para sempre." | Tem Zappy, sem Ouvir |
| Baú fechado, pronto e falha | CK\band-tracks\track-chest.tsx:112-460 | a na falha, c no resto | "Abrir", "Tentar de novo" | "Abrir" tem 40-44px (:293, 417) e "Tentar de novo" 56px; o fechado não explica o que falta |
| ⚠ Baú aberto | CK\chest-reward.tsx:36-112 | d na trilha | "Baú aberto!", "Você terminou … Olha o que estava lá dentro:", "+N XP", "Continuar" | max-w-sm, text-sm, sem Ouvir; o tamanho grande com Ouvir é só do Explorador |
| ⚠ Tempo acabando / acabou | CK\usage-guard.tsx:103-108, 283-300 | d | "Faltam N minutos para o tempo de hoje acabar.", "O tempo de hoje acabou", "Amanhã você continua de onde parou." | Aviso some sozinho; sem Ouvir. Explorador tem o seu (:260, 277) |
| ⚠ Sem internet | CK\explorador\estados.tsx:161-168; platform-frame.tsx:47 | não existe | nenhum | Só o Explorador é avisado |
| ⚠ Perfil mudou em outra aba | CK\session-boundary.tsx:11-27 | d | "O perfil mudou em outra aba", "Continuar com meu perfil" | Sem Ouvir. Explorador tem o seu |
| Erro de tela | APP\error.tsx:~43 | a | "Esta tela não abriu" | nenhuma notada |
| ⚠ Não encontrado | APP\not-found.tsx:14-31; APP\cursos\[slug]\not-found.tsx:41-56 | c | "Esta página não existe", "Ir para o Início"; "Esta parte não está disponível agora" | Tem Ouvir, mas não usa FaiscaNaoAbriu nem o botão Chame um adulto |
| Fora do app e erro global | K\app\not-found.tsx; K\app\global-error.tsx | d por natureza | "Vamos tentar de novo?" | Sem faixa conhecida |
| Carregando | CK\faisca\faisca-esqueleto.tsx:220-233 | a | Zappy | `ranking` e `clube` não chamam o esqueleto da faixa; ferramentas usam espera própria (não confirmado) |
| Vazios e pedaço que não veio | CK\faisca\faisca-estados.tsx:79-243 | a | "Tentar de novo" | Certificados, conquistas, ranking e Para fazer não usam |
| Chame um adulto | CK\faisca\chame-um-adulto.tsx:76-110 | a | "Um adulto vai ver com você.", "Um adulto está aqui" | Deveria ser a saída das telas trancadas |
| Missões | CK\missions-panel.tsx; home\seu-dia.tsx | não alcança | nenhum | Só Explorador e Arquiteto montam |

## 9. Entrada e telas sem login

| Tela | Rota | Arquivo:linha | Sit. | Observação |
|---|---|---|---|---|
| Quem vai entrar (perfis, número, código) | `/perfis`, `/login/aluno` | K\app\perfis\page.tsx:47; CK\student-entry.tsx:222-561 | b | Nova, com fx-botao, Ouvir e Chame um adulto; coerente. Usa o tamanho `--ex` do Explorador, menor que o da Faísca |
| ⚠ Login | `/login` | K\app\(auth)\login\page.tsx:28-67 | d | "Quem vai entrar?", "Eu sou criador(a)", "Eu sou responsável". Sem Ouvir, desenho antigo |
| Ajuda para entrar | `/ajuda/entrar` | CK\entrada\ajuda.tsx | b | Estilo novo da entrada |
| Jogar | `/jogar/[id]` | página:42; error.tsx:30-45 | d | "Ops! O jogo não quis abrir", "Tentar de novo". Sem faixa nem Ouvir |
| Salas e convidado | `/sala`, `/sala/[id]`, `/jogar/[id]/sala`, `/convidado…` | CK\multiplayer | d | Só com `multiplayerOpenForFamilies()`; nenhum tratamento da Faísca |
| Responsável, pais, senha | `/responsavel`, `/pais`, `/login/responsavel`… | redirecionam | - | Adulto: vão para o Sistema Zero Família |
| Escola (tablet) | `/escola/*` | K\app\escola | não confirmado | Sessão separada, fora desta varredura |

## 10. O que a Faísca NÃO alcança e por quê
- **Oficinas e Comunidade no menu:** CORE\kids-platform\index.ts:83, 85. As páginas ainda abrem por endereço; não achei bloqueio por faixa nelas.
- **Mural e Clube no menu:** fora de `platformNavItems` (CK\nav.ts), também sem bloqueio. Há caminho indireto pela festa do fim da aula ("falta mostrar no Mural").
- **`/perfil/conquistas`, `/perfil/dias`, `/perfil/do-meu-jeito`:** voltam para `/perfil` (linhas 15, 15 e 13; regra em K\server\explorador-espaco.ts:15).
- **`/criar/acervo`:** volta para `/criar#acervo`.
- **`/recados/me-incomodou`, `/recados/pedir-ajuda`:** voltam para `/recados` (linhas 16 e 14).
- **`/mural-dos-criadores/avisos` e `/pedidos`:** voltam ao Mural (linhas 16 e 15).
- **`/bibliotecas`:** redireciona para `/trilhas` (página:11), então `libraries-home.tsx` não tem quem o importe. `/cursos`, `/cursos/trilha(s)/…` e `/maestrias…` também redirecionam às trilhas.
- **Arquipélago no menu:** só equipe (APP\layout.tsx:101-114); a página aceita qualquer perfil (K\app\arquipelago\page.tsx:17).
- **`/estudio/pro/[id]`:** volta a `/estudio` sem permissão (:76). **`/estudio/medida-mundos`:** só equipe (:20). **`/molda/cenarios`:** 404 sem acesso (:26); acesso da Faísca não confirmado.
- **Simulado do Realizador e `/comunidade/turma`:** sem ligação na Faísca, mas não achei bloqueio por faixa.

## 11. Botões que convivem hoje na Faísca

| Botão | Onde | Tamanho |
|---|---|---|
| FaiscaBotao / fx-botao | Início, Aprender, trilha, Chame um adulto | 68px; grande 84px |
| fx-botao encolhido | "Ver todas" 56px; "‹ Meu espaço", "‹ Recados" e Para fazer 48px | 48-56px |
| sz-btn-gradient com pele | aula trancada, 404, publicação, Minhas ferramentas | 64px |
| sz-btn-gradient sem pele | festas, baú aberto, ferramentas trancadas | comum, ~48px |
| Botão verde da aula | rodapé da aula | 64px |
| Botão da base (`Button`) | Editar perfil, atividade genérica, avaliar curso, esquecer aparelho, blocos | ~44px ou menor |
| Pílula / chip | modo férias, pílula do ranking | 32px |
| "Ver mais", "Ver mensagens anteriores" | ranking, conversa | 40px |
| Amarelo do baú | "Abrir" 40-44px, "Tentar de novo" 56px | 40-56px |
| Link sublinhado | "Abrir a ajuda", "Ver conversa", "Tentar novamente" | texto |

**Voltar tem quatro formas:**
- fx branco com "‹" (certificados, conversa)
- KidsBackButton (curso, trilha, desafio, Para fazer, tentativa, quarto, Mural, perfil público)
- X (aula)
- pílula azul (tutorial)

**Repetir tem dois textos:** "Tentar de novo" e "Tentar novamente".

## 12. Ordem sugerida
1. **Meu espaço inteiro:** conquistas, preferências, férias, janela Editar perfil, números do menu.
2. **Camadas fora do `<main>`:** menu do avatar, tempo de uso, festas, baú aberto, sem internet, perfil mudou.
3. **Atividades e bibliotecas:** Para fazer, biblioteca genérica, ficha e tentativa genéricas.
4. **Aula:** trancada, ajuda, quiz, avaliação do curso, certificado, selos de bloco.
5. **Quarto, avatar, certificados, ranking.**
6. **Ajuda:** assunto, tutorial e o formulário de contar algo que incomodou.
7. **Ferramentas trancadas, 404 e login.**

## Não confirmado
- Aparência real em navegador; tudo aqui vem do código.
- `usePlatformBand()` é lido fora do provedor em user-menu.tsx:90 e platform-renovation-notice.tsx:54. Pelo código, nem o Explorador receberia a versão dele ali. Vale conferir na tela antes de desenhar.
- Textos completos de Clube, detalhe do Mural, sala ao vivo, salas de jogo, Computação e Finanças.
