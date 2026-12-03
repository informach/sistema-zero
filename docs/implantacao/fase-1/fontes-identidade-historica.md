# Fontes de identidade para revisão do histórico

P1-02 em implementação. O produtor Auth privado está registrado e o consumidor
Members está preparado, sem DI. O ledger de classificação também está preparado;
sua integração operacional e a importação continuam pendentes.

`POST /auth/internal/learning-history-identities` recebe a conta/SID próprios do
operador e de 1 a 200 UUIDs únicos. Confere sessão regular, senha definida, papel
atual admin/superadmin e ausência de remoção/revogação. Não aceita sessão Kids,
desktop ou impersonação. A consulta de sessão é compartilhada com o produtor de
equipe, preservando os mesmos predicados reais do banco.

Para cada UUID, devolve separadamente conta, perfil e pedido original de criação,
com ausências explícitas. Adulto e criança podem coexistir com o mesmo UUID.
Se o criador registrado no perfil divergir do pedido original, ambos os fatos
permanecem visíveis; a inspeção não escolhe um deles nem usa o guardião atual
como substituto. Presença/ausência de perfil e vitrine Kids não qualificam
automaticamente a propriedade de uma conversa histórica.

Os fatos incluem somente IDs, datas de criação exatas, status/versões mínimos e
sinal de remoção da conta. Não incluem nome, e-mail, nascimento, telefone, senha
ou composição financeira. Datas são formatadas no SQL em UTC com seis dígitos;
o hash canônico dos fatos conserva diferenças de microssegundos. Esse hash
identifica o conteúdo examinado; não é assinatura de autorização de importação.

A leitura usa um snapshot somente de leitura que contém sessão e fontes. A
janela começa antes da transação, dura no máximo dois segundos e respeita a
expiração real da sessão. Após conhecer esse prazo, reajusta também o timeout
da consulta de fontes. Confere o prazo depois da projeção; indisponibilidade ou
timeout não retornam fatos. A rota exige token interno configurado, recusa Bearer
e headers x-auth-* e responde no-store. Não possui rota pública no Gateway.

Cinco testes SQL novos cobrem UUID compartilhado, A como origem com guardião B,
ausência, pedido original e divergência, marca de remoção, papéis/sessão atuais,
privacidade, microssegundos, contrato S2S, prazo e timeout real da sessão curta.
Regressão consolidada:195 SQL/928 asserções; foco novo+equipe10/63;
HTTP135/524; Core18/45 em três arquivos, incluindo3/16 do contrato novo.
Revisão independente sem novos achados. Nenhuma migration ou dado operacional
foi alterado; Auth0044 e Members0191 permanecem imutáveis.

Antes da composição, confirmar o produtor implantado com este contrato. O
consumidor confere pedido, operador, seleção, fatos, hash e janela. Captura o
pedido antes da rede e mantém os fatos profundamente congelados durante a
operação; uma mutação externa não troca criador ou amplia validade. Reconsulta
o Auth em cada operação, sem transformar falhas ou negativas em ausência de
conta/perfil. Inconsistência de contrato/hash, relógio ou prazo retorna
`LEARNING_HISTORY_SOURCE_UNAVAILABLE`,503. Não foi composto ou usado em dados
operacionais. Gateway novo6/32 e regressão de três gateways37/99 passaram;
revisão independente sem novos achados. Sem DDL ou nova rota de consumidor.

O ledger de classificação registra evidência e decisão explícitas por item, conservando
conflitos e casos insuficientes em revisão. O snapshot atual não recria prova
original que já tenha desaparecido. Sem classificação automática, aplicação
real ou fechamento da P1-02/021001 por este componente. Regras, provas e limites
em [classificacao-conversas.md](classificacao-conversas.md).
