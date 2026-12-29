# ADR008 — conversas por sujeito, com preservação de histórico

Decisão de implementação da P1-02, dentro do escopo autorizado. Não autoriza
cutover operacional ou alteração de dados produtivos. Complementa a ADR007.

## Problema e evidência

O repositório atual identifica contexto por `userId/contextType/contextRef`.
Índice UNIQUE, advisory e lookup omitem o namespace. Um teste com PostgreSQL
descartável e migrations oficiais reproduziu duas identidades com o mesmo UUID
recebendo a mesma conversa de recuperação do Pinta: RED, 0/1.

O preflight somente leitura de 01/12/2026, 08:07 UTC, encontrou 14 conversas Kids
e 28 mensagens em produção. Duas conversas não têm `accountId` histórico.
Staging tem seis conversas e sete mensagens. O relatório contém apenas
contagens e definições de índices; não classifica a propriedade dos registros.

Acrescentar `audience` a uma consulta não corrige a chave física. A evolução
também precisa distinguir sujeito, origem histórica, autor e autoridade atual.
O namespace não pode ser inferido pela vitrine Kids, que também possui área do
responsável, nem pelo catálogo atual ou igualdade de UUIDs.

## Decisão

Criar armazenamento canônico para conversas, mensagens e watermarks da equipe.
Usar o UUID real do sujeito com `subjectKind`, e guardar a origem histórica em
campo separado, sem FK para o login do criador. Preservar os IDs existentes de
conversas/mensagens na migração qualificada. Não gerar uma identidade substituta.

A conversa também guarda a vitrine explicitamente. Um adulto responsável pode
usar o espaço Kids sem se tornar `learner_profile`. O perfil infantil só usa a
vitrine Kids. Unicidade contextual e advisory usam a mesma chave completa:
`subjectKind/subjectId/audience/scopeKey/contextType/contextRef`. Conversas gerais
continuam independentes. `scopeKey` delimita o contexto operacional real; não é
identidade, licença ou autorização. O contexto pessoal existente é `profile`;
execuções/oficinas futuras usam seus próprios identificadores reais quando
forem implementadas, sem reutilizar o contexto pessoal para misturar turmas.

Mensagens conservam autoria, texto, fala transcrita, contexto de ajuda e datas.
Workflow, ordem, paginação, watermarks do aluno e da equipe continuam fatos
distintos. Um nonce já aceito exige o mesmo corpo inteiro, inclusive marca de
fala, contexto, autoria e conversa; um conflito não altera leitura ou ordem.
Uma sequência por conversa é a chave de paginação e leitura, preservando a
distinção entre mensagens recebidas no mesmo instante. A migração atribuirá essa
sequência pela ordem histórica `(createdAt,id)`, conservando os timestamps SQL
originais, inclusive microssegundos. Datas de apresentação não são cursores.

O novo armazenamento não recebe dual writer ou fallback por request. Portas de
aprendizagem exigem contexto Auth; prévias, responsáveis, equipe e jobs terão
autoridades próprias por finalidade. O histórico do criador não dá permissão
de ler a conversa, e retirar esse login não apaga a conversa da criança.

## Por que outro armazenamento

O índice atual é produtivo. Sua substituição online precisaria de operação
`CONCURRENTLY` e adoção consistente pelo histórico Drizzle. A migração ordinária
transacional atual não oferece esse fluxo. Não editar snapshot/journal, marcar
DDL fictício como aplicado ou deixar índice essencial fora do schema declarado.

Novas tabelas permitem índices declarativos gerados, CHECKs e uma chave final
explícita. O custo inclui uma migração auditada do histórico e conversão de todos
os consumidores; isso é parte do corte obrigatório, não compatibilidade permanente.

## Migração e corte obrigatórios

1. Gerar apenas tabelas/índices novos pelo CLI oficial. Nenhuma mudança nos
   índices ou fatos antigos nesta preparação. Qualificar upgrade populado e SQL.
2. Preparar importador com coorte congelada, proveniência comprovada, checkpoint,
   hash e conferência de igualdade. Copiar os mesmos IDs e precisão de datas.
   Não reconstituir timestamps de microssegundos por conversão JS que os trunque.
3. Resolver as origens ausentes por evidência histórica qualificada. Sem prova,
   preservar e manter revisão explícita; nunca preencher com o responsável atual.
4. Converter juntos rotas, serviços, broadcasts, contagens de resposta de entrega,
   relatórios, badges, webhooks, jobs e purga. Guardas de equipe e responsáveis
   usam finalidades próprias; não fabricar StudySID para ler essas tabelas.
5. No corte, impedir novas mutações antigas e drenar requests/workers. Aplicar o
   delta final, reconciliar contagens/conteúdo/órfãos e ativar o conjunto canônico.
6. Manter as tabelas antigas inicialmente inativas para auditoria. Retirá-las
   após reconciliação e qualificação operacional. Rollback após novas escritas
   canônicas exige migração reversa explícita; não retornar ao writer legado.

P1-02 não termina com as tabelas ou o repositório preparados. Exige o fluxo
integrado, remoção adulta V2 preservando a criança, encerramento infantil,
consumidores completos e experiência dos responsáveis. A reconciliação do
journal produtivo de Members permanece gate separado da P1-20.
