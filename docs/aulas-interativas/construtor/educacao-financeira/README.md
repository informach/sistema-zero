# Educação financeira • Construtor: Planejar, comparar e cuidar

Curso em vídeo com apostila ilustrada opcional. Os roteiros são arquivos da equipe; não são aulas obrigatórias em texto.

- [Abrir o percurso](index.html).
- [Apostila PDF](apostila.pdf).
- [Apostila Word editável](apostila.docx).
- [Orientações de produção](roteiros/README-producao.md).
- [Pesquisa e projeto comum](../../educacao-financeira/index.html).

13 aulas e 26 partes, com fala integral para gravação.

Apresentação dos vídeos: Helena ou Júlio, a definir; gravação pendente. Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração](../../educacao-financeira/revisao/REVISAO-COMPLETA.md).

## Biblioteca básica do Construtor

O [manifesto da edição 3](nativo/educacao-financeira-construtor-basico-jogos-03.biblioteca.json) reúne as 44 atividades no mapa **Dia a dia** e **Investigações**. Cada uma tem três estrelas. Em **Explorar**, a criança manipula valores. Em **Comparar**, testa condições diferentes. Em **Resolver**, confere a montagem e justifica uma escolha. A demonstração usa uma mesa temporária e devolve a montagem anterior ao sair.

A edição conserva o identificador da biblioteca, as chaves de autoria e os objetivos das duas partes anteriores. Essas partes são fontes históricas do gerador. Importe apenas o novo manifesto. As tentativas abertas continuam vinculadas à revisão de origem.

Na raiz do repositório, execute `bun docs/aulas-interativas/construtor/educacao-financeira/bibliotecas/gerar-jogos.ts` para gerar o manifesto e o [lote de narração](vozes/construtor-basico.elevenlabs.txt). Use `--check` para detectar divergências sem escrever. O lote lista falas para a equipe de áudio. O Kids usa o controle Ouvir do Zappy.

Consulte as [instruções de homologação](../../educacao-financeira/_producao/REPRODUCAO.md#básico-do-construtor).
