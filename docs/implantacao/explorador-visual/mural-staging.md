# Mural dos Criadores em staging

## Decisão de 24 de dezembro de 2026

O piloto vale no Kids de staging, no Mural dos Criadores. O aceite inicial vigente no Família é obrigatório. A versão do termo é `staging-mural-13-v2`. Os aceites anteriores não valem para novos envios. O acesso da Faísca continua limitado a ver e jogar. O Clube, os espaços escolares e os projetos privados seguem as regras próprias.

| Situação | Decisão |
| --- | --- |
| Até 12 anos ou data de nascimento inconclusiva | A família aprova cada versão após a checagem. |
| Dos 13 aos 17, versão reconhecida e apresentação predefinida | Pode entrar direto no Mural. O responsável vê o aviso em Minha família, na aba Semana da criança. |
| Dos 13 aos 17, dúvida sobre conteúdo pessoal | O responsável decide antes de compartilhar. |
| Infração identificada | O envio é interrompido. A família não pode dispensar a regra. |
| Denúncia ou violação das regras | A equipe pode moderar o conteúdo. |

A idade é a da sessão no Auth. A faixa que escolhe o desenho da tela não determina a permissão. A aprovação específica fica ligada à versão do jogo, ao texto, à capa e à autoria. O pedido não troca o jogo público. A criança volta a compartilhar a mesma versão depois da decisão. Uma alteração exige nova conferência.

## Alcance da primeira verificação

A identificação automática confere os arquivos públicos dos modelos de blocos Pong, Dino Corredor, Labirinto dos Robôs e Corrida Infinita com o convite pronto, sem capa própria. Só o identificador técnico local e os dois horários de edição ficam fora da comparação com o modelo. Alterações no conteúdo, mídias ou código levam o pedido para a família. Conferir o material de cada modelo antes de aceitar outro resumo SHA-256. O teste da galeria deve detectar mudanças no gerador.

A checagem recusa links e formas de contato reconhecíveis na apresentação. A barreira de gravações de voz continua no Estúdio. A família deve conferir o jogo com a criança. O piloto não identifica todo possível abuso dentro de imagens ou programas, nem faz análise semântica de todos os jogos. Os avisos ficam no Família, sem e-mail. A aba Semana exibe até cinco avisos recentes.

## Operação

Aplicar a migração aditiva 0349 do Members pelo deploy normal. Implantar Members e Hub antes das interfaces. Validar as duas faixas com perfis fictícios, conferir a recusa após revogação, editar a versão com o pedido aberto e confirmar que o aceite antigo não libera a nova. Conferir também que a tentativa com o nome de um modelo e código modificado não publica automaticamente.

A regra exige os identificadores de projeto e ambiente do Railway de staging. Não habilitar em produção sem nova decisão, qualificação da detecção de infrações, entrega durável dos avisos e revisão do termo. Em contingência, voltar primeiro o Kids à versão anterior com fila de moderação. Preservar os registros de decisões.
