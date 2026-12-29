# Bibliotecas de matemática · Construtor

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Os jogos do conteúdo do ano · 26 a 39 (27/12/2026)

Cada nível tem 39 jogos em oito lugares do mapa. Os 25 primeiros são os do quadro, descritos nas seções abaixo. Os 14 novos, de 26 a 39, cobrem o que faltava da BNCC do 4º e do 5º ano e das provas, um para cada assunto das aulas 8, 9, 17, 18, 19, 20, 21, 22, 24, 26, 30, 32, 34 e 44. Cada um tem três rodadas e rende três estrelas.

- **De onde vêm:** os textos e as rodadas moram em `packages/core/src/activity-games/catalog-construtor-ano-{basico,intermediario,avancado}.ts`. As telas são as mesmas do Faça você das aulas (`aula_con_ano`, `aula_con_divisao` e `aula_con_escala`), com casos diferentes dos das aulas.
- **Gerador:** `bun docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/gerar-jogos-do-ano.ts` escreve `importacao/matematica-construtor-{basico-05,intermediario-06,avancado-04}.json`, a `composicao.json`, a descrição das partes antigas e as identidades que o Kids usa para reconhecer cada jogo. Com `--check`, só confere. Mudou uma rodada no core, rode o gerador e publique no Admin.
- **O mapa funciona antes e depois de publicar:** com a biblioteca ainda sem os jogos novos, o Kids mostra só os 25 do quadro.
- **Provas:** `packages/core/tests/construtor-jogos-do-ano.test.ts` (conteúdo e gabarito), `packages/community-kids/tests/construtor-jogos-do-ano.test.ts` (o mapa) e `construtor-demonstracoes.test.ts` (o "Veja como joga" de cada rodada). No navegador, `tests/visual/varrer-aberturas.mjs --so=construtor` e `varrer-atividades.mjs`.

## Mapa do Básico · edição 2

Os 25 jogos do quadro ficam nos cinco primeiros lugares. Cada jogo tem duas rodadas de exploração e um cartão de desafio. O mapa soma uma estrela por rodada em que pelo menos um caso foi resolvido. Os demais casos ficam disponíveis em **Mais um caso** e **Para o adulto**.

O arquivo [mapa-basico.json](mapa-basico.json) associa cada caso à chave da atividade e à etapa na variante de casa. A etapa começa em 1 e o índice interno do caso começa em 0. Os quatro arquivos de importação mantêm as 120 identidades e as 137 etapas. A edição altera a descrição da biblioteca e as instruções das atividades próprias. As atividades compartilhadas do acervo mantêm suas versões.

A apresentação entra quando o catálogo completo corresponde aos títulos da coleção. O Kids usa a licença, a revisão e as tentativas da plataforma. As montagens em andamento ficam no navegador por perfil e biblioteca. Nos 13 laboratórios, a estrela indica a resolução do caso inicial. **Continuar no laboratório** abre a tentativa com a resposta salva para a reflexão e o caso de transferência. A conclusão da atividade segue a política da revisão publicada.

O recibo em cadastro-staging.json documenta a publicação anterior. Um deploy do Kids já aplica o mapa sobre essa publicação. A importação de novos textos editoriais no Admin tem prévia e publicação próprias.

Para conferir a correspondência, execute `bun test tests/construtor-matematica.test.ts` em `packages/community-kids`.

## Mapa do Intermediário · edição 2

O [mapa do Intermediário](mapa-intermediario.json) distribui as 397 etapas das 162 atividades nos cinco primeiros lugares, com 25 jogos de três rodadas. A criança ganha uma estrela ao resolver um caso da rodada e pode abrir a lista de casos para continuar praticando. O mapa tem 75 estrelas.

O campo `caso` começa em zero. O campo `etapa` começa em um e aponta para a primeira variante da atividade indicada por `chave`. A tela usa os identificadores estáveis de atividade do recibo de publicação para distinguir inclusive os quatro laboratórios intitulados “Posições, regras e termos”. A revisão e a licença vêm do catálogo da criança.

Os cinco manifestos de importação mantêm os vínculos e as revisões compartilhadas. O mapa funciona sobre o catálogo publicado. Os textos editoriais da edição 2 seguem o fluxo de prévia e publicação do Admin. O recibo histórico permanece inalterado.

A plataforma confere todas as respostas e montagens. As perguntas de “por quê” têm alternativas, e cada engano recebe o seu recado. Nos laboratórios, a estrela representa a investigação do mapa. **Continuar no laboratório** abre a tentativa para reflexão e transferência. A estrela não conclui essas etapas pelo estudante.

Para validar os dois mapas, execute `bun test tests/construtor-matematica.test.ts tests/construtor-intermediario.test.ts` em `packages/community-kids`.

## Mapa do Avançado · edição 2

O [mapa do Avançado](mapa-avancado.json) distribui as 143 etapas de 77 atividades nos cinco primeiros lugares. Cada jogo tem três rodadas. Resolver um caso da rodada rende uma estrela. Os outros casos permanecem disponíveis para praticar. O total é de 75 estrelas.

Cada entrada associa a chave de uma atividade dos três manifestos de importação à etapa da primeira variante, contada a partir de 1. O campo `caso` começa em zero. O Kids reconhece o catálogo completo pelos identificadores de atividade do recibo de publicação e pelos títulos. A revisão e a licença vêm da sessão da criança.

As atividades de investigação têm três etapas. O botão **Continuar** leva à etapa seguinte. O navegador guarda as montagens por criança e biblioteca. Em “Meu mapa de viagem” (jogo 13) e em “Uma semana em dados” (jogo 20), a criança monta o mapa ou o gráfico na tela e a plataforma confere. As 64 perguntas que pediam uma explicação oral agora têm resposta que a tela confere. Nenhuma estrela vem de autoavaliação.

Os três laboratórios preservam a região da malha, o percurso ou a conclusão sobre os dados. **Continuar no laboratório** leva à reflexão e à transferência. A estrela do mapa registra a investigação e mantém essas etapas abertas.

Os vínculos compartilhados e o recibo de staging permanecem inalterados. O mapa atende o catálogo já publicado. Os textos editoriais da edição 2 seguem o fluxo de prévia e publicação do Admin.

Para conferir a cobertura, execute `bun test tests/construtor-avancado.test.ts` em `packages/community-kids`.

A tela lê as perguntas do `mapa.js` de cada nível, e o servidor corrige pelo manifesto. Ao mudar um caso, mude os dois: `bun test tests/construtor-matematica-casos.test.ts` compara as perguntas, as alternativas e as respostas dos três níveis.
