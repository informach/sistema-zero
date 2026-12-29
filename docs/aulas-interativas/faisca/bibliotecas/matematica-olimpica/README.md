# Bibliotecas de matemática · Faísca

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Básico · versão 2: 13 jogos (15/12/2026)

A biblioteca `matematica-faisca-basico` passa a ter 13 jogos, cada um com 3 rodadas, no tipo de interação `faisca_game`. Consulte no Canvas a proposta interativa de Matemática para Faísca, nível Básico. O manifesto é `importacao/matematica-faisca-basico-02.json` (`contentVersion: 2`).

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog.ts` e as orientações estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/faisca/bibliotecas/matematica-olimpica/gerar-faisca-basico.ts`.
- Conferir: o mesmo comando com `--check`. O teste `packages/core/tests/activity-games-manifest.test.ts` também confere.
- Falas fixas do Zappy para gravar: `../../matematica-olimpica/vozes/jogos-faisca-basico.elevenlabs.txt`. Ela traz a pergunta, a dica e a comemoração de cada rodada. As devolutivas com números ("Essa rodinha tem 4…") usam a voz da plataforma.

As 23 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. O arquivo `matematica-faisca-basico-01.json` fica como histórico.

O cadastro em staging lê a composição vigente e ignora o arquivo histórico. O gerador de experiências nativas mantém a oficina avulsa, sem alterar a biblioteca de jogos.

Para a família e as crianças, o foco é lógica, raciocínio e resolver problemas. O objetivo olímpico (OBMEP, Canguru, OLITEF) aparece só nas orientações da equipe (`professionalGuidance`).

Importar e publicar continua sendo a etapa editorial no Admin: importar o manifesto, conferir a prévia, usar "Testar" em cada rodada e publicar.

## Intermediário · versão 2: 13 jogos com cartão de desafio (15/12/2026)

A biblioteca `matematica-faisca-intermediario` passa a ter 13 jogos de 3 rodadas, também no tipo `faisca_game`. Consulte no Canvas a proposta interativa de Matemática para Faísca, nível Intermediário. O manifesto é `importacao/matematica-faisca-intermediario-02.json` (`contentVersion: 2`).

O nível junta duas condições ao mesmo tempo. Cada jogo do Intermediário é o jogo do Básico da mesma aula com um passo a mais. Há quatro brincadeiras novas: o espelho, a roda dos dias, as casas com pistas e as combinações.

- A primeira rodada ensina a combinação e a segunda muda uma coisa (a pegadinha).
- A terceira é o **cartão de desafio**: uma figura parada e cinco alternativas de A a E, lidas pelo Zappy, como nas provas.
- "Testar no brinquedo" abre o mesmo brinquedo e conta como apoio. A alternativa certa e o porquê de cada errada ficam só na solução, no servidor.

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog-intermediario.ts`, e as orientações da equipe estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/faisca/bibliotecas/matematica-olimpica/gerar-faisca-intermediario.ts`.
- Conferir: o mesmo comando com `--check`. O teste `packages/core/tests/activity-games-manifest.test.ts` também confere.
- Falas fixas do Zappy para gravar: `../../matematica-olimpica/vozes/jogos-faisca-intermediario.elevenlabs.txt`. Além de pergunta, dica e comemoração, ela traz a leitura das cinco alternativas de cada cartão, a fala do brinquedo e o porquê de cada alternativa errada.

As 20 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. O arquivo `matematica-faisca-intermediario-01.json` fica como histórico, e o cadastro em staging lê só o 02.

## Avançado · versão 2: 13 jogos (16/12/2026)

A biblioteca `matematica-faisca-avancado` passa a ter 13 jogos de 3 rodadas, também no tipo `faisca_game`. Consulte no Canvas a proposta interativa de Matemática para Faísca, nível Avançado. O manifesto é `importacao/matematica-faisca-avancado-02.json` (`contentVersion: 2`).

Na versão 1, quase todas as etapas pediam uma justificativa escrita. Uma criança da Faísca ainda não escreve isso, e a resposta precisava de revisão humana. Na versão 2, o nível pede justificar, criar, limitar ou refutar sem escrever nada, e o próprio jogo confere:

- **Criar:** a criança inventa um caso que obedece às regras. Vale qualquer resposta certa, e o jogo pede "outro jeito".
- **Achar todos ou o mínimo:** ela encontra todas as respostas sem repetir, ou o menor número que resolve. O botão "Achei todos" confere o que falta.
- **O Zappy errou?:** a placa do Zappy diz algo errado, e a criança mostra no brinquedo por que não é assim.
- **Mostrar sem escrever:** o que ela monta é a explicação, como os pares ligados ou o quadradinho que sobra.

A terceira rodada continua sendo o cartão de desafio, com cinco alternativas de A a E. Agora o problema tem dois passos, e em alguns cartões "não dá para saber" é uma das alternativas. "Testar no brinquedo" conta como apoio. A alternativa certa e o porquê de cada errada ficam só na solução, no servidor.

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog-avancado.ts`, e as orientações da equipe estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/faisca/bibliotecas/matematica-olimpica/gerar-faisca-avancado.ts`.
- Conferir: o mesmo comando com `--check`. O teste `packages/core/tests/activity-games-manifest.test.ts` também confere.
- Falas fixas do Zappy para gravar: `../../matematica-olimpica/vozes/jogos-faisca-avancado.elevenlabs.txt`, no mesmo formato do Intermediário: pergunta, dica, comemoração, leitura das alternativas, fala do brinquedo e o porquê de cada alternativa errada.

As 17 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. O arquivo `matematica-faisca-avancado-01.json` fica como histórico, e o cadastro em staging lê só o 02. A oficina de peças continua avulsa.

Importar e publicar continua sendo a etapa editorial no Admin: importar o manifesto, conferir a prévia, usar "Testar" em cada rodada e publicar.

## Desafio final · A feira das brincadeiras

A última etapa da trilha vem depois da biblioteca Avançada. São seis situações com desenhos e três escolhas por situação. A criança conta, compara, junta, continua um padrão, identifica o que está no meio e completa espaços vazios. Pode ouvir os enunciados, pedir pistas e tentar novamente. Um adulto pode ler e tocar na alternativa indicada pela criança. A prática é sem nota ou limite de tempo.

O [manifesto de importação](../../matematica-olimpica/desafios/importacao/matematica-faisca-desafio-final.json) vem do [gerador](../../matematica-olimpica/desafios/gerar-desafio-final.ts). No Admin, a biblioteca tem o slug `matematica-faisca-desafio-final`.
Em uma trilha já cadastrada, adicione a biblioteca do desafio após o Avançado na edição da trilha no Admin.
