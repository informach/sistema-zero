# Integração dos testes após retirada de cenas

A staging recebeu71f5c5c71 e a política versionada de retirada de cenas de
outra frente. O ajuste desta coordenação não altera essa política nem restaura
funcionalidades: corrige a regressão dos testes Kids que ainda construíam IDs
retirados como SceneId. Admin já passou a tipagem isolada após alinhar Zod.

O retorno de tipos46766925219/e501 confirmou três grupos verdes e interfaces
falhando em duas fixtures novas e positivos antigos de seis arquivos Kids.
Admin compilou sem OOM. Fixtures corrigidas com Record explícito para headers
e variável de recibo estrutural antes da projeção, sem casts ou supressões.

Revisão independente classificou os casos: antigo lesson-scene-nucleo tinha
11 testes exclusivamente obsoletos. Os demais arquivos mantêm todos os casos
atuais e históricos autorizados. A parte coordinates do teste misto preserva
os dois botões com salto anunciado. Acessibilidade sem ponteiro/tecla usa
hitbox; o valor longo real da faixa usa invincibility. Varreduras SCENE_IDS
permanecem; o antivácuo agora confere todas as categorias SCENE_PORTS, em vez
do número17 anterior incompatível com as13 ligações restantes.

Nova fronteira negativa usa o componente público com content:unknown, sem
forçar SceneId nem preview tipado inválido:29 cenas retiradas exibem alerta e
não montam controles/medidor. Os52 conteúdos atuais ou históricos autorizados
continuam válidos. Não há hook de teste ou mudança de componente produtivo.

Provas dirigidas: retirement81/168, console4/38, motor2/9, experiência13/56,
experimentation46/458 e design113/367. Total259/1096, todos verdes. Um comando
inicial acionou a suíte inteira por resolução de script Bun; a execução própria
foi interrompida e não qualifica nada. Provas válidas usam bun test --cwd com
caminhos de arquivo explícitos, em processos seriais. Fixtures familiares e
transporte25/238 passaram. Revisão final somente leitura sem achado material.
Nova checagem completa de tipos e CI ainda necessária para este SHA.

Conciliação posterior: origin/staging publicouPR314/611f1a1d7 durante a revisão,
com ajustes nos mesmos arquivos. Foram preservados os quatro casos genéricos
portados pela outra frente (escolhas/impulso, barra/score, velocidade e tamanho
de toque), as duas direções de coordinates, todas as categorias de portas e
os29 negativos desta coordenação. Motor une guarda de tipo sem cast, valor
aplicado e Desfazer fechado/aberto. Somente scaffolds sem uso foram retirados.
Os três arquivos afetados passaram123/435; conjunto final263/1117. O histórico
e os documentos de qualificação externos foram preservados na integração.
