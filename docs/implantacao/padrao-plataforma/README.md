# O padrão da plataforma no código

Aprovado pela Helena em 24/12/2026: visual das sete faixas, lista do que muda de função, Faísca no Mural (ver, reagir e pôr o próprio jogo com um adulto) e baú fora do limite diário de moedas. O pedido dela: código bem organizado, tudo padronizado e fiel ao design system e aos canvases.

- **Como tem que ficar:** design system "Sistema Zero Kids" e os sete canvases. Fontes no repositório: `docs/propostas/padrao-plataforma-2026-12-24` (régua, peças, páginas) e `docs/propostas/faixas-no-padrao-2026-12-24` e `faisca-uniformizacao-2026-12-24` (as telas).
- **O que muda de função:** `docs/propostas/faixas-no-padrao-2026-12-24/mudancas`. O que não está lá fica como é hoje.

## Regras da implantação

1. **Uma peça por função**, em `packages/ui/src/kids`, com o nome da ficha do design system. Não existe peça "do Explorador" nem "do Arquiteto".
2. **O tamanho vem da régua** (`regua.ts`, que gera o `regua.css`). A peça só pergunta a faixa quando a ficha diz que muda de forma.
3. **Trocar e apagar.** A tela que passa a usar a peça nova apaga a antiga na mesma entrega.
4. **A trava só diminui.** Um teste conta, por arquivo, os desenhos antigos que ainda existem. Número novo ou maior reprova.
5. **Fiel ao desenho.** Cada tela é fotografada e comparada com a prancha dela, no computador, no tablet e no celular, antes de ser dada como pronta.
6. **Nada de função some.** Comportamento, acesso, textos lidos e testes de hoje continuam, a não ser o que está na lista de mudanças.
7. **Um lote por vez na staging**, com a CI verde e o desempenho medido antes e depois. Produção só quando a Helena pedir.

## Lotes

| Lote | O que entra | Situação |
|---|---|---|
| 1 | Régua das sete faixas, peças de base, Ouvir único, página de amostra e trava | pronto na branch `qa/padrao-plataforma-20261224` |
| 2 | Moldura: menu, barra do celular, cabeçalho, janelas, Apoios, avisos, esperas, festas | pronto na branch `qa/padrao-plataforma-20261224`: menu, conta, Apoios, janelas, avisos, festas, baú, ajuda da aula, esperas, falhas e o alto das páginas |
| 3 | Mural da Faísca e baú fora do limite | pronto na branch `qa/padrao-plataforma-20261224`: servidor, menu, baú e as telas do Mural, as mesmas para a Faísca e o Explorador |
| 4 | Início, Aprender, trilha, curso e aula | pronto na branch `qa/padrao-plataforma-20261224`: as mesmas telas para as sete faixas, com o quiz, o certificado, a lista de aulas, a retomada e o fim da aula |
| 5 | Bibliotecas: mapas, jogos, simulados | espera o aviso da sessão dos conteúdos |
| 6 | Criar, galerias e dentro das ferramentas | em andamento na branch: Estúdio nas sete faixas, galerias das quatro ferramentas, a atividade "Crie" da aula e o Pinta, o Molda e o Pensa por dentro; falta conferir as três com as pranchas |
| 7 | Meu espaço, Mural, Recados, ajuda e Oficinas | na branch `qa/padrao-plataforma-20261224`: as mesmas telas para as sete faixas, com o personagem, o quarto e a sala ao vivo; falta a conferência na staging |
| 8 | Entrada, área fechada e limpeza final das peças antigas | entrada, falhas de entrada e tablet da escola prontos na branch; falta a limpeza final |

## O que já se sabe de cada lote

- **2.** No tablet da escola ela não entra: lá a aula não oferece o pedido à equipe, e a ajuda é "Chamar a professora".
  O alto das páginas (`AltoDaPagina`) já é um só; os títulos à mão que sobraram estão no destaque do curso, no perfil público, no quarto, na sondagem, na entrada e nos mapas, e saem no lote de cada tela.
- **3.** Telas em `community-kids/src/components/kids/{mural,convivio}`. Servidor: `cohortAllows` em `hub/src/application/access/access-resolution.service.ts` (a Faísca participa do Mural e só lê o Clube) e a frase pronta obrigatória em `thread.service.ts`; baú em `members/src/domain/gamification/coins.ts` e no repositório de gamificação.
- **4.** Telas em `community-kids/src/components/kids/{inicio,aprender,para-fazer,trilha,curso,aula}`, com as contas em `src/lib` (`inicio`, `aprender`, `trilha`, `curso`, `andamento-da-aula`) e o lugar de cada peça em `src/app/{aula,trilha}.css`. Voltaram o baú animado e o prazo de acesso do curso. Quem sai do fim da aula por um link deixa o fim na tela até a página trocar; a atualização do menu é da troca de página (`lesson-completion-refresh`). A prova de navegador é `tests/jornada-browser.mjs` (`--so`, `--faixa` e `--larguras` aceitam listas).
  Sem prancha, ficou como estava o palco de gravação (`KidsLessonProgress` e `LessonCelebration`).
  Na aula, o que falta, os objetivos e a ajuda ficam no pé, um caminho só, nas sete faixas (`OQueFalta`, `ObjetivosDoProjeto`).
- **5.** Outra sessão está corrigindo os conteúdos dos jogos em `member-shell/src/components/activity-library`, `public/mat-construtor` e `public/computacao-*`. O design só entra ali depois do aviso dela, com o commit na staging. Combinado com ela: a pergunta fica fixa no balão do Zappy; a dica e o retorno entram embaixo, no mesmo balão; e o botão da ação não fica desligado: tocado antes da hora, diz o que falta. Estes arquivos ficam fora da trava até lá.
- **6.** No Criar do Construtor em diante, com "Continuar" na tela, o "Novo projeto" do alto passa a branco: só um botão amarelo por tela. O Estúdio, o Pinta, o Molda e o Pensa ainda desenham o próprio Ouvir (`FaiscaListen`, `FaiscaZappy`, `pin-fx-ouvir`) e botões `fx-*`. As mesmas peças entram neles.
- **7.** Telas em `community-kids/src/components/kids/{espaco,mural,clube,comunidade,recados,ajuda,oficinas}` e, no member-shell, `cosmetics/` e `live/kids/`. A comunidade adulta segue com as telas dela, sobre as mesmas regras. As provas são `convivio-browser`, `espaco-browser` e `oficinas-browser`. A sala ao vivo mantém o layout da aula (transmissão e atividade), e a conversa abre num painel ao lado; na prancha ela fica sempre aberta.

## Como cada tela é entregue

1. Ler a prancha da tela nas sete faixas e a tela do app.
2. Montar com as peças (`@sistemazero/member-shell/components/kids`). Faltou peça? Ela nasce na proposta e em `ui/src/kids`, nunca na tela.
3. Fotografar nas sete faixas e nas três larguras e comparar com a prancha.
4. Apagar o componente e o CSS antigos, com os testes só deles, e rodar `bun run ds:trava`.
5. Subir na branch de trabalho; o CI focado confere.

## Desempenho, antes e depois

Medido na staging, em 1280×900, no perfil de criança de teste do Explorador, com a mesma conexão. O valor é o do
meio de três vezes. "Antes" é a staging sem as telas novas; o Estúdio foi medido em 25/12/2026.

| Tela | Antes: servidor | Antes: maior imagem ou texto | Antes: página carregada | Depois |
|---|---|---|---|---|
| Início | 358 ms | 2.064 ms | 2.035 ms | a medir |
| Criar | 361 ms | 1.472 ms | 1.455 ms | a medir |
| Meus jogos | 374 ms | 960 ms | 1.040 ms | a medir |
| Mural | 370 ms | 2.248 ms | 1.146 ms | a medir |
| Meu espaço | 365 ms | 1.160 ms | 1.137 ms | a medir |
| Biblioteca | 367 ms | 740 ms | 1.110 ms | a medir |
| Trilha | 374 ms | 868 ms | 1.027 ms | a medir |
| Aula com o Estúdio | 391 ms | 1.536 ms | 1.001 ms | a medir |
| Curso | 360 ms | 460 ms | 906 ms | a medir |

| Estúdio | Antes | Depois |
|---|---|---|
| Lista de jogos pronta para tocar | 1.484 ms | a medir |
| Do toque no jogo até a mesa de blocos (primeira vez) | 2.158 ms | a medir |
| Do toque no jogo até a mesa de blocos (as outras) | 919 ms | a medir |
| Código baixado até o editor abrir | 2.449 KB em 55 arquivos | a medir |
