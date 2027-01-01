"""Converter o recorte local de biblioteca_aventura para o formato de decodificar.ts."""
import base64
import gzip
import hashlib
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

pastas = {
    'templo/templo': 'entrada_arco plataforma_friso_7x7 muro_friso_7m pilar_glifo_curto escadaria_pedra_3m',
    'templo/objetos': 'cerca_bambu_3_5m',
    'construcao': 'bloco_01_pacote',
    'doce/interacao': 'placa_pressao',
    'mecanismos': 'portao_01_pacote',
}
pin = '3f9f28ce47ad8220c1f233e22b8c01e6605fac54'


def codificar(b):
    return base64.b64encode(b).decode('ascii')


def converter(b):
    fim = 20 + struct.unpack_from('<I', b, 12)[0]
    doc = json.loads(b[20:fim])
    assert len(doc['nodes']) == len(doc['meshes']) == 1
    assert not {'rotation', 'scale', 'skin'} & doc['nodes'][0].keys()

    def vista(i):
        v = doc['bufferViews'][i]
        assert 'byteStride' not in v
        j = fim + 8 + v.get('byteOffset', 0)
        return b[j:j + v['byteLength']]

    def ler(i):
        a = doc['accessors'][i]
        n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
        tipo = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        return np.frombuffer(vista(a['bufferView']), tipo, a['count'] * n,
                             a.get('byteOffset', 0)).reshape(-1, n)

    pos, norm, cores, indices = [], [], [], []
    for parte in doc['meshes'][0]['primitives']:
        assert parte.get('mode', 4) == 4
        attr = parte['attributes']
        indices.append(ler(parte['indices']).astype(int) + sum(map(len, pos)))
        pos.append(ler(attr['POSITION']))
        norm.append(ler(attr['NORMAL']))
        uv = ler(attr['TEXCOORD_0'])
        mat = doc['materials'][parte['material']]['pbrMetallicRoughness']
        tex = doc['textures'][mat['baseColorTexture']['index']]
        origem = tex.get('source', tex.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
        img = Image.open(io.BytesIO(vista(doc['images'][origem]['bufferView']))).convert('RGB')
        x, y = np.floor((uv % 1) * img.size).astype(int).T
        cores.append(np.asarray(img)[y, x])
    v, n, c, i = map(np.concatenate, (pos, norm, cores, indices))
    assert np.isfinite(v).all() and np.isfinite(n).all() and i.max() < len(v) < 65535
    d = np.ptp(v, axis=0)
    v = (v - v.min(axis=0) - d / 2) * (39000 / d.max())
    dados = dict(d=d.tolist(), v=[codificar(v.round().astype('<i2'))],
                 n=[codificar((127 * n).round().astype('i1'))],
                 c=codificar(c.tobytes()), i=codificar(i.astype('<u2')))
    return codificar(gzip.compress(json.dumps(dados).encode(), mtime=0))


modelos, hashes = {}, {}
for pasta, nomes in pastas.items():
    for nome in nomes.split():
        caminho = f'{pasta}/glb/{nome}.glb'
        arquivo = Path(sys.argv[1]) / caminho
        b = (arquivo if arquivo.exists() else Path(sys.argv[1]) / arquivo.name).read_bytes()
        hashes[caminho] = hashlib.sha256(b).hexdigest()
        modelos[nome] = converter(b)
manifesto = Path(__file__).with_name('patio-origens.json')
origens = dict(repositorio='informach/artes-3d', revisao=pin, sha256=hashes)
if manifesto.exists() and json.loads(manifesto.read_text()) != origens:
    raise ValueError('Divergência na origem das malhas')
manifesto.write_text(json.dumps(origens, indent=2) + '\n')
destino = manifesto.parent.parent / 'src/aventura/patio/arte.json'
destino.write_text(json.dumps(modelos, indent=2) + '\n')
