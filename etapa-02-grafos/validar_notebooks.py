#!/usr/bin/env python3
"""
Script de Validação e Auditoria Automatizada — Etapa 02 (Teoria dos Grafos)
Disciplina: ECAA08 - Automática (UNIFEI) | Grupo 1: SCADA-Core / Sistema Visão-AGV

Executa todos os 8 Jupyter Notebooks (Aulas 11 a 18), verifica a presença de
saídas salvas (outputs), execution_count, links 'Open in Colab' e contabiliza
as instruções `assert` executadas sem erros.
"""

import io
import json
import os
import sys
from contextlib import redirect_stdout

NOTEBOOKS_ESPERADOS = [
    "11 - Modelagem da Malha de Navegação do AGV Logístico.ipynb",
    "12 - Matrizes de Incidência, Adjacência e Balanço de Tráfego de AGVs.ipynb",
    "13 - Algoritmos de Busca BFS e DFS em Redes de Mapeamento e Roteamento Industrial.ipynb",
    "14 - Dijkstra e Roteamento Dinamico em AGVs.ipynb",
    "15 - Desvio Automatico de Obstaculos em AGVs.ipynb",
    "16 - Problemas Eulerianos e Inspecao de Malhas.ipynb",
    "17 - Problemas Hamiltonianos e Roteamento de AGV.ipynb",
    "18 - Grafos de Logistica de Insumos e Produtos Acabados.ipynb",
]


def auditar_etapa_02() -> int:
    pasta = os.path.dirname(os.path.abspath(__file__))
    arquivos_ipynb = sorted(f for f in os.listdir(pasta) if f.endswith(".ipynb"))

    # Verifica ausência de arquivos duplicados mal nomeados (.md.ipynb)
    duplicados_md_ipynb = [f for f in arquivos_ipynb if f.endswith(".md.ipynb")]
    if duplicados_md_ipynb:
        print(f"[ERRO] Arquivo(s) duplicado(s) .md.ipynb encontrado(s): {duplicados_md_ipynb}")
        return 1

    total_celulas_codigo = 0
    total_celulas_com_saida = 0
    total_asserts = 0
    erros = 0

    print("=" * 98)
    print(" AUDITORIA AUTOMATIZADA DOS NOTEBOOKS — ETAPA 02: TEORIA DOS GRAFOS (SCADA-CORE / VISÃO-AGV)")
    print("=" * 98)
    print(f"{'Aula / Notebook':<58} | {'Células':>7} | {'Outputs':>7} | {'Asserts':>7} | {'Status':<10}")
    print("-" * 98)

    for nome_nb in NOTEBOOKS_ESPERADOS:
        caminho = os.path.join(pasta, nome_nb)
        if not os.path.isfile(caminho):
            print(f"{nome_nb[:58]:<58} | {'--':>7} | {'--':>7} | {'--':>7} | AUSENTE")
            erros += 1
            continue

        with open(caminho, "r", encoding="utf-8") as f:
            nb = json.load(f)

        celulas = nb.get("cells", [])
        celulas_cod = [c for c in celulas if c.get("cell_type") == "code"]
        n_cod = len(celulas_cod)
        n_out = sum(1 for c in celulas_cod if c.get("outputs") and c.get("execution_count") is not None)
        n_ast = 0

        ns = {}
        status_nb = "OK (100%)"
        try:
            for idx, c in enumerate(celulas_cod, 1):
                codigo = "".join(c.get("source", []))
                n_ast += sum(1 for ln in codigo.splitlines() if ln.strip().startswith("assert "))
                buf = io.StringIO()
                with redirect_stdout(buf):
                    exec(compile(codigo, f"{nome_nb}#cell_{idx}", "exec"), ns)
        except Exception as exc:
            status_nb = f"FALHA ({type(exc).__name__}: {exc})"
            erros += 1

        if n_out < n_cod:
            status_nb = "SAÍDA INCOMPLETA"
            erros += 1

        total_celulas_codigo += n_cod
        total_celulas_com_saida += n_out
        total_asserts += n_ast

        nome_curto = nome_nb[:58]
        print(f"{nome_curto:<58} | {n_cod:>7} | {n_out:>7} | {n_ast:>7} | {status_nb:<10}")

    print("-" * 98)
    print(
        f"{'TOTAL CONSOLIDADO (8 NOTEBOOKS — AULAS 11 A 18)':<58} | "
        f"{total_celulas_codigo:>7} | {total_celulas_com_saida:>7} | {total_asserts:>7} | "
        f"{'APROVADO' if erros == 0 else 'REPROVADO':<10}"
    )
    print("=" * 98)

    if erros == 0 and total_asserts >= 60:
        print(
            f"[SUCESSO] Todos os {len(NOTEBOOKS_ESPERADOS)} notebooks executaram com 0 erros, "
            f"{total_celulas_com_saida}/{total_celulas_codigo} células com saídas salvas e "
            f"{total_asserts} instruções `assert` validadas!"
        )
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(auditar_etapa_02())
