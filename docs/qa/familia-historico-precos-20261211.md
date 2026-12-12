# Histórico comercial: preparar o cenário e medir a leitura

A integração a3b5385ce6 passou no CI completo48772134761, nos tipos48772145780 e na
interface48772151735. A suíte SQL48772140288 falhou em Catalog, job149938730146:
66 casos passaram; o histórico ultrapassou5s aos5608,95ms antes de terminar a preparação.
A consulta interrompida buscava uma revisão durante createDraft; afterAll fechou a conexão,
gerando o erro secundário CONNECTION_ENDED. Não houve uma falha de asserção de paginação.

O cenário fazia25 criações/publicações e50 registros de aceite pela implementação real antes
de consultar duas páginas. Essas ações preparatórias agora ficam no beforeEach do grupo
específico, com o mesmo orçamento60s usado para preparar o banco real. O caso de leitura
continua com o limite padrão5s. Nenhum timeout de produção ou do caso foi ampliado e nenhuma
publicação/validação foi substituída por linhas artificiais. Permanecem as mesmas asserções
sobre25 revisões,26 eventos, head25, continuidade20+5/20+6 e cursor UTC6.

Os recibos fixture.family_price_history e read.family_price_history separam a duração da
preparação da duração das duas leituras. Esses tempos pertencem ao PostgreSQL descartável
do runner; não comprovam latência de staging. A qualificação SQL remota dessa alteração
ainda precisa terminar. O rollout continua condicionado aos quatro gates do SHA exato.
