# Construção e cadastro do preparatório

As fontes de autoria ficam nas pastas de cada faixa, em `roteiros/curso.json`, `bibliotecas/*.json` e `avaliacao/*.json`. Os caminhos são resolvidos a partir do repositório. Downloads não é dependência de construção. O PDF e o guia originalmente fornecidos permanecem identificados no inventário da pesquisa.

## Materiais

A [orientação de linguagem](../orientacoes/09-Linguagem-e-conversa.md) vale para toda a entrega. A revisão deve manter o tom de conversa, adaptar a linguagem a cada perfil e retirar travessões. `fontes-editoriais/revisar_linguagem.py` aplica as decisões editoriais registradas; sem `--apply`, confere os arquivos finais, incluindo o texto dos PDF e Word. O workflow faz essa conferência depois da renderização. A ausência dessa pontuação não substitui a leitura editorial.

O workflow `.github/workflows/olitef-review.yml` instala as fontes, Chromium e LibreOffice em runner remoto, constrói HTML/PDF/Word, renderiza os documentos e verifica os rodapés. Seus artefatos contêm os derivados e a evidência. A raiz de construção pode ser definida por `SZ_FINANCE_BUILD_DIR`; a raiz do checkout por `SZ_FINANCE_REPO`; o Chromium por `SZ_CHROMIUM`.

Sequência do gerador `fontes-editoriais/construir.py`: `preparar`, `derivados`, renderização com `renderizar_visual.py`, `documentos`, conversão dos Word com LibreOffice, conferências e `distribuir`. Os scripts de conferência não devem ser omitidos quando houver nova geração.

Na Faísca, `fontes-editoriais/faisca_derivados.py` refaz localmente, sem Chromium nem LibreOffice, os derivados leves de `roteiros/curso.json` (roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila), com as mesmas funções do gerador; `--check` só confere. Com `--faixa explorador` (ou `construtor`, `inventor` ou `arquiteto`), o mesmo comando refaz só a faixa pedida e troca apenas a entrada dela em `cursos-compilados.json` e `catalogo-nativo.json`. Depois dele, `faisca_pratica.py --explorador` (ou `--construtor`, `--inventor` ou `--arquiteto`) refaz a prática e o lote de voz do Zappy. O campo opcional `voiceTags` de cada parte dá uma direção de voz por parágrafo da fala e hoje existe da Faísca ao Arquiteto. No Inventor e no Arquiteto, que não têm legendas em `cenas_didaticas.captions()`, o conteúdo da apostila usa o mesmo cálculo de `visual_por_faixa.generate()`: o resumo da fala, o exemplo resolvido (`resolvedExample`) e a ideia para guardar (`takeaway`) de cada parte. A produção em flat 2D fica em `faisca/educacao-financeira/producao-flat2d/`, `explorador/educacao-financeira/producao-flat2d/`, `construtor/educacao-financeira/producao-flat2d/`, `inventor/educacao-financeira/producao-flat2d/` e `arquiteto/educacao-financeira/producao-flat2d/`.

Os manifestos nativos são produzidos por `preparar-laboratorios.ts` e `fontes-editoriais/nativo.py`; `verificar-nativo.ts` usa os schemas, a projeção do aluno e o avaliador reais. Ilustrações importadas são primitivas gráficas limitadas; não executam SVG ou HTML arbitrário. As soluções continuam privadas.

## Simulados e desafio final

A edição atual usa os três macrotemas da OLITEF e gera seis provas com 110 questões, além das seis situações mediadas da Faísca. O player e a correção em papel usam pesos de 3, 4 e 5 pontos por questão. O player também mostra os acertos. Os roteiros de voz trazem apenas os enunciados e as alternativas.

Os simulados usam a edição editorial 3 e os manifestos de versão 4. O desafio mediado da Faísca mantém a edição 2 e o manifesto de versão 3. O gerador recusa enunciados idênticos ou conjuntos de alternativas iguais mesmo quando a ordem muda. As provas retomam habilidades de cálculo com novos valores. Confira também a progressão de dificuldade e o sentido de cada situação antes de publicar.

Execute na raiz com as dependências do repositório e do workflow de materiais instaladas.

```sh
python3 docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/gerar_simulados.py --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
```

Sem `--check`, o gerador atualiza os arquivos de avaliação, os roteiros de voz e os sete manifestos finais. A validação confere a faixa, seu nome de exibição no título da biblioteca e a posição no catálogo, compara os gabaritos com as duas variantes nativas e testa a projeção do aluno sem soluções. O relatório inclui as contagens e os hashes das fontes e dos manifestos. Para homologação, use os sete manifestos na prévia do Admin e confirme que as tentativas anteriores continuam ligadas às suas revisões.

## Staging

`cadastrar-staging.ts` usa o operador real verificado no arquivo privado `.cache/olitef/operador.json`, revalida sua autoridade e só aceita o ambiente staging. As ações `probe`, `area`, `courses` e `libraries` utilizam APIs oficiais. Recibos por curso/lote permitem retomada; conflito editorial exige exame, sem substituição silenciosa. Não há ação de publicação nesse operador.

Se o SSH estiver indisponível, `cadastro-autenticado.py libraries|previews|tracks|materials|audit` retoma pelos BFFs do Admin, na sessão real aberta pela equipe em Chrome com CDP local (`SZ_ADMIN_CDP`). A identidade deve coincidir com o operador verificado; os BFFs continuam validando assinatura, papel e autoridade. Nenhuma credencial vai ao repositório. O script respeita `Retry-After` nas respostas 429. `cadastrar-staging.ts upload-media` prepara os recibos privados de mídia para a ação `materials`, usando o mesmo adaptador que confere os bytes do R2.

Para uma correção de autoria já importada, `refresh-libraries` exige a lista explícita de caminhos em `.cache/olitef/changed-manifests.txt`, limitada aos arquivos do catálogo. Cada arquivo passa por nova prévia e comparação; conflitos continuam bloqueados. `refresh-previews` renova as prévias dos rascunhos atualizados e conserva os demais recibos. `catalogue-audit` relê quantidades, estados das bibliotecas e vínculos das trilhas.

Cursos importados conservam vídeos planejados. Apostilas não se tornam aulas em texto. Em produção, a publicação exige revisão independente. No ambiente identificado de staging, o serviço permite a aprovação do próprio autor para homologação, com a identidade real registrada. Uma trilha em rascunho pode planejar bibliotecas; a publicação revalida a disponibilidade, a faixa e o suporte do aplicativo. Contas adultas ainda não executam as bibliotecas infantis: o planejamento dos percursos de responsáveis e educadores não altera essa restrição.

### Conferir a substituição do Básico da Faísca

Após publicar os nove jogos e retirar as revisões anteriores, refaça a leitura com `cadastro-autenticado.py catalogue-audit` antes de rodar `conferir-publicacao-staging.py`. O Admin pode mostrar 9 de 25 quando preserva os 16 cadastros anteriores, ou 9 de 9 em uma biblioteca nova. As duas conferências de publicação verificam se os nove IDs do recibo do manifesto 03 estão vigentes. Uma atividade antiga ainda publicada impede a aprovação dessa conferência.

A auditoria também compara os títulos das revisões vigentes do Básico, do Intermediário e do Avançado com os manifestos de jogos. O resumo individual mostra o título do rascunho, que pode mudar antes da publicação. Para testar a conferência nesta pasta, rode `python3 -m unittest test_contagem_publicacao`.

### Básico do Explorador

A [Vila das Moedas](../../../aulas-interativas/explorador/educacao-financeira/README.md) usa um manifesto por nível no catálogo. O básico usa `educacao-financeira-explorador-basico-jogos-03.biblioteca.json` e o intermediário usa `educacao-financeira-explorador-intermediario-jogos-03.biblioteca.json`. Para atualizar somente um nível, selecione o caminho correspondente do catálogo em `changed-manifests.txt`. Confira a prévia das 44 atualizações e as 132 rodadas antes de publicar. Na auditoria, compare os 44 títulos vigentes com os do manifesto. A contagem sozinha é igual à da edição anterior. No Kids, confira a entrada pelo mapa e a retomada de uma rodada pausada. No intermediário, confira também se a terceira rodada permite rever a justificativa sem perder a escolha correta.

## Limites de evidência

As contagens de passos não equivalem a questões independentes. Conferência de cálculo e renderização não comprova aprendizagem, nem promete acerto integral em prova futura. O registro remoto e o teste de interface são evidências distintas da validade dos arquivos. Os Anos Iniciais mantêm explicitada a diferença entre a estrutura oficial confirmada e o detalhamento adaptado.

No Explorador avançado, o arquivo vigente é [educacao-financeira-explorador-avancado-jogos-03.biblioteca.json](../../../aulas-interativas/explorador/bibliotecas/educacao-financeira/importacao/educacao-financeira-explorador-avancado-jogos-03.biblioteca.json). Selecione somente esse caminho para atualizar o nível. As partes 01 e 02 permanecem como fontes históricas do gerador. Confira as 44 chaves antes de importar, resolva divergências editoriais e verifique as revisões ativas após a publicação. No Kids, confira a soma das notas, o retorno de “Mudar valor”, os três planos válidos e a comparação de pistas sobre o pedido de código.

### Básico do Construtor

A [biblioteca](../../../aulas-interativas/construtor/educacao-financeira/README.md#biblioteca-básica-do-construtor) usa o mesmo slug e 44 chaves, com 132 rodadas de domínio. Rode na raiz do repositório

```sh
bun docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/gerar-jogos.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
bun test packages/core/tests/activity-games-construtor-financas.test.ts
```

Depois do deploy de Members, Admin e Kids, selecione somente `docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/importacao/educacao-financeira-construtor-basico-jogos-03.biblioteca.json` em `.cache/olitef/changed-manifests.txt`. No fluxo autenticado de staging, confira a prévia de atualização antes da publicação. Verifique as 44 revisões vigentes por título e chave, pois a contagem de atividades da edição anterior é a mesma. No Kids, teste a retomada do primeiro pagamento de R$ 9, a recusa de uma combinação repetida e a correção da explicação sem apagar os dois pagamentos. Confira também a aba Investigações e o acesso às avaliações.

### Intermediário do Construtor

Execute as mesmas três verificações da seção anterior. O gerador confere os três níveis. O Intermediário usa a mecânica `fin_construtor` com `tier` igual a `intermediario`. A ausência de `tier` mantém as revisões do Básico compatíveis.

Depois de verificar os serviços de staging, use o operador autenticado e selecione apenas `docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/importacao/educacao-financeira-construtor-intermediario-jogos-03.biblioteca.json` na lista de atualização. Confira a prévia, o mesmo slug e as 44 chaves antes de aplicar. Resolva conflitos editoriais antes de publicar. Verifique títulos, chaves e revisões vigentes após a troca. Preserve as tentativas anteriores no histórico.

No Kids, confira as duas abas do mapa, a devolução da bola, a retomada da tentativa, o caderno e o exemplo narrado. Na segunda estrela da atividade 14, valide as duas distribuições de renda. Na 36, teste cada uma das três salas vazias. Confira também a pista após uma justificativa incorreta e o reinício após a conclusão.

### Avançado do Construtor

Rode as três verificações indicadas em Básico do Construtor. O Avançado usa `fin_construtor` com `tier` igual a `avancado`. A segunda rodada do jogo 36 exige deixar uma sala ocupada. No jogo 39, a mesma rodada aceita três distribuições com uma moeda livre.

Após o deploy de Members, Admin e Kids, selecione somente `docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/importacao/educacao-financeira-construtor-avancado-jogos-03.biblioteca.json` na lista de atualização. Com o operador autenticado, confira a prévia, as 44 origens e o slug preexistente. Resolva conflitos antes da publicação. Confira no Kids as duas abas, o total de 132 estrelas e a retomada. Verifique as 44 revisões vigentes e preserve o histórico das tentativas antigas.

### Básico do Inventor

O gerador confere as 46 chaves das partes 01 e 02 e mantém o slug. As fontes da versão anterior continuam no repositório para reprodução e histórico. O catálogo usa somente o manifesto de jogos da versão 3.

```sh
bun docs/aulas-interativas/inventor/bibliotecas/educacao-financeira/gerar-jogos.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
bun test packages/core/tests/activity-games-inventor-financas.test.ts packages/community-kids/tests/inventor-financeira.test.ts
```

Depois do deploy de Members, Admin e Kids, selecione apenas `docs/aulas-interativas/inventor/bibliotecas/educacao-financeira/importacao/educacao-financeira-inventor-basico-jogos-03.biblioteca.json` no fluxo autenticado de staging. Confira as 46 origens na prévia antes de atualizar e audite as revisões vigentes depois da publicação. No Kids, confira o mapa em duas abas, as 138 estrelas e a retomada após pausa. Teste a troca de motor no jogo 1 e compare as quedas de 9% e 10% no jogo 43. Os registros numéricos do caderno seguem a tentativa. A anotação livre é local à sessão da aba.

### Intermediário do Inventor

O mesmo gerador do Básico também verifica o Intermediário. Execute os comandos acima e os testes de `activity-games-inventor-intermediario.test.ts`. As partes 01 e 02 continuam como fontes históricas. O catálogo seleciona apenas `docs/aulas-interativas/inventor/bibliotecas/educacao-financeira/importacao/educacao-financeira-inventor-intermediario-jogos-03.biblioteca.json` para essa biblioteca.

Em staging, confira o mesmo slug, as 46 chaves e as 138 rodadas na prévia do Admin antes da atualização autenticada. Depois da publicação, audite as 46 revisões vigentes. Teste as duas ofertas na feira, a decisão de segurança na segunda estrela da atividade 25 e a tabela mensal nas atividades 42 e 43. O palpite opcional nunca vale pontos. Somente as escolhas estruturadas vão para a tentativa. A anotação livre permanece na aba.

### Avançado do Inventor

O gerador do Inventor também reconstrói o Avançado. As partes 01 e 02 preservam as fontes das 46 atividades. O catálogo utiliza somente o manifesto de jogos 03. Confira as três estrelas por atividade, o caderno e o avaliador com os comandos de geração e verificação acima e com `bun test packages/core/tests/activity-games-inventor-avancado.test.ts packages/community-kids/tests/inventor-financeira.test.ts`.

Após o deploy em staging, selecione apenas `docs/aulas-interativas/inventor/bibliotecas/educacao-financeira/importacao/educacao-financeira-inventor-avancado-jogos-03.biblioteca.json` para a prévia autenticada. Antes da publicação, compare o slug e as 46 chaves com a versão anterior. Depois, audite as revisões vigentes. No Kids, teste a cotação e o contrato na segunda estrela da atividade 30. Na 41, com R$ 570 antes do lazer, R$ 150 para lazer e R$ 160 para a meta, confira a sobra de R$ 260 na tela e na tabela. Compare com um depósito de R$ 420. Verifique a retomada, a narração e o acesso às avaliações.

### Básico do Arquiteto

As partes 01 e 02 da versão 2 preservam as fontes. O catálogo aponta apenas para o manifesto de jogos 03. Na raiz, execute `bun docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/gerar-jogos.ts --check` para conferir o manifesto e o roteiro de voz. Sem `--check`, o gerador reconstrói os dois arquivos e verifica a ordem, as 48 chaves e os títulos de origem. Rode `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts` e `bun test packages/core/tests/activity-games-arquiteto.test.ts`.

Após o deploy de Members, Admin e Kids em staging, use a prévia autenticada apenas de `docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/importacao/educacao-financeira-arquiteto-basico-jogos-03.biblioteca.json`. Confira o slug, as 48 atividades e possíveis conflitos antes de atualizar as revisões. Audite as 48 publicações vigentes. No Kids, confira as duas páginas, a retomada da segunda estrela, as duas formas de gastar R$ 90 na feira e o Pix com devolução parcial. Na atividade 44, compare o gráfico e a tabela no mês 6, com diferença de R$ 1,52. Na 48, abra as quatro fichas e retome o caderno. As anotações livres ficam na aba por tentativa.

### Intermediário do Arquiteto

O mesmo gerador e o verificador acima cobrem o Intermediário. As partes 01 e 02 continuam como fontes de 48 chaves, objetivos e informações para famílias. O catálogo indica exclusivamente a versão 3 dos jogos. O avaliador identifica a edição por `tier: 'intermediario'`. A ausência desse campo preserva o Básico.

Em staging, após o deploy de Members, Admin e Kids, faça a prévia autenticada de `docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/importacao/educacao-financeira-arquiteto-intermediario-jogos-03.biblioteca.json`. Confira o slug, 48 chaves e conflitos antes de atualizar. Audite as 48 revisões publicadas e abra as duas páginas no Kids. Na feira, um jogo e dois gibis ou cinco gibis rendem R$ 30. Na segunda estrela, quatro vendas violam o limite mesmo com saldo suficiente. Na atividade 44, compare a tabela e o gráfico com R$ 1.500, 1,5% e nove meses. O saldo final é R$ 1.715,08. Verifique o caderno e a retomada da justificativa. As anotações livres e as comparações da investigação ficam na aba da tentativa.

### Avançado do Arquiteto

O gerador do Arquiteto também cobre o Avançado. As partes 01 e 02 preservam as 48 origens. Apenas a revisão de jogos 03 integra o catálogo. Use `bun docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/gerar-jogos.ts --check` e `bun test packages/core/tests/activity-games-arquiteto.test.ts packages/community-kids/tests/arquiteto-financeira.test.ts` para conferir as três edições.

Em staging, com os serviços atualizados, confira na prévia autenticada de `docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/importacao/educacao-financeira-arquiteto-avancado-jogos-03.biblioteca.json` o slug, as 48 chaves e os conflitos. Audite as revisões vigentes após a publicação. No Kids, verifique a busca, as três estrelas e a retomada da justificativa na mesma aba. Na atividade 25, confira R$ 110 e R$ 105 na primeira estrela (4,76%) e R$ 112 e R$ 106 na segunda (5,66%). Na 43, teste duas divisões válidas do orçamento. Na 44, compare as curvas e a diferença de R$ 12,58 no mês 9. Na terceira estrela, confirme que a demonstração troca B por C e restaura as escolhas de quem está jogando.

### Visionário · Educação financeira básica

O catálogo usa somente `educacao-financeira-visionario-basico-jogos-03.biblioteca.json`. As duas partes anteriores preservam a origem das 48 chaves. As revisões antigas continuam identificáveis para as tentativas anteriores. Para regenerar o manifesto e o roteiro de narração, execute o primeiro comando sem `--check`.

```sh
bun docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/gerar-jogos.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
bun test packages/core/tests/activity-games-visionario.test.ts packages/community-kids/tests/visionario-financeira.test.ts
```

Em staging, depois de atualizar Members, Admin e Kids, confira a prévia autenticada do manifesto em `visionario/educacao-financeira/nativo`. Confirme o slug, as 48 chaves, a versão e os conflitos. Depois da importação, confira as 48 revisões publicadas e o mapa de 144 estrelas no Kids. O teste local do catálogo não comprova publicação no ambiente.

Na atividade 1, verifique as duas combinações de R$ 90. Na terceira estrela, mude o kit de R$ 30 para R$ 35 e registre a diferença no caderno. Na 13, compare o anúncio e o comunicado do Copom. No projeto, guarde cenários com 60 e 80 pagantes, preço de R$ 10 e custo individual de R$ 3. Reduza a projeção em 15 pessoas. O saldo de B passa a R$ 65. Ajuste apenas B para 85 e confira R$ 100 após a queda. O parecer e os registros livres ficam na aba. A correção das três estrelas é feita no servidor.

### Visionário · Intermediário

Rode `bun docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/gerar-jogos.ts --check` para verificar os manifestos e roteiros do Básico e do Intermediário. Sem `--check` o gerador recompõe ambos. As duas partes anteriores de cada nível são fontes de identidade e objetivos. Importe apenas o arquivo `-jogos-03.biblioteca.json` indicado no catálogo para cada nível. O Intermediário usa `fin_visionario` com `tier: intermediario`. O projeto e a prática adicional não alteram o resultado das 144 rodadas.

Para a atualização autenticada em staging, selecione somente `docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/importacao/educacao-financeira-visionario-intermediario-jogos-03.biblioteca.json` após o deploy de Members, Admin e Kids. Confira as 48 chaves na prévia e as revisões ativas depois da publicação. No Kids, venda um jogo e dois gibis para atingir R$ 30. Na Feira de Livros, guarde propostas de 40 e 60 livros com preço de R$ 10 e procura de 50. Com 15 interessados a menos, os saldos devem ser R$ 50 e R$ 20. Os registros locais e o parecer ficam na aba, por aluno e biblioteca.

### Visionário · Avançado

O gerador do Visionário agora cobre os três níveis. Da raiz, use `bun docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/gerar-jogos.ts --check` para verificar os manifestos e os roteiros de voz. Para regenerar, omita `--check` e execute também `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts`.

Após o deploy de Members, Admin e Kids em staging, selecione apenas `docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/importacao/educacao-financeira-visionario-avancado-jogos-03.biblioteca.json` no fluxo autenticado. As duas partes anteriores fornecem as chaves e os objetivos para a geração. Confira na prévia as 48 revisões de versão 3, sem duplicações, e depois as 48 publicadas. O mapa deve abrir 144 estrelas com `fin_visionario` e `tier: avancado`.

Confira a atividade 1 com uma nota de R$ 10 e duas de R$ 20. Na terceira estrela, investigue a troca de seis notas por R$ 50 antes de justificar. Na 2, diferencie a tabela do banco do comunicado do Copom. Na Mostra de Cinema, compare 60 e 100 lugares a R$ 10 com procura de 90. Após 25 desistências, os resultados são R$ 220 e R$ 120. Se o repasse atrasar, faltam R$ 100 no vencimento da sala maior. Confira o CSV e o parecer. A revisão, os textos livres e o projeto ficam na aba por aluno e biblioteca. A correção das estrelas é feita no servidor.

### Realizador · Educação financeira básica

O catálogo usa `educacao-financeira-realizador-basico-jogos-03.biblioteca.json`. As partes 01 e 02 são fontes editoriais das 48 chaves e objetivos. O gerador verifica a correspondência por chave e título. Para gerar o manifesto e o roteiro de narração, omita `--check` no primeiro comando.

```sh
bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
bun test packages/core/tests/activity-games-realizador.test.ts packages/community-kids/tests/realizador-financeira.test.ts
```

Após o deploy de Members, Admin e Kids em staging, confira a prévia autenticada da versão 3 para `educacao-financeira-realizador-basico`. Verifique conflitos, chaves e objetivos antes de publicar as 48 revisões. Valide no Kids com um perfil da faixa e confira se tentativas anteriores continuam acessíveis nas revisões de origem.

Confira as 144 estrelas em Explorar, Comparar e Argumentar. Na atividade 1, teste a mudança do kit para R$ 35 e registre o resultado antes de justificar. Na 13, compare o anúncio com o comunicado do Copom. Valide a retomada do percurso por objetivo, as 20 questões de revisão e o efeito do atraso da entrada extra nos dois planos do projeto. O servidor corrige as estrelas, incluindo a evidência da terceira. O texto livre, o projeto e a prática extra ficam na sessão da aba, separados por perfil e biblioteca.

### Realizador · Educação financeira intermediária

A versão 3 usa `educacao-financeira-realizador-intermediario-jogos-03.biblioteca.json` em `realizador/educacao-financeira/nativo`. As duas partes anteriores continuam como fontes para as 48 chaves, objetivos e competências. O comando de geração do básico, sem `--check`, recompõe os dois níveis e os roteiros de voz. Execute os três comandos de verificação acima.

Em staging, após o deploy dos serviços, confira a prévia autenticada somente desse manifesto. Verifique o slug, as 48 atualizações e os conflitos antes de publicar. Preserve as tentativas anteriores. No Kids, abra a atividade 4, **Caixa em movimento**. Na primeira estrela, confira R$ 765 (1.520 − 760 + 5). Na segunda, confira R$ 780 (1.540 − 770 + 10). Na terceira, parta do mesmo saldo de R$ 770 em cada cenário. Registre a entrada de R$ 10 (saldo de R$ 780) e a taxa de R$ 20 (saldo de R$ 750) antes de justificar. Os dois movimentos são alternativas para amanhã. Os dois registros são identificados pelos bits 1 e 2 de `investigation`. O cenário extra é prática, sem nova estrela.

No projeto, compare 40 e 60 livros a R$ 10 com previsão de 50 compradores. Simule sete desistências para obter o empate em R$ 100. Teste oito e verifique que só a tiragem de 40 mantém a meta. Confira também a busca das 84 questões, os seis laboratórios e a revisão de 20. Textos livres e projeto ficam na aba, isolados por participante e biblioteca.

### Realizador · Educação financeira avançada

Execute `bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts --check` na raiz e confira o catálogo com `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts`. O catálogo usa apenas `educacao-financeira-realizador-avancado-jogos-03.biblioteca.json`. As partes 01 e 02 preservam a origem das 48 chaves, dos objetivos e do banco de prática. As cenas públicas e os gabaritos avaliados ficam separados. O roteiro de voz fica em `vozes/realizador-avancado.elevenlabs.txt`.

Em staging, confira no Admin a prévia do manifesto único antes de aplicar as 48 atualizações na biblioteca existente. Verifique conflitos, preserve tentativas e confirme a publicação pelo Kids. Na terceira estrela, a referência e a mudança correspondem aos bits 1 e 2 da investigação. Só os dois juntos permitem defender uma conclusão. Registros pessoais, revisão, novos casos e parecer ficam na aba.

Teste a troca de duas notas de R$ 10 por uma de R$ 20 na demonstração da atividade 1. Na mostra de cinema, compare as salas de 60 e 100 lugares a R$ 10, com procura de 90. Uma queda de 21 para 22 espectadores a menos reduz o saldo da maior de R$ 152 para R$ 144. Atrase o repasse e confira a falta de R$ 100 no vencimento do aluguel.

### Faça você no Realizador, em Pais e Responsáveis e em Educadores

O Realizador usa um bloco nativo obrigatório com dois momentos por aula. Nos dois, o aluno prevê, testa, calcula uma mudança e justifica a decisão. A previsão é livre. O exemplo resolvido e a calculadora são opcionais. A autoria das 14 aulas fica em `realizador/educacao-financeira/roteiros/faca-voce.json`. Os manifestos substituem tanto os diálogos antigos quanto a versão em dois blocos HTML.

Em Pais e Responsáveis e em Educadores, cada uma das 40 aulas com vídeo mantém dois blocos HTML com hipótese, apoio e confirmação. A abertura do apoio e a resposta correta nos dois blocos são critérios de conclusão. As formações compartilham os vídeos de fundamentos com o Realizador e têm seus próprios casos de mediação e simulados finais. O gerador em `praticas-adultos/` cuida apenas dessas duas formações. Depois de regenerar a base nativa, execute na raiz.

```sh
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_pratica.py --realizador --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/gerar.ts
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/gerar.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/verificar-nativo.ts
```

Na prévia do Admin, conferir as duas práticas, a transição depois do segundo vídeo e a preservação das referências de mídia e dos materiais. Nos fundamentos, alternar entre as condições e retomar a mesma aula para verificar a restauração. Conferir a devolutiva de uma tentativa incorreta e a conclusão com as duas práticas corretas.

### Prática financeira dos adultos

Nas páginas dos cursos de Educação financeira para responsáveis (Família) e educadores (Escola), quem tem acesso de estudo encontra três bibliotecas opcionais. A prévia editorial, a conta infantil e a recusa de acesso não recebem o painel. Cada biblioteca tem 12 casos de resposta aberta. Os critérios servem à autoavaliação. A resposta pessoal é mantida na página. Apenas as chaves dos casos revistos ficam no navegador por usuário e curso. Elas não contam para nota, certificado ou progresso das aulas.

Ao atualizar as seis fontes, execute `bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/bibliotecas-adultas.ts` na raiz. A projeção entregue pelo servidor utiliza a variante de cada público. Rode novamente com `--check` para conferir os 72 casos. Esta modalidade dispensa a concessão de bibliotecas do Kids aos adultos.
