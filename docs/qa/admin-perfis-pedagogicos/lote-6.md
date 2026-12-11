# Lote 6 — indicadores por perfil pedagógico

O Admin tem o recorte em `/admin/indicadores/perfis`, ligado à aba Aprendizagem. A Escola tem `/turmas/[id]/pedagogia`, ligado à turma, com escolha entre turmas autorizadas. As telas reutilizam o chassi do Admin e as superfícies, controles e ações nativos da Escola; não foram acrescentados tokens, cores ou fontes.

Há filtros por dias civis de São Paulo (até 366 dias), faixa, base cronológica/efetiva dos eventos, área do guia, referência de objetivo, dificuldade da tarefa, ferramenta e conteúdo autorizado. O catálogo de conteúdo é editorial, independente de haver uma observação individual. O professor autor é requalificado pelos cursos de autoria/revisão; o professor da Escola, pela turma da instituição da sessão. Sessões infantis não alcançam as rotas administrativas. O BFF recusa campos individuais, filtros repetidos e respostas fora do contrato de escopo.

As medidas estão separadas:

- Uso e continuidade: versões publicadas, pessoas que salvaram, projetos com conteúdo, primeiro conteúdo confirmado com início conhecido e versões anteriores conhecidas, retomada com mudança em outra sessão e retorno em outro dia. Não atestam aprendizagem.
- Aprendizagem observada: registros humanos e os quatro estados exatos do guia, sempre referentes à situação e ao objetivo.
- Condições da experiência: decisão e operação do aparelho separadas, categorias explícitas dos apoios e comparações entre situações. Não há julgamento automático de qualidade ou autonomia.
- Cobertura: faixa do evento, critérios de conteúdo, sessão, início do histórico e metadados humanos. O cadastro é uma consulta separada da última faixa conhecida; não mede presença ou confirmação atual de acesso.

Os campos de dificuldade, ferramenta e categorias de apoio são opcionais na observação, com correção assinada. Os registros antigos não ganham defaults. Acessibilidade ou ajuda para operar não alteram o estado informado pelo observador. A opção “Nenhum apoio” não pode ser combinada com outras categorias; lista ausente/vazia significa desconhecida.

O Members usa um retrato consistente de leitura. Reconhece tanto o vínculo UTC6 das criações nativas quanto o vínculo próprio dos quadros do Pensa. A Escola agrega em uma única consulta no papel e instituição corretos, usando a inscrição escolar estável da pessoa. Os leitores projetam campos controlados; não leem situação, ação, texto dos apoios, nomes ou assinaturas individuais para formar os agregados. Correções são selecionadas antes do recorte de período.

O piso é de dez pessoas, não dez versões ou observações. O complemento conta os donos das unidades restantes; medidas por pessoa verificam também as pessoas exclusivas fora do recorte. Uma partição insegura fica inteiramente protegida, impedindo recomposição pelo total menos células visíveis. Valor, denominador e participantes ficam ocultos juntos. O contrato de saída também recusa divulgação incompatível com o piso ou com o escopo.

A equipe aplica a lista de contas de teste conferida pelo BFF. O professor autor continua sem acesso à lista comercial e essa limitação fica explícita na cobertura. A criação livre e o cadastro geral não entram no seu recorte de cursos. Filtros de tarefa não atribuem criações particulares a cursos por suposição.

Verificações locais de 11/12/2026:

- 82 testes focados de contratos, autorização, escopo, BFFs, metadados, privacidade e gateway passaram.
- 38 testes do Admin anterior passaram, incluindo indicadores e navegação.
- Oito cenários PostgreSQL passaram: faixas históricas versus cadastro, continuidade, exclusões por origem, identidade canônica, primeira criação confirmada, correções, supressão por pessoas e leitores das quatro ferramentas. A prova dos leitores nativos usa frames de protocolo identificados; as provas dos bytes e publicação são as suítes de armazenamento do lote 5.
- O novo caso PostgreSQL da Escola passou com vinte observações de dez inscrições, filtro de cinco pessoas protegido, correção anterior ao recorte, catálogo e RLS entre instituições. A suíte completa de isolamento passou os 75 casos.
- Tipos Core, UI, Institutions, API Gateway, Members, Escola e Admin passaram em execução sequencial, com resultados registrados por pacote.
- Chromium em 390 e 1440 px: filtros, objetivos e catálogo, aplicação, detalhes, teclado e recuperação de erro. Sem erros de página ou rolagem horizontal. Os fixtures visuais exercitam o componente; não substituem a verificação autenticada em staging.

A revisão geral e a implantação em staging são a etapa seguinte. Não há migration deste lote: os novos metadados são opcionais no documento versionado já existente.
