# Proposta da extensão Multiplayer do Estúdio

> **Revisão normativa de 03/12/2026:** a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) atualiza produto, sujeitos, sessões, prazos e aceites. Não há produto de clínicas/instituições. Escola é etapa própria; Família preserva a aprendizagem adulta.

Versão 1 · 29/11/2026 · Proposta de produto e arquitetura para revisão.

A extensão Multiplayer permitirá que crianças criem jogos para brincar com irmãos, responsáveis e colegas em dispositivos diferentes. Será uma única extensão complementar, com os mesmos conceitos e blocos em JavaScript e Python, integrada às extensões gráficas do Estúdio por implementações próprias. As partidas terão participação por convite, até quatro jogadores e até três salas simultâneas por perfil autor, somando todos os seus jogos.

O produto combina criação, convivência em grupos pequenos e aprendizagem de regras compartilhadas. A proposta contempla cooperação, turnos e competição de ação, com entregas graduais e critérios de homologação por motor. A interface infantil permanece simples; autorização, sincronização e limites ficam sob responsabilidade da plataforma.

Este arquivo apresenta o funcionamento completo do produto. Os detalhes complementares estão em:

- [Arquitetura, contratos e critérios de aceite](arquitetura-e-contratos.md).
- [Pesquisa, custos, riscos e sequência de entrega](pesquisa-custos-e-entrega.md).
- [Plano técnico de implementação da versão completa](../../superpowers/plans/2026-11-29-multiplayer-completo.md), com contratos, 64 tarefas, matriz dos dez motores, exportação nativa, recuperação e aceite integrado. O plano cobre também os itens antes descritos como expansão, sem reduzir a entrega ao piloto.

## Situação da entrega em 27/12/2026: implementado e proposto

Este documento continua sendo a proposta do produto. O que já está implementado tem recibo em
`docs/qa/multiplayer/` e caixa marcada na [matriz de cobertura](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md),
que é a fonte da situação de cada tarefa. O Multiplayer roda só no staging, para a equipe; a
abertura para as famílias e a produção dependem da MP-62 (parada por decisão da direção do
produto). Tudo o que não aparece como implementado abaixo segue como proposta.

| Parte | Situação | Recibo |
| --- | --- | --- |
| Kernel 2D e 3D, regras, previsão e compilador (MP-01 a MP-08) | Implementado | [MP-01](../../qa/multiplayer/MP-01.md) a [MP-08](../../qa/multiplayer/MP-08.md) |
| Direitos, autoria, prazo, Família e Escola separadas, convidados (MP-09 a 11, 14, 15) | Implementado no staging | [Passo 2](../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) |
| Benefícios por oferta e ciclo financeiro V2 (MP-12, 13) | Parcial: depende de decisões da direção do produto | [Passo 2](../../qa/multiplayer/PASSO2-DIREITOS-ACEITE-20261224.md) |
| Salas, vagas, sala autoritativa, convites, borda WSS, retomada, várias réplicas e revogações (MP-17 a 21, 23 a 25) | Implementado e provado no staging | [Passo 1](../../qa/multiplayer/PASSO1-RESTO-20261224.md), [prova real da MP-24](../../qa/multiplayer/MP-24-PROVA-REAL-20261227.md) |
| Regra de hospedagem, revisões retidas e players (MP-26 a 28) | Implementado | [MP-26](../../qa/multiplayer/MP-26-autorizacao-comum-20261224.md), [MP-27](../../qa/multiplayer/MP-27-revisao-retida-20261224.md), [MP-28](../../qa/multiplayer/MP-28-regra-de-hospedagem-20261224.md) |
| Blocos em JavaScript (MP-29) | Implementado | [MP-29](../../qa/multiplayer/MP-29.md) |
| Python, formato e os dez motores (MP-22, 30, 31, 34 a 44) | Parcial: simulador de quatro pessoas e harness comum implementados (MP-32, 33); aceite de cada motor em aberto | [Passo 3](../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md), [Passo 3 Python](../../qa/multiplayer/PASSO3-PYTHON-20261224.md) |
| Telas da criança, convidado, Família e Admin (MP-45 a 48) | Implementado no staging, atrás de `MULTIPLAYER_FAMILY_CONTROLS` desligada; aceite em aberto | [MP-45](../../qa/multiplayer/MP-45-sala-nas-telas-kids-e-adulto-20261224.md), [MP-47](../../qa/multiplayer/MP-47-salas-da-crianca-no-familia-20261223.md), [MP-48](../../qa/multiplayer/MP-48-admin-multiplayer-20261223.md) |
| Pacote local, exportação web, exemplos e Zappy (MP-49 a 52) | Parcial | [MP-49](../../qa/multiplayer/MP-49-PACOTE-LOCAL-20261224.md), [MP-52](../../qa/multiplayer/MP-52-ZAPPY-20261224.md) |
| Artefatos verificáveis, privacidade e aparelhos reais (MP-53, 55, 57) | Implementado | [MP-53](../../qa/multiplayer/MP-53-ARTEFATOS-20261224.md), [MP-55](../../qa/multiplayer/MP-55-SEGURANCA-20261224.md), [MP-57](../../qa/multiplayer/MP-57-PARTE2-20261226.md) |
| Capacidade, integração e carga (MP-54, 56, 58) | Parcial: certidão de capacidade e repetição no ambiente da abertura | [MP-54](../../qa/multiplayer/MP-54-CAPACIDADE-20261224.md), [MP-58](../../qa/multiplayer/MP-58-CARGA-20261224.md) |
| Runbooks de incidentes, suporte, rotação de chaves, atualizações e exclusão (MP-63) | Documentos e teste de integridade feitos; a repetição no ambiente da abertura fica para a MP-62 | [MP-63](../../qa/multiplayer/MP-63-RUNBOOKS-20261227.md) e [`docs/operacao/multiplayer/`](../../operacao/multiplayer/incidentes.md) |
| Infraestrutura, CI, migração, rollout e aceite final (MP-59 a 62, 64) | Não concluído (MP-59 e 60 em andamento; MP-62 parada) | |

## 1. Decisões consolidadas da conversa

| Tema | Decisão |
| --- | --- |
| Extensões por projeto | No máximo uma extensão principal. Multiplayer é a única extensão adicional permitida. |
| Linguagens | JavaScript e Python. |
| Apresentação dos blocos | Uma extensão e um vocabulário comum, organizados em subcategorias. |
| Integração com motores | Implementação específica para cada extensão principal, escolhida pelo ambiente validado do projeto. |
| Tipos de jogo | Cooperação, turnos e competição de ação. As categorias podem ser combinadas. |
| Jogadores | Até quatro pessoas por sala, contando quem a abriu. O jogo pode exigir duas, três ou quatro. |
| Quantidade de salas | Até três salas simultâneas por perfil autor, somando todos os seus jogos. |
| Quem abre uma sala | Pessoas autorizadas a jogar a publicação, mesmo quando não são suas autoras. |
| A quem a sala é atribuída | Ao perfil autor da publicação, independentemente de quem a abriu. |
| Entrada | Por convite. Não haverá busca pública de jogadores ou entrada automática de desconhecidos. |
| Multiplayer após o fim do acesso | Suspensão da execução no término efetivo do direito que sustenta a publicação, incluindo partidas em andamento. |
| Outros jogos após o fim do acesso | Execução disponível por mais doze meses de calendário; depois ficam adormecidos. |
| Preservação | Código, publicação, capa e endereço permanecem guardados. A renovação reativa a execução. |

Cancelar a renovação não antecipa o término de um período já pago. A regra considera o acesso vigente que realmente sustenta a publicação, inclusive quando fornecido por uma escola com contrato explícito em sua etapa própria. O acesso de quem visita o jogo não substitui o do autor para custear suas partidas.

A assinatura cobre dois adultos responsáveis e duas crianças, com até três extras, sem exigir preencher as vagas. Cada pessoa conserva sua identidade, autoria e progresso. A cobertura digital, a guarda e a participação são verificações diferentes. Avulsos mantêm o contrato adquirido e não liberam criação livre por consequência.

Edição de trabalho iniciado (30 dias), consulta/exportação (90 dias) e retenção interna têm prazos próprios. Eles não substituem a regra confirmada de execução no Mural: Multiplayer em T, individual até T + 12 meses de calendário. O fim da última fonte aplicável ao escopo define T.

## 2. Complementos recomendados nesta proposta

As decisões acima são o escopo já definido. Os pontos abaixo completam o desenho do produto e são recomendações desta versão, ainda não regras implantadas:

| Complemento | Recomendação |
| --- | --- |
| Identificação | Criar e entrar em salas online usando a identidade já validada da plataforma. Não exigir assinatura de cada convidado. |
| Controles familiares | Separar autorização para a criança participar de partidas da autorização para abrir partidas das criações dela. Ambas começam desligadas para crianças até a configuração do responsável. |
| Pessoas de fora da família | Convite dirigido a perfil autorizado ou aprovação explícita do anfitrião. Convite genérico não dá entrada automática. |
| Responsáveis jogando | Identidade própria de responsável com vínculo verificado; sem compartilhar a senha do perfil infantil. |
| Anfitriões | Cada pessoa mantém no máximo uma sala aberta como anfitriã por vez. |
| Reconexão | Reservar o lugar por até 60 segundos após queda involuntária, sem ultrapassar o vencimento do acesso. |
| Sala vazia | Encerrar após 120 segundos sem ninguém conectado. |
| Sala de espera | Expirar após cinco minutos se a partida não começou, com aviso antes de fechar. |
| Comunicação | Reações prontas opcionais. Sem chat livre, voz, câmera ou mensagens privadas na primeira versão. |
| Exposição | Não mostrar códigos de salas, presença de crianças ou seus dados no cartão público do Mural. |

Prazos operacionais são configurações centrais do produto, verificadas pelo servidor. Não ficam à disposição do código do aluno. O piloto pode ajustá-los com base em reconexões, abandono e compreensão das crianças. O limite de três salas e quatro jogadores permanece uma decisão de produto, e não um parâmetro negociado pelo visitante.

## 3. A experiência de quem cria

1. A criança escolhe uma extensão principal, como Jogo 2D ou Pygame Zero.
2. Instala Multiplayer, quando o recurso estiver liberado para seu perfil e ambiente.
3. Começa com um modelo ou acrescenta os blocos ao projeto existente.
4. Define personagens dos jogadores, objetos compartilhados, regras e quantidade de participantes.
5. Usa uma simulação local para observar os jogadores e suas ações sem precisar de outros dispositivos.
6. Testa online com convidados quando desejar, usando as mesmas permissões e limites de salas.
7. Publica uma revisão que poderá ser jogada por outras pessoas autorizadas.

Instalar a extensão não converte automaticamente qualquer programa em multiplayer. O criador precisa declarar o que pertence a cada jogador e o que será compartilhado. Os modelos ensinam essa preparação sem exigir que a criança programe protocolos de rede.

Um personagem controlado pelo jogador, uma moeda única da sala e uma pontuação da equipe são compartilhados. Câmera, volume, foco do teclado e preferências visuais continuam individuais. A mudança de motor exige validação das associações; a seleção de implementação não converte silenciosamente todo o programa de um motor para outro.

Projetos vazios continuam permitidos sem extensão principal. Para instalar Multiplayer em um jogo, é necessária uma extensão principal suportada. Importação, gravação, publicação e execução devem aplicar a mesma regra de composição do editor.

## 4. Organização dos blocos

As cinco subcategorias abaixo compõem uma única extensão. As descrições são propostas de vocabulário; os identificadores técnicos ficam separados dos textos traduzidos.

| Subcategoria | Blocos e conceitos propostos |
| --- | --- |
| Sala e jogadores | Quando a partida começar; quando um jogador entrar ou sair; meu jogador; quantidade de jogadores; para cada jogador; jogador está conectado. |
| Mundo compartilhado | Associar este personagem a um jogador; criar objeto para todos; definir valor compartilhado; quando um valor mudar; pedir uma ação da partida; regra para validar uma ação. |
| Cooperação | Colocar jogadores na equipe; pontuação da equipe; objetivo coletivo; quando a equipe completar o objetivo. |
| Turnos | Começar rodada; jogador da vez; é a minha vez; enviar jogada; passar a vez; encerrar rodada. |
| Ação e competição | Usar controles do meu jogador; acompanhar personagem de cada jogador; marcar ponto confirmado; resultado da rodada; vitória individual ou por equipe. |

Criar sala, convidar, admitir pessoas e sair são controles da plataforma. Um bloco do aluno pode solicitar a abertura dessa interface, mas não pode criar salas escondidas, aceitar pessoas sozinho ou contornar permissões. Reiniciar um jogo local não significa reiniciar a partida de todos: recomeçar uma rodada online passa pelas regras da sala.

O vocabulário deve conservar o mesmo significado nas duas linguagens. A Ponte mostra comandos JavaScript ou Python correspondentes. Os adaptadores fazem as traduções internas, e os blocos de rede não precisam expor eixos ou tipos exclusivos de um motor.

Valores compartilhados têm tipos e limites declarados: números, verdadeiro/falso, escolhas de uma lista e referências de objetos. Não haverá um bloco de enviar texto livre para outros jogadores. Textos fixos do jogo e reações serão tratados como conteúdo da publicação, sujeito às regras de autoria e moderação existentes.

## 5. A experiência de quem joga

No Mural, a publicação multiplayer oferece **Criar uma sala** e **Entrar com convite**. Apenas o autor, seus responsáveis e a administração visualizam suas salas e o consumo do limite. Um visitante não recebe uma lista das pessoas ou das partidas em andamento.

Exemplo: Ana publicou três jogos. Um colega abre uma sala do primeiro, o irmão abre outra do mesmo jogo e outra colega abre uma sala do segundo. As três vagas da Ana estão ocupadas. Isso não ocupa salas dos convidados; uma quarta sala de qualquer jogo da Ana deve aguardar o encerramento de uma existente.

O fluxo de sala é:

1. A pessoa pede para criar uma sala privada de uma revisão publicada.
2. A plataforma verifica permissões, disponibilidade do jogo e o limite do autor.
3. A sala de espera mostra até quatro lugares, com símbolos, cores e rótulos compreensíveis.
4. O anfitrião convida as pessoas desejadas. Perfis sem convite dirigido pedem entrada e aguardam aprovação.
5. A partida começa quando houver a quantidade exigida e os jogadores estiverem prontos.
6. Qualquer participante pode sair. O anfitrião pode encerrar a sala; autor, responsável autorizado e moderação têm controles próprios para interromper uma sala de suas criações.

Uma entrada nova durante a partida depende de o jogo oferecer um ponto de entrada seguro. A configuração inicial recomendada permite entrar na sala de espera e voltar por reconexão; ingressar do zero numa rodada em andamento só aparece nos modelos que implementarem esse comportamento.

O anfitrião organiza a participação. O servidor decide o estado e os resultados do jogo. Se o anfitrião sair voluntariamente sem encerrar a sala, a organização pode passar a um participante já admitido, segundo regra explícita e determinística. Isso não transfere a autoria, os custos ou privilégios familiares. Se ninguém permanecer, começa a contagem para fechar a sala vazia.

Não haverá espectadores conectados ao jogo fora das quatro vagas. Os painéis dos responsáveis e da equipe consultam os controles e registros operacionais sem criar um quinto jogador oculto.

## 6. Crianças como público principal

### Entrada e convivência

O recurso será privado por padrão. Um link encaminhado não comprova que a pessoa é conhecida. Por isso, o convite precisa ser combinado com identidade validada, regras do espaço e admissão adequada. Um participante removido não retorna usando o mesmo convite; o anfitrião pode invalidar o convite e gerar outro.

No Família, os responsáveis gerenciam somente as crianças com guarda e permissão atuais. Kids mantém sessão infantil própria por aparelho. Conta adulta sem autorização não entra em sala infantil por possuir o código. A futura Escola terá escopo separado, sem produto de clínica e sem acesso ao histórico doméstico; convite não atravessa essas fronteiras.

Para uma primeira entrega, a proposta usa perfis já identificados. Participação de convidados sem cadastro existente exige um fluxo separado de convite patrocinado e validação pelo responsável. Esse fluxo não deve ser improvisado com campos de nome e idade ou senhas emprestadas.

### Controles e linguagem

- Os responsáveis podem permitir participação online e disponibilidade multiplayer das criações separadamente.
- O limite diário da criança continua valendo durante a partida. Ela recebe os avisos existentes; ao terminar o tempo, sua participação é encerrada sem congelar os demais jogadores.
- Desligar a participação remove aquela criança. Desligar a disponibilidade das criações fecha as salas dos jogos daquele perfil.
- Sair, pedir ajuda, silenciar reações e denunciar precisam estar sempre acessíveis.
- Mensagens de erro explicam a ação possível: aguardar, tentar reconectar, escolher outro jogo ou pedir ajuda a um responsável.
- Informações de cobrança e contratação ficam na área dos responsáveis. A criança não recebe pressão de compra para voltar a brincar.
- A interface deve aceitar teclado e toque, ter foco visível, não depender apenas de cor e respeitar redução de movimento.

Botões principais devem buscar pelo menos 44 × 44 pixels CSS e espaçamento confortável. A referência é o critério ampliado de tamanho de alvo da [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html); isso não constitui uma declaração de conformidade integral.

O desenho acompanha a orientação da [ANPD sobre proteção desde a concepção em serviços acessíveis a crianças](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-que-esclarece-quem-deve-cumprir-e-quais-sao-as-responsabilidades-das-plataformas-na-protecao-de-criancas-e-adolescentes). Antes da abertura pública, o fluxo de dados, supervisão, identidade e retenção deve passar pela avaliação de privacidade aplicável ao produto.

## 7. Mural e disponibilidade após o término do acesso

Publicação e direito de executar serão estados diferentes. Um jogo adormecido continua guardado e mantém seu endereço. Não será apagado nem republicado com outro identificador quando o acesso voltar.

| Condição | Multiplayer | Jogo sem Multiplayer |
| --- | --- | --- |
| Direito que sustenta a publicação vigente | Pode abrir e manter salas, respeitando permissões e cotas. | Pode ser executado. |
| Renovação cancelada, mas período pago ainda válido | Mantém a execução até o vencimento. | Mantém a execução. |
| Direito efetivamente encerrado em T | Não abre novas salas; as salas existentes são encerradas em T. | Pode ser executado até T + 12 meses de calendário. |
| Prazo adicional terminado | Permanece adormecido. | Fica adormecido. |
| Direito reativado | Volta a permitir novas partidas, sem recuperar automaticamente uma sala encerrada. | Volta a permitir execução no mesmo endereço. |

Na fronteira T, vale o relógio do servidor. Reconexão, renovação de ticket ou partida iniciada antes não prorrogam o direito. O vencimento conhecido precisa ser agendado e verificado nas ações, sem depender apenas de uma rotina diária. Eventos de revogação imediata devem invalidar a autorização também nos serviços de partidas.

Doze meses significam meses de calendário, usando o cálculo de prazos adotado na plataforma e registrando a data absoluta. Publicar nova versão, mudar título ou receber visitas não reinicia o prazo. Havendo acessos sobrepostos que realmente incluam a hospedagem, o prazo só começa quando acaba o último direito aplicável.

Um projeto publicado com Multiplayer segue a regra multiplayer. Ele não ganha automaticamente mais doze meses por oferecer uma opção de um jogador. Um jogo individual separado precisa ser uma publicação validada como tal, com autoria e acesso próprios, mantendo o mesmo limite global de salas do perfil para suas outras criações.

O estado adormecido limita o player hospedado e os serviços online da plataforma. Código exportado pode ser executado fora dela; a preservação e a exportação de fontes não concedem uso ilimitado dos nossos servidores.

### Ofertas, visitantes e publicações anteriores

Comprar qualquer curso ou ferramenta não habilita Multiplayer automaticamente. A oferta ou vínculo precisa declarar esse direito. Para o lançamento, recomenda-se concedê-lo nas assinaturas e licenças institucionais selecionadas no catálogo. Ofertas avulsas e presentes conservam seus direitos existentes até uma configuração comercial explícita para o recurso novo.

O visitante continua podendo ver publicações e jogar jogos disponíveis de outros autores, segundo as permissões do Mural. O que muda é a disponibilidade da execução de cada publicação, determinada pelos direitos de seu autor.

As páginas do Cadê hoje comunicam visita ao Mural para ver e jogar depois do prazo. A transição precisa atualizar essa comunicação e distinguir visita ao acervo de hospedagem das próprias criações. Recomenda-se versionar a política por publicação e preservar o histórico contratado. Para publicações antigas sem prazo definido de execução, a proposta de transição é avisar antes da mudança e conceder doze meses a partir da ativação da política nova, sem adormecimento retroativo imediato. A aplicação dessa transição deve ser uma decisão comercial registrada antes da migração.

## 8. Autoria, revisão e compatibilidade

Cada sala fica presa à revisão publicada, linguagem, motor, versão do adaptador e versão das regras da partida. Uma atualização no editor não muda uma sala em andamento. Revisões antigas continuam retidas enquanto houver salas válidas que dependam delas; um convite válido resolve a revisão daquela sala, mesmo que o cartão do Mural já apresente outra.

Os formatos de projeto devem guardar a configuração do multiplayer e suas regras, mas nunca códigos ativos de convite, credenciais ou tickets. Salvar um arquivo e abri-lo em outro computador não transfere permissões de autoria ou de hospedagem.

Os modos Blocos, Ponte e Código usam os mesmos contratos. No Pro, o SDK usa a mesma política online; código customizado não recebe um servidor arbitrário para executar JavaScript ou Python. A simulação compartilhada usa o conjunto de regras homologadas da plataforma.

Exportar um projeto deve preservar as fontes e informar a dependência do serviço online. Na primeira versão, as partidas online são iniciadas pelos players autorizados da plataforma. Multiplayer em executáveis desktop exportados é uma entrega específica de SDK e autenticação, não uma compatibilidade presumida do export atual.

## 9. Exemplos pedagógicos e primeiros jogos

| Modelo | Aprendizagem | Modalidades |
| --- | --- | --- |
| Jardim em equipe | Cada pessoa encontra objetos diferentes; o grupo compartilha uma contagem. | Cooperação. |
| Ponte das cores | Uma pessoa aciona um mecanismo para outra atravessar. | Cooperação em tempo real. |
| Trilha das escolhas | Cada pessoa faz uma jogada válida e passa a vez. | Turnos e equipes. |
| Corrida dos criadores | Cada jogador controla seu personagem e o resultado é confirmado pela partida. | Competição de ação. |
| Expedição no farol | Avatares diferentes exploram uma área e realizam objetivos coletivos. | Cooperação 3D. |
| Desenho em dupla | Tartarugas ou objetos com donos definidos produzem uma composição compartilhada. | Cooperação com Python. |

Exemplos devem ser projetos separados dos cursos atuais. Qualquer adaptação futura de Cadê, Chave, Ilha ou Jardim precisa preservar a versão do curso já publicado e passar pela sua própria revisão pedagógica.

O Zappy deve conhecer o vocabulário, os limites, a diferença entre estado local e compartilhado e as capacidades de cada adaptador. Ele não pode prometer uma extensão incompatível, sugerir senhas, inventar blocos ou orientar a criança a contornar uma autorização familiar. A divulgação dos blocos será progressiva, com exemplos curtos e ajuda contextual.

## 10. Família, Escola e administração

Na área da família, recomenda-se mostrar, por perfil, as salas das suas criações, os controles de participação, as datas de disponibilidade das publicações e a ação de encerramento. A criança vê apenas o necessário para jogar e compreender a situação do seu projeto.

Propõe-se uma área nova **Conteúdo > Multiplayer** no Admin, com salas, publicações, direitos de execução, eventos de encerramento, uso agregado e denúncias. A equipe pode localizar a origem de uma sala, identificar seu autor e anfitrião e encerrá-la com motivo registrado. Não é preciso navegar na guia Campanhas para gerir partidas.

Na etapa própria da Escola, profissionais só consultam e administram o contexto escolar autorizado, sem adquirir guarda ou dados domésticos. Contrato escolar explícito pode sustentar sua execução. A cota continua em três salas por sujeito autor, não para toda a escola. Uma criança não recebe outra identidade ou outra cota ao somar uma fonte escolar. Escola não bloqueia a abertura familiar.

## 11. Critérios de conclusão do produto

A extensão está pronta para uma modalidade e um motor quando:

1. Editor, importação, publicação e execução recusam duas extensões principais.
2. Os mesmos blocos de multiplayer têm comportamento equivalente no adaptador homologado.
3. O quarto pedido simultâneo de criação para um autor não passa; o quinto jogador também não.
4. Convites, permissões familiares e limites de espaços são verificados pelo servidor.
5. Reconexão não duplica personagem, ponto, jogador ou sala.
6. Término do acesso encerra multiplayer e respeita os doze meses dos jogos individuais.
7. A criança consegue entrar, identificar seu jogador, sair e recuperar uma interrupção com instruções compreensíveis.
8. Há teste real com dispositivos distintos, redes distintas e revisão pública retida.
9. Há medições de capacidade, custo e critérios de pausa da expansão do piloto.
10. As páginas comerciais, o Admin e a área dos responsáveis apresentam a mesma política efetiva.

O detalhamento técnico, as hipóteses de custo e as etapas de entrega são parte desta proposta, nos dois documentos complementares. Os parâmetros novos e a transição de publicações anteriores permanecem identificados como recomendações para revisão; nenhuma dessas políticas foi aplicada aos ambientes por este documento.
