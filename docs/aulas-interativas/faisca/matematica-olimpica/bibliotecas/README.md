# Bibliotecas de matemática · Faísca

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Básico · versão 2: 13 jogos (15/12/2026)

A biblioteca `matematica-faisca-basico` passa a ter 13 jogos, cada um com 3 rodadas, no tipo de interação `faisca_game`. A proposta está no Canvas "Matemática · Faísca · Básico — proposta interativa". O manifesto é `importacao/matematica-faisca-basico-02.json` (`contentVersion: 2`).

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog.ts` e as orientações estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/gerar-faisca-basico.ts`.
- Conferir: o mesmo comando com `--check`. O teste `packages/core/tests/activity-games-manifest.test.ts` também confere.
- Falas fixas do Zappy para gravar: `../vozes/jogos-faisca-basico.elevenlabs.txt`. Ela traz a pergunta, a dica e a comemoração de cada rodada. As devolutivas com números ("Essa rodinha tem 4…") usam a voz da plataforma.

As 23 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. O arquivo `matematica-faisca-basico-01.json` fica como histórico.

O cadastro em staging lê a composição vigente e ignora o arquivo histórico. O gerador de experiências nativas mantém a oficina avulsa, sem alterar a biblioteca de jogos.

Para a família e as crianças, o foco é lógica, raciocínio e resolver problemas. O objetivo olímpico (OBMEP, Canguru, OLITEF) aparece só nas orientações da equipe (`professionalGuidance`).

Importar e publicar continua sendo a etapa editorial no Admin: importar o manifesto, conferir a prévia, usar "Testar" em cada rodada e publicar.

## Intermediário · versão 2: 13 jogos com cartão de desafio (15/12/2026)

A biblioteca `matematica-faisca-intermediario` passa a ter 13 jogos de 3 rodadas, também no tipo `faisca_game`. A proposta está no Canvas "Matemática · Faísca · Intermediário — proposta interativa". O manifesto é `importacao/matematica-faisca-intermediario-02.json` (`contentVersion: 2`).

O nível junta duas condições ao mesmo tempo. Cada jogo do Intermediário é o jogo do Básico da mesma aula com um passo a mais. Há quatro brincadeiras novas: o espelho, a roda dos dias, as casas com pistas e as combinações.

- A primeira rodada ensina a combinação e a segunda muda uma coisa (a pegadinha).
- A terceira é o **cartão de desafio**: uma figura parada e cinco alternativas de A a E, lidas pelo Zappy, como nas provas.
- "Testar no brinquedo" abre o mesmo brinquedo e conta como apoio. A alternativa certa e o porquê de cada errada ficam só na solução, no servidor.

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog-intermediario.ts`, e as orientações da equipe estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/gerar-faisca-intermediario.ts`.
- Conferir: o mesmo comando com `--check`. O teste `packages/core/tests/activity-games-manifest.test.ts` também confere.
- Falas fixas do Zappy para gravar: `../vozes/jogos-faisca-intermediario.elevenlabs.txt`. Além de pergunta, dica e comemoração, ela traz a leitura das cinco alternativas de cada cartão, a fala do brinquedo e o porquê de cada alternativa errada.

As 20 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. O arquivo `matematica-faisca-intermediario-01.json` fica como histórico, e o cadastro em staging lê só o 02.
