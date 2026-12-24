# Educação financeira • Explorador: Descobrindo o dinheiro

Curso com dois ou três vídeos previstos por aula, uma prática interativa obrigatória e apostila ilustrada opcional. Os roteiros são arquivos da equipe; não são aulas obrigatórias em texto.

- [Abrir o percurso](index.html).
- [Apostila PDF](apostila.pdf).
- [Apostila Word editável](apostila.docx).
- [Orientações de produção](roteiros/README-producao.md).
- [Pesquisa e projeto comum](../../../aulas-interativas-tecnico/educacao-financeira/index.html).

19 aulas, 42 partes com fala integral para gravação e 47 momentos de prática. [Autoria das práticas](roteiros/faca-voce.json) e [orientações para observação](roteiros/README-producao.md).

Apresentação dos vídeos: Helena, em flat 2D, com o Zappy em treze clipes, a abertura do curso incluída, e uma frase curta do Dedé ou da Debinha, com a própria voz, em quatorze; storyboards em [producao-flat2d](producao-flat2d/README.md); gravação pendente. Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração](../../../aulas-interativas-tecnico/educacao-financeira/revisao/REVISAO-COMPLETA.md).

O curso cobre os três macrotemas da OLITEF para os Anos Iniciais e as habilidades de dinheiro da BNCC do 2º e do 3º ano. Os nomes da prova entram um por vez, depois da história, com desenho e comparação (decisão de 24/12/2026). O mapa de aulas, habilidades e termos está no [review](producao-flat2d/REVIEW.md#revisão-do-conteúdo-da-prova-24122026).

## Vila das Moedas · Biblioteca básica

O [manifesto de jogos da edição 3](../bibliotecas/educacao-financeira/importacao/educacao-financeira-explorador-basico-jogos-03.biblioteca.json) reúne as 44 atividades em seis bairros. Cada missão tem três rodadas, com uma demonstração manipulável, pista e conferência ao terminar. A criança pode experimentar, comparar duas situações e prever o que vai acontecer. O palpite não afeta a estrela. As figuras, as falas e os exemplos financeiros apoiam o trabalho com crianças de 7 a 8 anos.

No Kids, o mapa abre quando o acervo publicado contém as 44 missões da edição. A seta de saída guarda a rodada e pausa a tentativa. Uma atividade aberta antes da troca continua na revisão em que começou. Avaliações seguem disponíveis abaixo do mapa.

Para reproduzir a edição na raiz do repositório, execute `bun docs/aulas-interativas/explorador/bibliotecas/educacao-financeira/gerar-vila.ts`. O gerador confere a ordem, os títulos e as chaves das duas partes da edição 2, que ficam como histórico. Os dados de cena ficam em `packages/core/src/activity-games/vila-cenas.json` e a conferência usa as soluções privadas de `vila-solucoes.json`. O mesmo comando com `--check` compara o manifesto e a [lista de falas](vozes/vila-explorador-basico.elevenlabs.txt) sem gravar.

## Vila das Moedas · Biblioteca intermediária

O [manifesto intermediário da edição 3](../bibliotecas/educacao-financeira/importacao/educacao-financeira-explorador-intermediario-jogos-03.biblioteca.json) substitui as duas partes anteriores. Preserva as 44 chaves de origem, a ordem e os objetivos de aprendizagem. O mapa e o progresso são próprios deste nível. Cada missão tem três rodadas. Na terceira, a criança escolhe uma resposta e explica a decisão. Se acertar a resposta e errar a justificativa, pode rever apenas a explicação. Na feira, duas cestas atendem à missão. Na divisão entre o almoço e a meta, três planos são válidos.

O gerador acima produz e confere as bibliotecas e as respectivas listas de falas, incluindo a [lista intermediária](vozes/vila-explorador-intermediario.elevenlabs.txt). As cenas e as demonstrações usam os arquivos `vila-intermediario.json` e `vila-intermediario-falas.json`. O avaliador confere as escolhas com `vila-intermediario-solucoes.json`. Para validar as edições, execute `bun test packages/core/tests/activity-games-vila.test.ts`.

## Vila das Moedas · Biblioteca avançada

O [manifesto avançado da edição 3](../bibliotecas/educacao-financeira/importacao/educacao-financeira-explorador-avancado-jogos-03.biblioteca.json) reúne as 44 chaves e os objetivos das duas partes anteriores. O percurso tem seis bairros e 132 rodadas. O gerador e o teste acima agora cobrem os três níveis.

Em **Explorar** e **Comparar**, a criança manipula objetos, associa placas e compara duas situações. Em **E se mudar?**, ela pode testar outros valores em 18 missões, alterar o dia em duas, redistribuir moedas em uma e comparar pistas em 23. Ao voltar do teste, recupera a escolha anterior. Em “Dois destinos e uma sobra”, pode adotar o novo plano. A estrela da terceira rodada exige uma decisão e uma justificativa. Uma explicação incorreta permite rever só a justificativa.

O Kids usa as cenas de `vila-avancado.json`, as demonstrações de `vila-avancado-falas.json` e a voz da plataforma. O [roteiro de falas](vozes/vila-explorador-avancado.elevenlabs.txt) apoia a produção de áudio. O gabarito fica em `vila-avancado-solucoes.json` para autoria e correção. O progresso é vinculado às tentativas da plataforma. O HTML independente não transfere estrelas.
