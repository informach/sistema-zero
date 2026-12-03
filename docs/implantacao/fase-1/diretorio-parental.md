# Diretório parental por guarda — fonte e percurso preparados

## Páginas e navegação

Início, Família, ficha e o redirecionamento antigo do Acompanhamento agora
consomem o diretório parental. A ficha ramifica antes da lista financeira:
guarded_profile segue para GuardedChildClient e o dashboard próprio do Members;
legacy_profile conserva o fluxo antigo comprovado. Os testes das páginas reais
com transporte controlado cobrem B sem compra, dependência financeira fora e
revogação antes do relatório. Ainda não são uma prova ponta a ponta com Auth real.

O menu percorre todas as páginas, usa só identidade/avatares autorizados e não
guarda nomes em variáveis globais. Desmontagem ou troca de sessão/storage aborta
a consulta e limpa o estado; uma resposta tardia não repõe nomes. Fotografias
legadas são consultadas somente para entradas positivamente legadas.

O resumo por guarda nunca é convertido em ProfileView. As abas seguem as
permissões; dados privados são buscados somente pelo principal com
organize_activities. ProfileForm tem modo canônico explícito, com o cadastro real
do Auth; não fabrica nascimento, telefone ou escolhas de participação. Uma
resposta legada incompatível com a entrada guardada pede nova navegação. A ação
de arquivar continua restrita ao legado comprovado.

Trocar alvo ou namespace desmonta formulário e nonces. Revisão complementar
encontrou ACK de PATCH antigo ainda redirecionando sobre a criança seguinte;
RED real confirmou. A instância invalida suas continuações sincronamente ao
desmontar ou trocar sessão: não navega, publica toast ou inicia contingência
depois disso. Uma escrita aceita continua válida no servidor; não há rollback
presumido. A chave do comando também inclui profileId.

Acompanhamento não é consumo financeiro. Perfis guardados não entram no
contador legado de vagas nem no guia de primeiro perfil. A entrada independente
“Adicionar pela família” continua levando à fonte/família autorizada pelo
servidor. Limite familiar do jogo e créditos legados não são atribuídos a todas
as crianças guardadas: esses domínios ainda precisam de suas fontes qualificadas.

O dashboard mostra fatos locais, ausência de agregado e recortes explicitamente;
não preenche falhas com zeros nem inventa ranking/jogos/cobertura. Gerenciar
limites não busca uso sem read_progress; consentimentos continuam independentes.
Mantidos ParentShell, kids-carta, fontes, tokens, avatares e componentes existentes.
Prova visual com navegação Família→ficha e Início em320/390/768/1280 integra
o workflow de interfaces e teve a etapa executada/inspecionada como registrado
abaixo. Ela usa transporte controlado e não substitui aceite contra Auth/Next implantados.

A etapa visual de5547762a4 passou no job143207287318/run46806963926. As capturas
Família320/1280, Progresso320/768, Permissões390 e Início1280 foram baixadas e
inspecionadas, com identidade e legibilidade preservadas. O artifact15568299058
foi conferido por SHA25667c16a578eeaf5672b44358e88e9c4587b937f96d3cfdc7635f9459fb8ea177c.
O workflow inteiro falhou posteriormente porque a fixture de criação ainda
recusava o novo endpoint do menu; corrigida, exige nova execução completa.

**048003/A7/A8/P1-02 continuam abertas.** Permanecem fontes externas do relatório,
seletores financeiros/de inscrição, prova ponta a ponta, regularização etária,
corte A1+A2 e gates de remoção. O roteiro remoto A→B/limpeza não foi executado.

## Fonte e transporte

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
de nomes nem truncamento em100. O shim Kids e as páginas descritas acima estão
preparados: **048003 continua aberta até o aceite integrado**.

Provas dirigidas locais: SQL real parental11 testes/137 asserções; BFF e SSR15/87;
regressão de oito transportes parentais75/481; contratos Core13/69; Gateway3/160;
HTTP/Auth145/620. A regressão familiar anterior à última prova de lookahead teve
364/2004; a prova adicional teve1/4. Não somar essas execuções como uma única
suíte. Revisões independentes somente leitura: um achado de sessão corrigido,
revisão final sem novos achados. Tipos e SQL completos do SHA publicado continuam
obrigatórios no GitHub.

Plano do percurso completo:
[diretório e navegação parental](../../superpowers/plans/2026-12-02-diretorio-parental-canonico.md).
As próximas unidades são fontes externas, qualificação do percurso e
fronteiras de seleção. Nenhum backfill real, remoção de A, limpeza de testes,
ativação V2, aceite de A7/A8 ou conclusão da P1-02 decorre desta preparação.
