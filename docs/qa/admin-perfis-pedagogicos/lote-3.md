# Lote 3 — autoria e planejamento

O conteúdo pode vincular até quatro referências reais da edição oficial do guia. O planejamento distingue objetivo, cinco demandas da tarefa, conhecimentos a ensinar antes, apoios, ação observável e aprofundamento. A marca editorial exige preenchimento; não é uma avaliação do aluno. O legado continua válido, com revisão pendente e sem classificação inferida.

As classificações dos cursos e das atividades preservam o fluxo editorial existente. O planejamento privado é retirado da projeção do aluno. O servidor confere faixa, edição, hash e pertencimento das referências; o limite também é conferido na prévia editorial da biblioteca.

Na Escola, o professor pode planejar antes de atribuir e revisar na atividade. O planejamento tem histórico próprio, autoria e versão da instrução no momento do registro. Alterações concorrentes são recusadas pela revisão esperada sob trava da atividade. A faixa de referência da tarefa não muda a faixa da turma. As rotas revalidam vínculo e atribuição da turma; o planejamento não aparece nos DTOs do aluno ou da família.

Verificação local em 11/12/2026:

- 78 testes focados passaram (contratos e fonte do guia, serviço de atividades, journal, rotas do gateway).
- 74 testes de isolamento no PostgreSQL real passaram, incluindo FORCE RLS e políticas das novas tabelas.
- Tipos Core, Members, Institutions, Escola e Admin passaram.
- Navegador Chromium: seleção de referência, mudança de faixa com revisão explícita dos vínculos, preservação do texto autoral, teclado e largura de 390 px. Sem erros de página.
- Biome e `git diff --check` passaram.

Migrations da Escola: 0040 (gerada pelo Drizzle), 0041 (custom, políticas). O histórico não permite UPDATE ou DELETE aos papéis de aplicação.
