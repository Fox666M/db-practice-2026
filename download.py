import hashlib
from pathlib import Path
from urllib.request import urlopen

url = ("https://raw.githubusercontent.com/DmHack/bd/"
       "0db80b76e7369aa52daf73e4f68ed215e22896ba/telecomm_source_data_2026.sql")
digest = "212e2a4f1b31225512e6a2f1ae42fe3e448ff949a9ebe769d5d9a92c7506e9b4"
target = Path(__file__).resolve().parent / ".local" / "telecomm_dataset_bd.sql"
target.parent.mkdir(exist_ok=True)
data = target.read_bytes() if target.exists() else urlopen(url, timeout=90).read()
if hashlib.sha256(data).hexdigest() != digest:
    raise SystemExit("Контрольная сумма не совпала. Проверьте источник.")
if not target.exists():
    target.write_bytes(data)
print(target)
