# Prazo físico do produtor factual das coortes

F35. O teste com PostgreSQL real usa seu próprio banco GUID e as migrações oficiais, sem consultar ambientes publicados. O logger local pausa2100ms antes de transmitir o primeiro `set_config`. O relógio civil permanece fixo. O `statement_timeout` ainda não cobre essa pausa: medir somente o relógio civil permitia devolver um snapshot tardio.

RED: SHA8af04ff2cd, workflow48679329687, job149625690267. A leitura retornou sucesso; o teste falhou após2129ms por ausência de recusa, sem erro de schema, conexão ou fixture.

GREEN: SHA6daaf3fade, workflow48679963854, job149627890089. O mesmo teste passou, recusando a operação pelo erro `RANKING_COHORT_FACTS_UNAVAILABLE` e sem resposta parcial. O produtor usa agora `createAuthorityWindow`, o mesmo relógio civil/monotônico do Core: herda o prazo original, calcula orçamento restante antes das instruções e confere novamente após commit. O schema da janela também é compartilhado.

O consumidor já conferia sua própria identidade com prazo monotônico; não houve demonstração de exposição a usuário. O achado é o descumprimento do prazo do produtor e a execução desnecessária após sua validade. O teste é permanente. Os workflows temporários foram retirados após a coleta das provas. Os resultados não substituem SQL completo, tipos e CI acumulado da árvore final.
