# Mesa da família: implantação

O redesenho da área dos adultos (`packages/familia`), pela proposta aprovada no canvas
"Família 18+ · proposta tela a tela" (15/12/2026). Cópia durável do desenho:
`docs/propostas/familia-mesa-2026-12-15/`. Sete lotes, um commit por lote na `staging`.

| Lote | Escopo | Estado |
| --- | --- | --- |
| 1 | Moldura, tema e peças (todas as telas) | feito |
| 2 | Início e as variações | feito |
| 3 | Minha família e a página da criança | a fazer |
| 4 | Aprender | a fazer |
| 5 | Criar e Comunidade | a fazer |
| 6 | Recados, Conta e Ajuda | a fazer |
| 7 | Entrada e estados | a fazer |

## Lote 1: moldura, tema e peças

- **Tokens** (`packages/ui/src/tokens/recipe.ts` → `palettes/community.css`, papéis em
  `system-familia.css`): chão `#EEF3FA`/`#E3EAF4`, linha `#D9E1EE`/`#C3CEDF`, marinho `#012C73`,
  estrela `#FDB002`, um tom por parte (Minha família `#A64B00`, Aprender `#0062D6`, Criar `#B4235F`,
  Comunidade `#00727A`, Conta `#012C73`) com o suave de cada um e os estados ok, atenção e erro.
- **Peças** no `globals.css` do Família: botões, chips, etiquetas, filtros, abas sublinhadas,
  interruptor, barra, tabela, ladrilhos de ícone, a bolinha da criança e o cabeçalho tingido.
- **Cabeçalho da parte:** `PageBand` com `tone` e `icon` (Aprender, Bibliotecas, Criar, Recados,
  Comunidade e Mural).
- **Menu:** trilho marinho de 248 px, item ativo em pílula branca, o número de decisões em amarelo
  em Minha família, o bloco Crianças na cor da faixa, Recados, Ajuda, Conta e o cartão da pessoa.
- **Celular:** barra marinho com Recados e o avatar (que abre "Você"), cinco abas (Comunidade no
  lugar de Mais) e `/mais` como a página "Você", com Sair.
- **Dado novo:**
  - `GET /members/parents/children-bands` (members, borda `members-children-bands`, contrato
    `ParentChildBandsSchema` no core, `getChildBandsReadonly` no member-shell): a faixa de cada
    criança, com a mesma régua de guarda do resumo dos pais.
  - `GET /api/familia/pendencias` (BFF do Família): o número de decisões, somando aparelhos, pedidos
    do Mural, autorizações que mudaram e o responsável que aceitou, pelas rotas de cada criança.
- **Divergências do desenho:**
  - a prancha pede a faixa no diretório dos responsáveis; ela veio numa rota própria do members
    (o diretório é do Auth e não conhece a faixa, que o members compõe);
  - o bloco "Precisa de você" do Início segue com os aparelhos e o Mural da forma de antes e passa
    a ler a mesma soma no lote 2.
- **Provas:** `tests/mesa-moldura-browser.mjs` (fotos em `.cache/fase1-familias/mesa-moldura/`),
  `tests/menu-recolhivel.test.tsx`, `tests/pending-decisions*.test.ts`, os contratos de
  `packages/ui/tests` e `members/tests/integration/guardian-child-bands.test.ts`.

## Lote 2: o Início e as variações

- **Telas:** com decisões (`Inicio`), em dia (`InicioEmDia`), uma criança (`InicioUmaCrianca`), sem
  curso (`InicioSemCurso`), leitura que falhou (`InicioIncompleto`), sem criança
  (`InicioSemCrianca`), só pela escola (`InicioEscola`) e celular (`InicioCelular`,
  `InicioCelularEmDia`). Tudo em `packages/familia` (ver o topo do `CLAUDE.md` do pacote).
- **Sem criança:** a linha "Primeiro: … · Mudar o que aparece primeiro" (resposta das boas-vindas),
  o curso e "Seu jogo em andamento" (a última criação do Estúdio), "Por onde seguir" nos tons das
  partes, Minha lista, Para você, Recados, "No Mural" (jogos de adultos dos últimos 7 dias), o cartão
  "Seu plano tem vaga para crianças" (só com vaga) e a linha do ritmo.
- **Só pela escola:** "Que bom te ver", a criança com "Em casa | Na escola", as atividades da escola
  da semana (ou as abertas), o recado mais novo da professora, "O que a escola vê / não vê" e o
  pacote da família com o preço real (`FAMILY_PACKAGE_BOARD_TEXT`).
- **Celular:** a mesma ordem das pranchas; "Precisa de você" em linhas curtas, o curso compacto, as
  crianças num carrossel com "1 de 2", "Nos próximos dias" depois delas e "Para você" numa faixa que
  rola. Nada rola de lado na página.
- **Dado novo:** cursos em andamento no resumo dos pais (`ParentDashboard.courses`), os dias da
  semana do adulto (`streak.weekDays`) e o próximo envio do resumo (`nextSendAt`), no members e no
  core.
- **Divergências do desenho:**
  - o resumo da semana sai na sexta às 17h (padrão de `PARENT_REPORT_DOW`/`HOUR`), e a tela diz o
    dia certo; a prancha diz "Toda segunda de manhã";
  - as frases não usam gênero ("Ver a semana de Theo", "Jogo publicado"), onde a prancha diz "do
    Theo", "da Sofia", "ele", "ela";
  - ficou de fora o que não tem dado: quem apresenta o curso (a bolinha "Helena" e "com Júlio"), o
    curso concluído e o certificado no "Escolha o seu próximo curso", a capa do jogo publicado, "Seu
    próximo passo" do jogo do Estúdio, "Um usa o tema do mês" no Mural, "Feita" e "3 de 4 feitas"
    nas atividades da escola (a tela diz Aberta ou Encerrada);
  - "Publicou N jogos" só aparece com uma criança (o jogo publicado ao lado da semana);
  - a resposta das boas-vindas guardada é resumida (quem escolheu "só eu" vira "Aprender para mim"),
    então o "Primeiro:" pode mostrar menos do que a pessoa marcou;
  - dispensar o cartão da vaga do plano vale para o aparelho (fica no navegador);
  - a letra mínima de 15 px faz algumas linhas quebrarem onde a prancha cabe numa só (o rodapé da
    criança na escola, o rótulo do progresso).
- **Provas:** `tests/mesa-inicio-browser.mjs` (fotos e pranchas em `.cache/familia-mesa/inicio/`),
  `tests/familia-so-escola-browser.mjs` (no CI), `tests/home-server.test.ts`,
  `tests/inicio-componentes.test.tsx` e `tests/school-screens.test.tsx`.
