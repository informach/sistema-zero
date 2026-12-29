"""Biblioteca do Multiplayer do Sistema Zero para jogar em rede de casa, sem a plataforma.

- `servidor_da_sala.py` (na pasta do projeto) abre a sala e roda o kernel da partida;
- `jogar_em_rede.py` entra na sala e roda o seu programa com o `sz` do Estúdio;
- `partida.json` tem as regras que o Estúdio preparou e o hash de cada arquivo.

Nada aqui fala com a internet, guarda conta ou senha, ou executa código que chega pela rede.
"""
VERSAO = 1
