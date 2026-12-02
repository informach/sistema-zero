# Agendamento das remoções adultas confirmadas

Correção046005 pela coordenação. Não habilita o worker V2 nem requalifica
namespace, cercas dos peers ou retenção/finalização das outras issues046.

Auth0050 foi gerada oficialmente e adiciona somente adult_removal_execution:
metadados 1:1 com a operação imutável, FK restrita e sem FK para conta/perfil.
Nenhuma confirmação, propósito ou recibo existente foi alterado. Não há
backfill de aprovação nem materialização de criança ou efeito comercial.

Atualização02/12: a0050 original nunca foi aplicada em staging/produção. O trecho
não aplicado0049/0050 foi regenerado oficialmente para separar índices ativos
da transação. A tabela de agendamento agora entra pela
0049_family_requests_and_removal_schedule; originais arquivados e hashes
recusados pelo runner. Seguir o [guia vigente](migracao-auth-indices-operacionais.md).

O worker reivindica uma operação devida por vez. SELECT usa alias SQL explícito
e FOR UPDATE OF/SKIP LOCKED; ordena próxima tentativa/ID, exclui finalizadas,
review e lease vigente. Casos sem metadados começam pelo confirmedAt real.
Lease de120s tem token e contador. Nenhum HTTP ocorre sob locks SQL. Erros de
conflito/revisão ficam observáveis em review; demais recebem backoff de1min até
1h. O estado de revisão não é reaberto automaticamente; regularização e retomada
administrativa precisam de fluxo auditado e da qualificação operacional restante.

Resultado só modifica a tentativa com token/contador correspondentes. A
transação trava a linha, confere o lease original depois da espera e após o
UPDATE, com timeout restante e rollback em expiração/recuo de relógio. Não
renova prazo para aceitar resposta antiga. Conclusão exige recibo final do
mesmo alvo/propósito; metadados nunca são prova de remoção ou autorização.

No ciclo, falha ao salvar metadados interrompe o processamento; ausência de ACK
não é sucesso fictício. Logs usam operação/código normalizado, sem mensagem
de erro, motivo ou dado infantil. A parada é conferida antes de cada claim e
antes de efeitos. O antigo listPending é apenas leitura diagnóstica; não é
mais a seleção usada pelo worker.

Provas locais: seis testes PostgreSQL reais/32 asserções para mais de um lote,
cinco permanentes antes do sexto elegível, reinício, claims simultâneos,
lease expirado/token antigo, backoff, parada e relógio. P2 de janela foi
reproduzido com lock real e expiração após UPDATE (RED2/2), corrigido com
rollback e revisto novamente sem achado. Arquivo SQL completo292/1551 passou.
Pares controlados e identidades sintéticas apenas no banco descartável local;
nenhuma purga remota/produtiva ou ativação. Tipos/SQL GitHub e rollout do novo
SHA continuam pendentes. P1-02 e os demais bloqueios046 permanecem abertos.
