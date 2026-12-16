# Bibliotecas de matemática · Explorador

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Básico · versão 2: 18 jogos (16/12/2026)

A biblioteca `matematica-explorador-basico` passa a ter 18 jogos de 3 rodadas, um por aula do curso “Detetives dos números e das formas”, no tipo de interação `faisca_game` (o mesmo motor da Faísca, com 18 brincadeiras próprias). A proposta está no Canvas do Explorador Básico. O manifesto é `importacao/matematica-explorador-basico-04.json` (`contentVersion: 2`).

Cada jogo sobe do objeto ao desenho e ao número:

- A rodada 1 é o objeto: a criança mexe no material (figurinhas, vagões, fitas, a balança…).
- A rodada 2 é o desenho: o mesmo problema em marcas, barras, tabela ou reta.
- A rodada 3 é o **cartão de desafio**: uma figura e cinco alternativas de A a E, lidas pelo Zappy, como nas provas. “Testar no brinquedo” abre o mesmo brinquedo e conta como apoio. A alternativa certa e o porquê de cada errada ficam só na solução, no servidor.

Os números aparecem em algarismos, escolhidos entre cartas ou montados no material, sem teclado. O jogo confere sozinho, e o erro mostra o porquê no próprio material. No Kids, a biblioteca vira o mapa da expedição: 5 acampamentos coloridos, 18 paradas e o Dedé na parada de agora.

O arquivo é gerado, não deve ser editado à mão. A fonte é o catálogo `packages/core/src/activity-games/catalog-explorador.ts`, que junta os cinco acampamentos (`catalog-explorador-m1.ts` a `-m5.ts`). As orientações da equipe estão em `activity-games/manifests.ts`.

- Gerar: `bun docs/aulas-interativas/explorador/matematica-olimpica/bibliotecas/gerar-explorador-basico.ts`. O gerador também grava as identidades da biblioteca em `composicao.json`.
- Conferir: o mesmo comando com `--check`.
- Falas fixas do Zappy para gravar: `../vozes/jogos-explorador-basico.elevenlabs.txt`, no mesmo formato do Intermediário e do Avançado da Faísca. Ela traz a fala da rodada, a dica e a comemoração. No cartão, traz também a leitura das cinco alternativas, a fala do brinquedo e o porquê de cada alternativa errada.

As 82 atividades da versão 1 saem da composição. Elas não são apagadas, e tentativas e direitos continuam. Os arquivos `matematica-explorador-basico-01.json` a `-03.json` ficam como histórico, e o cadastro em staging lê só o 04. A oficina de peças continua avulsa.

Toda biblioteca com `versaoDoConteudo` 2 ou mais fica protegida nos scripts de produção. O cadastro e as experiências nativas não mexem nela. `gerar_conteudo.py` e `finalizar.py` também pulam essas bibliotecas.

Para a família e as crianças, o foco é lógica, raciocínio e resolver problemas. O objetivo olímpico aparece só nas orientações da equipe (`professionalGuidance`).

Importar e publicar continua sendo a etapa editorial no Admin: importar o manifesto, conferir a prévia, usar "Testar" em cada rodada e publicar.
