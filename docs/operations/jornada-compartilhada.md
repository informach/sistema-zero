# Jornada compartilhada: guia de operação

Como levar a Jornada do Criador compartilhada (uma autoria e uma publicação para Kids, Família e
Escola) a um ambiente: a staging primeiro e, depois, a produção, quando a direção pedir. O desenho,
as provas e os limites de cada lote estão em
[`docs/implantacao/escola/README.md`](../implantacao/escola/README.md) (J1 a J7). A diretriz e os
aceites estão em
[`docs/implantacao/admin-melhoria/jornada-compartilhada.md`](../implantacao/admin-melhoria/jornada-compartilhada.md).

Regras que valem em todos os passos:

- Nenhum script roda sem a URL explícita do banco (`JORNADA_UNICA_DATABASE_URL`). Nenhum escreve
  sem `--expect-database` igual ao nome do banco da URL e sem `--actor` (quem faz).
- Na produção, quem roda é a coordenação, na janela combinada. Esta frente não consulta dado de
  cliente.
- Toda escrita deixa recibo (equivalências com o hash da prova, execuções da conversão com cada
  fato). Nada é apagado: desfazer é uma operação registrada.

## 1. Migrations e deploys (na ordem)

Cada passo é um deploy próprio. O preDeploy roda `db:migrate` enquanto a versão anterior ainda
serve, por isso a ordem importa.

| Passo | Migrations | Precisa estar no ar antes |
|---|---|---|
| J1–J2b-1 | Members 0239, 0241–0247, 0249–0253; Auth 0054 | nada |
| J2b-2a | Members 0254, 0255 (sai a chave antiga dos fatos de aula) | J2b-1 rodando |
| J2b-2b em diante | Members 0256–0259 | J2b-1 rodando (a J2b-2b também é compatível com ela) |

Conferência depois de cada deploy:

- `members_migrations` com a última migration do passo;
- `/readyz` de Auth e Members em 200. Em 04/12, o healthcheck do Auth falhou com 401 até a
  correção `438127a19`.

A J2b-3 (chave do vínculo de sujeito da aula) está em espera. Até ela, numa família antiga cujo
perfil padrão tem o mesmo UUID da conta, o adulto e esse perfil não estudam a mesma aula da
Jornada pelo caminho novo.

## 2. Inventário e equivalências (J1)

```bash
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica.ts inventory
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica.ts inventory --holders
```

O que o inventário mostra:

- as políticas e os cursos adultos (cópias e avulsos);
- a prova de equivalência de cada cópia `-adulto` (o `contentMirror`);
- os fatos de aluno e os direitos por curso.

`--holders` acrescenta os ids dos direitos, sem e-mail nem nome. É a conferência da transição da
comunidade adulta.

Depois de conferir:

```bash
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica.ts apply-equivalences \
  --expect-database <nome> --actor <quem>
```

Grava só as provas válidas, de forma idempotente. A cópia sem prova fica fora e continua um curso
específico do Família, com o mesmo conteúdo e os mesmos direitos. A decisão editorial sobre ela
fica registrada como pendência. A equivalência gravada faz o canônico virar curso da Jornada
compartilhada e a cópia virar "cópia da Jornada", pela regra única do banco
(`members.sync_course_distribution()`).

## 3. Publicação da Jornada

A fonte única precisa de uma revisão do currículo. A migration 0247 grava a do Kids publicado;
depois disso, cada publicação no editor único (`/admin/professor/jornada`) cria uma.

- Antes da conversão, a Jornada adulta recebe o currículo traduzido para as cópias, quando todas
  têm prova. O recibo fica em `creator_journey_adult_syncs`.
- Depois da conversão, a Jornada adulta recebe o currículo como ele foi publicado.

## 4. Conversão do histórico (J5)

A conversão é a chave de toda a troca. Antes dela, o Família lê as cópias; depois dela, ele lê os
cursos da Jornada, os mesmos do Kids (J7). Ela roda numa transação só:

1. trava a fonte curricular e as tabelas de fatos (5 s de espera);
2. captura o que os adultos já conquistaram e troca o currículo da Jornada adulta para os ids
   canônicos;
3. leva os fatos dos adultos das cópias para os ids canônicos, com as datas, a autoria e os ids
   das linhas.

### 4.1 Prévia (só lê)

```bash
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica-historico.ts preview
```

O que conferir na prévia:

- `counts`, por tabela: convertidos, já canônicos, pendentes por motivo, e as conversas que só
  são contadas (`kept_context`);
- `pending`: cada fato que ficaria na cópia;
- `blockingPending`: fatos sem mapa, ambíguos ou em cópia que a Jornada adulta cita sem prova;
- `curriculum`: `would_switch` (vai trocar), `unchanged`, `no_revision` ou `no_adult_policy`. Nos
  dois últimos, a conversão é recusada até publicar a Jornada ou configurar a política adulta.

`--course <id>` olha só alguns cursos, mas a conversão sempre leva todos.

### 4.2 Aplicar

```bash
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica-historico.ts apply \
  --expect-database <nome> --actor <quem> [--aceitar-pendencias sim]
```

- Com pendência que bloqueia, a conversão é recusada e nada muda.
- `--aceitar-pendencias sim` é decisão da operação. Os fatos pendentes ficam na cópia e deixam de
  contar na Jornada.
- O recibo é a linha em `journey_history_conversion_runs` (`state = 'applied'`), com
  `curriculum_switched`, o currículo adulto de antes e cada fato em
  `journey_history_conversion_rows`.

O que conferir depois:

- a vitrine adulta do Família mostra os cursos da Jornada no lugar das cópias;
- `/cursos/<cópia>` leva ao curso canônico;
- a compra da cópia abre o canônico;
- uma aula retomada continua na mesma posição do vídeo;
- os certificados mantêm a série e as datas.

### 4.3 Repetir e retomar

Repetir não duplica: o fato já convertido aparece como "sem mudança". Uma conversão nova precisa
ser posterior à última aplicada. Uma conversão interrompida não deixa nada pela metade (é uma
transação só); basta rodar de novo.

### 4.4 Desfazer

```bash
JORNADA_UNICA_DATABASE_URL=... bun --cwd packages/members scripts/jornada-unica-historico.ts revert \
  --expect-database <nome> --run <id>
```

- Desfaz da mais recente para a mais antiga.
- A execução que trocou o currículo devolve a Jornada adulta às cópias, antes dos fatos: à
  tradução da última revisão ou, sem tradução possível, ao currículo de antes.
- O fato novo, gravado depois no canônico, fica. O fato antigo que colidiria com ele também fica
  no canônico e aparece em `kept_canonical`.
- Não se restaura banco antigo.

## 5. Pendências que ficam com a operação

- As cópias sem prova e os fatos pendentes da prévia. Para cada um, a decisão editorial: refazer
  a prova, manter como curso específico do Família ou aceitar a pendência.
- O XP de "objetivo extra" tem origem derivada e não é convertido; no pior caso, o adulto ganha de
  novo um XP de objetivo extra.
- Os limites da J7: caminhos vivos ainda sem a sessão, e relatórios e missões que juntam pelo
  público do curso. Detalhe no README da frente.

## 6. Desfazer uma publicação da Jornada

As revisões do currículo são imutáveis. Para voltar atrás, publique de novo a versão anterior pelo
editor único, com motivo, comparação e conferência dos perfis. A publicação é uma só para os três
apps, e a captura preserva o que crianças e adultos já conquistaram.

## 7. Escola

O professor estuda a Jornada com a própria conta, pelos mesmos leitores (curso da Jornada no app
`escola`, com o vínculo de equipe atestado pelo Auth). A licença escolar continua fechada até a
fonte real da Etapa E (contrato e vagas do serviço das escolas).
