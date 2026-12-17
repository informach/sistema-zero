# Bibliotecas de matemática · Construtor

Três níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.

As atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.

Os tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.

## Mapa do Básico · edição 2

O Kids apresenta 25 jogos em cinco ilhas. Cada jogo tem duas rodadas de exploração e um cartão de desafio. O mapa soma uma estrela por rodada em que pelo menos um caso foi resolvido. Os demais casos ficam disponíveis em **Mais um caso** e **Para o adulto**.

O arquivo [mapa-basico.json](mapa-basico.json) associa cada caso à chave da atividade e à etapa na variante de casa. A etapa começa em 1 e o índice interno do caso começa em 0. Os quatro arquivos de importação mantêm as 120 identidades e as 137 etapas. A edição altera a descrição da biblioteca e as instruções das atividades próprias. As atividades compartilhadas do acervo mantêm suas versões.

A apresentação entra quando o catálogo completo corresponde aos títulos da coleção. O Kids usa a licença, a revisão e as tentativas da plataforma. As montagens em andamento ficam no navegador por perfil e biblioteca. Nos 13 laboratórios, a estrela indica a resolução do caso inicial. **Continuar no laboratório** abre a tentativa com a resposta salva para a reflexão e o caso de transferência. A conclusão da atividade segue a política da revisão publicada.

O recibo em cadastro-staging.json documenta a publicação anterior. Um deploy do Kids já aplica o mapa sobre essa publicação. A importação de novos textos editoriais no Admin tem prévia e publicação próprias.

Para conferir a correspondência, execute `bun test tests/construtor-matematica.test.ts` em `packages/community-kids`.
