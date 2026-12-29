# Runtime de staging — preparação e publicação do SDK

A imagem0d087ab34b296ac773c79c094acdb6938197814d passou na qualificação nativa
49040482173, no CI completo49040485517 e nos cinco cenários49042943710, incluindo
20execuções corretas. A correção de contato3D foi promovida à staging sem código privado.

O deploy49044242184 parou em READ_ONLY ao ler metadados R2, antes de publicar Worker
ou imagem. A leitura OAuth independente confirmou o catálogo anterior791b5c… com
bytes corretos, mas não encontrou o catálogo preparadoeb602b… nem seu marcador9953da….
O erro do CI descartava stderr; portanto ainda não distingue acesso recusado de objeto
ausente. A primeira leitura no CI era do catálogo anterior, que existe no acesso local.
Não atribuir o insucesso exclusivamente à ausência dos novos objetos.

O plano anterior fixava fonte3b875a… de outra linha, que não é ancestral desta candidata.
A preparação oficial49045177507 usou a imagem aprovada0d087 e produziu outro SDK:
distribuiçãoa0ab217c…, manifestob874614b…, catálogoed5bd7f7… e políticafb64348b….
Somente o descriptor de staging, o catálogo Members gerado e o seletor desse ambiente
foram atualizados com os bytes oficiais. Configuração e plano de produção permanecem.

O pipeline publica distribuição, marcador e catálogo imutáveis antes de trocar o Worker.
A origem do SDK é fixada independentemente de uma imagem3D posterior, com imagem nativa
aprovada, tentativa exata e ancestralidade; curadoria isolada não qualifica uma imagem.
Os SDKs anteriores continuam retidos. Gates de CI, bindings e versão ativa permanecem.
A preparação é executável sem credenciais na branch interna; não publica nem ativa dados.

Falhas operacionais agora expõem somente uma categoria fixa, nunca corpo do provedor,
token, URL ou mensagem privada. Tipos dos scripts de publicação entram no CI e no deploy.
Testes locais de contrato, sigilo, imutabilidade e ordem passaram; nova qualificação
completa e publicação efetiva ainda são necessárias. Não foi alterado segredo existente.
