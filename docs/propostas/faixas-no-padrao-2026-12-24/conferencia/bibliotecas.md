# Mapas das bibliotecas: conferência

Foram olhadas 235 telas: 25 da Faísca, com os mapas de tablet e celular, e 210 nas outras seis faixas. Os jogos por dentro estão em outra conferência.

Nas linhas do app, K é `community-kids/src/components/kids`, PUB é `community-kids/public`, FIN é `member-shell/src/components/activity-library/games/construtor-financeira`, VILA é `member-shell/src/components/activity-library/games/vila`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

"Proposta" quer dizer que o app não tem ainda naquele lugar. Cada uma está em `mudancas/t5-mapas.md` com o que o Guia diz, a razão de design e o que melhora.

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Título do mapa de Matemática | Matemática | Expedição dos Números | Mapa de atividades | igual | igual | igual | igual | K/faisca/faisca-mapa-dados.ts:264, PUB/mat-construtor/mapa.js:1541 |
| Título do mapa de Educação financeira | Educação financeira | Vila das Moedas | Mapa de atividades | igual | igual | igual | igual | VILA/board.js:201, FIN/board.js:508, FIN/arquiteto.js:781 |
| Título do mapa de Computação (Básico) | Computação | Vila dos Comandos | Mapa de atividades | igual | igual | igual | Balcão da cooperativa | PUB/computacao-explorador/jogos.js:657, PUB/computacao-construtor/jogos.js:463, PUB/computacao-realizador/jogos.js:67 |
| Paradas de Matemática (Básico, Intermediário, Avançado) | 13, 13, 13 | 32, 32, 32 | 25, 25, 25 | 25, 25, 25 | 25, 25, 25 | 25, 35, 25 | 25, 25, 25 | PUB/mat-construtor, K/faisca/faisca-mapa-dados.ts |
| Paradas de Educação financeira | 9, 9, 9 | 44 | 44 | 46 | 48 | 48 | 48 | FIN, VILA/board.js |
| Paradas de Computação | 6, 6, 6 | 6, 6, 6 | 6, 10, 10 | 4, 6, 6 | 6, 10, 10 | 8, 10, 7 | 6, 6, 6 | PUB/computacao-(faixa) |
| Trocar de nível no mapa | sim | sim em Matemática, proposta nas outras | proposta | proposta | proposta | proposta | proposta | K/faisca/faisca-mapa.tsx:694-737 |
| Duas partes em Educação financeira | não | não | Dia a dia, Investigações | igual | Fundamentos, Aplicações | igual | igual | FIN/board.js:513, FIN/arquiteto.js:785 |
| Ouvir no mapa | sim | sim | sim | sim | sim | sim | sim, em Computação é proposta | PUB/mat-construtor/mapa.js:1527, FIN/board.js:491, PUB/computacao-realizador/jogos.js:138 |
| Sons | não | só em Educação financeira | não | não | não | não | não | VILA/board.js:189-199 |
| Para o adulto no mapa | só nos planos, proposta nos outros | sim | sim em Computação, proposta nas outras | igual | igual | igual | não, é "Meu registro" | K/faisca/mapa-dos-planos.tsx:149, K/faisca/faisca-mapa-expedicao.tsx:480-560, PUB/computacao-construtor/jogos.js:440-530 |
| Habilidades da BNCC | dentro do jogo | o código em cada parada | botão para conferir | igual | igual | igual | não | PUB/computacao-explorador/jogos.js:744, PUB/computacao-construtor/jogos.js:794 |
| Lista com busca e quatro filtros | não | sim em Educação financeira, proposta em Matemática | proposta | proposta | uma parte ("Meu percurso"), proposta no resto | sim em Educação financeira, proposta em Matemática | sim, ganha tela própria | VILA/board.js:3425-3503, FIN/arquiteto-intermediario.js:401-463, FIN/visionario.js:846-935, FIN/realizador.js:242-330 |
| Caderno de palavras | não | não | Educação financeira, do Intermediário em diante | não | não | não | não | FIN/board.js:1767 |
| Diário de testes | não | não | não | sim | sim | sim | não | PUB/computacao-inventor/basico/jogos.js:405, PUB/mat-construtor/inventor/mapa.js:3491 |
| Diário na barra do mapa | não | não | não | sim em Computação, proposta nas outras | igual | igual | não | FIN/board.js:1018, FIN/arquiteto.js:1484 |
| Registros no mapa | não | não | não | não | não | "Meus registros", em Educação financeira, do Intermediário em diante | sim, em Matemática é proposta | FIN/visionario-intermediario.js:1229, FIN/realizador.js:256, PUB/computacao-realizador/jogos.js:55 |
| Apagar os registros | não | não | não | não | não | não | Educação financeira | FIN/realizador.js:827-850 |
| Meu projeto | não | não | não | não | não | Educação financeira | Educação financeira | FIN/visionario.js:1430, FIN/realizador.js:1122-1262 |
| Revisão em 20 questões | não | não | não | não | não | só no Avançado | nos três níveis | FIN/arquiteto-intermediario.js:1365-1390, FIN/realizador.js:585-610 |
| Por objetivo | não | não | não | não | não | não | Educação financeira | FIN/realizador.js:623-735 |
| Desafios finais e "Pendentes" no mapa | não | não | não | não | não | não | Matemática; "Pendentes" em Educação financeira é proposta | PUB/mat-construtor/realizador-basico/jogos.js:1908-1990 |
| Como usar | não | não | não | não | não | não | sim em Matemática, proposta nas outras | PUB/mat-construtor/realizador-basico/jogos.js:1982 |
| Última ilha | desafio da faixa | Simulado final (Matemática e Computação) ou Revisão final (Educação financeira) | igual | igual | igual | igual | igual | community-kids/src/app/(app)/trilhas/biblioteca/[libraryId]/page.tsx:48-57 |
| Diagnósticos e simulados embaixo do mapa | sim, quando a biblioteca tem | igual | igual | igual | igual | igual | igual | community-kids/src/app/(app)/bibliotecas/[libraryId]/library-activities.tsx:107-176 |

## 2. Corrigido

**As três matérias**
- Alto do mapa (todos os mapas e TodasParadas; Explorador ao Realizador): o título é o que o app mostra, e embaixo vem sempre "Matéria · Faixa · Nível". No celular a matéria fica ao lado das estrelas. O Explorador voltou a ter "Expedição dos Números" e "Vila das Moedas". Do Construtor em diante o app diz "Mapa de atividades", e nenhum nome foi inventado. Os cartões da trilha já traziam a matéria.
- Nomes de Computação do Construtor ao Visionário: aparecem em "Para o adulto", e no Inventor e no Arquiteto também no convite de quem ainda não começou ("Começar, Rali Lunar"), como no app (PUB/computacao-inventor/basico/jogos.js:433, PUB/computacao-arquiteto/basico/jogos.js:364).
- Botões das janelas: o principal vem primeiro (MapaRevisao, MapaRegistros, MapaProjeto).
- Ícone do Diário: caderno com lápis no mapa e no pé dos jogos, como no app (PUB/computacao-inventor/basico/jogos.js:405). O Caderno do Construtor é outra coisa e usa o livro aberto, também como no app (FIN/board.js:1018).
- "Diagnósticos e simulados" embaixo do mapa: faltava em Matemática Básico (MapaMat, MapaT, MapaC, MapaPendentes, MapaDesafio, MapaCompleto, MapaSemEstrelas; Explorador ao Realizador).
- Fim do mapa (MapaFim): "Voltar para a trilha" ganhou a seta nas sete faixas.
- Todas as paradas (TodasParadas, TodasPendentes): cada lugar tem na lista a mesma cor que tem no mapa.
- Para o adulto (MapaAdulto): no Explorador saiu o botão da BNCC, que o app não tem, e o código ficou na parada aberta. Do Construtor ao Visionário o botão tem o texto do app.

**Uma matéria ou uma faixa**
- Sons em Educação financeira (Explorador): só aparecia no computador. Entrou no tablet e no celular.
- Mapa de Computação no tablet (Visionário): o nome da parada 2 estava coberto pela parada 3, e o Zappy cobria as estrelas.
- Meus registros (Visionário): mostrava paradas do Básico, onde a função não existe. Agora são do Intermediário. "Apagar" ficou vermelho no Realizador.
- Meu projeto (Visionário e Realizador): o passo de agora ficou azul e o texto diz "Plano A guardado".
- Biblioteca vazia: texto do app.
- Níveis no celular (MapaNiveisC): faltava espaço entre o título e a lista.

**Faísca**
- Mapas no tablet e no celular: as estrelas da criança não apareciam, e no celular faltava "Para o adulto". Agora é igual ao computador.
- Começar um jogo (AbreMat, AbrePlano, AbreComp): "Suas moedinhas" e "Cesta" estavam em branco sobre fundo claro, quase sem leitura. O balão do Zappy apontava para o lado errado.

## 3. Ficou, com motivo

- **Computação sem busca nem lista**, em todas: são de 4 a 10 paradas, e cabem na tela.
- **Caderno em Matemática e Computação**, no Construtor: não entrou no mapa. O app não tem em Matemática, e "Meu guia" de Computação só aparece depois que a criança cria o guia (PUB/computacao-construtor/jogos.js:478).
- **"Voltar para a trilha" amarelo no fim do mapa** e "Voltar ao mapa" amarelo em Como usar: nessas telas é o único próximo passo. Nas outras é branco.
- **"Resultado" no lugar de "devolutiva"** em Diagnósticos e simulados: palavra mais simples.
- **A lista de avaliações virou um botão**: no app ela vem aberta embaixo do mapa.
- **Miniaturas pequenas** em Avaliacoes e PadraoLugares, da Faísca: são só demonstração, ninguém toca.

## 4. Peça comum e dúvida

- **Ícone de "Ver todas" e de "Voltar para a trilha"** muda entre as áreas. Proposta: seta em todo "Voltar".
- **Alto do mapa.** Na Faísca, a placa tem ícone e o Ouvir fica ao lado do nome. Nas outras seis, a placa não tem ícone e o Ouvir é o último à direita (`barraLugar`, `telas.mjs`). No app, o Ouvir é o último à direita na Faísca e no Explorador, e a placa tem ícone nas duas (K/faisca/faisca-mapa.tsx:621-692, K/faisca/faisca-mapa-expedicao.tsx:394-475). Então, o ícone está certo na Faísca e falta no Explorador, e o lugar do Ouvir está certo nas outras e errado na Faísca.
- **Espera** (`espera`, `telas.mjs`): usa o fundo #deeaff, que não está na paleta.
- **Cantos dos botões da Faísca** (20 e 26 px): fora da régua nova. Está na peça comum dela.
