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

## Biblioteca intermediária do Construtor

O [manifesto de jogos do Intermediário](nativo/educacao-financeira-construtor-intermediario-jogos-03.biblioteca.json) substitui as duas partes anteriores no catálogo ativo. As partes 01 e 02 continuam como fontes históricas. O slug, as 44 chaves e os objetivos permanecem. Cada atividade tem três rodadas, Explorar, Comparar e Resolver. Na última, a criança confere a montagem e justifica outra situação.

O mapa tem as abas Dia a dia e Investigações. O livro abre o caderno de palavras. Em Ver exemplo, Narrar acompanha as ações. As simulações da segunda estrela incluem Pix, oficina, divisão de renda, fração do CDI, calendário de renda, carteira de ações, troca de indicadores, cenários de inflação, horário de resgate, limite por grupo e aluguel. No jogo 42, as duas aplicações liberam até a quinta rodada e devem ser marcadas juntas.

O gerador acima também produz o [lote de voz do Intermediário](vozes/construtor-intermediario.elevenlabs.txt). O serviço de narração da plataforma resolve os áudios. A lista de textos serve à produção de voz. Consulte as [instruções de homologação](../../educacao-financeira/_producao/REPRODUCAO.md#intermediário-do-construtor).
