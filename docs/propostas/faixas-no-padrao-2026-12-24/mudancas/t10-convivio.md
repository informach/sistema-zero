# 10. Mural, comunidade e oficinas: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t10-convivio.mjs`.
Aqui quase tudo é desenho. O que cada faixa pode mandar, comentar, publicar, filtrar e avisar é o que o app deixa hoje, e a proteção de cada idade ficou igual.
Os caminhos `kids/`, `app/`, `live/`, `hub/` e `core/` querem dizer `packages/community-kids/src/components/kids/`, `packages/community-kids/src/app/(app)/`,
`packages/member-shell/src/components/live/`, `packages/hub/src/` e `packages/core/src/`.

## 1. O que mudou

Uma coisa só: três botões saem do cartão do Mural e ficam dentro do projeto aberto. Eles continuam existindo, a um toque a mais.

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Mural, cartão do jogo | Construtor | Cada cartão tem Jogar, Copiar link, Cartão e Fazer a minha versão (`kids/kids-space-detail.tsx:141-250`, `311`) | No cartão fica só Jogar. Os outros três ficam no projeto aberto | "Selecionar a informação relevante" | Uma ação por cartão. Com seis cartões, eram 24 botões na mesma tela | A criança acha o jogo e o Jogar sem procurar entre botões iguais |
| Mural, cartão do jogo | Inventor | Igual ao Construtor (`kids/kids-space-detail.tsx:141-250`) | Igual ao Construtor | "Apresentar painéis e atalhos conforme a tarefa" | Escolher um jogo é uma tarefa; fazer uma versão dele é outra | Quem quer fazer a própria versão já conheceu o jogo antes |
| Mural, cartão do jogo | Arquiteto | Igual ao Construtor (`kids/kids-space-detail.tsx:141-250`) | Igual ao Construtor | "Organização progressiva do espaço de trabalho" | Cabem quatro cartões por fileira, com o texto legível | Compara mais projetos de uma vez |
| Mural, cartão do jogo | Visionário | Igual ao Construtor (`kids/kids-space-detail.tsx:141-250`) | Igual ao Construtor | Não exigir "desempenho sob sobrecarga constante" | O resumo primeiro, o resto ao abrir | Vê o que é o projeto antes de decidir o que fazer com ele |
| Mural, cartão do jogo | Realizador | Igual ao Construtor (`kids/kids-space-detail.tsx:141-250`) | Igual ao Construtor | "Apresente partes compreensíveis" | Uma ação clara por cartão, com a palavra ao lado do ícone | Quem está começando não precisa entender quatro botões para jogar |

## 2. O que ficou como está

| Página | Faixas | Conferido em | O que muda só no desenho ou na palavra |
|---|---|---|---|
| Comunidade, a porta | Construtor ao Realizador | `app/comunidade/page.tsx:95-262` | No Construtor e no Inventor o título é "Nossa turma", igual ao item do menu; do Arquiteto em diante, "Comunidade". A porta "Recados da equipe" vira "Recados", o nome do menu. As três abas do alto (Nossa turma, Mural, Clube) saem, porque o menu já mostra os três. O Explorador continua indo direto ao Mural |
| Nossa turma | Só Arquiteto | `app/comunidade/turma/page.tsx:56`, `kids/arquiteto/arquiteto-comunidade.tsx:7` | Nada além do visual |
| Mural: ordem, tema do mês, autores | Todas | `kids/mural-sort.ts:12-40`, `kids/kids-space-content.tsx:251`, `kids/explorador/convivio-mural.tsx:56` | "Minha turma" continua só no Arquiteto. O filtro de autores começa no Construtor |
| Mural: "Gostei" e primeiro comentário no cartão | Explorador (botão Gostei), Construtor e Inventor (número de reações, sem botão) | `kids/kids-space-detail.tsx:335`, `401-425`, `kids/explorador/convivio-mural.tsx:358` | Do Arquiteto em diante o cartão continua sem os dois. O jogo da equipe leva o selo "Equipe Sistema Zero" no lugar de quem fez |
| Projeto aberto: o que se pode dizer | Todas | `hub/application/threads/thread.service.ts:180`, `kids/explorador/convivio-mural.tsx:48-50`, `kids/kids-space-detail.tsx:739-760` | Explorador só frase pronta. Construtor em diante escreve, e a equipe olha antes. Os oito emojis viram os oito ícones mais próximos (falta desenho próprio para festa e palmas) |
| Acesso de presente | Todas | `kids/kids-space-detail.tsx:724` | O aviso fica no lugar de comentar |
| Algo me incomodou, no projeto e em cada mensagem | Todas | `kids/explorador/convivio-incomodo.tsx:32-35`, `kids/kids-space-content.tsx:339`, `kids/kids-space-detail.tsx:526-566` | Explorador com quatro motivos e voz; Construtor em diante só escrevendo. O nome do botão fica igual em todas (hoje "Avisar a equipe" do Construtor em diante) |
| Mostrar uma criação, com o pedido ao adulto | Até o Inventor, e quem não tem 13 anos | `app/mural-dos-criadores/page.tsx:62`, `kids/mural-mostrar-faixas.tsx`, `kids/explorador/mural-mostrar.tsx:101-226`, `316` | No Construtor e no Inventor a janela vira três passos numa página. Marcar os três combinados continua obrigatório |
| Os pedidos | Explorador (dois no Mural e uma página); Construtor e Inventor (todos no Mural) | `kids/explorador/mural-mostrar.tsx:486-500`, `571`, `app/mural-dos-criadores/pedidos/page.tsx:15`, `kids/mural-mostrar-faixas.tsx:329-332` | Nada além do visual |
| Fazer a minha versão, com cadeado | Explorador, Construtor e Inventor | `server/remix-tier.ts`, `lib/remix-lock.ts`, `kids/explorador/convivio-incomodo.tsx:240` | Jogo com código abre a mesma janela nas três faixas. No Construtor e no Inventor, hoje é um recado curto no canto |
| O jogo no ar e o cartão com código | Todas | `kids/explorador/mural-mostrar.tsx:812`, `packages/member-shell/src/components/lesson-ui/mural-celebration.tsx:46-75` | Nada além do visual |
| Avisos da equipe e pedir para olhar de novo | Todas | `kids/explorador/convivio-avisos.tsx:284`, `packages/member-shell/src/components/hub/moderation-notices.tsx:214` | Do Construtor em diante a janela vira página. As duas frases prontas continuam só no Explorador. Depois de pedir, o jogo passa a "A equipe está olhando" na mesma página, sem janela nova |
| O espaço de outra criança | Todas | `kids/explorador/espaco/perfil-publico.tsx:27`, `kids/public-profile-view.tsx:82` | Explorador sem posição nem conquistas. Espaço fechado continua fechado (`app/crianca/[profileId]/page.tsx:27`); só a frase da página muda, sem dizer de quem é |
| Clube: conversas, conversa aberta, nova conversa | Todas (Explorador só com a família liberando) | `kids/explorador/convivio-clube.tsx`, `kids/kids-space-content.tsx:401-560`, `kids/kids-space-sections.tsx:102-150`, `kids/explorador/convivio-mural.tsx:180` | Quem pode escrever e a leitura da equipe antes não mudam |
| Combinados do Clube | Todas | `kids/clube-combinados.tsx:15`, `kids/explorador/convivio-clube.tsx:986-990` | O último combinado cita o botão pelo nome novo. Do Construtor em diante os quatro continuam também à vista no fim da página |
| Clube fechado e desligado pela família | Todas | `kids/kids-space-view-client.tsx:513` | Nada além do visual |
| Oficinas: lista, vazia e falha | Todas; no menu só do Inventor em diante | `core/kids-platform/index.ts:85`, `app/oficinas/page.tsx:41`, `kids/explorador/espaco/oficinas.tsx`, `live/live-catalog.tsx` | "Como você quer participar" continua só no Inventor |
| Preparar, sala ao vivo e fim | Todas | `live/live-explorador.tsx`, `live/live-learner-room.tsx:618`, `889`, `1801` | A musiquinha do teste continua só no Explorador; do Construtor em diante, o lembrete do fone |

## 3. O que não desenhei porque o app não tem

- A criança tirar o próprio jogo do Mural. Hoje só a equipe tira, e o adulto retira a autorização pelo Família.
- O Mural desligado pela família. Só o Clube tem esse botão.

## Faísca: decisões da dona (24/12/2026)

- **A Faísca entra no Mural e pode reagir.** "Gostei!" e os três recadinhos com figura (Amei!, Ficou lindo!, Me diverti!) ficam na tela. Sem texto escrito.
- **O que muda no app, quando for implantar:**
  - Hoje uma regra só barra tudo o que a Faísca faria no Mural: reagir, mandar recadinho e pôr um jogo (`packages/hub/src/application/access/access-resolution.service.ts:155-168`, `band !== 'faisca'`). Liberar a reação pede separar essa regra em duas: participar e publicar.
  - O recadinho da Faísca precisa da mesma trava de frase pronta que o Explorador já tem (`packages/hub/src/application/threads/thread.service.ts:183-187`), no servidor e não só na tela.
  - Dois testes guardam a regra de hoje e mudam junto: `packages/hub/tests/integration/kids-cohorts.test.ts` e `packages/hub/tests/unit/hub-access-http.gateway.test.ts`.
  - O item Mural entra no menu da Faísca (`packages/community-kids/src/components/kids/nav.ts`, `platformNavItems`).
- **A Faísca põe o próprio jogo no Mural, com um adulto ajudando (decisão da Helena, 24/12/2026).** Cada criança só vê os jogos da própria faixa (`threadInAudience`, na mesma classe), então o Mural da Faísca se enche com os jogos da Faísca. O pedido ao adulto é o mesmo que o Explorador já tem.
