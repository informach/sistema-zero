# Selos das trilhas do Faísca

Cada um dos 10 cursos e das 12 bibliotecas das quatro trilhas publicadas tem um desenho próprio. A [prancha](selos-faisca.png) reúne as imagens entregues em staging. Os nomes aparecem só na prancha.

![Educação financeira, Matemática, Computação e Criação de jogos](selos-faisca.png)

## Como revisar um selo

1. Abra o SVG com o mesmo nome do `slug` do curso ou da biblioteca. O [registro de staging](staging.json) relaciona cada item, motivo, sugestão automática anterior, URL e SHA-256 do WebP publicado em 23/12/2026.
2. Escolha uma pista que a criança possa reconhecer sem ler. Por exemplo, o gato acena em **Oi, Gato!** e recebe um toque em **Toca que eu pulo**. A borboleta de Matemática retoma a atividade em que a criança pinta a outra asa como num espelho.
3. Confira o desenho em recorte circular, com 55 e 96 px de diâmetro. Deixe o canto inferior direito livre para o indicador de progresso. Teste com a etapa atual e a concluída. Em **Pega três estrelas!**, as três estrelas devem permanecer visíveis e fáceis de contar.
4. Exporte o SVG como PNG quadrado de 640 × 640. No Admin do ambiente escolhido, abra o curso ou a biblioteca, envie o PNG em **Selo da trilha** e salve. O Admin converte a imagem em WebP de 320 × 320. A capa do curso e as capas dos vídeos têm campos separados.
5. Reabra o cadastro, confira o selo no mapa e atualize o registro e a prancha. Para voltar à sugestão do título, selecione **Automático** e salve.

O campo `trailBadge` pertence ao curso ou à biblioteca. Se o mesmo item aparecer em mais de uma trilha, todas as ocorrências usam a mesma arte. Os arquivos desta pasta servem para edição e conferência. O cadastro de cada ambiente é feito no Admin.
