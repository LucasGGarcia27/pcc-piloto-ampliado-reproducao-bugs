import pathlib,json,hashlib
root=pathlib.Path(__file__).resolve().parent
name='MANIFESTO_ZIP_SANITIZADO.json'
m=json.loads((root/name).read_text(encoding='utf-8'))
expected={x['file']:x for x in m['files']}
actual={p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}-{name,name+'.sha256'}
assert actual==set(expected),'Membros ausentes ou adicionais'
for rel,entry in expected.items():
 p=root/rel;b=p.read_bytes()
 assert len(b)==entry['bytes'] and hashlib.sha256(b).hexdigest()==entry['sha256'],rel
assert hashlib.sha256((root/name).read_bytes()).hexdigest()==(root/(name+'.sha256')).read_text().split()[0]
print('OK: integridade dos',len(expected),'arquivos compartilhados; nenhuma execucao experimental.')
