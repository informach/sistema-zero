"""Monta o artefato do pacote local do Multiplayer (MP-53), reproduzível em qualquer sistema.

O artefato é a biblioteca do "Baixar fonte" do Python exatamente como o Estúdio põe no zip
(`packages/multiplayer-python/pacote`, com `versao.json`, `DEPENDENCIAS.json` e `LICENCAS.txt` em
`sistemazero_multiplayer/`), mais o kernel `.wasm` do lançamento e um `SHA256SUMS` com o hash de
cada arquivo. Não leva projeto de criança, regras, endereço nem segredo.

Zip sem compressão, data fixa (1980-01-01), permissões fixas e nomes em ordem: os mesmos bytes no
Windows, no macOS e no Linux. Quem chama é `scripts/multiplayer/release-artifacts.ts`.

Uso:
    python -I -B scripts/build.py --pacote <pasta pacote> --kernel <arquivo .wasm> --saida <zip>
"""
import argparse
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

NOME_DO_KERNEL = re.compile(r'^multiplayer_sim-([a-f0-9]{64})\.wasm$')
NOME_VALIDO = re.compile(r'^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$')
DATA_FIXA = (1980, 1, 1, 0, 0, 0)


def sha256(dados):
    return hashlib.sha256(dados).hexdigest()


def arquivos_do_pacote(pasta):
    arquivos = {}
    for caminho in sorted(pasta.rglob('*')):
        if not caminho.is_file():
            continue
        relativo = caminho.relative_to(pasta).as_posix()
        if '__pycache__' in relativo.split('/') or relativo.endswith('.pyc'):
            continue
        dados = caminho.read_bytes()
        if b'\r' in dados and not relativo.endswith('.wasm'):
            raise SystemExit(f'{relativo} precisa estar em LF.')
        arquivos[relativo] = dados
    return arquivos


def montar(pasta, kernel, saida):
    arquivos = arquivos_do_pacote(pasta)
    versao = json.loads(arquivos['sistemazero_multiplayer/versao.json'])
    nome = NOME_DO_KERNEL.match(kernel.name)
    dados_do_kernel = kernel.read_bytes()
    if not nome or sha256(dados_do_kernel) != nome.group(1):
        raise SystemExit('O kernel não confere com o hash do nome.')
    if nome.group(1) != versao['kernel']:
        raise SystemExit('O kernel não é o do versao.json do pacote.')
    destino_do_kernel = f'sistemazero_multiplayer/kernel/{kernel.name}'
    if destino_do_kernel in arquivos:
        raise SystemExit('A pasta do pacote não pode ter kernel: ele vem do lançamento.')
    arquivos[destino_do_kernel] = dados_do_kernel
    linhas = ''.join(f'{sha256(dados)}  {nome}\n' for nome, dados in sorted(arquivos.items()))
    arquivos['SHA256SUMS'] = linhas.encode('ascii')
    saida.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(saida, 'w', compression=zipfile.ZIP_STORED) as zipado:
        for nome_do_arquivo in sorted(arquivos):
            if not NOME_VALIDO.match(nome_do_arquivo):
                raise SystemExit(f'Nome fora do formato: {nome_do_arquivo}')
            info = zipfile.ZipInfo(nome_do_arquivo, date_time=DATA_FIXA)
            info.compress_type = zipfile.ZIP_STORED
            info.create_system = 3
            info.create_version = 20
            info.extract_version = 20
            info.external_attr = (0o100644 << 16)
            zipado.writestr(info, arquivos[nome_do_arquivo])
    dados = saida.read_bytes()
    return {'sha256': sha256(dados), 'bytes': len(dados), 'arquivos': len(arquivos),
            'versao': versao['versao']}


def main(argv=None):
    leitor = argparse.ArgumentParser(description='Monta o artefato do pacote local do Multiplayer.')
    leitor.add_argument('--pacote', required=True, type=Path)
    leitor.add_argument('--kernel', required=True, type=Path)
    leitor.add_argument('--saida', required=True, type=Path)
    argumentos = leitor.parse_args(argv)
    resultado = montar(argumentos.pacote.resolve(), argumentos.kernel.resolve(),
                       argumentos.saida.resolve())
    sys.stdout.write(json.dumps(resultado) + '\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
