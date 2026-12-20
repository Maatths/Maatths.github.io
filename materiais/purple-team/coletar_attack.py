"""Coletor do Laboratório Purple Team.

Baixa a base pública do MITRE ATT&CK (Enterprise, formato STIX 2.1) e grava um JSON
enxuto para a página: táticas na ordem da matriz e técnicas/subtécnicas ativas com
ID, nome, táticas, plataformas, fontes de dados e a primeira frase da descrição.
Só usa a biblioteca padrão do Python.

Uso:  python coletar_attack.py caminho/de/saida/attack.json
"""
import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone

URL = "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
UA = {"User-Agent": "purple-team-lab/1.0"}


def baixar(url, tentativas=3):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            if i == tentativas - 1:
                raise
            print(f"  falha ({e}); tentando de novo...", file=sys.stderr)
            time.sleep(10 * (i + 1))


def ext_id(o):
    for r in o.get("external_references", []):
        if r.get("source_name") == "mitre-attack":
            return r.get("external_id")
    return None


def ativo(o):
    return not o.get("revoked") and not o.get("x_mitre_deprecated")


def primeira_frase(txt):
    txt = re.sub(r"\(Citation:[^)]*\)", "", txt or "")
    txt = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", txt)
    txt = re.sub(r"<[^>]+>", "", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    m = re.match(r"(.+?[.!?])(\s|$)", txt)
    frase = m.group(1) if m else txt
    return frase[:260]


def main(saida):
    pacote = baixar(URL)
    objs = pacote["objects"]
    por_id = {o["id"]: o for o in objs}

    # ordem das táticas vem da matriz enterprise
    matriz = next(o for o in objs if o["type"] == "x-mitre-matrix" and ativo(o))
    taticas = []
    for ref in matriz["tactic_refs"]:
        t = por_id[ref]
        taticas.append([ext_id(t), t["x_mitre_shortname"], t["name"]])
    curtos = {t[1] for t in taticas}

    # Fontes de dados. Modelo atual (ATT&CK v18+): estratégia de detecção --detects--> técnica;
    # a estratégia aponta analíticas, e cada analítica cita componentes de dados e fontes de log.
    # Modelo antigo: componente de dados --detects--> técnica, ou o campo x_mitre_data_sources.
    comp_nome = {}
    for o in objs:
        if o["type"] == "x-mitre-data-component" and ativo(o):
            fonte = por_id.get(o.get("x_mitre_data_source_ref", ""), {})
            comp_nome[o["id"]] = o["name"] if not fonte else f'{fonte["name"]}: {o["name"]}'
    detecta, logs, estrategias = {}, {}, {}
    for o in objs:
        if o["type"] != "relationship" or o.get("relationship_type") != "detects" or not ativo(o):
            continue
        alvo, origem = o["target_ref"], por_id.get(o["source_ref"], {})
        if origem.get("type") == "x-mitre-data-component":
            detecta.setdefault(alvo, set()).add(comp_nome.get(origem["id"], origem.get("name")))
        elif origem.get("type") == "x-mitre-detection-strategy" and ativo(origem):
            estrategias[alvo] = estrategias.get(alvo, 0) + 1
            for aref in origem.get("x_mitre_analytic_refs", []):
                an = por_id.get(aref, {})
                for ls in an.get("x_mitre_log_source_references", []) or []:
                    nome = comp_nome.get(ls.get("x_mitre_data_component_ref"))
                    if nome:
                        detecta.setdefault(alvo, set()).add(nome)
                    if ls.get("name"):
                        logs.setdefault(alvo, set()).add(ls["name"])

    tecnicas = []
    for o in objs:
        if o["type"] != "attack-pattern" or not ativo(o):
            continue
        tid = ext_id(o)
        if not tid:
            continue
        tats = [k["phase_name"] for k in o.get("kill_chain_phases", [])
                if k.get("kill_chain_name") == "mitre-attack" and k["phase_name"] in curtos]
        if not tats:
            continue
        fontes = set()
        for ds in o.get("x_mitre_data_sources", []) or []:
            fontes.add(ds.split(":")[0].strip())
        fontes |= detecta.get(o["id"], set())
        tecnicas.append([
            tid,
            o["name"],
            tats,
            1 if o.get("x_mitre_is_subtechnique") else 0,
            sorted(o.get("x_mitre_platforms", []) or []),
            sorted(fontes),
            primeira_frase(o.get("description")),
            sorted(logs.get(o["id"], set()))[:8],
            estrategias.get(o["id"], 0),
        ])
    tecnicas.sort(key=lambda t: [int(x) for x in re.findall(r"\d+", t[0])])

    versao = matriz.get("x_mitre_version") or ""
    for o in objs:
        if o["type"] == "x-mitre-collection":
            versao = o.get("x_mitre_version", versao)
    principais = sum(1 for t in tecnicas if not t[3])
    if principais < 150:
        raise SystemExit(f"base suspeita: só {principais} técnicas principais")

    saida_obj = {
        "fonte": "MITRE ATT&CK Enterprise (attack-stix-data)",
        "versao": versao,
        "gerado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "colunas": ["id", "nome", "taticas", "sub", "plataformas", "fontes", "resumo", "logs", "estrategias"],
        "taticas": taticas,
        "t": tecnicas,
    }
    with open(saida, "w", encoding="utf-8") as f:
        json.dump(saida_obj, f, ensure_ascii=False, separators=(",", ":"))
    print(f"ATT&CK {versao}: {len(taticas)} táticas, {principais} técnicas, "
          f"{len(tecnicas) - principais} subtécnicas")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "attack.json")
