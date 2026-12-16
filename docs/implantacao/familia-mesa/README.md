# Mesa da família: implantação

O redesenho da área dos adultos (`packages/familia`), pela proposta aprovada no canvas
"Família 18+ · proposta tela a tela" (15/12/2026). Cópia durável do desenho:
`docs/propostas/familia-mesa-2026-12-15/`. Sete lotes, um commit por lote na `staging`.

| Lote | Escopo | Estado |
| --- | --- | --- |
| 1 | Moldura, tema e peças (todas as telas) | feito |
| 2 | Início e as variações | a fazer |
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
