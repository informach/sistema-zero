# Gate de produção: reconciliar o histórico Members

Preflight somente leitura de01/12/2026 às00:19UTC confirmou a tabela nova de
cancelamentos ausente nos dois ambientes. As três dependências de capacidade
(access_grant_sources, access_rights_operations, profile_allocations) existem no
staging8ad e ainda não existem na produção d726. Evidência:
evidencias/p1-02/source-cancellation-migration-preflight.json.

A produção recebeu pela main a177_certificate_workload, com marca1796067137600.
As migrations178–184 da staging possuem marcas anteriores a esse valor. O migrador
padrão usa a maior marca aplicada; uma promoção direta pode pular essas dependências
e tentar a FK de185 sem as tabelas anteriores. Isso não é resolvido por mudar o
nome/índice da próxima migration nem por reexecutar o mesmo comando.

**Produção permanece fechada para essa cadeia.** Antes da promoção da fase1,
reconciliar o delta atual da main com o histórico real dos dois ambientes; conferir
hashes e equivalência da migration de certificado e ensaiar a cadeia completa em
banco isolado representando produção. O plano de implantação precisa explicitar
como aplicar os efeitos ainda ausentes sem repetir DDL já aplicado, com evidência
das tabelas/constraints e da retomada idempotente.

Não editar migrations/snapshots/carimbos publicados, não inserir hashes fictícios
no journal, não apagar histórico e não executar reparo oculto no boot. A solução
precisa respeitar geração oficial e revisão operacional da migração antes de
qualquer escrita em produção. Esse gate pertence à reconciliação/implantação da
fase1; não impede desenvolver e qualificar o produtor no staging, cuja cadeia
contém as dependências. A evidência atual não qualifica uma migração de produção.

## Preflight somente leitura do journal (P1-02 A7)

`packages/members/scripts/journal-preflight.ts` compara o journal do pacote com
`drizzle.members_migrations` do banco alvo, pela mesma regra do migrador (aplica só
`when` estritamente maior que a maior marca gravada; o hash é o sha256 do arquivo
`.sql`). Roda numa transação `REPEATABLE READ READ ONLY` e não escreve nada. Fica no
pacote Members, e não em `scripts/ops/`, para usar o `postgres` e o journal do próprio
pacote. A coordenação roda, de `packages/members`, com `DATABASE_URL` do alvo:

```bash
bun run db:journal-preflight --environment production
```

A saída é uma linha JSON: `watermark`, `appliedKnown`, `pending` (acima da marca, vão
ser aplicadas), `wouldSkip` (abaixo da marca sem hash gravado: seriam puladas em
silêncio) e `unknownApplied` (hashes no banco que o repositório não conhece, como a
`177_certificate_workload` da main). Código 0 com `ok: true`; código 2 quando
`wouldSkip` ou `unknownApplied` não estão vazios; código 1 em falha técnica ou quando
`--environment` não bate com `RAILWAY_ENVIRONMENT_NAME` (o alvo `local` exige
loopback fora do Railway).

Código 2 mantém o gate fechado: o script não repara o banco. A classificação
estrita continua em `classifyJournal` e no campo `strict` do CLI.
Conferido localmente em PostgreSQL 16 descartável: banco vazio (tudo
pendente, código 0) e uma linha com a marca da `177` da main (as 185 entradas de
`when` menor saem em `wouldSkip`, 18 em `pending`, a linha desconhecida em
`unknownApplied`, código 2). Teste unitário: `tests/unit/journal-preflight.test.ts`.

## Linhagens históricas de staging identificadas em02/12

O preflight estrito de05:07UTC encontrou0059 abaixo da marca sem o hash atual e
dois hashes extras. Ambos foram localizados exatamente em blobs Git, sem
equivalência por número ou por CRLF. Arquivos brutos ficam em
`packages/members/scripts/journal-history/`, fora da cadeia ativa, protegidos
por SHA256/tamanho e atributos de checkout que conservam bytes.

- A0059 original tem hash f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519,
  807bytes e carimbo aplicado1785800400000. O commit73b02d57e alterou historicamente
  esse carimbo e acrescentou IF NOT EXISTS ao arquivo. A combinação observada
  é reconhecida explicitamente, sem fabricar o hash atual. Não reexecutar esse
  SQL: ele também apaga chunks e recoloca sources em processamento.
- A0091 retirada tem hash5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9,
  681bytes/carimbo1789814273530. Só remove a coluna de apoio. **Não substitui
  a0091 atual**, que também cria zappy_student_notebook; seu registro/hash/carimbo
  atual é exigido independentemente.

O CLI publica a classificação bruta em `strict`, linhagens comprovadas em
`recognized`, recusas específicas em `rejected` e as divergências residuais.
`appliedKnown` permanece a contagem de hashes atuais efetivamente presentes;
nenhuma linha sintética é acrescentada. Código0/`ok:true` exige listas residuais
vazias e prova completa; qualquer outro hash/carimbo/âncora continua bloqueado.

Journal e schema são consultados no mesmo RRREADONLY com timeout. A prova exige
as definições atuais de content_revision e zappy_student_notebook, além da tabela
lesson_structures e ausência da coluna de apoio. O default é comparado inteiro
à representação canônica comprovada, preservando agrupamentos. A leitura usa
pg_catalog, pois information_schema poderia ocultar uma coluna sem privilégios
e produzir ausência falsa. Falha de leitura/integridade não é aprovação.

Provas locais:16 testes/53 asserções de classificação/guardas de journal e cinco
testes/26 asserções em PostgreSQL real. O ensaio mantém hashes históricos,
usa o CLI real readonly, preserva sentinela Zappy, aplica195–202 pelo migrador
oficial e repete sem novos efeitos. Um papel restrito não consegue ocultar a
coluna de apoio da prova. Dois achados independentes tiveram RED SQL2falhas e
GREEN5/26; revisão final sem novos achados. As manipulações de metadata da suíte
pertencem exclusivamente ao banco descartável criado por ela, não são reparos
operacionais para staging.

Docker inclui CLI/helpers/arquivos brutos; o smoke da imagem verifica loaders
e hashes, sem banco/rede. Imagem, tipos e SQL do novo SHA ainda precisam passar
no GitHub; depois executar o preflight readonly real e registrar o resultado.
Isso não executa migrations nem autoriza remoção adulta, backfill ou corteA1+A2.
O impedimento0177 de produção continua separado.
