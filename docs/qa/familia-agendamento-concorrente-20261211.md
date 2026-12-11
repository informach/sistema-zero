# Reivindicação concorrente de remoções

F46 da revisão integral. A bateria real48744591359/ea0168 expôs duas réplicas com
o mesmo operationId. O agendamento só organiza confirmações já existentes; ele
não autoriza purga nem substitui recibos dos serviços.

O SELECT usava LEFT JOIN para ler o lease e FOR UPDATE SKIP LOCKED apenas na
operação. O primeiro worker não alterava essa linha da operação. Se ele publicasse
o lease depois de o segundo abrir seu snapshot e antes de o segundo obter o lock,
o segundo continuava vendo o JOIN antigo e sobrescrevia o lease pelo upsert.

A reprodução isolada mantém o SQL real. Uma política temporária de SELECT no banco
descartável pausa a consulta após abrir o snapshot; outra conexão publica o lease;
o primeiro SELECT prossegue com os fatos antigos. O cenário anterior falhou em
259ms no run48746522564/b7a614/job149851415579: o segundo worker recebeu um claim
e substituiu o token vigente. Não há espera baseada em tempo presumido: o teste
confere o bloqueio real em pg_stat_activity.

A publicação do lease agora depende de CAS na linha atual: estado pendente, próximo
horário elegível, lease ausente/vencido, contador válido e ausência de finalização.
O contador vem do RETURNING. Um candidato disputado é excluído da próxima seleção,
com snapshot fresco e até25 candidatos; concorrência não cria loop ilimitado nem
novo prazo. Os mesmos recibos e verificações de finalização continuam obrigatórios.

A correção622391 passou na reprodução isolada e na cadeia SQL no
run48747391305, na frente de continuidade. Foi transplantada com seu teste para a
integração geral sem trazer F08/F17 ou migrações. Nesta árvore, e6f093/run48749052395
passou os sete cenários de agendamento,37 asserções,5,08s, e os tipos completos do
Auth. O workflow dirigido foi retirado após a coleta. Gates globais e publicação
da correção continuam necessários.
