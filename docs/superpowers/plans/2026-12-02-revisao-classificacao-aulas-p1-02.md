# Revisão e operação A1+A2 etapa1 — coordenação

Entrega f4216447a, base fb56cd126. P1-02 aberta; etapa2/P1-10 não iniciadas.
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
  snapshot, mesmas11fontes/ordem, por grupo/kind. Só muda account_id SQL NULL
  em lesson_evidence/studio_submissions; nenhum outro campo.
- [x] Comparar rawHash à captura e ambas as leituras pós-efeito ao esperado
  original, inclusive quando fills=0. Não recalcular esperado depois da espera.
- [x] Corrigir mensagem do Admin sobre POST com resposta perdida: não afirmar
  que itens sem recibo não foram enviados. Reabrir/conferir sem pressupor ausência.
- [ ] Revisão independente do delta, SQL+regressão pertinentes; tipos/build
  somente GitHub. Publicar um bloco completo, sem microcommits por teste.

## Implantação e operação

- [ ] Gates do SHA corrigido; relançar job de implantação com baseline verificado,
  conferindo se precisa de retry transitório limitado da leitura do GitHub.
- [ ] Conferir SHAs Members/Gateway/Admin e Auth; journal real é
  drizzle.members_migrations, com hash/carimbo0204/0205 e tabelas/coluna.
- [ ] Sessão admin regular real; captura/prévia pelo Admin, adultos primeiro,
  depois crianças com confirmação explícita. Nenhuma prova Auth/JWT inventada.
- [ ] Registrar cobertura inicial/final, coortes e revisões justificadas; medir
  coorte real, sem alargar janela2s ou esconder503. Reabrir mesma captura quando
  houver mais1000aulas/sujeito antes de avançar cursor; conferir restos globalmente.
- [ ] Liberar etapa2 somente após cobertura qualificada. Não habilitar writers
  nativos, remoçãoV2, fontes de acesso ou P1-10 por esta classificação.

Sem concessão/cobrança/envio ou alteração de produção. Ajustes são da coordenação;
a implementadora não precisa refazer a etapa nem receber os achados para corrigir.

Fonte corrigida e revisada sem novos achados. SQL16/111 e regressão conjunta
com armazenamento290/1331 verdes; serviço/rotas/proposta14/114, Admin7/45 e
Gateway2/48 verdes. Admin inclui reprodução de51adultos/dois lotes/ACKperdido.
Snapshot0205 comparado à0204: só coluna/CHECK esperados, nenhum outro objeto.
Sessão administrativa real encontrada no navegador da staging; sem necessidade
de fabricar autoridade. Gates/publicação/operação ainda pendentes.
