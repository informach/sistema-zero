# Diretório parental por guarda — fonte preparada

A lista de crianças acompanhadas passa a ter uma fonte própria no Auth:
`GET /auth/parents/learners` e `GET /auth/parents/learners/:id`. A lista
financeira e o seletor legado de estudo continuam com suas cercas anteriores.
Acompanhante B pode consultar uma criança sob guarda vigente sem ter comprado
o plano ou depender do login do cadastrador A. Isso não concede admissão,
licença, edição privada ou autoridade de cobrança.

O contrato Core `/family-identity/parent-directory` discrimina `legacy_profile`
e `guarded_profile`. Só o primeiro contém o cadastro privado legado. O segundo
usa o resumo de guarda já existente, com papel, permissões e admissão. Não há
conversão desse resumo em ProfileView nem preenchimento de campos ausentes.

O Auth lê os dois conjuntos no mesmo snapshot RR somente leitura, com a sessão
parental atual. O predicado legado exige custódia nula e nenhum histórico de
guarda. A guarda exige prova vigente e conta atual do responsável; o criador
histórico não participa dessa autorização. Duas consultas com limit+1, união
ordenada por UUID, página de até100 e cursor da última entrada. O prazo inclui
os registros de lookahead, inclusive quando só aparece legado na página.

Gateway, serviço e composição reais estão ligados. Os dois BFFs privados
exigem a sessão própria do documento, validam resposta/alvo/página e não
transformam404 desconhecido em ausência. A mesma SessionUnavailableError
continua exportada pelo módulo de sessão; a borda parental a traduz em503,
preservando abortos e relançando erros inesperados.

O leitor SSR usa o Gateway readonly e a sessão da request; o coletor percorre
todas as páginas ou falha sem publicar resultado parcial. Não há cache global
de nomes nem truncamento em100. O shim Kids está preparado, mas as páginas
reais e seus relatórios ainda não o consomem: **048003 continua aberta**.

Provas dirigidas locais: SQL real parental11 testes/137 asserções; BFF e SSR15/87;
regressão de oito transportes parentais75/481; contratos Core13/69; Gateway3/160;
HTTP/Auth145/620. A regressão familiar anterior à última prova de lookahead teve
364/2004; a prova adicional teve1/4. Não somar essas execuções como uma única
suíte. Revisões independentes somente leitura: um achado de sessão corrigido,
revisão final sem novos achados. Tipos e SQL completos do SHA publicado continuam
obrigatórios no GitHub.

Plano do percurso completo:
[diretório e navegação parental](../../superpowers/plans/2026-12-02-diretorio-parental-canonico.md).
As próximas unidades são acompanhamento pelo sujeito infantil, páginas/menu e
fronteiras de seleção. Nenhum backfill real, remoção de A, limpeza de testes,
ativação V2, aceite de A7/A8 ou conclusão da P1-02 decorre desta preparação.
