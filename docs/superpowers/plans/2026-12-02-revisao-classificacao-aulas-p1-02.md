# Revisão e operação A1+A2 etapa 1 — coordenação

Entrega f4216447a, base fb56cd126. P1-02 aberta; etapa 2/P1-10 não iniciadas.
CI46896331611 passou16 jobs e ci; deploy falhou antes do Railway por502 ao
consultar jobs46866229637. Não dispensar baseline/gates nem fazer deploy direto.

## Achados reproduzidos

1. Leitura/replay aceita assignment trocado, effect adulterado/duplicado e versão
   do ator alterada com a mesma cardinalidade. Falta ligar comando ao request_hash
   e selar o resultado imutável completo.
2. Escritor real DrizzleVideoPositionRepository altera posição durante INSERT
   de binding pausado. Quantidades/proveniência iguais fazem aceitar hash novo
   como baseline. Falta comparar com o único pós-estado autorizado.

RED PostgreSQL10pass/5fail, incluindo barreira SQL e escritor real, sem mock de
transporte. Não é o limite documentado de escrita posterior ao commit.

## Correção da causa

- [x] Reconstruir comando e conferir request_hash. Validar UUIDs/contagens/hash e
  correspondência exata, sem duplicação, de assignments↔effects.
- [x] result_hash versionado da projeção imutável completa (autoria/SID/versão/
  janela, identidade, referências, comando e efeitos). Não usar estado atual para
  validar recibo histórico, nem reescrever seu hash no replay.
- [x] Members0205_soft_jocasta gerada só para result_hash+CHECK pelo db:generate.
  0204 publicada permanece intacta. Preflight readonly02/12: Members9376,
  tabelas0204 ausentes, zero decisões; schema-only NOTNULL sem default/backfill
  é aplicável à cadeia vazia0204→0205. Se houver decisões não qualificadas em
  outro ambiente, parar: não selar dados antigos como se fossem comprovados.
- [x] Um statement pré-binding calcula rawHash E expectedAfterHash no mesmo
  snapshot, mesmas11 fontes/ordem, por grupo/kind. Só muda account_id SQL NULL
  em lesson_evidence/studio_submissions; nenhum outro campo.
- [x] Comparar rawHash à captura e ambas as leituras pós-efeito ao esperado
  original, inclusive quando fills=0. Não recalcular esperado depois da espera.
- [x] Corrigir mensagem do Admin sobre POST com resposta perdida: não afirmar
  que itens sem recibo não foram enviados. Reabrir/conferir sem pressupor ausência.
- [x] Revisão independente do delta, SQL+regressão pertinentes; tipos/build
  somente GitHub. Publicar um bloco completo, sem microcommits por teste.

## Implantação e operação

- [x] Gates do SHA corrigido ceba6c387: tipos 46924502504, SQL 46924502481,
  interfaces 46924503031 e17 jobs, incluindo ci, em46924502736 aprovados.
  Log do Auth confirma P102_TEST_REQUIRED=1 e os cinco cenários executados;
  log Members confirma adulterações do recibo e escritor real recusados.
- [x] Implantação46924502736/job 143645940837 pelo fluxo oficial com baseline
  verificado. Não disparar em paralelo nem publicar documentos durante a onda.
- [x] Conferir SHAs Members/Gateway/Admin e Auth; journal real é
  drizzle.members_migrations, com hash/carimbo0204/0205 e tabelas/coluna.
- [x] Sessão admin regular real; captura/prévia pelo Admin, adultos primeiro,
  depois crianças com confirmação explícita. Nenhuma prova Auth/JWT inventada.
- [x] Registrar cobertura inicial/final, coortes e revisões justificadas; medir
  coorte real, sem alargar janela de 2 s ou esconder503. Reabrir mesma captura quando
  houver mais1000aulas/sujeito antes de avançar cursor; conferir restos globalmente.
- [x] Liberar etapa 2 somente após cobertura qualificada. Não habilitar writers
  nativos, remoção V2, fontes de acesso ou P1-10 por esta classificação.

Sem concessão/cobrança/envio ou alteração de produção. Ajustes são da coordenação;
a implementadora não precisa refazer a etapa nem receber os achados para corrigir.

Fonte corrigida e revisada sem novos achados. SQL16/111 e regressão conjunta
com armazenamento290/1331 verdes; serviço/rotas/proposta14/114, Admin7/45 e
Gateway2/48 verdes. Admin inclui reprodução de51adultos/dois lotes/ACKperdido.
Snapshot0205 comparado à0204: só coluna/CHECK esperados, nenhum outro objeto.
Sessão administrativa real encontrada no navegador da staging; sem necessidade
de fabricar autoridade. Gates/publicação/operação concluídos na staging.

Resultado: 19 pessoas/91 vínculos;9 adultos/16 vínculos e 7 crianças/55 vínculos
classificados com confirmação das crianças. Três inativos/20 vínculos remanescentes,
todos com needs_review e motivo persistido.71 vínculos únicos confirmados,
7 canônicas coerentes,8 origens de evidências preenchidas, zero entregas preenchidas,
19 decisões/heads e zero selos inválidos. Coorte 19 medida em 370 ms para a prévia;
27 pedidos administrativos200, sem resposta 503. Limite de200 pessoas não aferido aqui.
Evidência em docs/implantacao/fase-1/evidencias/2026-12-02-classificacao-aprendizagem.json.
Repasse da etapa 2 registrado; P1-02 continua aberta, P1-10 parada. Writers antigos
podem produzir fatos novos: nova conferência obrigatória antes do corte da etapa 2.

## Reconciliação tardia antes do repasse

Às 18:23 UTC, a nova conferência encontrou uma navegação criada depois da
classificação inicial: quatro sujeitos/21 vínculos pendentes. A captura
`79f4ee4b-975f-4134-b13c-553836720948` mostrou somente uma aula nova de criança
ativa e já canônica, além dos três inativos conhecidos. A aula foi vinculada
com nova confirmação explícita e CAS do recibo anterior, sem outro perfil ou
preenchimento de origem.

Conferência final às 18:26 UTC: 72 bindings únicos (16 adultos/56 infantis),
20 decisões, 19 heads, sete canônicas distintas, oito origens de evidências
preenchidas e zero selos inválidos. Permanecem somente os três inativos com
20 vínculos e justificativas persistidas. A etapa 2 continua liberada, conforme
a prioridade confirmada pela usuária. A existência desse fato tardio reforça
a obrigação de reconciliar novamente no corte dos writers antigos.
