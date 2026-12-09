"""Verificacao offline da distribuicao. Nao importa o executor."""
import collections
import csv
import hashlib
import json
import pathlib
import re
import struct
import subprocess
import sys
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
IGNORED = {'.git', '.cache', 'node_modules', '__pycache__'}
MANIFEST = 'MANIFESTO_DISTRIBUICAO_PUBLICA.json'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def files(root):
    return sorted(
        (p for p in root.rglob('*') if p.is_file()
         and not set(p.relative_to(root).parts) & IGNORED),
        key=lambda p: p.relative_to(root).as_posix())


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def scan(root):
    patterns = {
        'personal_home': r'(?i)(?:[a-z]:[\\/]+Users[\\/]+[^\\/\s"<>]+|/(?:home|Users)/[^/\s"<>]+)',
        'email': r'[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}',
        'formatted_cpf': r'\b\d{3}\.\d{3}\.\d{3}-\d{2}\b',
        'formatted_cnpj': r'\b\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}\b',
        'formatted_phone': r'\(\d{2}\)\s*\d{4,5}-\d{4}\b',
        'credential_prefix': r'(?:sk-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,}|AKIA[A-Z0-9]{16}|AIza[a-zA-Z0-9_-]{30,}|xox[baprs]-[a-zA-Z0-9-]{15,})',
        'jwt': r'eyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+',
        'private_key': r'-----BEGIN (?:RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----',
        'bearer': r'(?i)Bearer\s+([a-z0-9_.-]+)',
        'literal_secret': r"""(?i)["'](?:password|authorization|access_token|refresh_token|api_key|client_secret|cookie|set-cookie)["']\s*[:=]\s*["']([^"']+)""",
        'assigned_secret': r"""(?i)\b(?:password|passwd|access_token|refresh_token|api_key|client_secret)\s*=\s*["']([^"']{6,})"""
    }
    findings, exceptions = [], []
    types, sensitive_keys = collections.Counter(), collections.Counter()
    json_count = jsonl_count = png_count = svg_count = 0

    def placeholder(value):
        return value == '' or bool(re.fullmatch(r'\[[A-Z_]+\]', value))

    def walk(value, rel, key=''):
        if isinstance(value, dict):
            for k, item in value.items():
                walk(item, rel, k)
        elif isinstance(value, list):
            for item in value:
                walk(item, rel, key)
        elif isinstance(value, str) and re.fullmatch(
                r'(?i)(password|passwd|authorization|access_?token|refresh_?token|api_?key|client_?secret|cookie|set-cookie)', key):
            sensitive_keys[key] += 1
            if not placeholder(value):
                findings.append({'file': rel, 'rule': 'structured_sensitive_value', 'key': key})

    for path in files(root):
        rel = path.relative_to(root).as_posix()
        data = path.read_bytes()
        types[path.suffix] += 1
        if path.suffix.lower() in {
                '.sqlite', '.db', '.exe', '.dll', '.zip', '.7z', '.pfx', '.p12', '.pem', '.key'
        } or re.search(r'\.(?:sqlite|db)-(?:wal|shm)$', path.name):
            findings.append({'file': rel, 'rule': 'private_or_unreviewed_binary'})
        if path.suffix == '.png':
            png_count += 1
            assert data[:8] == b'\x89PNG\r\n\x1a\n', rel
            pos, chunks = 8, []
            while pos < len(data):
                size = struct.unpack('>I', data[pos:pos+4])[0]
                kind = data[pos+4:pos+8]
                payload = data[pos+8:pos+8+size]
                crc = struct.unpack('>I', data[pos+8+size:pos+12+size])[0]
                assert zlib.crc32(kind+payload) & 0xffffffff == crc, rel
                chunks.append(kind.decode('ascii'))
                pos += size+12
            assert pos == len(data) and chunks[-1] == 'IEND', rel
            if set(chunks) - {'IHDR', 'IDAT', 'IEND', 'sRGB', 'gAMA', 'cHRM', 'PLTE', 'tRNS', 'pHYs'}:
                findings.append({'file': rel, 'rule': 'png_metadata', 'chunks': chunks})
            continue
        try:
            text = data.decode('utf-8-sig')
        except UnicodeDecodeError:
            findings.append({'file': rel, 'rule': 'unreviewed_encoding'})
            continue
        if path.suffix == '.json':
            try:
                walk(json.loads(text), rel)
                json_count += 1
            except ValueError:
                findings.append({'file': rel, 'rule': 'invalid_json'})
        elif path.suffix == '.jsonl':
            for line in text.splitlines():
                if line.strip():
                    try:
                        walk(json.loads(line), rel)
                        jsonl_count += 1
                    except ValueError:
                        findings.append({'file': rel, 'rule': 'invalid_jsonl'})
        if path.suffix == '.svg':
            svg_count += 1
            if re.search(r"""<script\b|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|//|data:|javascript:)""", text, re.I):
                findings.append({'file': rel, 'rule': 'active_or_external_svg'})
        for rule, pattern in patterns.items():
            matches = list(re.finditer(pattern, text))
            if not matches:
                continue
            allowed = (rel in {'tests/infrastructure.test.mjs', 'SANITIZACAO_PUBLICA.md',
                              'publicacao/verificar_publicacao.py'}
                       and rule in {'email', 'bearer'}
                       and all(m.group(0) in {'test@example.org', 'Bearer abc'} for m in matches))
            placeholder_only = (rule in {'literal_secret', 'assigned_secret'}
                                and all(placeholder(m.group(1)) for m in matches))
            if placeholder_only:
                exceptions.append({'file': rel, 'rule': rule, 'count': len(matches),
                                   'reason': 'explicit redaction placeholder'})
                continue
            if allowed:
                exceptions.append({'file': rel, 'rule': rule, 'count': len(matches),
                                   'reason': 'original synthetic sanitization fixture'})
            else:
                findings.append({'file': rel, 'rule': rule, 'count': len(matches)})
    return {
        'files_scanned': sum(types.values()), 'extensions': dict(types),
        'json_documents': json_count, 'jsonl_records': jsonl_count,
        'png_checked': png_count, 'svg_checked': svg_count,
        'sensitive_json_keys': dict(sensitive_keys),
        'exceptions': exceptions, 'findings': findings,
        'limitations': ['Pattern-based static detection; no proof of absolute absence',
                        'PNG metadata and CRC checked; no OCR or steganography analysis',
                        'Visual inspection is separately documented and sampled']}


def verify(root=ROOT, manifest=True):
    inventory = files(root)
    if manifest:
        expected = {e['file']: e for e in read_json(root/MANIFEST)['files']}
        actual = {p.relative_to(root).as_posix(): p for p in inventory
                  if p.name not in {MANIFEST, MANIFEST+'.sha256'}}
        assert set(actual) == set(expected), 'Missing or additional distribution files'
        for rel, path in actual.items():
            data = path.read_bytes()
            entry = expected[rel]
            assert len(data) == entry['bytes'] and digest(data) == entry['sha256'], rel
        assert digest((root/MANIFEST).read_bytes()) == (root/(MANIFEST+'.sha256')).read_text().split()[0]
    security = scan(root)
    assert not security['findings'], json.dumps(security['findings'])
    provenance = root/'publicacao/PROVENIENCIA_DISTRIBUICAO.json'
    if provenance.exists():
        for entry in read_json(provenance)['source_members']:
            if entry['distribution'] is not None:
                assert digest((root/entry['distribution']).read_bytes()) == entry['source_sha256'], entry['source_member']
    plan = read_json(root/'frozen/plan.json')
    assert len(plan) == len({r['cell_id'] for r in plan}) == 48
    assert len(list((root/'frozen/packets').glob('*/*.json'))) == 16
    with (root/'consolidacao/resultados.csv').open(encoding='utf-8-sig', newline='') as stream:
        rows = list(csv.DictReader(stream))
    valid = [r for r in rows if r['valid'] == 'True']
    invalid = [r for r in rows if r['valid'] == 'False']
    assert len(rows) == 49 and len(valid) == 48 and len(invalid) == 1
    assert {r['cell_id'] for r in valid} == {r['cell_id'] for r in plan}
    counts = collections.Counter(r['classification'] for r in valid)
    assert counts == {'complete': 36, 'partial': 12}
    assert len(list((root/'runs').iterdir())) == 49
    for row in rows:
        result = read_json(root/'runs'/row['attempt_id']/'result.json')
        assert result['valid'] == (row['valid'] == 'True')
        assert (result['classification'] or '') == row['classification_recorded']
        assert result['tokens']['input'] == int(row['input_tokens'])
        assert result['tokens']['output'] == int(row['output_tokens'])
        for key in ['duration_ms', 'total_wall_ms', 'setup_ms', 'actions_attempted',
                    'cli_invocations', 'time_to_oracle_ms']:
            assert result[key] == (float(row[key]) if row[key] else None), (row['attempt_id'], key)
    summary = read_json(root/'consolidacao/resumo.json')
    assert summary['valid_attempts'] == 48 and summary['invalid_attempts'] == 1
    assert sum(int(r['input_tokens']) for r in valid) == 856651
    assert sum(int(r['output_tokens']) for r in valid) == 8891
    assert sum(int(r['cli_invocations']) for r in valid) == 216
    done = subprocess.run(['node', str(root/'publicacao/recalcular_oraculos.mjs')],
                          cwd=root, capture_output=True, text=True, encoding='utf-8')
    assert done.returncode == 0, done.stderr
    return {
        'manifest_verified': manifest, 'security': security, 'planned_cells': 48,
        'packets': 16, 'csv_rows': 49, 'valid': 48, 'invalid': 1,
        'classifications': dict(counts), 'oracle_recalculation': json.loads(done.stdout),
        'experimental_attempts_started': 0, 'inference_calls': 0}


if __name__ == '__main__':
    try:
        report = verify(manifest='--sem-manifesto' not in sys.argv)
        if '--json' in sys.argv:
            print(json.dumps(report, ensure_ascii=True, indent=2))
        else:
            print('OK: integridade, seguranca estatica, 49 tentativas, 48 validas, '
                  '36 completas e 12 parciais; zero inferencias.')
    except Exception as error:
        print('FALHA:', str(error), file=sys.stderr)
        sys.exit(1)
