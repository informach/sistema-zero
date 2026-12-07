# Trilhas por faixa etária, gamificação nova e Cena Viva

Frente aberta em 07/12/2026 para implementar as três propostas aprovadas em 06/12/2026:

- Trilhas por faixa etária: https://claude.ai/artifact/W9MS1R5pfmTvbqZgJLYy5u
- Gamificação com trilhas e faixas: https://claude.ai/artifact/EQoRkxw6RANNEJMYXgmuz6
- Cena Viva (blocos com imagem para a faixa Faísca): https://claude.ai/artifact/NAe8P2buBVDCuRRmHsgyMs

Plano aprovado: `~/.claude/plans/mellow-foraging-leaf.md` (lotes T1-T9, G1-G2, U1-U4, C1-C7 e F).
Trabalho na worktree `D:/sz-trilhas-faixas-20261207`, destacada da staging local. Cada lote passa por
uma revisão independente antes do seguinte; no fim, revisão completa e integração na staging local por
fast-forward, sem push.

## Decisões

- Os cursos publicados da Jornada do Criador viram uma trilha livre (todas as faixas) na transição. A
  faixa de cada curso é revista depois pela equipe.
- Sem chave de liga e desliga: o sistema novo substitui a Jornada no código. A virada para as famílias
  é a promoção à produção, decisão da direção.
- As tabelas da Jornada ficam como histórico (expandir e contrair); só o código que as lia sai.
- **Pensa e Zappy chegam juntos no Construtor.** A tabela da proposta punha o Pensa no Explorador, mas
  o Pensa é o planejador que conversa com o Zappy (dependência `pensa → ai`, já registrada no core).
  A política de recursos é editável na autoria.
- **O que uma faixa libera fica guardado** (tabela de capacidades guardadas no members, T8): se a
  criança entra numa turma de faixa menor que a da idade, continua com o que já tinha.
- Quem ganhou o Pinta pela Jornada continua com o Pinta completo
  (`LEGACY_JOURNEY_CAPABILITY_IMPLIES`); o Pinta liberado por faixa é o essencial.

## Lotes

| Lote | O que entra | Estado |
|---|---|---|
| T1 | Core: `age-bands`, `creator-tools`, `socioemotional`, `bncc` (catálogo gerado de `docs/referencias/bncc-habilidades.json`) | feito |
| T2 | Auth: leitura S2S da faixa pela data de nascimento | feito |
| T3 | Institutions: faixa e ranking na turma, leitura S2S da faixa da turma, uma matrícula ativa | |
| T4 | Members: faixa efetiva e retrato da faixa | |
| T5 | Members: áreas, configurações das faixas e marcações de cursos e atividades | |
| T6 | Members: trilhas (itens, desafio, visibilidade, trilha livre da Jornada) | |
| T7 | Members: fim da Jornada no acesso e na premiação | |
| T8 | Ferramentas por faixa (política, contrato `tools`, consumidores, Pinta essencial) | |
| T9 | Arquipélago sem a Jornada | |
| G1 | Ranking do mês e liga por faixa, chave dos pais, ranking da turma | |
| G2 | Recompensas, missões, medalhas, troféus, Tema do mês | |
| U1-U4 | Telas do Kids, do Família, da Escola e do Admin | |
| C1-C7 | Cena Viva | |
| F | Limpeza, revisão completa, CI e integração | |

## Andamento

### T1 · Core (07/12)
- `@sistemazero/core/creator-tools`: vocabulário das capacidades com `pinta-complete`, dependências,
  `unionWithEarned` e `CreatorCapabilitySetSchema`.
- `@sistemazero/core/age-bands`: as sete faixas, idade em anos completos (29/02 vira 01/03),
  `effectiveAgeBand` (turma vigente, piso depois da turma, idade), próxima mudança, faixa sugerida
  por ano escolar, recursos padrão e o padrão do ranking.
- `@sistemazero/core/socioemotional`: seis competências em cinco domínios do guia.
- `@sistemazero/core/bncc`: 1.660 habilidades (BNCC 2018 e Computação 2022) e os anos de referência de
  cada faixa. `bun run --cwd packages/core gen:bncc` regenera; o CI confere com `--check`.
- O módulo da Jornada (`core/src/journey`) não muda neste lote.
- Revisão: JSON da BNCC formatado pelo Biome; `effectiveCapabilities` separa faixa, guardado e Jornada;
  `EffectiveAgeBandSchema` fechado por origem; gerador com ordem binária, fonte e página validadas;
  só o EI03 entra na Faísca; testes com a tabela exata.

### T2 · Auth (07/12)
- `POST /auth/internal/profiles/age-bands`: devolve `{ today, bands: [{ profileId, band }] }` e nunca
  a data. Contrato `ProfileAgeBandsRequestSchema/ResponseSchema` em `@sistemazero/core/age-bands`.
- **Decisão:** o members chama o Auth S2S DIRETO (como já faz nas outras leituras de fato), sem rota
  no gateway. A guarda é a das leituras de fato (`requireInternalFactSource`) mais o consumidor
  `members` obrigatório.
- Revisão: saiu o `nextChangeOn` (o dia da próxima mudança, junto com a faixa, revelava a data de
  nascimento; o members recalcula a faixa todo dia); guarda mais rígida; um contrato de entrada só
  (zod do core no serviço); o caminho HTTP inteiro testado (401, 400, 200, arquivado); documentado que
  o perfil com admissão pendente e o provisório da escola voltam sem faixa.
- Os CLAUDE.md do auth, do core e do institutions deixaram de descrever a rota de idades apagada no E1b.
