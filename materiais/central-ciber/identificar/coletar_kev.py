"""Coletor do módulo Identificar da Central de Segurança Cibernética.

Baixa o catálogo KEV (Known Exploited Vulnerabilities) da CISA, enriquece cada CVE
com o EPSS da FIRST (probabilidade de exploração nos próximos 30 dias) e grava um
JSON compacto para a página. Só usa a biblioteca padrão do Python.

Uso:  python coletar_kev.py caminho/de/saida/kev.json
"""
import json
import sys
import time
import urllib.request
from datetime import datetime, timezone

KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS_URL = "https://api.first.org/data/v1/epss?limit=100&cve="
UA = {"User-Agent": "central-ciber-kev/1.0"}


def baixar(url, tentativas=3):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            if i == tentativas - 1:
                raise
            print(f"  falha ({e}); tentando de novo...", file=sys.stderr)
            time.sleep(5 * (i + 1))


def main(saida):
    kev = baixar(KEV_URL)
    vulns = kev["vulnerabilities"]
    print(f"KEV {kev['catalogVersion']}: {len(vulns)} vulnerabilidades")

    epss = {}
    cves = [v["cveID"] for v in vulns]
    for i in range(0, len(cves), 100):
        lote = cves[i:i + 100]
        dados = baixar(EPSS_URL + ",".join(lote))
        for d in dados.get("data", []):
            epss[d["cve"]] = (float(d["epss"]), float(d["percentile"]), d.get("date", ""))
        time.sleep(1)  # gentileza com a API pública
    print(f"EPSS: {len(epss)} de {len(cves)} CVEs com nota")
    data_epss = next(iter(epss.values()))[2] if epss else ""

    # colunas: cve, fabricante, produto, nome, incluida, prazo, ransomware, cwes, descricao, acao, epss, percentil
    linhas = []
    for v in vulns:
        e = epss.get(v["cveID"])
        linhas.append([
            v["cveID"], v["vendorProject"], v["product"], v["vulnerabilityName"],
            v["dateAdded"], v["dueDate"], 1 if v.get("knownRansomwareCampaignUse") == "Known" else 0,
            v.get("cwes", []), v.get("shortDescription", ""), v.get("requiredAction", ""),
            round(e[0], 5) if e else None, round(e[1], 4) if e else None,
        ])
    linhas.sort(key=lambda x: (x[4], x[0]))

    pacote = {
        "versao": kev["catalogVersion"],
        "publicado": kev["dateReleased"],
        "epssData": data_epss,
        "gerado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "fontes": {"kev": "CISA Known Exploited Vulnerabilities Catalog", "epss": "FIRST EPSS (first.org/epss)"},
        "colunas": ["cve", "fabricante", "produto", "nome", "incluida", "prazo", "ransomware", "cwes", "descricao", "acao", "epss", "percentil"],
        "v": linhas,
    }
    # conferência mínima antes de gravar: nunca publicar um arquivo vazio ou quebrado
    assert len(linhas) == kev["count"] and len(linhas) > 1000, "catálogo incompleto"
    with open(saida, "w", encoding="utf-8") as f:
        json.dump(pacote, f, ensure_ascii=False, separators=(",", ":"))
    print(f"gravado em {saida}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "kev.json")
