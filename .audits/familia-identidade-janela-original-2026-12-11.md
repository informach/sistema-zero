# F61 — fonte da identidade histórica fora do prazo

Depois de corrigir a decisão F59, a revisão chegou ao seu produtor de armazenamento
no Auth. DrizzleLearnerStorageRepository ainda duplicava o controle temporal pelo
relógio civil. O orçamento por instrução não limitava a espera entre leituras.

RED PostgreSQL real13561c1253, workflow48841640466, job150183077119:477 testes
aprovados e uma falha. O teste primeiro resolve a mesma identidade com sessão,
perfil, guarda e banco reais; depois segura somente a fonte de suporte por2100ms
com relógio civil parado. A identidade ainda foi entregue, causando a falha esperada.
O transporte da fonte é controlado: não se alega aprovação real de suporte.

A correção usa readAuthSnapshot, o mesmo leitor RR/janela civil e monotônica de2s,
com orçamento SQL restante e conferência após o commit. Removidos o relógio e a
transação duplicados. Cada leitura reaproveita o prazo original, estreitado pela
sessão, autorização e marco civil futuro. O contexto de suporte recebe o mesmo
beforeRead dos dois consumidores, inclusive imediatamente após esperar sua fonte;
não começa outra janela antes de ler o perfil/guarda ou a proveniência.

GREEN SQL e regressões de suporte e64578e1a1/48842588519/job150186456678:
483 testes/3180 asserções em11 arquivos, zero falhas; inclui a espera real de2140ms
antes recusada incorretamente. Os17 focais da composição também passaram. Biome dos
três arquivos passou. Tipos posteriores continuam obrigatórios. O fato financeiro,
a identidade e o criador histórico mantêm
seus contratos. Não corrige por si só o corte da licença, o histórico adulto ou a
recuperação excepcional F08/F17; esta candidata ainda não foi publicada.
