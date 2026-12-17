# Educação financeira • Explorador: Descobrindo o dinheiro

Curso em vídeo com apostila ilustrada opcional. Os roteiros são arquivos da equipe; não são aulas obrigatórias em texto.

- [Abrir o percurso](index.html).
- [Apostila PDF](apostila.pdf).
- [Apostila Word editável](apostila.docx).
- [Orientações de produção](roteiros/README-producao.md).
- [Pesquisa e projeto comum](../../educacao-financeira/index.html).

13 aulas e 26 partes, com fala integral para gravação.

Apresentação dos vídeos: Helena ou Júlio, a definir; gravação pendente. Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração](../../educacao-financeira/revisao/REVISAO-COMPLETA.md).

## Vila das Moedas · Biblioteca básica

O [manifesto de jogos da edição 3](nativo/educacao-financeira-explorador-basico-jogos-03.biblioteca.json) reúne as 44 atividades em seis bairros. Cada missão tem três rodadas, com uma demonstração manipulável, pista e conferência ao terminar. A criança pode experimentar, comparar duas situações e prever o que vai acontecer. O palpite não afeta a estrela. As figuras, as falas e os exemplos financeiros apoiam o trabalho com crianças de 7 a 8 anos.

No Kids, o mapa abre quando o acervo publicado contém as 44 missões da edição. A seta de saída guarda a rodada e pausa a tentativa. Uma atividade aberta antes da troca continua na revisão em que começou. Avaliações seguem disponíveis abaixo do mapa.

Para reproduzir a edição na raiz do repositório, execute `bun docs/aulas-interativas/explorador/educacao-financeira/bibliotecas/gerar-vila.ts`. O gerador confere a ordem, os títulos e as chaves das duas partes da edição 2, que ficam como histórico. Os dados de cena ficam em `packages/core/src/activity-games/vila-cenas.json` e a conferência usa as soluções privadas de `vila-solucoes.json`. O mesmo comando com `--check` compara o manifesto e a [lista de falas](vozes/vila-explorador-basico.elevenlabs.txt) sem gravar.

## Vila das Moedas · Biblioteca intermediária

O [manifesto intermediário da edição 3](nativo/educacao-financeira-explorador-intermediario-jogos-03.biblioteca.json) substitui as duas partes anteriores. Preserva as 44 chaves de origem, a ordem e os objetivos de aprendizagem. O mapa e o progresso são próprios deste nível. Cada missão tem três rodadas. Na terceira, a criança escolhe uma resposta e explica a decisão. Se acertar a resposta e errar a justificativa, pode rever apenas a explicação. Na feira, duas cestas atendem à missão. Na divisão entre o almoço e a meta, três planos são válidos.

O gerador acima produz e confere as duas bibliotecas e as respectivas listas de falas, incluindo a [lista intermediária](vozes/vila-explorador-intermediario.elevenlabs.txt). As cenas e as demonstrações usam os arquivos `vila-intermediario.json` e `vila-intermediario-falas.json`. O avaliador confere as escolhas com `vila-intermediario-solucoes.json`. Para validar as duas edições, execute `bun test packages/core/tests/activity-games-vila.test.ts`.
