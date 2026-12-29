# Telas do Explorador (24/12/2026)

Implantação da proposta `docs/propostas/explorador-plataforma-2026-12-24` (288 telas no canvas).
O como funciona de cada parte está no `CLAUDE.md` do pacote; aqui ficam o alcance e as diferenças.

## Alcance

| Lote | O que mudou | Quem recebe |
|---|---|---|
| 1 | Família e Zappy parado em flat 2D | sete faixas |
| 2 | Retomar a aula, carregamentos e falhas com desenho | sete faixas |
| 3 | Início, Aprender e aula | Explorador |
| 4 | Retoques nas bibliotecas e no simulado | Explorador |
| 5 | Criar e as galerias do Estúdio, Pinta, Molda e Pensa | Explorador |
| 6 | Mural, Clube e Recados | Explorador |
| 7 | Meu espaço, quarto, personagem, liga, ajuda e oficinas | Explorador |
| 8 | Entrada das crianças, festas, tempo de uso, erros e vazios | entrada: todas; o resto: Explorador |
| 9 | Celular e tablet, Ouvir, cores das trilhas | Explorador |

Não mudaram: o caminho da trilha, a janela do curso, o baú, o conteúdo das aulas, as salas do
Multiplayer, o Arquipélago e o interior dos editores.

## Diferenças em relação ao canvas

- **Criar:** o "⋯" do cartão tem Abrir e Ver na galeria; renomear, copiar e tirar ficam na galeria.
- **Estúdio:** tipo de jogo fechado mostra "Ver os cursos", sem dizer qual curso o abre. "Só jogar" não
  existe para projetos em Python e do Studio Pro. O aviso de versão nova do projeto não aparece na lista.
- **Pinta:** o nome livre ("Dragão verde") aparece na galeria; Criar, acervo e Mural mostram o nome do
  arquivo ("Dragao verde").
- **Molda:** "Usar num jogo" explica onde achar o modelo e abre o Estúdio.
- **Pensa:** o plano em andamento mostra "Passo 2 de 5" sem o nome do passo e "Com 1 amigo" sem o nome.
- **Mural:** comentário só com frases prontas. Enquanto a equipe confere, o pedido diz "A equipe está
  olhando".
- **Recados:** a caixa vazia mantém as duas portas. "Algo me incomodou" não tem o Falar: a Voz para
  recados não vale para relato protegido.
- **Quarto:** sem zoom, troca de paredes, grade e refazer. **Personagem:** as poses são as que o boneco
  tem, e o fundo da foto não fica guardado.
- **Oficinas:** não dizem quantas crianças vão.

## Conferência

- Seis provas de navegador em 1280, 768 e 390: `packages/community-kids/tests/explorador-*-browser.mjs`
  (inicio, bibliotecas, criar, convivio, espaco e momentos). O CI roda todas e guarda as fotos.
- Hub e Kids sobem juntos: as frases prontas do Mural dependem da migration `0046_comment_play_id`.
