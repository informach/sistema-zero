# Meu espaço: conferência

Foram olhadas 346 telas: 18 da Faísca, 55 do Explorador, 53 do Construtor e 55 em cada uma das outras quatro faixas.

Nas linhas do app, K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)`, S é `member-shell/src`. Tudo dentro de `packages`.
"Proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t4-espaco.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Ranking e liga | começa desligado; a família liga | sim | sim | sim | sim | sim | sim | core/src/age-bands/index.ts:165-167, core/src/parent-controls/index.ts:230-239 |
| Fileira das cinco ligas | não | sim | sim | sim | sim | não | não | A/ranking/page.tsx:129-130 |
| Linha de quem desce | não | não | sim | sim | não | não | não | A/ranking/page.tsx:129-130, K/league-board.tsx:133 |
| Seta de quem sobe e de quem desce | não | não | sim | sim | sim | sim | sim | K/league-board.tsx:149-160 |
| Quanto vale cada XP | não | não | sim | sim | sim | sim | sim | community-kids/src/lib/xp-sources.ts:35-48 |
| Posição "Só para mim" | não | não | não | não | sim | proposta | proposta | K/platform-preferences.tsx:108-122 |
| Meu diário | não | não | não | sim | decidido pela Helena | decidido pela Helena | proposta | A/perfil/page.tsx:232-246, K/inventor/inventor-espaco.tsx |
| Como prefiro receber ajuda | não | não | não | sim | decidido pela Helena | proposta | proposta | A/perfil/page.tsx:236-245 |
| "O que você já criou até aqui?" | não | não | não | não | sim | não | não | K/platform-preferences.tsx:123-136 |
| Botões maiores, menos movimento, cores, abrir o Início | sim | sim | sim | sim | sim | sim | sim | K/platform-preferences.tsx:58-107, K/explorador/espaco/do-meu-jeito.tsx |
| Meu percurso, com quatro números | não | três números no destaque | sim | sim | sim | sim | sim | A/perfil/page.tsx:197-231 e 264-298 |
| Conquistas: total | 35 | 35 | 35 | 35 | 35 | 35 | 32 | community-kids/src/lib/conquistas-explorador.ts |
| Adesivos | sim | não | não | não | não | não | não | K/faisca/faisca-espaco.tsx:110-143 |
| Minhas faixas | sim | sim | sim | sim | sim | sim | sim | K/my-bands.tsx, K/explorador/espaco/conquistas.tsx |
| Gavetas do Estúdio | sim | não | sim | sim | sim | sim | sim | K/my-tools.tsx, A/perfil/page.tsx:430 |
| Protetor de dias e "Vou viajar" | sim | sim, dias em botões | calendário | calendário | calendário | calendário | calendário | K/streak-protection.tsx, K/explorador/espaco/dias-seguidos.tsx |
| Telefone na janela do nome | sim (sai na proposta) | não | sim | sim | sim | sim | sim | A/perfil/learner-profile-form.tsx:217-250, K/explorador/espaco/mudar-nome.tsx |
| Moedas, preço e compra no personagem e no quarto | sim | sim | sim | sim | sim | sim | sim | S/components/cosmetics/avatar3d, S/components/cosmetics/room |
| Foto do quarto e Guardar tudo na caixa | não | sim | não | não | não | não | não | S/components/cosmetics/room/room-builder-view-explorador.tsx |
| Baixar o certificado | sim (com o adulto na proposta) | sim | sim | sim | sim | sim | sim | S/components/own-certificates.tsx:216-246 |
| Copiar o link do certificado | não | não | não | não | sim | proposta | proposta | A/certificados/page.tsx:52 |

Moedas e XP conferem com o app: aula dá 5 moedas (`members/src/domain/gamification/coins.ts:14-30`) e 10 XP; publicar, 25 XP; trilha completa, 100 XP; desafio em dobro.
As missões não ficam nesta página: ficam no Início.

## 2. Corrigido

**Do Explorador ao Realizador**

- **Ranking, seis faixas:** a tela dizia 3 sobem e 1 desce num grupo de 8. O app faz subir e descer a mesma quantia, a quinta parte do grupo (`members/src/domain/gamification/league.ts:30-36`). Agora são 2 e 2. No Explorador são 3, num grupo de 15, por isso o "Ver todos".
- **Ranking, Construtor ao Realizador:** saiu "Ver todos". A lista do app já vem inteira.
- **Conquistas, ConquistasVazio, Espaco e EspacoNovo, seis faixas:** nomes, figuras e frases agora são os do app. O total passou de 30 para 35, e 32 no Realizador. Entrou "Dupla de cursos", que vem sempre antes de "Trio de cursos".
- **ConquistasVazio, seis faixas:** "Semana em chamas" dizia 1 de 7 para quem ainda não fez nada. Agora diz 0 de 7.
- **Espaco, EspacoNovo, EspacoT e EspacoC, Explorador:** cada porta ganhou a frase que o app já mostra, como "8 de 35" e "4º lugar".
- **Espaco, EspacoT e EspacoC, seis faixas:** o XP aparecia duas ou três vezes. Saiu do destaque e, do Construtor em diante, os números saíram do alto, porque "Meu percurso" já mostra.
- **Personagem, PersonagemPrevia, PersonagemMoedas, PersonagemFalta, PersonagemGuardando, PersonagemT e PersonagemC, Inventor ao Realizador:** o painel dizia "vestido, usando" e a Debinha estava de blusa. Agora o painel mostra blusas, na cor que ela veste.
- **Jeito, Inventor ao Realizador:** voltaram as frases do app em "Como prefiro receber ajuda" e a linha que diz quem usa as escolhas.
- **Jeito, seis faixas:** "Menos movimento" usa a mesma figura da janela Apoios.
- **MeuNome, Construtor ao Realizador:** a dica do apelido voltou ao texto do app.
- **Personagem e Quarto, no computador, tablet e celular, seis faixas:** os botões de tipo de roupa, de peça e de parede tinham 38 px do Inventor em diante. Passaram para 44.

**Faísca**

- **Espaco, EspacoT e EspacoC:** voltou o que o app mostra e a tela não tinha: "Minhas faixas", o protetor de dias, "Vou viajar" e "Quando eu abro o Início". No computador voltou também o selo da faixa.
- **Espaco e EspacoNovo:** "Minhas medalhas" virou "Minhas conquistas", com conquistas que existem. "Primeiro desenho" e "Primeiro modelo" não existem no app.
- **Espaco, EspacoT, EspacoC e Certificados:** os adesivos eram desenhos cortados. Agora são os selos dos cursos terminados, com o nome do curso. Os certificados são dos mesmos três cursos.
- **EspacoT e EspacoC:** paravam nos adesivos. Agora têm a página inteira.
- **EspacoNovo:** faltavam as portas Minhas criações e Meus certificados.
- **Personagem, Quarto e QuartoPeca:** faltava o saldo de moedas.
- **PersonagemMoedas:** mostrava um corpo sem cabeça. Agora mostra o vestido e a conta: "Você tem 48 e fica com 18".
- **PersonagemFalta:** "Voltar" virou "Agora não", como nas outras faixas.
- **Quarto e QuartoPeca:** as famílias têm os nomes do app (Móveis, Enfeites, Bichinho e Luzes). Entrou "Mudar a cor".
- **Ferias:** entrou "Voltar antes". A nota dizia que o adulto liga as férias da criança no Sistema Zero Família, e isso não existe lá.
- **Ranking:** o título é "Ranking e liga", como nas outras faixas.

As notas das pranchas, o texto que vai para o PADRAO.md e `mudancas/t4-espaco.md` foram acertados junto.

## 3. Ficou, com motivo

- **Porta do ranking na Faísca:** o app mostra a porta mesmo com o ranking desligado. Na proposta ela só aparece se a família ligar, e a página é a do Explorador.
- **Baixar o certificado na Faísca:** fica com o adulto. A família já baixa na área dela. "Mostrar" abre a mesma janela do Explorador, sem o Baixar.
- **Ranking abre em Minha liga, do Construtor ao Realizador:** no app abre no ranking do mês. Motivo em `mudancas`, faixa por faixa.
- **"Quando eu abro o Início":** o app da Faísca diz "Uma proposta". Ficou "Continuar a aula", o texto do Explorador, em todas as faixas.
- **Desafio "Foi além":** a figura do app é uma montanha, que não está no conjunto de figuras da proposta. Ficou a bandeira.
- **Conquistas com a mesma figura:** "Meu primeiro jogo" e "Criador de jogos" têm o mesmo desenho no app. Muda só a cor.
- **Dedé e Debinha:** a idade está certa em todas as telas das sete faixas.
- **Avisos que sobraram no `confere.mjs`:** 83 fundos fora da paleta são arte, tinta do quarto e medalhas das ligas. Os de cor e figura diferentes são nomes de cor, roupas e botões que mudam de papel de uma tela para outra.

## 4. Peça comum e dúvida

**Peça comum, para o coordenador**

- `gen/telas.mjs`, `cab`: do Construtor em diante o Ouvir fica longe do título, porque acompanha a largura da frase de baixo. Proposta: pôr o Ouvir na mesma linha do título.
- `gen/telas.mjs`, `menu`: o pé do menu diz sempre "5 dias" e "120", do Arquiteto em diante, até no primeiro dia. Proposta: um jeito de passar zero ou esconder.
- `gen/telas.mjs`, `porta`: esconde a frase no Explorador, mas o app mostra. Contornei só nesta página. Proposta: `desde(f, 'explorador')`, depois de conferir as outras páginas que usam a peça.
- Cantos: 186 botões grandes e de voltar com canto fora da régua. Vêm das peças comuns.
- Faísca, `lib.mjs`, `barra`: no celular, "Meu espaço" ocupa toda a largura do item do menu e encosta na borda.
- Menu: no app o Ranking é um item do menu (`K/nav.ts`). Na proposta ele fica só em Meu espaço.
- Faísca, `p4-avisos.mjs`: "Menos movimento" ainda usa a lua na janela Apoios. As outras telas usam as setas.

**Dúvida para a Helena**

1. "Meu diário" também no Realizador?
2. "Como prefiro receber ajuda" também no Visionário e no Realizador?
3. "Só para mim" na liga e "Copiar link" do certificado também no Visionário e no Realizador? Hoje só o Arquiteto tem.
4. Tirar o telefone da janela do nome na Faísca? O Explorador do app já não tem. Não achei outro lugar para a família preencher.

Nas quatro, minha recomendação é sim. As três primeiras têm o trecho do Guia, a razão de design e o que melhora em `mudancas/t4-espaco.md`, e continuam nas telas até ela responder.

**Pede trabalho no app:** guardar o teste das aulas do Arquiteto em diante, para o diário ter conteúdo; o Zappy e a equipe lerem "Como prefiro receber ajuda"; e o servidor contar quanto falta em cada conquista.
