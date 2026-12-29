#!/usr/bin/env python3
"""Mini-SOC didático: analisa eventos JSONL locais e emite alertas explicáveis."""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any


def parse_timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("timestamp precisa incluir fuso horário")
    return parsed


def load_events(path: Path) -> list[dict[str, Any]]:
    events = []
    with path.open(encoding="utf-8") as stream:
        for line_number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                event = json.loads(line)
                if not isinstance(event, dict):
                    raise ValueError("o evento precisa ser um objeto JSON")
                event["_time"] = parse_timestamp(str(event["timestamp"]))
                if not event.get("event_type"):
                    raise ValueError("campo event_type ausente")
                events.append(event)
            except (json.JSONDecodeError, KeyError, TypeError, ValueError) as exc:
                raise ValueError(f"linha {line_number}: {exc}") from exc
    return events


def detect(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    alerts: list[dict[str, Any]] = []
    auth_by_ip: dict[str, list[dict[str, Any]]] = defaultdict(list)
    auth_by_account: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    ports_by_ip: dict[str, list[dict[str, Any]]] = defaultdict(list)

    for event in events:
        if event["event_type"] == "auth_failure" and event.get("src_ip"):
            src_ip = str(event["src_ip"])
            auth_by_ip[src_ip].append(event)
            account = str(event.get("user", "")).strip().casefold()
            if account:
                auth_by_account[(src_ip, account)].append(event)

        if event["event_type"] == "process_start":
            command = str(event.get("command_line", ""))
            lowered = command.lower()
            if "powershell" in lowered and ("-enc" in lowered or "-encodedcommand" in lowered):
                alerts.append({
                    "rule_id": "PROC-001", "title": "PowerShell com conteúdo codificado",
                    "severity": "Média", "timestamp": event["timestamp"],
                    "entity": event.get("host", "host desconhecido"),
                    "evidence": command,
                    "mitre": "T1059.001 — PowerShell",
                    "recommendation": "Verifique usuário, processo pai e origem do comando; preserve a telemetria do endpoint.",
                })
            defense_indicators = (
                "wevtutil cl", "disablerealtimemonitoring",
                "sc stop windefend", "stop-service windefend",
            )
            if any(indicator in lowered for indicator in defense_indicators):
                alerts.append({
                    "rule_id": "DEF-001", "title": "Possível interferência em controles de segurança",
                    "severity": "Alta", "timestamp": event["timestamp"],
                    "entity": event.get("host", "host desconhecido"),
                    "evidence": command,
                    "mitre": "T1562.001 — Impair Defenses: Disable or Modify Tools",
                    "recommendation": "Confirme a execução no EDR, preserve logs fora do host e verifique se a alteração foi autorizada.",
                })

        if event["event_type"] == "network_connection":
            try:
                byte_count = int(event.get("bytes_out", 0))
            except (TypeError, ValueError):
                byte_count = 0
            if event.get("direction") == "outbound" and byte_count >= 50 * 1024 * 1024:
                alerts.append({
                    "rule_id": "NET-001", "title": "Grande volume enviado para destino externo",
                    "severity": "Alta", "timestamp": event["timestamp"],
                    "entity": event.get("host", "host desconhecido"),
                    "evidence": f"{byte_count:,} bytes para {event.get('dest_ip', 'destino desconhecido')}",
                    "mitre": "T1041 — Exfiltration Over C2 Channel",
                    "recommendation": "Confirme o destino e o processo responsável; compare com a linha de base do host.",
                })

        if event["event_type"] == "connection_attempt" and event.get("src_ip") and event.get("dest_port") is not None:
            ports_by_ip[str(event["src_ip"])].append(event)

    for (src_ip, account), failures in auth_by_account.items():
        failures.sort(key=lambda item: item["_time"])
        left = 0
        for right, event in enumerate(failures):
            while event["_time"] - failures[left]["_time"] > timedelta(minutes=10):
                left += 1
            count = right - left + 1
            if count >= 5:
                alerts.append({
                    "rule_id": "AUTH-001", "title": "Rajada de falhas de autenticação",
                    "severity": "Alta", "timestamp": event["timestamp"],
                    "entity": src_ip, "evidence": f"{count} falhas para a conta {account} em até 10 minutos",
                    "mitre": "T1110 — Brute Force",
                    "recommendation": "Verifique se houve autenticação bem-sucedida depois das falhas e revise a origem.",
                })
                break

    for src_ip, failures in auth_by_ip.items():
        failures.sort(key=lambda item: item["_time"])
        spray_left = 0
        for right, event in enumerate(failures):
            while event["_time"] - failures[spray_left]["_time"] > timedelta(minutes=10):
                spray_left += 1
            users = {
                str(row.get("user", "")).strip().casefold()
                for row in failures[spray_left:right + 1]
                if str(row.get("user") or "").strip()
            }
            if len(users) >= 5:
                alerts.append({
                    "rule_id": "AUTH-002", "title": "Possível password spraying",
                    "severity": "Alta", "timestamp": event["timestamp"],
                    "entity": src_ip,
                    "evidence": f"{len(users)} contas distintas atingidas em até 10 minutos",
                    "mitre": "T1110.003 — Password Spraying",
                    "recommendation": "Procure autenticações bem-sucedidas, revise MFA e aplique contenção à origem conforme o procedimento.",
                })
                break

    for src_ip, attempts in ports_by_ip.items():
        attempts.sort(key=lambda item: item["_time"])
        left = 0
        for right, event in enumerate(attempts):
            while event["_time"] - attempts[left]["_time"] > timedelta(minutes=5):
                left += 1
            ports = {str(row["dest_port"]) for row in attempts[left:right + 1]}
            if len(ports) >= 8:
                alerts.append({
                    "rule_id": "NET-002", "title": "Possível varredura de portas",
                    "severity": "Média", "timestamp": event["timestamp"],
                    "entity": src_ip,
                    "evidence": f"{len(ports)} portas de destino distintas em até 5 minutos",
                    "mitre": "T1046 — Network Service Discovery",
                    "recommendation": "Identifique o ativo de origem e o escopo; confirme se é scanner autorizado antes de bloquear.",
                })
                break

    return sorted(alerts, key=lambda alert: (alert["timestamp"], alert["rule_id"]))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("logfile", type=Path, help="arquivo JSONL de eventos")
    parser.add_argument("--json-out", type=Path, help="caminho opcional para salvar alertas JSON")
    args = parser.parse_args()

    try:
        alerts = detect(load_events(args.logfile))
    except (OSError, ValueError) as exc:
        print(f"Erro ao analisar logs: {exc}", file=sys.stderr)
        return 2

    print(f"Mini-SOC | {len(alerts)} alerta(s) | arquivo: {args.logfile}")
    if not alerts:
        print("Nenhum alerta pelas regras atuais.")
    for alert in alerts:
        print(f"\n[{alert['severity']}] {alert['rule_id']} — {alert['title']}")
        print(f"  Horário: {alert['timestamp']} | Entidade: {alert['entity']}")
        print(f"  Evidência: {alert['evidence']}")
        print(f"  MITRE: {alert['mitre']}")
        print(f"  Próximo passo: {alert['recommendation']}")

    if args.json_out:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(alerts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"\nAlertas JSON salvos em: {args.json_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
