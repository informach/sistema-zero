"""Gera a revisão em área de trabalho e atualiza a pasta que a equipe já usa."""
from datetime import datetime
from pathlib import Path
import hashlib
import os
import shutil
import subprocess
import sys
from uuid import uuid4

here=Path(__file__).resolve().parent
root=here.parents[2]
folder=Path.home()/'Videos'/'Sistema Zero - Pilotos SVG 2026-12-22'
ledger='projetos/sha256.txt'
def digest(path):
    with path.open('rb') as src:
        return hashlib.file_digest(src,'sha256').hexdigest()

def checked(base):
    known={}
    for row in (base/ledger).read_text(encoding='utf8').splitlines():
        value,name=row.split('  ',1)
        dest=(base/name).resolve()
        if not dest.is_relative_to(base.resolve()) or name in known or digest(dest)!=value:
            raise RuntimeError('Arquivo alterado. Edição preservada em '+str(dest))
        known[name]=value
    known[ledger]=digest(base/ledger)
    return known

def replace(source, target, expected):
    target.parent.mkdir(parents=True,exist_ok=True)
    temp=target.with_name('.'+uuid4().hex+'.tmp')
    try:
        shutil.copyfile(source,temp)
        if digest(temp)!=expected:
            raise RuntimeError('Cópia divergente em '+str(source))
        os.replace(temp,target)
    finally:
        temp.unlink(missing_ok=True)

def publish(source,target,backup):
    new=checked(source)
    old=checked(target) if target.exists() else {}
    if target.exists():
        shutil.copytree(target,backup,symlinks=True)
        if checked(backup)!=old:
            raise RuntimeError('A revisão anterior mudou durante a cópia.')
    done=[]
    try:
        for name in sorted(new,key=lambda n:2 if n==ledger else 1 if n=='index.html' else 0):
            if old.get(name)==new[name]:continue
            f=target/name
            if not f.resolve().is_relative_to(target.resolve()) or (digest(f) if f.exists() else None)!=old.get(name):
                raise RuntimeError('Alteração local preservada em '+str(f))
            replace(source/name,f,new[name])
            done.append(name)
        if checked(target)!=new:raise RuntimeError('Falha ao verificar a entrega')
    except Exception:
        for name in reversed(done):
            f=target/name
            if digest(f)!=new[name]:continue
            if name in old:replace(backup/name,f,old[name])
            else:f.unlink()
        raise
    return len(done)

if __name__=='__main__':
    stage=root/'.cache/estudio-aulas/revisoes'/datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    subprocess.run([sys.executable,'-B',str(here/'entrega.py'),str(stage/'nova')],check=True,cwd=root)
    changed=publish(stage/'nova',folder,stage/'anterior')
    print('Arquivos atualizados',changed)
    print(folder/'index.html')
