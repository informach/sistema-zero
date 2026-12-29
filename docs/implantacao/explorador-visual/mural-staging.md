# Jogos no Mural do Kids em staging

## Decisão de 24 de dezembro de 2026

O piloto vale no Mural dos Criadores para perfis pessoais do Kids de até 17 anos, inclusive a Faísca. O direito ao Estúdio e ao Mural continua obrigatório. O Clube, as escolas e as publicações de adultos seguem suas próprias regras.

Ao terminar o cadastro, a família pode liberar separadamente o Mural, o ditado de recados, a conversa com o Zappy e as gravações de personagens. As opções começam desligadas. Aprender, criar em particular e ouvir as falas prontas independem dessas escolhas. Câmera, transmissões e suporte continuam separados.

O botão de salvar registra as escolhas nas respectivas fontes. Cada aceite recebe um recibo. Se uma gravação falhar, a tela permite tentar novamente sem repetir os aceites já confirmados. Para alterar uma decisão anterior, abra Minha família → Permissões. Uma conta de suporte não pode decidir pela família.

## Conversa com o Zappy em staging

O termo staging-zappy-v1 também vale para os perfis que já tinham a conversa ligada. O controle da família, a disponibilidade por faixa, a regra da escola e o aceite vigente precisam permitir a conversa. O Members consulta o Auth para o Estúdio e o Pensa. Uma retirada interrompe novas chamadas, inclusive entre a reserva e o despacho. Se o Auth não responder, a conversa fica indisponível. A leitura de falas prontas, o ditado e as gravações de personagens são independentes.

> Autorizo a criança a conversar com o Zappy no Estúdio e no Pensa, nas faixas em que ele estiver disponível. O assistente usa inteligência artificial e pode errar. Vou orientar a criança a evitar dados pessoais. Posso desligar a conversa em Permissões.

## Termo staging-mural-v3

> Autorizo a publicação de jogos no Mural do Kids após a checagem da plataforma. Outros participantes poderão jogar. Receberei avisos e poderei retirar um jogo ou pausar novas publicações quando quiser.

A troca da versão exige novo aceite para compartilhar. Recusas e retiradas anteriores continuam registradas. Nenhum pedido da versão anterior substitui o aceite atual.

## O que acontece com o jogo

- O servidor confere a idade, a licença, o destino, o conteúdo e o aceite. Jogos aprovados podem aparecer sem pedido por versão. A aba Semana mostra até cinco avisos recentes. A família pode acompanhar os jogos em Comunidade → Mural → Da minha família.
- Se a checagem não conseguir validar o conteúdo, a criação permanece privada para ajustes. O Estúdio recusa gravações próprias. A apresentação não pode incluir dados de contato. A equipe continua responsável por denúncias e infrações.
- Retirar do Mural oculta o jogo e impede novas aberturas pelo link público. A criação original continua no Estúdio. Pausar a autorização impede novos envios e preserva as publicações anteriores.

A checagem automática reconhece os modelos originais de blocos Pong, Dino Corredor, Labirinto dos Robôs e Corrida Infinita com o convite pronto e sem capa própria. Apenas o identificador local e os horários de edição ficam fora da comparação. Código alterado, textos livres, imagens ou outras mudanças exigem nova qualificação técnica do conteúdo. Para ampliar a lista, conferir o jogo inteiro e o teste da galeria antes de registrar seu resumo SHA-256.

## Operação

Manter a migração 0349 do Members. Verificar o termo no Auth e instalar Hub e Members antes das interfaces. Testar idades 6, 12, 13 e 17, falta de aceite, revogação, tentativa de enviar uma cópia modificada, acesso de outra família e retirada pelo responsável. Conferir a visibilidade depois da retirada pelo campo visible da consulta do jogo.

O piloto exige o projeto e o ambiente oficiais do Railway de staging. O aviso interno é tentado duas vezes após a publicação. Antes de levar a regra para produção, implementar entrega durável dos avisos, qualificar a verificação de conteúdo e revisar o termo. Em contingência, suspender novos envios e preservar decisões e projetos.
