# Implementação dos perfis pedagógicos na plataforma Kids

Referência: proposta revisada e aprovada na conversa de 10/12/2026 e Guia de Perfis
Pedagógicos do Sistema Zero de 06/12/2026.

## Decisões aprovadas

- Sete apresentações: Faísca, Explorador, Construtor, Inventor, Arquiteto,
  Visionário e Realizador. Preservar a identidade visual e reconstruir a Faísca.
- Idade pessoal orienta a apresentação em casa. A faixa da turma continua
  orientando as trilhas. Apresentação não concede recursos nem altera documentos.
- Admitir novos perfis até os 24 anos completos. Aos 25, avisar e conservar o
  acesso e acervo. Não converter perfil em conta adulta ou responsável.
- Primeiro acesso, retomada, conclusão e indisponibilidade precisam ser distintos.
  Consulta incompleta não comprova ausência de trabalhos.
- A frente de ferramentas entrega os editores; esta frente consome seus contratos.
- Restrições comunitárias precisam valer também nos serviços e acessos diretos.
  Não considerar uma mudança de menu como uma restrição de acesso implementada.

## Workspace e estado

Branch `feat/kids-perfis-plataforma-20261210`, worktree
`C:/Users/tocha/projects/sistema-zero-kids-plataforma-20261210`, base staging local
`2ccf999076`. PR342 em rascunho para staging; nenhuma implantação desta entrega.

Implementação em andamento. O plano completo ainda não está entregue. A admissão
ampliada NÃO deve ser publicada antes da separação comunitária de adultos e menores.

## Entregas parciais presentes

- Contrato puro de apresentação das sete faixas, com entrada neutra quando a
  faixa é desconhecida. Função de estado do Início considera leituras incompletas.
- Contexto privado `platform` na gamificação própria, usando a idade pessoal da
  leitura canônica; a faixa curricular continua intacta.
- Menu adaptado no desktop e no celular, com entradas diretas nas primeiras
  faixas; sem ranking como destino principal. Menu escolar preservado.
- Convite inicial do Início por faixa, com conteúdo real e ajuda; removido o
  tutorial antigo da entrada. Curso iniciado conserva seu caminho de retomada.
- Composição inicial da Faísca refeita, com Ouvir e escolhas diretas. A composição
  visual e os fluxos completos ainda precisam de validação em navegador.
- Admissão no Auth e validação no formulário Família aceitam novos perfis de
  18–24. Reenvio da mesma data mantém perfis existentes após os 25.

## Próximos lotes obrigatórios

- [x] Completar o contexto privado dedicado e preferências persistidas de
  plataforma, incluindo apoio de acesso e escolha de visualização.
- [x] Completar o carregador do Início com tentativas e criações, além dos cursos;
  ligar a máquina de estados às fontes reais. Preservar trabalhos locais.
- [x] Adaptar Aprender, mapa/lista de trilhas, cursos, bibliotecas e orientação de
  aulas. Não inventar pré-requisitos, progresso, conteúdo ou bloqueios.
- [x] Adaptar Criar, Meu espaço, Oficinas, Recados e Ajuda nas sete apresentações.
- [x] Autorizar Realizador no público Kids na autoria, leitura e restrições SQL;
  preservar catálogos e namespaces adultos existentes. Gerar migration após a
  integração da frente de ferramentas para evitar colisão de journal.
- [x] Implementar coortes comunitárias no Hub e na autoridade: Faísca contextual,
  Explorador com mural selecionado, Construtor em diante com participação guiada,
  adultos na própria faixa. Um único Mural e um único Clube, com licenças existentes e filtros no servidor. Validar tópicos, comentários, anexos e portfólio vitalício.
- [x] Preservar ranking em todas as faixas sob controle dos pais e separar adultos e menores;
  manter XP e histórico. Oferecer acesso em Meu espaço.
- [x] Corrigir avisos de idade, incluir aviso dispensável aos 25 e manter acesso.
- [x] Integrar os contratos publicados pela frente de ferramentas, sem copiar
  alterações em andamento do outro worktree.
- [ ] Validar em navegador real as sete faixas, primeiro acesso, retomada e
  conclusão, em desktop/tablet/celular. Conferir teclado, toque e leitura em voz alta.
- [ ] Rodar tipos, testes, migrations em PostgreSQL, CI e medições de desempenho
  antes de PR e integração em staging. Produção não faz parte desta entrega.

## Evidências desta etapa

- Core: 7 testes do contrato e checagem de tipos passaram.
- Kids: 59 testes dirigidos de navegação, mural, tablet escolar e convite inicial passaram.
- Auth: 11 testes de idade passaram; o caso HTTP de recusa de novo cadastro aos
  25 passou. Incluídos fuso de São Paulo, 29/02 e continuidade após os 25.
- Família: 7 testes do formulário passaram, incluindo cadastro de aluno de 24 anos.
- Biome: checagem dirigida dos 22 arquivos de código alterados passou; diff sem erros de whitespace.
- Tipos Kids: passaram com heap de 8 GB. A tentativa inicial esgotou heap padrão
  de 4 GB; foram corrigidos os dois erros encontrados na primeira execução com 8 GB.
- Members: 7 testes de integração da gamificação própria passaram.
- Não executados: navegador real, build, testes completos, SQL e CI remoto.


## Correção explícita do usuário sobre ranking

Preservar a regra existente, confirmada no código: ranking mensal de XP por faixa, liga semanal por faixa/divisão, controle dos pais por filho. Ranking false tira dos placares mas preserva XP; true permite em qualquer faixa; null usa padrão pessoal (Faísca e idade desconhecida desligados, outras conhecidas ligadas). Não há corte aos11 e não acrescentar opt-in obrigatório da criança. O lote8 remove o corte introduzido na proposta e qualifica o fluxo atual, preservando XP, histórico e separação adulto/menor.
