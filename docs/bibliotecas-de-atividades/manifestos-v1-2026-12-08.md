# Manifestos de bibliotecas — V1

O manifesto transporta a proposta pedagógica e a configuração dos desafios em um arquivo JSON.
A importação cria ou atualiza rascunhos do Sistema Zero; depois dela, a equipe continua usando
o editor normal do Admin. Cores, fontes, componentes, apoios de interação e navegação pertencem
à plataforma. O arquivo não transporta um tema visual nem uma aplicação externa.

## Os dois formatos

| Arquivo | Onde importar | O que contém |
| --- | --- | --- |
| Biblioteca completa (`kind: "library"`) | Lista de bibliotecas ou biblioteca aberta | Nome, endereço, descrição, referência curricular e até 50 atividades |
| Atividade individual (`kind: "activity"`) | Biblioteca de destino aberta | Uma atividade, suas variantes, etapas, critérios e orientações |

Os pilotos prontos estão em [manifestos-bibliotecas/](../aulas-interativas-tecnico/manifestos-bibliotecas/README.md): três bibliotecas, uma por perfil
Explorador, Construtor e Inventor, e nove arquivos de atividades individuais. Os desafios usam
os três formatos interativos nativos: organizar passos, percorrer uma malha e descobrir padrões.

## Como usar no Admin

1. Abra **Conteúdo → Bibliotecas**. Para criar uma biblioteca a partir de um arquivo, abra a
   importação na lista. Para acrescentar uma atividade, abra primeiro a biblioteca de destino.
2. Escolha o arquivo JSON ou cole o conteúdo. A primeira versão aceita atividades interativas
   com orientações dentro do próprio arquivo, sem anexos ou projetos externos.
3. Peça a conferência. O servidor lê o estado atual da biblioteca e mostra o que será criado,
   atualizado, mantido ou precisa de decisão. Essa etapa não grava conteúdo.
4. Quando houver conflito com uma edição feita no Admin, compare as versões e escolha
   explicitamente **manter** ou **substituir**. Não há substituição preselecionada.
5. Confirme a importação. O lote é aplicado integralmente em uma transação. Se a biblioteca
   mudar depois da conferência, uma nova prévia será necessária.
6. Abra os rascunhos importados e edite normalmente. A revisão editorial e a publicação
   continuam no fluxo habitual da plataforma.

As atividades que não aparecem no arquivo continuam na biblioteca. Uma importação nunca
remove itens por ausência. Reimportar o mesmo conteúdo reconhece a identidade dos itens e
não cria cópias. Se faltar a resposta após a confirmação, a interface repete a mesma operação,
permitindo recuperar o resultado sem importar duas vezes.

### Bibliotecas já publicadas

As revisões publicadas das atividades e as tentativas das crianças permanecem iguais: o
conteúdo importado pertence aos rascunhos. Os metadados de uma biblioteca publicada têm
outro comportamento no modelo atual: uma alteração de título, descrição ou referência
curricular aparece imediatamente no catálogo. A prévia exibe esse aviso antes da confirmação.
O endereço (`slug`) de uma biblioteca existente é imutável; a importação oferece manter seus
dados quando o arquivo usa outro endereço.

## Exportar e continuar editando

A biblioteca pode ser exportada por inteiro. No editor de uma atividade, a exportação produz
um arquivo individual da **versão salva**. Salve as alterações locais antes de exportar.
Esses arquivos podem ser importados novamente, inclusive depois de uma edição manual.

A exportação não publica, não cria vínculos de importação e não altera o banco. Se algum item
não couber no formato V1, a exportação informa a limitação e não entrega um arquivo parcial.
Bibliotecas com mais de 50 atividades podem ser transportadas em arquivos individuais.

## Identidade e versões do arquivo

O envelope da biblioteca tem esta estrutura:

```json
{
  "schemaVersion": 1,
  "kind": "library",
  "sourceNamespace": "informach.missao-saber",
  "key": "missao-saber-explorador",
  "contentVersion": 1,
  "library": {
    "slug": "missao-saber-explorador",
    "title": "Missão Saber — Explorador",
    "description": "Propostas de raciocínio e resolução de desafios.",
    "curriculumFramework": null
  },
  "activities": []
}
```

Este trecho ilustra o envelope; um arquivo válido precisa de pelo menos uma atividade
completa. Use os pilotos como exemplos importáveis e o schema do Core como contrato.

`schemaVersion` identifica o formato do arquivo. `contentVersion` identifica a edição do
conteúdo. A identidade editorial é a combinação de `sourceNamespace` e `key`; mudar o título
não muda essa identidade. Preserve as chaves ao preparar uma revisão. Uma nova atividade
precisa de uma chave própria. Cada entrada guarda sua própria origem, permitindo que uma
biblioteca reúna atividades de fontes diferentes.

Objetivos, critérios, variantes e etapas também têm chaves estáveis. As referências entre eles
usam essas chaves; o destino resolve seus próprios identificadores de banco. Por isso, o
arquivo não depende dos IDs de um ambiente para apontar para objetivos e etapas de outro.
Arquivos exportados de conteúdo criado manualmente recebem chaves determinísticas, e a
reimportação confere se o item pertence à biblioteca escolhida.

Um arquivo de atividade individual usa o mesmo envelope com `kind: "activity"`, os campos
de origem e versão, e `content`. Ele não inclui `library` ou `activities` e precisa de um
destino escolhido no Admin.

## Escopo desta versão

- Arquivo JSON de até **2 MiB**, com no máximo **50 atividades**. O comando HTTP tem uma
  margem adicional de 64 KiB para a conferência e as decisões.
- Atividades interativas com etapas de desafio e reflexão, orientações de família e de
  condução, faixa e idade sugeridas, objetivos e critérios.
- Conteúdo materializado de uma atividade limitado a 1 MiB menos 4 KiB, para continuar
  cabendo no comando normal de edição de rascunhos.
- Nenhum anexo, PDF, áudio ou projeto de ferramenta é empacotado. Referências a esses
  recursos são recusadas explicitamente, sem serem descartadas silenciosamente.
- O arquivo não contém revisão, aprovação, publicação, identidade de criança, progresso,
  permissões de acesso ou credenciais.
- Biblioteca arquivada não recebe importação. Um rascunho arquivado não é substituído.

Uma futura versão pode acrescentar um pacote de arquivos com inventário, hashes e licenças.
Isso requer um fluxo próprio para os materiais; não basta transportar um endereço privado
ou um ID de arquivo de um ambiente para outro.

## Implementação e operação

O contrato puro está no subpath `@sistemazero/core/activity-manifests`. A interface usa o
BFF do Admin, que valida entrada e saída, limita a leitura do corpo e responde com
`Cache-Control: private, no-store`. Todas as chamadas seguem pelo API Gateway até o Members.

| Operação | BFF do Admin | Members, através do Gateway |
| --- | --- | --- |
| Conferir | `POST /api/activity-library/manifests/preview` | `POST /members/admin/activity-manifests/preview` |
| Aplicar | `POST /api/activity-library/manifests/apply` | `POST /members/admin/activity-manifests/apply` |
| Exportar biblioteca | `GET /api/activity-library/libraries/:libraryId/manifest` | `GET /members/admin/activity-libraries/:libraryId/manifest` |
| Exportar atividade | `GET /api/activity-library/activities/:activityId/manifest` | `GET /members/admin/library-activities/:activityId/manifest` |

A equipe pode conferir e exportar; apenas administração pode aplicar. O Members exige uma
sessão regular de equipe e confere essas permissões novamente. O Kids não acessa essas rotas.
Aplicações registram autoria do rascunho, respeitando a regra de que quem o escreveu não pode
aprovar sua própria revisão.

Os vínculos de origem ficam em `activity_manifest_libraries` e
`activity_manifest_activities`. A prévia calcula uma impressão do arquivo e do estado
editorial. A aplicação relê esse estado sob trava e grava o resultado no ledger existente
`activity_library_operations`, associado ao `operationId`, à pessoa e ao comando exato.

### Ordem de integração

Esta implementação depende das atividades interativas da PR #335. A integração de #335
pertence à sessão já responsável por sua validação. A migration dos vínculos de manifesto
deve entrar depois da migration das respostas interativas, antes de ativar as novas rotas
em staging. A aplicação de migrations e a implantação seguem as verificações habituais do
repositório. A importação dos pilotos no Admin é uma ação editorial posterior à implantação.

### Verificações da entrega

Os testes cobrem contrato e conversão portátil, pilotos reais, autorização e limites das
rotas, conferência e aplicação transacional em PostgreSQL, reimportação, edições manuais,
exportação, concorrência e interface do Admin. Os resultados executados e suas limitações
devem acompanhar a descrição da PR; uma prova local focal não equivale ao CI completo.
