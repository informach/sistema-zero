# Fontes atuais de sessão e certificado — P1-02

O Auth publica três fontes privadas: `/auth/internal/own-regular-session`,
`/auth/internal/own-parent-session` e `/auth/internal/learner-certificate-identity`.
Todas exigem o token interno configurado, recusam Bearer e X-Auth de navegador,
usam `private, no-store` e conservam o prazo original de até dois segundos desde
antes da obtenção da conexão. Não concedem licença nem criam guarda, família,
perfil, progresso ou premiação.

A sessão regular exige o SID da própria conta ativa e um refresh normal vivo,
sem perfil, rotação, revogação, suporte ou desktop. Seu prazo considera a família
e o último refresh normal ainda vivo, com o mesmo predicado usado para existir.
A prévia da equipe compartilha essa leitura e acrescenta papel atual e senha
preparada. A sessão parental usa o contexto parental factual e pode existir antes
da primeira criança; não depende do principal financeiro ou de licença.

O certificado infantil usa a sessão de estudo, aparelho, grant e custódia atuais.
Lê nome e confirmação no mesmo snapshot. A conta autorizadora pode ser B e o
criador histórico continuar A, inclusive após a exclusão física de A. Nome não
confirmado continua não confirmado: a existência de acesso não confirma identidade.
O consumidor precisa correlacionar o pedido e conferir o prazo no retorno e até
a gravação do certificado. Nome privado não deve entrar em logs ou perfil público.

Provas dirigidas em PostgreSQL real: OwnRegular/OwnParent e regressões de equipe
21 testes/132 verificações; certificado 3 testes/25 verificações, incluindo remoção
física de A, manutenção de B, sessão parental incorreta, revogação e vencimento
durante a leitura. Bases GUID descartáveis removidas. Revisão independente das
fontes de sessão não encontrou bloqueadores. Isso não conclui a P1-02: consumidores,
corte dos escritores, aceite integrado e conferência da staging permanecem abertos.
Não houve operação em produção, cobrança, bolsa ou mensagem real.


Após integrar as três fontes, o CI encontrou o limite TS2590 na composição do
servidor: a cadeia de plugins opcionais multiplicava uniões de rotas. A composição
passou a registrar cada plugin opcional independentemente, como já faziam as
rotas de autoridade familiar. Nenhuma asserção ou supressão de tipos foi adicionada.
A suíte HTTP completa passou 146 testes/645 verificações, incluindo as três fontes
montadas juntas e a ausência de propagação do guard privado para health/login.
A bateria SQL conjunta das fontes e regressões passou 24 testes/157 verificações.
O novo SHA ainda precisa confirmar o typecheck no GitHub.
