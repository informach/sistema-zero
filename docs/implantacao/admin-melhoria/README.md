# Admin: proposta de melhoria (implantação)

Frente aberta em 03/12/2026 pela direção (Helena). A fonte é a proposta de melhoria do admin
(canvas "Admin: proposta de melhoria", 14 telas em 5 páginas). Ela parte da proposta consolidada
do Família (`docs/propostas/sistema-zero-familia-2026-12-03`).

O plano foi aprovado em 03/12/2026: execução em lotes seguidos, com revisão entre um lote e outro
e revisão completa no fim. A base é a `origin/staging` (início em `22e046e19`) e o trabalho é
feito na worktree `D:/sz-admin-20261203`.

## O que o admin passa a responder

| Pergunta | Onde |
|---|---|
| O que precisa de mim hoje? | Hoje e Caixa |
| Quem é esta família? | Famílias e ficha da família |
| O conteúdo está pronto? | Publicação, Cursos e trilhas, aba Saúde do curso |
| Estamos indo bem? | Indicadores e Revisão da semana |

## Lotes

| Lote | Escopo | Serviços | Estado |
|---|---|---|---|
| 0 | Preparação, registro na coordenação | docs | em andamento |
| 1 | Menu de 21 itens, público como filtro, abas que juntam telas | admin | pendente |
| 2 | Filas da equipe: dono, substituto, prazo, ausências, "Passar para" | helpdesk, core, gateway | pendente |
| 3 | Configuração › Equipe e filas | admin | pendente |
| 4 | Caixa única | admin, members (leitura) | pendente |
| 5 | Hoje | admin | pendente |
| 6 | Leituras da família para a equipe | auth, members, payments, gateway | pendente |
| 7 | Famílias, ficha, conceder acesso só na ficha, "O que aconteceu" | admin | pendente |
| 8 | Esteira de publicação, qualificação e autoria | members, core, gateway, admin | pendente |
| 9 | Trilhas editoriais por referência | members, admin | pendente |
| 10 | Dúvidas das aulas por minuto e triagem | members, member-shell, admin | pendente |
| 11 | Aba Saúde do curso | members, admin | pendente |
| 12 | Leituras de negócio, contas de teste fora da conta | payments, referrals, funnel, gateway | pendente |
| 13 | Indicadores (Negócio, Aprendizagem, Operação) | members, helpdesk, admin | pendente |
| 14 | Revisão da semana | helpdesk, admin | pendente |
| 15 | Horas da equipe e gatilho de reforço | helpdesk, admin | pendente |
| 16 | Papel Professor | core, auth, gateway, members, admin | pendente |
| final | Revisão completa, CI, documentação e entrega | todos | pendente |

## Arquivos comuns e migrations

Esta frente registra em `docs/implantacao/fase-1/coordenacao-frentes.md` o que toca nos arquivos
comuns da Fase 1:
- Core: subpaths novos e aditivos (`team-operations`, `editorial`) e, no Lote 16, o valor
  `professor` em `USER_ROLES` com a lista nova `TEACHING_ROLES`, sem mexer em `TEAM_ROLES`.
- Gateway: só arquivos de rota novos em `src/infrastructure/config/`, cada um importado numa
  linha do `gateway.config.ts`.
- Members: tabelas novas no `schema.ts` e composição das rotas novas.

Ordinais na abertura (journals da `origin/staging` em `22e046e19`):

| Serviço | Último publicado | Esta frente usa |
|---|---|---|
| Helpdesk | 0022 | próximos livres a partir de 0023 (Lotes 2, 14, 15) |
| Members | 0234 | próximos livres a partir de 0235 (Lotes 8, 9, 10, 11) |
| Auth | 0051 | próximo livre a partir de 0052 (Lote 16) |
| Payments | 0035 | próximo livre a partir de 0036 (Lote 12) |

Regras:
- antes de cada `db:generate`, fazer `git fetch` e conferir o journal remoto;
- gerar só pelo gerador oficial do serviço;
- não editar migration publicada;
- número ocupado por outra frente faz esta frente pegar o seguinte, sem renomear o dela.

## Provas e limites

Cada lote registra aqui:
- o sha publicado;
- o que rodou na máquina: Biome e testes de um arquivo;
- o que ficou com o CI: suítes, tipos, SQL e navegador.
