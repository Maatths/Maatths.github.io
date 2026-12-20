"""Coletor do módulo Proteger da Central de Segurança Cibernética.

Para uma lista fixa de sites públicos, faz um único acesso à página inicial (como
qualquer navegador) e guarda só os cabeçalhos de segurança da resposta, se o HTTP
redireciona para HTTPS e a versão de TLS e a validade do certificado. A nota é
calculada pela página, não aqui. Mantém um histórico de 30 dias, sem repetir
perfis iguais. Só usa a biblioteca padrão do Python.

Uso:  python coletar_cabecalhos.py caminho/de/saida/cabecalhos.json
"""
import hashlib
import json
import socket
import ssl
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

ANTERIOR = "https://raw.githubusercontent.com/Maatths/Maatths.github.io/dados-cabecalhos/cabecalhos.json"
UA = {"User-Agent": "Mozilla/5.0 (compatible; central-ciber-cabecalhos/1.0; +https://maatths.github.io/materiais/central-ciber/proteger/)",
      "Accept": "text/html,*/*;q=0.8", "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5"}
DIAS = 30

# id, nome, setor, host
SITES = [
    ("govbr", "Portal gov.br", "Governo", "www.gov.br"),
    ("bcb", "Banco Central do Brasil", "Governo", "www.bcb.gov.br"),
    ("serpro", "Serpro", "Governo", "www.serpro.gov.br"),
    ("tse", "Tribunal Superior Eleitoral", "Governo", "www.tse.jus.br"),
    ("certbr", "CERT.br", "Internet no Brasil", "www.cert.br"),
    ("nicbr", "NIC.br", "Internet no Brasil", "www.nic.br"),
    ("registrobr", "Registro.br", "Internet no Brasil", "registro.br"),
    ("nist", "NIST", "Padrões e segurança", "www.nist.gov"),
    ("cisa", "CISA", "Padrões e segurança", "www.cisa.gov"),
    ("owasp", "OWASP", "Padrões e segurança", "owasp.org"),
    ("first", "FIRST", "Padrões e segurança", "www.first.org"),
    ("github", "GitHub", "Plataformas", "github.com"),
    ("google", "Google", "Plataformas", "www.google.com"),
    ("mozilla", "Mozilla", "Plataformas", "www.mozilla.org"),
    ("cloudflare", "Cloudflare", "Plataformas", "www.cloudflare.com"),
    ("wikipedia", "Wikipedia", "Plataformas", "www.wikipedia.org"),
]

# Só estes cabeçalhos são guardados (o resto da resposta não interessa à nota).
GUARDAR = {
    "strict-transport-security", "content-security-policy", "content-security-policy-report-only",
    "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy",
    "cross-origin-opener-policy", "cross-origin-embedder-policy", "cross-origin-resource-policy",
    "x-xss-protection", "server", "x-powered-by", "x-aspnet-version", "access-control-allow-origin", "set-cookie",
}


class SemRedirecionar(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def cookie_sem_valor(v):
    """Guarda só os atributos do cookie (Secure, HttpOnly, SameSite), nunca o nome nem o valor."""
    partes = [p.strip() for p in v.split(";")[1:]]
    attrs = [p for p in partes if p.split("=")[0].strip().lower() in ("secure", "httponly", "samesite")]
    return "; ".join(["cookie=…"] + attrs)


def cabecalhos(host):
    req = urllib.request.Request("https://" + host + "/", headers=UA)
    try:
        r = urllib.request.urlopen(req, timeout=25)
    except urllib.error.HTTPError as e:  # 4xx/5xx ainda trazem cabeçalhos
        r = e
    lista = []
    for k, v in r.headers.items():
        k = k.lower()
        if k in GUARDAR:
            lista.append([k, cookie_sem_valor(v) if k == "set-cookie" else v[:4000]])
    lista.sort()
    return {"status": r.status if hasattr(r, "status") else r.code, "final": r.geturl(), "h": lista}


def redireciona_https(host):
    abrir = urllib.request.build_opener(SemRedirecionar)
    try:
        r = abrir.open(urllib.request.Request("http://" + host + "/", headers=UA), timeout=20)
        return False  # respondeu em HTTP sem redirecionar
    except urllib.error.HTTPError as e:
        loc = e.headers.get("Location", "") if e.code in (301, 302, 303, 307, 308) else ""
        return loc.lower().startswith("https://")
    except Exception:  # noqa: BLE001  porta 80 fechada: não há HTTP para explorar
        return None


def tls(host):
    ctx = ssl.create_default_context()
    with socket.create_connection((host, 443), timeout=20) as s:
        with ctx.wrap_socket(s, server_hostname=host) as t:
            cert = t.getpeercert()
            vence = datetime.fromtimestamp(ssl.cert_time_to_seconds(cert["notAfter"]), timezone.utc)
            emissor = dict(x[0] for x in cert.get("issuer", ())).get("organizationName", "")
            return {"versao": t.version(), "vence": vence.date().isoformat(), "emissor": emissor}


def tipo_erro(e):
    r = getattr(e, "reason", e)
    return "certificado" if isinstance(r, ssl.SSLCertVerificationError) else "tempo" if isinstance(r, (TimeoutError, socket.timeout)) else type(r).__name__


def anterior():
    try:
        with urllib.request.urlopen(urllib.request.Request(ANTERIOR, headers=UA), timeout=30) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as e:  # noqa: BLE001
        print(f"sem histórico anterior ({e})", file=sys.stderr)
        return None


def main(saida):
    hoje = datetime.now(timezone.utc).date().isoformat()
    velho = anterior()
    perfis = velho["perfis"] if velho else []
    indice = {hashlib.sha1(json.dumps(p, sort_keys=True).encode()).hexdigest(): i for i, p in enumerate(perfis)}

    def guardar(p):
        k = hashlib.sha1(json.dumps(p, sort_keys=True).encode()).hexdigest()
        if k not in indice:
            indice[k] = len(perfis)
            perfis.append(p)
        return indice[k]

    dia, ok = {}, 0
    for sid, nome, setor, host in SITES:
        p = {}
        try:
            p.update(cabecalhos(host))
            ok += 1
        except Exception as e:  # noqa: BLE001
            p["erro"] = tipo_erro(e)
        try:
            p["tls"] = tls(host)
        except Exception as e:  # noqa: BLE001
            p["tls"] = {"erro": tipo_erro(e)}
        p["http"] = redireciona_https(host)
        p.pop("final", None) if p.get("final", "").rstrip("/") == "https://" + host else None
        dia[sid] = guardar(p)
        print(f"{sid:12} {p.get('status', p.get('erro'))} tls={p['tls'].get('versao', '-')} cab={len(p.get('h', []))}")

    hist = [d for d in (velho["historico"] if velho else []) if d["data"] != hoje]
    ids = {x[0] for x in SITES}
    for d in hist:  # site retirado da lista sai também do histórico
        d["s"] = {k: v for k, v in d["s"].items() if k in ids}
    hist.append({"data": hoje, "s": dia})
    hist = sorted(hist, key=lambda d: d["data"])[-DIAS:]
    # descarta perfis que saíram da janela de 30 dias e renumera
    usados = sorted({i for d in hist for i in d["s"].values()})
    novo = {i: n for n, i in enumerate(usados)}
    for d in hist:
        d["s"] = {k: novo[v] for k, v in d["s"].items()}

    pacote = {
        "gerado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sites": [{"id": s[0], "nome": s[1], "setor": s[2], "host": s[3]} for s in SITES],
        "perfis": [perfis[i] for i in usados],
        "historico": hist,
    }
    # conferência mínima antes de gravar: a maioria dos sites precisa ter respondido
    assert ok >= len(SITES) * 0.6, f"só {ok} de {len(SITES)} sites responderam"
    with open(saida, "w", encoding="utf-8") as f:
        json.dump(pacote, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{ok}/{len(SITES)} sites · {len(hist)} dia(s) · {len(pacote['perfis'])} perfis · gravado em {saida}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "cabecalhos.json")
