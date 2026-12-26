# Menu da conta, festas, baú, esperas, sem internet e tempo: conferência

Foram olhadas 308 telas: 25 da Faísca, 48 do Explorador, 50 do Construtor, 48 do Inventor, 46 do Arquiteto, 46 do Visionário e 45 do Realizador.

K é `community-kids/src/components/kids`, A é `community-kids/src/app/(app)` e MEM é `members/src`. Tudo dentro de `packages`.

## 1. O que cada faixa permite nesta área

"Proposta" quer dizer que o app não faz assim hoje. O motivo está em `mudancas/t12-avisos.md`. A coluna da Faísca segue as pranchas dela.

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Menu da conta | sim | sim | sim | sim | sim | sim | sim | K/user-menu.tsx:288-367 e 412-504 |
| Pergunta antes de sair | proposta | proposta | proposta | não | não | não | não | K/user-menu.tsx:492-503 |
| Esquecer este aparelho | sim | sim | sim | sim | sim | sim | sim | K/user-menu.tsx:226-256 |
| Apoios | sim | sim | sim | sim | sim | sim | sim | K/apoios-da-pagina.tsx:46-128 |
| Trilha completa: 100 XP e 60 moedas | sim | sim | sim | sim | sim | sim | sim | K/explorador/momentos.tsx:278-322, MEM/domain/gamification/track-rewards.ts:15 |
| Foi além | sim | sim | sim | sim | sim | sim | não | K/explorador/momentos.tsx:324-364, K/track-celebrations.tsx:351-425 |
| A próxima faixa está chegando | não | não | sim | sim | não | não | não | A/criar/page.tsx:91 e 413-418 |
| Festa de curso feito | não | sim | proposta | proposta | proposta | proposta | proposta | K/explorador/momentos.tsx:428-573 |
| Janela de conquista | não | sim | proposta | não | não | não | não | K/explorador/momentos.tsx:428-573 |
| Baú da unidade: pronto e aberto | sim | sim | sim | sim | sim | sim | sim, "Recompensa" | K/band-tracks/track-chest.tsx:88-103 e 469-531, K/chest-reward.tsx:19-117 |
| Baú fechado diz o que falta | proposta | sim | proposta | proposta | proposta | proposta | proposta | K/band-tracks/track-chest.tsx:199-248 |
| Tempo: aviso e fim | sim | sim | sim | sim | sim | sim | sim | K/usage-guard.tsx:103-108 e 284-300, K/explorador/tempo.tsx:20-119 |
| Sem internet | proposta | sim | proposta | proposta | proposta | proposta | proposta | K/explorador/estados.tsx:161-182 |
| Versão nova | não | sim | proposta | proposta | proposta | proposta | proposta | A/error.tsx:58-76 |
| Esperas, demora, página que não abriu ou não existe | sim | sim | sim | sim | sim | sim | sim | K/faixa/esperas.tsx:86-433, K/explorador/estados.tsx:53-114 |
| A família acompanha | sim | sim | sim | sim | sim | sim | não | K/family-watch-notice.tsx:18-76 |
| O perfil continua aqui (25 anos) | não | não | não | não | não | não | sim | K/age-continuation-notice.tsx:6-49 |

O prêmio do baú, com a conta do app (25 XP e 15 moedas por módulo dos cursos da unidade, MEM/application/band-tracks/learner-tracks.service.ts:121-160):

| | Faísca | Explorador | Construtor | Inventor ao Realizador |
|---|---|---|---|---|
| Módulos da unidade | 7 | 3 | 9 | 3 |
| Prêmio | 175 XP e 105 moedas | 75 XP e 45 moedas | 225 XP e 135 moedas | 75 XP e 45 moedas |

## 2. Corrigido

- BauPronto e BauAberto (seis) e BauAberto (Faísca): o prêmio era +15 XP e 15 moedas (20 moedas na Faísca). Agora é o da tabela acima, igual ao da tela da trilha.
- BauFechado, BauPronto e BauAberto (seis): a unidade é a mesma da tela da trilha, com todas as etapas. Do Inventor em diante as bibliotecas apareciam como cursos. A frase conta cursos ou etapas, como no app.
- BauAberto (Construtor em diante): a unidade é a última, então a frase fala também da trilha. No Realizador o título é "Trilha concluída".
- BauFechado (Faísca): mostrava 3 paradas de uma trilha que tem 7 cursos. Agora mostra os selos dos 7.
- FestaAlem (Explorador ao Visionário): mostrava +20 XP e +10 moedas para um curso inteiro. Agora é o que aulas e módulos do curso rendem: 165 XP e 90 moedas no Explorador, 225 XP e 100 moedas nas outras. A festa diz o nome do desafio.
- FestaTrilha, FestaT e FestaC (Arquiteto, Visionário e Realizador): aparecia código de programa na tela, no lugar do nome da trilha.
- TempoAviso (seis): o desenho do vídeo cortava o placar e o gato. Agora aparece inteiro.
- EsperaFerramenta (seis): "O gato na praia" aparecia em todas. Agora é a criação de cada faixa.
- FamiliaVe (Explorador ao Visionário): o aviso tinha um texto aqui e outro no Início. É o mesmo agora, o do app.
- NaoExiste, Novidade e FestaFaixa (seis): textos do app.
- BauNao (Faísca): "O baú não abriu. O prêmio continua lá dentro.", como no app.
- FestaAlem: "Voltar para a trilha" usa a seta, como nas outras páginas.
- BauFechado, TempoAviso, TempoAcabou, FestaCurso, EsperaAula, EsperaParte e MenuConta (seis): o curso, a aula e as etapas são os de agora, iguais aos do Início e de Aprender.
- A conta do prêmio do baú fica só em `t3-aprender.mjs` (`premioU`), e `t12-avisos.mjs` usa a mesma.
- Ordem dos botões nas janelas: o principal primeiro e o branco depois. Conferi as sete faixas, e nenhuma janela de dois botões estava trocada.

## 3. Ficou, com motivo

- "O baú não abriu agora" nas seis faixas: no app é um aviso curto no canto. Vira janela pelo motivo escrito em `mudancas/t12-avisos.md`.
- Apoios com Ouvir em azul: é a cor de Ouvir no padrão.
- MenuConta tem 390, 360 e 330 px: é um menu que abre do canto, e não uma janela.
- TempoAcabou (Faísca): "Trocar de criança" vem antes de "Chamar um adulto". Nenhum dos dois é "Agora não"; o adulto é a ajuda e fica no fim, como nas outras janelas.
- As cores fora da paleta que a conferência lista são do confete, dos desenhos e da chave desligada.

## 4. Peça comum e dúvida

- **O app corta as moedas em 100 por dia** (MEM/domain/gamification/coins.ts:30). O baú do Construtor promete 135 e o da Faísca 105, mas só entram até 100, menos o que já entrou no dia. As telas mostram a soma cheia nos dois momentos. Falta decidir: o baú fica fora do limite, ou a tela explica.
- `icones.json` não tem `circle-pause` nem `captions`, que o app usa em Apoios. "Menos movimento" está com a lua na Faísca e com setas nas outras.
- CursoNaoAbre (`t3b-cursos.mjs:94`): "Voltar para a trilha" usa outro ícone. Nas outras telas é a seta.
