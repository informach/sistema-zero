# F64 — posição privada na celebração Arquiteto

Reproduzido localmente: dois testes falharam porque a liga recebida continuava
visível depois de mostrarLiga=false e porque a resposta em trânsito reaparecia
depois de sz:session-changed. Outra prova falhou: Escape não chamava onFechar.

A leitura usa apiGet/sessionFetch (SID original do documento), captura da instância
e AbortController. Valida o DTO mínimo; troca de sessão é terminal para aquela
instância. Ocultar ranking retira imediatamente o dado já recebido e cancela a
consulta. A celebração usa useModalA11y, como Faísca: foco contido, Escape e
restauração ao gatilho, com identificador único para o título.

O BFF específico confirma a sessão atual e compara seu SID com o documento antes
da consulta. Só aceita estudante; encaminha audiência kids e sinal de cancelamento,
devolve apenas divisão/posição própria e private,no-store. Contratos inválidos ou
sem colocação não inventam classificação, e recusas401/403 são preservadas.
Quatro provas BFF passaram com24 asserções. Arquiteto e Construtor passaram13/44;
exportação, liga e privacidade Hub passaram39/111. Evidência nativa adicionada ao
runner oficial: leitura com SID, Tab/Escape/retorno e cancelamento observado da
requisição retida, sem sleep para simular seu término. GREEN nativo ainda exigido.

Na fusãoa68a6d4b31, o CI achou caminho diferente entre a fixture de celebração
Faísca e seu runner (/aula-fim). Corrigido o caminho da fixture; a prova continua
exigindo os mesmos controles reais, foco, Escape e rolagem. A interface oficial
48854465200 passou nesse código, mas o CI completo não passou: não confundir as
duas baterias.

## Preparação SQL — falhas reais da bateria ampla

Institutions, execução48854458964/job150228338482: três cenários falharam no
TRUNCATE pela FK nova assignment_pedagogical_observations→assignment_students.
A bateria de isolamento já conhecia as tabelas novas; a de faixas duplicava uma
lista antiga. Ambas agora usam a mesma lista explícita de reset, sem CASCADE.
O teste continua rodando somente no banco descartável institutions_*.

Members, execução48853017254/job150223276455:854 aprovados, uma falha por exigir
statement_timeout='1s' depois de já consumir tempo físico. O teste agora lê o
intervalo numérico após cada uma das três chamadas e exige0<restante<=anterior,
começando em1000ms. Não aumenta tolerância, não amplia a janela e prova que uma
chamada com prazo maior ou omitido não reabre o orçamento.

Nesse mesmo código privado d20a945879, a bateria específica48853019381 passou
todos os13 jobs:115 SQL/563 asserções e81 focais/320. O grupo1 SQL amplo passou
1014 casos/7273 asserções, incluindo as bordas exatas P1-03 ajustadas. O grupo0
permaneceu reprovado pela expectativa fixa acima, portanto não há alegação de
SQL amplo verde nem de deploy concluído. Novas execuções devem provar a composição.

O typecheck completoa68a6d4b31 identificou três campos ainda ausentes nas fixtures:
lastCompletedAt do curso Arquiteto, continuationAction no espécime visual da
resposta Faísca e a origem da trilha do desafio. Os campos foram preenchidos;
a ação do espécime leva à fixture do player, onde a navegação real continua sendo
provada separadamente. Nenhum cast foi reintroduzido.

O mesmo CI encontrou teste instável de primeiro comentário do Hub: duas escritas
no mesmo milissegundo, com UUIDs aleatórios, eram comparadas como ordem de inserção.
Os adapters real e em memória ordenam por createdAt,id. A prova de sequência agora
fornece instantes distintos pelo clock já injetável, sem sleep ou mudança do SQL.
O cenário passou localmente1/8, mantendo a leitura única e a retirada do moderado.
