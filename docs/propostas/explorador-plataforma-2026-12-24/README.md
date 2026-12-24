# Explorador (7–8 anos): plataforma e galerias, proposta (24/12/2026)

Canvas: https://claude.ai/artifact/D4LynS8T4XhUbqWrAtQAgj (288 pranchas, 17 páginas). Só proposta: nada do app mudou.

- `gen/lib.mjs`: peças comuns (menu, botões, cartões, cores) e o mapa das imagens do canvas.
- `gen/p<N>-*.mjs`: as telas, com a nota da equipe de cada uma. `gen/gal.mjs`: peças das quatro galerias.
- `gen/artes*.mjs`: as figuras SVG. `assets/`: figuras geradas e cópias de imagens que já estão no repositório.
- `node gen/monta.mjs [página ou prancha]`: gera `project/*.dc.html`, mede e fotografa em `shots/`. Precisa de `project/support.js`, o `artifact-type/dc-runtime.js` do próprio canvas (não vai para o git). Sem filtro na última vez, para as alturas ficarem completas.
- `node gen/canvas.mjs`: gera `project/canvas.json` (páginas, fileiras e post-its).

Os cursos, as aulas e as partes citadas são os da trilha publicada em `docs/aulas-interativas/explorador/criacao-de-jogos`. Nomes de crianças, números e recados são exemplo. O desenho da menina marca o lugar do personagem que a criança veste.

## Revisão de 24/12/2026: a proposta parte das telas de hoje

- **Fica como está:** o caminho da trilha, a lista, a janela do curso, o baú e o simulado de Matemática. As pranchas dessas telas usam a foto do app (`assets/real-*.webp`, só a interface, sem dados de ninguém) ou repetem o desenho dele (`gen/p2-aprender.mjs`, com os nós `assets/no-*.webp`).
- **Aula:** o arranjo de hoje com quatro detalhes (barra com um pedaço por parte, "Para seguir" sem porcentagem e com Ouvir, um só botão de ajuda, letras maiores). O resto do interior não muda por faixa.
- **Unidades:** existem no banco (`members.editorial_track_units`) e no Admin; desde 24/12 a trilha "Criação de Jogos · Explorador" da staging tem três ("Fazer andar", "Criar regras" e "Meu jogo"), cada uma com o seu baú. O desenho da página da trilha não muda.
- **Saiu por não existir no sistema:** próximo passo guardado em cada criação, "Até logo", versões do jogo, "Ver mexer", a festa de liga.
- **Retomar a aula (`gen/p14-retomar.mjs`):** a tela no lugar de "Recuperando seu progresso…" (`packages/member-shell/src/components/lesson-resume.tsx`), para as sete faixas, com espera, demora (8 s) e falha. Vale no Kids e no Família. O CSS da animação entra pelo `helmet` (`doc` em `lib.mjs`): estilo no corpo da prancha não vale no canvas.
- **Telas de carregamento (`gen/p15-esperas.mjs`, página `esperas`):** uma cena por tipo de coisa que abre, no lugar dos textos soltos ("Abrindo a atividade...", "Abrindo a vila…", "Preparando o jogo…", "Buscando suas criações…"), para as sete faixas. Do Construtor ao Inventor a cena é mais baixa; do Arquiteto em diante vira o cartão com a linha. A Faísca já tem a regra (0,4 s para aparecer, 8 s para "Está demorando um pouco."), em `EstadosDaFaixaKids`: as outras faixas entram pelo mesmo contexto.
- **Bibliotecas com retoques (`gen/p4-atividades.mjs`):** as pranchas são fotos da staging com o CSS novo aplicado só na aba. Computação troca o rosa pelas cores da plataforma (as variáveis do `:root` de `public/computacao-explorador/**/style.css`) e o jogo ocupa a tela toda; Matemática ganha o alto da Vila das Moedas e o "Começar"; a trilha de Educação financeira abre o mapa que já existe em `/bibliotecas/<id>` em vez da lista (`app/(app)/trilhas/[id]/biblioteca/[libraryId]/page.tsx` só manda Computação para o mapa); o simulado de Computação usa a tela do de Matemática.

## Segunda revisão de 24/12/2026: todas as janelas e estados

- **O que entrou (126 pranchas, `gen/p16` a `gen/p21`, peças em `gen/pecas.mjs`):** as janelas, os menus, os avisos, os vazios e as falhas de cada página, levantados no código da staging. `p16` galerias (Estúdio, Pinta, Molda, Pensa e ferramenta fechada), `p17` Início, trilha, curso e aula, `p18` Mural e Clube, `p19` Meu espaço (quarto e personagem por dentro), `p20` ranking, ajuda e oficinas, `p21` entrada e festas.
- **Família e Zappy em flat 2D:** `gen/flat.mjs` monta os desenhos com as mesmas peças dos cursos. No app, trocam as imagens paradas: `public/ilustra/{criar,criando,vitoria,zappy-final,alivio}.webp` (`kids-scene.tsx`) e `public/zappy/{happy,speaking,thinking,sleeping,celebrating,coin}.webp`. Debinha e Dedé do app já são flat. O Zappy animado (`mascot-animated.tsx`) continua igual em todos os lugares. O personagem que a criança veste não faz parte. A professora é a Helena.
- **Trilha com três unidades:** a prancha usa o alto e o fim da tela real e repete o desenho do caminho no meio, com o baú de cada unidade.
- **Fora desta proposta:** as salas do Multiplayer, o jogo do Arquipélago e o interior dos editores.
