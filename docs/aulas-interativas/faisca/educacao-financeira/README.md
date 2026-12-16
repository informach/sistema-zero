# Educação financeira • Faísca: Dinheiro nas pequenas escolhas

Curso em vídeo com apostila ilustrada opcional. Os roteiros são arquivos da equipe; não são aulas obrigatórias em texto.

- [Abrir o percurso](index.html).
- [Apostila PDF](apostila.pdf).
- [Apostila Word editável](apostila.docx).
- [Orientações de produção](roteiros/README-producao.md).
- [Pesquisa e projeto comum](../../educacao-financeira/index.html).

6 aulas e 12 partes, com fala integral para gravação.

Apresentação dos vídeos: Helena ou Júlio, a definir; gravação pendente. Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração](../../educacao-financeira/revisao/REVISAO-COMPLETA.md).

## Biblioteca de jogos: Básico (dezembro de 2026)

A biblioteca básica de atividades passou a ser um mapa amarelo com 9 jogos em 5 ilhas, como na proposta do canvas "Educação financeira • Faísca • Básico". Cada jogo tem 3 rodadas.

| Ilha | Jogos | Brincadeira |
|---|---|---|
| 1. Pagar | Troca-troca, Mercadinho do piquenique | mercadinho (pagar com moedinhas) |
| 2. Escolher | Preciso agora?, Duas barracas | mochila (preciso ou quero), mercadinho |
| 3. Guardar | Cofrinho da bola, Agora ou depois? | cofrinho (guardar para depois) |
| 4. Planejar | Cada moedinha num lugar, Lista do lanche | potes (cada moedinha num lugar), mercadinho |
| 5. Desafio da Faísca | Desafio da Faísca | mercadinho |

- O catálogo (as rodadas, as moedinhas, os preços e as soluções) mora em `packages/core/src/activity-games/catalog-financas.ts`. O avaliador do servidor confere a resposta a partir dele; o navegador da criança nunca recebe a solução.
- O manifesto da biblioteca é gerado do catálogo: [nativo/educacao-financeira-faisca-basico-jogos-03.biblioteca.json](nativo/educacao-financeira-faisca-basico-jogos-03.biblioteca.json) (versão de conteúdo 3, 9 atividades). As falas do Zappy para gravar ficam em [vozes/jogos-faisca-basico.elevenlabs.txt](vozes/jogos-faisca-basico.elevenlabs.txt).
- Gerar de novo, a partir da raiz do repositório: `bun docs/aulas-interativas/faisca/educacao-financeira/bibliotecas/gerar-faisca-basico-jogos.ts`. Com `--check`, só confere se os arquivos estão em dia (falha quando alguém mudou o catálogo e esqueceu de gerar).
- No Admin, o editor de jogos da Faísca oferece as 27 rodadas como "rodada pronta" (grupo "Educação financeira"). As moedinhas, os preços e os potes não são editáveis lá: mudar é mudar o catálogo e gerar de novo.

### Publicar no lugar da biblioteca antiga

O manifesto novo usa a MESMA biblioteca do antigo ([nativo/educacao-financeira-faisca-basico-parte-01.biblioteca.json](nativo/educacao-financeira-faisca-basico-parte-01.biblioteca.json), versão 2, 16 atividades): origem `informach.educacao-financeira`, chave `educacao-financeira-faisca-basico`. O arquivo antigo fica como histórico.

1. Importe o manifesto novo no Admin (Bibliotecas). Importar grava rascunhos: nada é aprovado, publicado ou liberado.
2. Revise e publique as 9 atividades novas.
3. ⚠️ Reimportar não remove as 16 atividades antigas. O Kids só desenha o mapa quando TODAS as atividades que a biblioteca lista para a criança são jogos da trilha, reconhecidos pelo título (`faiscaTrilhaDaBiblioteca` em `packages/community-kids/src/lib/faisca-biblioteca.ts`). Enquanto alguma das 16 antigas continuar publicada na biblioteca, a criança vê a lista comum, sem o mapa. Tire as antigas do catálogo no Admin ao publicar as novas.
4. Grave as falas do arquivo de vozes e confira o mapa no Kids de staging antes de promover.
