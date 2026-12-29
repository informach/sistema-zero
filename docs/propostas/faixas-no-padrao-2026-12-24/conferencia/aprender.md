# Aprender, trilha, cursos e atividades: conferência

Foram olhadas 270 telas: 33 da Faísca, 40 do Explorador, 39 do Construtor, 39 do Inventor, 39 do Arquiteto, 39 do Visionário e 41 do Realizador.

Nas linhas do app, K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)`, PLAYER é `member-shell/src/components/activity-library/activity-player.tsx`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Destaque com a etapa de agora | bolinhas | bolinhas | bolinhas | bolinhas | barra | barra | barra | K/faisca/faisca-aprender.tsx, K/explorador/explorador-aprender.tsx:50-315, K/faixa/aprender-faixa.tsx:338-671 |
| Números no alto de Aprender | não | não | sim | sim | sim, e de novo no menu | não | não | A/trilhas/page.tsx:69-97, K/app-sidebar.tsx:361 e 480 |
| "Como aprender" em Aprender | não | não | não | não | sim | sim | sim | K/faixa/aprender-faixa.tsx:755-797 |
| Pedidos em Aprender | até 3 | 2 e o total | até 3 | até 3 | até 3 | até 3 | até 3, da turma | K/explorador/explorador-pedidos.tsx:166-200, K/para-fazer/para-fazer.tsx:376-440 e 649 (Faísca) |
| "Para relembrar" | não | uma linha que abre | lista | lista | lista | lista | lista | explorador-aprender.tsx, aprender-faixa.tsx |
| Convite do desafio | sim, sem faixa nem XP | sim, diz a faixa | trilha com andamento | igual | igual | igual | não | explorador-aprender.tsx:50-109, aprender-faixa.tsx:599-657 |
| Trilha em Caminho e Lista | Caminho primeiro | Caminho primeiro | Caminho primeiro | Caminho primeiro | Lista primeiro | Lista primeiro | Lista primeiro | core/src/kids-platform/learning.ts |
| Caminho com selos e baú do ediSVG | sim | sim | sim | sim | sim | só na proposta | só na proposta | K/faisca/faisca-trilha.tsx, K/arquiteto/arquiteto-trilha.tsx, K/band-tracks/track-explorer.tsx:69-143 |
| Nome do baú | Baú | Baú | Baú | Baú | Baú | Baú | Recompensa | K/band-tracks/track-chest.tsx |
| +100 XP da trilha à vista | não | não | não | não | sim | não | não | A/trilhas/[id]/page.tsx:89-165 |
| Janela ao tocar num desafio | não | sim | não | não | não | não | não | K/band-tracks/trail-step.tsx:119-146 |
| Página do desafio | sim | sim | sim | sim | um em destaque e 4 passos | sim | não | A/trilhas/desafio/page.tsx, K/explorador/explorador-desafios.tsx, K/arquiteto/arquiteto-desafio.tsx |
| Curso: posição na trilha | não | sim | não | não | sim | não | não | A/cursos/[slug]/page.tsx:101, 113 e 246 |
| Curso: o que se ganha no fim | não | sim | sim | sim | não | não | não | K/explorador/curso-do-explorador.tsx:91, K/explorador/explorador-curso.tsx:33-43 |
| Curso: "Antes de começar" | não | não | não | sim | não | não | não | explorador-curso.tsx:143-166 |
| Curso: aulas em Caminho e Lista | não | não | não | não | sim | sim | sim | K/arquiteto/arquiteto-curso.tsx:165-171, A/cursos/[slug]/page.tsx:219-232 |
| Curso: "Você vai entregar" e Materiais | não | não | não | não | sim | só na proposta | só na proposta | arquiteto-curso.tsx:175-205 |
| Janela diz "Você terminou" | não | sim | só na proposta | só na proposta | só na proposta | só na proposta | só na proposta | K/band-tracks/trail-step.tsx:210-213 |
| Janela na etapa que não abre | só na proposta | só na proposta | só na proposta | só na proposta | só na proposta | texto no caminho | texto no caminho | K/faisca/faisca-trilha.tsx:722 e 789, K/band-tracks/track-explorer.tsx:122 |
| Recado de curso sem aulas | só na proposta | só na proposta | só na proposta | só na proposta | sim, no Caminho | sim | sim | K/course-trail.tsx:55-64, A/cursos/[slug]/page.tsx:102, 216 e 227 |
| Curso: prazo, Mural e curso que não abre | sim | sim | sim | sim | sim | sim | sim | A/cursos/[slug]/page.tsx:149-206, K/publication-status.tsx:29-62, A/cursos/[slug]/not-found.tsx |
| Para fazer: da família | sim | sim | sim | sim | sim | sim | não | para-fazer.tsx:268-370 |
| Para fazer: "Você já fez" | não | sim | não | não | não | não | não | explorador-pedidos.tsx |
| Atividade: montar, jogar e contar | sim | sim | sim | sim | sim | sim | sim | PLAYER:72-84 e 880-1045 |
| Sondagem de Matemática | não | não | não | não | não | não | sim | A/simulados/realizador/page.tsx |
| Blocos | sim | sim | sim | sim | sim | sim | sim | core/src/age-bands/index.ts:110-160 |
| Modo Ponte | não | não | não | sim | sim | sim | sim | core/src/age-bands/index.ts:138-141 e 154 |
| Código escrito (Estúdio Pro) | não | não | não | não | sim | sim | sim | core/src/age-bands/index.ts:142-146 |

"Só na proposta" quer dizer que o app não mostra hoje. O motivo está em `mudancas/t3-aprender.md`.

**Linguagem dos cursos.** Nenhuma tela desta área mostra Ponte, Python ou JavaScript. Os cursos que existem para o Arquiteto, o Visionário e o Realizador (Computação, Matemática e Educação financeira) são em blocos ou sem código. Por isso a atividade de criar aparece em blocos nas sete faixas.

## 2. Corrigido

**Do Explorador ao Realizador**

- **CursoPublicar, seis faixas:** mandava tocar em "Pôr no Mural". O botão do Estúdio é Compartilhar, e o app do Explorador já diz isso.
- **Curso, CursoComecar, CursoTerminado, CursoPublicar, CursoComp, CursoFin, CursoMat, CursoT e CursoC, Explorador ao Inventor:** XP e moedas do fim estavam errados. Agora seguem a conta do app: 10 XP por aula e, por módulo, 25 XP e 15 moedas. Exemplo: Corre, Dino! passou de 155 para 205 XP.
- **Trilha, TrilhaLista, TrilhaFim, TrilhaT e TrilhaC, seis faixas:** o baú dizia sempre "+30 XP e 15 moedas". Agora soma os cursos da unidade, como no app.
- **EtapaMontar, Explorador:** Rodar verde com a bandeira e Parar vermelho junto do jogo. Gavetas e blocos em pé, como no Estúdio novo. Saiu "Ponha aqui", que não existe.
- **EtapaMontar, Construtor ao Realizador:** Rodar azul com o triângulo na barra. As gavetas têm os nomes do Estúdio.
- **ParaFazer, Explorador:** os botões diziam Abrir e Voltar. Agora dizem Começar e Continuar, como nas outras faixas. Voltar, na plataforma, é só sair.
- **ParaFazer, Construtor ao Visionário:** o título passou de "Da sua família" para "Da família", como no app.
- **ParaFazerVazio, Explorador:** faltava o segundo botão, "Criar do meu jeito".
- **AprenderPedidos, Explorador:** eram três pedidos. O app mostra dois e o total.
- **AprenderSem, Construtor ao Realizador:** a tela não tinha saída. Entrou "Vamos criar", que o Explorador já tem. O motivo está em `mudancas`.
- **TrilhaBib, seis faixas:** faltava "Nesta trilha você vai" e, do Explorador ao Visionário, "Quer ir além?".
- **Aprender, AprenderT e AprenderC, Explorador:** o convite do desafio ganhou a frase inteira do app.
- **AprenderC, Construtor:** a plaquinha do desafio saía do cartão. O texto agora é o do app, "Desafio · faixa Inventor".
- **CursoC, Arquiteto, Visionário e Realizador:** faltava escolher entre Caminho e Lista no celular.
- **Curso e CursoMat, Arquiteto, Visionário e Realizador:** em Materiais, título de duas linhas encostava no risco.
- **EtapaBiblioteca:** no Explorador a plaquinha diz "Atividades", como no app. Do Arquiteto em diante, o anel do selo quase encostava no alto da janela.
- **Trilha, TrilhaLista, TrilhaBib, TrilhaFim, TrilhaT e TrilhaC, Explorador ao Inventor:** "Ver os desafios" ganhou o troféu que tem nas outras telas.
- **TrilhaVazia, seis faixas:** a frase é a do app.

**Faísca**

- **Trilha, TrilhaLista, TrilhaBib, TrilhaFim, TrilhaT e TrilhaC:** faltavam Apoios no alto e "Quer ir além?" no fim. O app mostra os dois.
- **TrilhaLista:** faltavam o nome da unidade e "Nesta trilha você vai".
- **TrilhaBib, TrilhaFim, TrilhaT e TrilhaC:** faltava "Nesta trilha você vai".
- **TrilhaFim:** o baú agora diz +175 XP e 105 moedas, a soma dos sete cursos.
- **CursoComp:** o curso se chama "O jardim das ideias", como na trilha. Estava "Pensamento computacional".
- **CursoComp e CursoMat:** os ícones da matéria são os das outras faixas.
- **Desafio:** os três jogos agora são cursos de verdade do Explorador.
- **CursoPublicar:** "Abrir o jogo" tem o mesmo ícone das outras faixas.
- **ParaFazer:** "Acenda o farol", que já começou, agora diz Continuar. Escola e família têm o ícone das outras faixas, e a família e "Você começou" têm também a mesma cor.

**Faísca, pranchas novas** (em `gen/p2-inicio.mjs`, já na página de Aprender do `gen/canvas.mjs`)

- **AprenderPedidos:** até três pedidos, abaixo da trilha de agora. App: A/trilhas/page.tsx:134 e K/para-fazer/para-fazer.tsx:391 e 649.
- **AprenderSem:** "Logo chegam trilhas novas" e "Vamos criar". App: K/faisca/faisca-aprender.tsx:480 e 522.
- **TrilhaVazia:** o recado e "Chamar um adulto" são de hoje. Entrou "Ver as trilhas", com o motivo em `mudancas`. App: K/faisca/faisca-trilha.tsx:308.
- **EtapaBiblioteca:** a janela da etapa, com "Abrir o mapa". App: K/band-tracks/trail-step.tsx:165-173.
- **CursoMural:** "O seu jogo já chegou!". Ver no Mural, Olhar de novo e Pedir ajuda são de hoje. "Ver minha trilha" entrou como próximo passo, igual às outras faixas. App: A/cursos/[slug]/page.tsx:162-165 e K/publication-status.tsx:29-62.
- **EtapaFechada:** nova função. "Ainda fechada", com o cadeado, "Ver outra etapa" e "Chamar um adulto". Hoje o toque não responde (faisca-trilha.tsx:722). O motivo está em `mudancas`.
- **CursoPreparando:** nova função. "As aulas estão chegando" e "Ver minha trilha". Hoje aparece só o título "As aulas" (A/cursos/[slug]/page.tsx:216). O motivo está em `mudancas`.
- **AulaEnviar** (em `gen/p7-aula.mjs`, na página da aula): a janela de hoje, com a pergunta "Como foi montar o seu jogo? (opcional)" e "Falar". App: `member-shell/src/components/studio/studio-block.tsx:1437 e 1808-1922`. A pergunta aparece nos projetos da Cena Viva; "Falar", quando a família liga a voz.

**Faísca, o que não foi desenhado**

- **EtapaFeita:** a janela é igual à de uma etapa nova. "Você terminou" só aparece no Explorador (trail-step.tsx:210-213). "Fazer de novo" só vale para atividade solta, e as trilhas da Faísca só têm cursos e bibliotecas.

**Do Explorador ao Inventor**

- **CursoPreparando:** o app também não mostra o recado a essas três faixas, e faltava dizer o motivo. Agora está em `mudancas`.

## 3. Ficou, com motivo

- **Trilha do Visionário e do Realizador em Caminho:** hoje o app mostra uma lista. É decisão da Helena: a trilha é a mesma nas sete faixas.
- **Números de Aprender no Arquiteto:** o app mostra no alto e de novo no menu. Aqui ficam só no menu, para não repetir.
- **Ouvir na Sondagem:** o app tem. No padrão ele sai da tela do Arquiteto em diante e volta por Apoios.
- **"Próxima" na SondagemPergunta:** no app a resposta avança sozinha. Aqui há um botão, como em todas as perguntas.
- **Botão "Começar" na Etapa da Faísca:** o app diz "Entrar no curso". A palavra menor serve melhor a quem ainda não lê.
- **Começar e Continuar ora amarelos, ora brancos:** é a regra de um amarelo por tela. O amarelo fica no primeiro.
- **"Voltar para a trilha" amarelo, com o ícone da trilha:** nessas telas ele é o próximo passo, não a saída.
- **Curso de jogos do Arquiteto em diante:** ainda não existe escrito. O exemplo é o de Computação.
- **Corre, Dino!, Inventor:** o curso está escrito, mas ainda não está na trilha. A nota da prancha avisa.
- **Botão pequeno em ParaFazer e AprenderPedidos, Faísca:** é parte da figura do jogo, não um botão da tela.
- **Dias e moedas no menu do Visionário e do Realizador:** a Helena decidiu que o menu das sete faixas é o do Arquiteto.

## 4. Peça comum e dúvida

**Peça comum**

Já corrigidos pela coordenação: a plaquinha roxa, o prêmio do baú, Caminho e Lista com 44 px, o canto dos botões da Faísca e o nome "O jardim das ideias".

Ainda abertos:

- **PADRAO.md, linha 317:** a correção está em `gen/textos.mjs`, mas o arquivo ainda mostra o texto antigo. Falta rodar `gen/ds.mjs`.
- **Realizador com o rosto e o nome da criança** ("Lia") no menu. A pessoa tem 18 anos ou mais.

**Dúvida para a Helena:** nenhuma em aberto nesta área.

**Para o app**, quando for implantar: o Explorador ainda diz "Pedidos para você", "Abrir", "Voltar" e "Ver todos". Aqui é "Para fazer", "Começar", "Continuar" e "Ver tudo".
