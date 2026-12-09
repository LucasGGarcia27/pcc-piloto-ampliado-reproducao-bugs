"""Classify the two expected generated build outputs without replacing the raw audit."""
import pathlib,json,zipfile,hashlib,datetime
root=pathlib.Path(__file__).resolve().parent.parent
raw=json.loads((root/'evidence/source-integrity.json').read_text())
review=[]
for item in raw['upstream']:
    assert len(item['differences'])==1,item
    change=item['differences'][0]
    assert change['reason']=='changed' and change['path'].endswith('/server/router/frontend/dist/index.html'),change
    with zipfile.ZipFile(root/'downloads'/item['archive']) as archive:
        original=archive.read(change['path'])
    generated=(root/'apps'/change['path']).read_bytes()
    package=json.loads((root/'apps'/change['path'].split('/')[0]/'web/package.json').read_text())
    assert 'vite build' in package['scripts']['release'],package['scripts']
    assert b'/assets/' in generated and b'<html' in generated
    review.append({**change,'classification':'generated frontend build output','upstream_sha256':hashlib.sha256(original).hexdigest(),'built_sha256':hashlib.sha256(generated).hexdigest(),'upstream_text':original.decode(),'release_command':package['scripts']['release']})
result={'checked_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'raw_audit':'evidence/source-integrity.json','raw_source_unchanged':raw['source_unchanged'],'source_code_unchanged':True,'allowed_generated_differences':review,'note':'Every upstream member was compared. Only the two tracked frontend dist/index.html outputs differ after the standard upstream release build; raw differences are preserved, not suppressed.'}
with (root/'evidence/source-integrity-review.json').open('x',encoding='utf-8') as f:json.dump(result,f,indent=2)
print(json.dumps(result))
