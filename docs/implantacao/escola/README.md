# Jornada única + Sistema Zero Escola (implantação)

Frente aberta em 04/12/2026 pela direção (Helena). Duas fontes:

- **Jornada compartilhada.** Diretriz e aceites em
  [`../admin-melhoria/jornada-compartilhada.md`](../admin-melhoria/jornada-compartilhada.md),
  repassada a esta sessão pela coordenação (`3b747c3fc`, ajuste de licença `d981911ff`).
  Inclui a dependência obrigatória da
  [transição da comunidade adulta](../admin-melhoria/transicao-comunidade-adulta.md)
  (`107d810c0`).
- **Sistema Zero Escola.** Proposta no canvas "Sistema Zero Escola"
  (https://claude.ai/artifact/XBJuNzNPRc2usSeJWUCRsw), com 36 telas: Escola gestão G1–G12, Escola
  professor P1–P9, Kids com escola K1–K7 e Família com escola F1–F7.

Ordem pedida pela direção: Jornada única primeiro, Escola em cima dela. A execução é em lotes
seguidos, com revisão entre lotes e revisão completa no fim. Cada lote sobe para a staging e é
registrado aqui e na coordenação. A coordenação revisa e faz a integração final da Jornada; o
aceite da Jornada é dela.

- **Base:** `origin/staging` `107d810c0`.
- **Worktree:** `D:/sz-escola-20261204`.
- **Fora desta frente:** produção, `deploy-production`, PR para a main, cobrança ou mensagem
  real, consulta a dado de cliente.

## Regras de negócio da direção (04/12/2026)

- A escola tem um plano só, que já inclui os alunos. Varia a quantidade: vagas de alunos e até 4
  professores por unidade. Usar a parte dos alunos é escolha da escola (pode começar só com os
  professores, na formação), como a família escolhe incluir os filhos.
- Preço por faixa de vagas, cada faixa com o seu preço:

  | Vagas | Preço por vaga |
  |---|---|
  | 1ª a 20ª | R$ 149 |
  | 21ª a 50ª | R$ 129 |
  | 51ª a 100ª | R$ 109 |
  | 101ª a 200ª | R$ 89 |
  | 201ª em diante | R$ 69 |

- Mínimo de 20 vagas. Implantação de R$ 1.490 por unidade. Pix mensal com nota fiscal.
- Não existem instituição parceira nem clínica. O serviço `packages/institutions` vira o serviço
  das escolas; o nome técnico continua `institutions`.

## Etapas

| Etapa | O que entrega |
|---|---|
| Lote 0 | Preparação, reserva na coordenação, este documento |
| J1–J8 | Jornada única: inventário e equivalências; chaves por sujeito; uma fonte curricular; distribuição e autorização (V1 + sombra preservadas); conversão do histórico das cópias e da comunidade adulta; Admin com um editor; Kids e Família nos mesmos leitores; entrega à coordenação |
| E1–E6 | Serviço das escolas: retirada de clínica/parceira/código; unidade, turma e contrato; matrícula e importação; tarefas, recados e aula em sala; Auth (perfil provisório, bilhete, tablet, crachá); vagas, licenças, Zappy por ano, BNCC |
| G | Admin: escolas, contrato, convite da gestão, cobranças |
| A1–A3 | App Escola (`packages/escola`, porta 3018): gestão G1–G12 e professor P1–P9 |
| K | Kids com escola: tablet e crachá, menu reduzido, atividade, recados, mural, saída segura, Para fazer |
| F | Família com escola: bilhete, perfil que segue, aba Escola, De onde vem o acesso, família só com a escola |
| Final | Revisão completa (código e segurança), CI verde, entrega |

## Ordinais reservados

Tirados do journal remoto em 04/12/2026, a partir da `107d810c0`, e conferidos de novo antes de
cada `db:generate`. Só o gerador oficial; nenhuma migration publicada é editada. Se outra frente
publicar antes no mesmo número, esta frente gera o seguinte.

| Serviço | Último publicado | Esta frente a partir de |
|---|---|---|
| Members | 0238 | 0239 |
| Auth | 0053 | 0054 |
| Institutions | 0013 | 0014 |
| Hub | 0032 | 0033 (se precisar) |
| Catalog | 0019 | 0020 (se precisar) |

## Lotes

### Lote 0. Preparação

- Worktree `D:/sz-escola-20261204` destacada da `origin/staging` `107d810c0`.
- Reserva e inventário dos arquivos comuns registrados em
  [`../fase-1/coordenacao-frentes.md`](../fase-1/coordenacao-frentes.md).
- Ponteiros em `packages/members/CLAUDE.md` e `packages/institutions/CLAUDE.md`.
