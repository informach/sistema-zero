# Continuidade adulta sobre o perfil existente

Correção da revisão integral, conforme a decisão já aprovada: autonomia aos 18,
permanência financeira até os 24 completos e saída do Kids aos 25. A confirmação
é própria, com contato verificado e testemunho dos responsáveis. O mesmo perfil,
histórico e autoria permanecem; a licença continua separada da identidade.

## Problema comprovado

A página de continuidade informa que o estudo passa à Família, mas a entrega
regular só resolve `adult_account`. O perfil confirmado em `profile_adult_owners`
não é selecionável como sujeito de estudo na sessão regular. Criar outro perfil
ou copiar trabalhos romperia a identidade e a origem histórica. Prolongar a
sessão Kids ultrapassaria o limite aprovado e manteria uma autoridade inadequada.

## Solução

Adicionar uma autoridade privada explícita para a sessão regular estudar no
perfil de que é titular. O pedido identifica conta, SID e perfil selecionado.
O Auth verifica sessão regular ativa, titularidade confirmada, perfil admitido
ativo e maioridade atual no mesmo snapshot com orçamento físico original.
O recibo contém a identidade de armazenamento original, inclusive a proveniência
institucional quando existente. O criador não é substituído pelo titular.

O ator de entrega terá uma variante própria. A sessão regular comum conserva
seu comportamento; selecionar um perfil não muda implicitamente todas as abas.
O sujeito físico continuará `learner_profile`, enquanto a autoridade será
regular própria. Papéis pedagógicos, guarda infantil, conta pagante e licença
não são intercambiáveis. A autorização própria não concede direitos de curso.

O namespace adulto já existente permanece selecionável e conserva os trabalhos
que já foram criados nele. A seleção do perfil anterior será explícita na Família,
com revalidação no servidor, recusa de alteração da conta entre abas e nenhuma
memória global ou credencial reaproveitável de outro perfil.

## Execução e verificação

1. Contrato Core e autoridade Auth, sem migração: titularidade já possui fonte
   própria. Provar dono e perfil errados, sessão Kids/desktop/revogada, menoridade
   corrigida, perfil suspenso, origem histórica e orçamento original.
2. Resolver o ator e o contexto de estudo no Members e Core sem apresentar o
   titular como criança; manter identidade e chaves físicas existentes.
3. Integrar coleção, cursos, ferramentas, criação, progresso, histórico,
   certificados e as respectivas autoridades de leitura e efeitos.
4. Seleção explícita na Família e BFF; provar que não emite JWT Kids depois de 25
   nem usa vaga infantil para um adulto independente.
5. Conferir a licença comercial dos dois adultos da Base, separada da alocação
   dos dependentes. Direitos anteriores não podem ser fabricados como matrículas
   virtuais para compensar a falta de integração da fonte comercial nova.
6. Qualificar SQL, tipos, navegação e isolamento no SHA integrado; publicar pelo
   CI oficial em staging e conferir as fontes efetivamente em execução.

Estas etapas fazem parte do trabalho aberto, não constituem aceite de conclusão.
