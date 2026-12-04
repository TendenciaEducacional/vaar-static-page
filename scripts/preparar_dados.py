#!/usr/bin/env python3
"""
Prepara os dados do Simulador VAAR para o GitHub Pages.

Uso:
    python3 scripts/preparar_dados.py ~/Downloads/vaar2027_completo.json

Entrada: vaar2027_completo.json (chaves meta, indice e uf) ou vaar2027_redes.json
(lista de redes). Com a lista de redes, o data/meta.json que já está no projeto é mantido.
Saída (na pasta data/ do projeto):
    data/meta.json     totais nacionais, comparações por UF, justificativas e fontes oficiais
    data/indice.json   lista de redes: [código IBGE, nome, UF, tipo]
    data/uf/XX.json    detalhes das redes de cada UF (carregados sob demanda)
"""
import json
import sys
from pathlib import Path

# Campos de meta usados pelo simulador. O resto fica de fora.
CAMPOS_META = [
    "exercicio", "gerado_em", "total_vaar", "margem", "por_mat_peso1",
    "redes", "ano_anterior", "matriculas_parcela", "comparacao",
    "justificativas", "fontes",
]
# Campos de cada rede usados pelo simulador.
CAMPOS_REDE = ["i", "n", "uf", "t", "s", "c", "j", "m", "ea", "ep", "ra", "rp",
               "pa", "pp", "pm", "va", "vp", "vt", "vs", "h"]
UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
       "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    origem = Path(sys.argv[1]).expanduser()
    base = json.loads(origem.read_text(encoding="utf-8"))
    destino = Path(__file__).resolve().parent.parent / "data"
    (destino / "uf").mkdir(parents=True, exist_ok=True)

    if isinstance(base, list):  # vaar2027_redes.json
        uf = {}
        for r in base:
            uf.setdefault(r["uf"], []).append(r)
        base = {"indice": [[r["i"], r["n"], r["uf"], r["t"]] for r in base], "uf": uf}
        if not (destino / "meta.json").exists():
            sys.exit("Falta data/meta.json. Use o vaar2027_completo.json ou mantenha o meta.json do projeto.")
        meta = json.loads((destino / "meta.json").read_text(encoding="utf-8"))
        print("Lista de redes recebida; data/meta.json mantido.")
    else:
        for chave in ("meta", "indice", "uf"):
            if chave not in base:
                sys.exit(f"Arquivo sem a chave '{chave}'.")
        meta = {k: base["meta"][k] for k in CAMPOS_META if k in base["meta"]}
        escrever(destino / "meta.json", meta)
    escrever(destino / "indice.json", base["indice"])

    total = 0
    for uf, redes in base["uf"].items():
        if not isinstance(redes, list):
            print(f"  aviso: {uf} sem dados, ignorado")
            continue
        limpas = [{k: r[k] for k in CAMPOS_REDE if k in r} for r in redes]
        escrever(destino / "uf" / f"{uf}.json", limpas)
        total += len(limpas)

    faltando = [u for u in UFS if u not in base["uf"]]
    print(f"Pronto: {len(base['indice'])} redes no índice, {total} com detalhes, "
          f"{len(base['uf'])} UFs. Base gerada em {meta.get('gerado_em')}.")
    if faltando:
        print("  UFs ausentes:", ", ".join(faltando))


def escrever(caminho, obj):
    caminho.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
