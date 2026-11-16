# Etapa 02 — Teoria dos Grafos Aplicada ao Roteamento Autônomo e Supervisão do Sistema Visão-AGV

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática — Sistema de Controle Visão-AGV e Planta Industrial Acoplada ISA-5.1  
**Repositório Oficial:** [`LuizFellipiFreire25/Projeto-ECAA08`](https://github.com/LuizFellipiFreire25/Projeto-ECAA08)  

---

## 👥 Integrantes da Equipe (Grupo 1)

| Integrante | Papel no Projeto PBL (Etapa 02 — Grafos) |
| --- | --- |
| **Luiz Fellipi Daniel Freire** | Arquitetura topológica do Visão-AGV, modelagem de dígrafos (Aula 11) e roteamento ótimo de Dijkstra/Floyd-Warshall (Aula 14) |
| **Daniel de Souza Melo** | Álgebra matricial de incidência/Laplaciana, balanço de Kirchhoff (Aula 12) e co-simulação de desvio dinâmico SIS (Aula 15) |
| **Vinicius Kody Murakami** | Algoritmos de busca BFS/DFS, Teorema do Parêntese (Aula 13) e inspeção Euleriana / Carteiro Chinês / Hierholzer (Aula 16) |
| **Vinicius Resende** | Otimização Hamiltoniana TSP 2-Opt / Held-Karp / 1-Tree (Aula 17), Redes Multicamada $\mathcal{M}=(G_M,G_V,G_E)$ e Kahn (Aula 18) |

---

## 🏗️ Arquitetura Física e Topológica Acoplada (Malha Guiada do AGV + Tubulação ISA-5.1)

Esta etapa modela a planta fabril de componentes industriais paletizados e organominerais em três níveis acoplados:

1. **Malha Primária de Navegação do Visão-AGV ($|V| = 6$ estações, $|E| = 8$ corredores dirigidos):**
   - **`ST-01` ($v_1$ — $(0,0)\text{ m}$):** Estação Base e Recarga Indutiva de Bateria (`BT-201`).
   - **`DOC-101` ($v_2$ — $(0,20)\text{ m}$):** Doca de Recebimento de Insumos / Cruzamento Primário (Galpão A).
   - **`ALM-201` ($v_3$ — $(20,25)\text{ m}$):** Almoxarifado Central de Reagentes / Cruzamento Secundário (Galpão A).
   - **`AMO-301` ($v_4$ — $(45,25)\text{ m}$):** Posto de Amostragem e Inspeção Laboratorial (operação do braço `A-301`).
   - **`CEL-101` ($v_5$ — $(45,0)\text{ m}$):** Célula de Montagem Robotizada e Usinagem CNC (monitorado pelo analisador de $V_{\text{rms}}$ `AT-201`).
   - **`DEP-401` ($v_6$ — $(15,0)\text{ m}$):** Depósito Final e Expedição de Produtos Acabados (Galpão B).
   - **Corredores Dirigidos (`TAG-01` a `TAG-08`):** `TAG-01` (`ST-01 -> DOC-101`, $10\text{ m}$), `TAG-02` (`ST-01 -> ALM-201`, $12\text{ m}$), `TAG-03` (`DOC-101 -> ALM-201`, $15\text{ m}$), `TAG-04` (`ALM-201 -> AMO-301`, $20\text{ m}$ — *Ponte Crítica*), `TAG-05` (`AMO-301 -> CEL-101`, $18\text{ m}$), `TAG-06` (`AMO-301 -> DEP-401`, $14\text{ m}$), `TAG-07` (`CEL-101 -> DEP-401`, $25\text{ m}$) e `TAG-08` (`DEP-401 -> ST-01`, $30\text{ m}$), totalizando $\sum W = 144.0\text{ m}$.

2. **Malha Industrial Acoplada Expandida ($|V| = 12$ vértices, $|E| = 16$ arcos — Aulas 11, 12 e 15):**
   - Integra as 6 estações do AGV aos **6 ativos de tubulação e instrumentação ISA-5.1**: Tanque de Insumo Líquido (`TK-101`), Bomba Centrífuga de Recalque (`B-101`), Válvula Solenoide de Bloqueio SIS (`XV-101`), Transmissor de Vazão Magnético (`FT-102`), Transmissor de Pressão de Descarga (`PT-201`) e Tanque Pulmão de Produto (`TK-201`), incluindo o ramal de bypass hidráulico (`B-101 -> XV-102_BYP -> CEL-101`).

3. **Arquitetura Macro-Logística Multicamada $\mathcal{M} = (G_M, G_V, G_E)$ (Aula 18):**
   - **$G_M$ (DAG de Fluxo de Materiais):** $19$ vértices na definição da planta ($18$ nós conectados em transformação direta + acoplamento de saída) e $23$ arestas dirigidas acíclicas.
   - **$G_V$ (Dígrafo Cíclico de Veículos e AGVs):** $8$ macro-setores viários ($13$ arestas, anel externo de $350.0\text{ m}$).
   - **$G_E$ (Grafo de Endereçamento de Estoque e Quarentena):** $7$ nós e $9$ arestas com rota de quarentena via `AMO-301`.

```mermaid
graph LR
    subgraph "Malha Guiada do Visão-AGV (6 Estações, 8 Corredores)"
        ST01["ST-01 (v1): Base"] -->|10m TAG-01| DOC101["DOC-101 (v2): Doca"]
        ST01 -->|12m TAG-02| ALM201["ALM-201 (v3): Almoxarifado"]
        DOC101 -->|15m TAG-03| ALM201
        ALM201 ==>|20m TAG-04 Ponte| AMO301["AMO-301 (v4): Amostragem"]
        AMO301 -->|18m TAG-05| R101["CEL-101 (v5): Célula Montagem"]
        AMO301 -->|14m TAG-06| DEP401["DEP-401 (v6): Depósito"]
        R101 -->|25m TAG-07| DEP401
        DEP401 -->|30m TAG-08| ST01
    end
    subgraph "Tubulação e Instrumentação ISA-5.1 Acoplada"
        DOC101 -.->|8m LIN-101| TK101["TK-101: Tanque"]
        TK101 -.->|5m LIN-102| B101["B-101: Bomba"]
        B101 -.->|6m LIN-103| XV101["XV-101: Válvula SIS"]
        XV101 -.->|4m LIN-104| FT102["FT-102: Vazão"]
        FT102 -.->|11m LIN-105| R101
        B101 -.->|16m Bypass| AMO301
        R101 -.->|5m LIN-201| PT201["PT-201: Pressão"]
        PT201 -.->|12m LIN-202| TK201["TK-201: Tanque Final"]
    end
```

---

## 📚 Índice das Aulas (11 a 18), Links Diretos e Síntese de Resultados Numéricos

Todos os notebooks foram implementados utilizando **exclusivamente a biblioteca padrão do Python (`stdlib`: `heapq`, `collections`, `itertools`, `math`, `time`)**, garantindo portabilidade de 100% em qualquer ambiente local ou Google Colab sem dependências externas, com **5 células de código executadas por notebook (40 células no total)** e **104 verificações formais com `assert`**.

| Aula | Memorial Teórico (`.md`) | Notebook Executável (`.ipynb`) | Google Colab | Principais Resultados Numéricos e Validações Formais |
| :---: | --- | --- | :---: | --- |
| **11** | [Aula 11 (.md)](./11%20-%20Modelagem%20da%20Malha%20de%20Navega%C3%A7%C3%A3o%20do%20AGV%20Log%C3%ADstico.md) | [Aula 11 (.ipynb)](./11%20-%20Modelagem%20da%20Malha%20de%20Navega%C3%A7%C3%A3o%20do%20AGV%20Log%C3%ADstico.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/11%20-%20Modelagem%20da%20Malha%20de%20Navega%C3%A7%C3%A3o%20do%20AGV%20Log%C3%ADstico.ipynb) | Malha primária ($6$ nós, $8$ arcos, $\sum d^- = \sum d^+ = 8$, $\sum W = 144\text{ m}$) e malha acoplada ISA-5.1 ($12$ nós, $16$ arcos); matrizes $A$ ($0/1$) e $W$ ($0/\infty$) separadas; $4$ ciclos dirigidos ($76\text{ m}, 89\text{ m}, 105\text{ m}, 118\text{ m}$). |
| **12** | [Aula 12 (.md)](./12%20-%20Matrizes%20de%20Incid%C3%AAncia%2C%20Adjac%C3%AAncia%20e%20Balan%C3%A7o%20de%20Tr%C3%A1fego%20de%20AGVs.md) | [Aula 12 (.ipynb)](./12%20-%20Matrizes%20de%20Incid%C3%AAncia%2C%20Adjac%C3%AAncia%20e%20Balan%C3%A7o%20de%20Tr%C3%A1fego%20de%20AGVs.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/12%20-%20Matrizes%20de%20Incid%C3%AAncia%2C%20Adjac%C3%AAncia%20e%20Balan%C3%A7o%20de%20Tr%C3%A1fego%20de%20AGVs.ipynb) | As 4 Matrizes Canônicas ($A_{6\times 6}$, $W_{6\times 6}$, $B_{6\times 8}$ e $B_\tau$, Laplaciana $L = BB^T$); $\text{rank}(B)=5$, número ciclomático $\mu=3$ ($B\vec{c}_k=\vec{0}$); Kirchhoff estacionário ($\vec{S}=\vec{0}$), retenção ($\pm 2$), injeção/extração ($\pm 3$) e detecção de vazamento via resíduo $\vec{r}=B\vec{Q}-\vec{S}\neq\vec{0}$. |
| **13** | [Aula 13 (.md)](./13%20-%20Algoritmos%20de%20Busca%20BFS%20e%20DFS%20em%20Redes%20de%20Mapeamento%20e%20Roteamento%20Industrial.md) | [Aula 13 (.ipynb)](./13%20-%20Algoritmos%20de%20Busca%20BFS%20e%20DFS%20em%20Redes%20de%20Mapeamento%20e%20Roteamento%20Industrial.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/13%20-%20Algoritmos%20de%20Busca%20BFS%20e%20DFS%20em%20Redes%20de%20Mapeamento%20e%20Roteamento%20Industrial.ipynb) | BFS em camadas FIFO ($3$ saltos ótimos: `ST-01 -> ALM-201 -> AMO-301 -> DEP-401`); DFS com prova do **Teorema do Parêntese** $[d[u], f[u]]$ nos $30$ pares, classificação `TREE`/`BACK`/`FORWARD`/`CROSS`, $4$ rotas de contingência e vértices de articulação (`ALM-201`, `AMO-301`). |
| **14** | [Aula 14 (.md)](./14%20-%20Dijkstra%20e%20Roteamento%20Dinamico%20em%20AGVs.md) | [Aula 14 (.ipynb)](./14%20-%20Dijkstra%20e%20Roteamento%20Dinamico%20em%20AGVs.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/14%20-%20Dijkstra%20e%20Roteamento%20Dinamico%20em%20AGVs.ipynb) | Dijkstra (`heapq`, rota nominal $46.0\text{ m}$) e Floyd-Warshall $\mathcal{O}(|V|^3)$ com **Validação Cruzada Exaustiva (Oráculo)** em $144$ pares ($0$ divergências); contraste BFS ($64\text{ m}$) vs. Dijkstra ($59\text{ m}$) sob penalização; Bellman-Ford com frenagem regenerativa ($15.0\text{ Wh}$). |
| **15** | [Aula 15 (.md)](./15%20-%20Desvio%20Automatico%20de%20Obstaculos%20em%20AGVs.md) | [Aula 15 (.ipynb)](./15%20-%20Desvio%20Automatico%20de%20Obstaculos%20em%20AGVs.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/15%20-%20Desvio%20Automatico%20de%20Obstaculos%20em%20AGVs.ipynb) | **Co-simulação em malha fechada**: vazamento detectado por Kirchhoff ($r=+3.5\text{ m}^3\text{/h}$) em `XV-101` aciona bypass hidráulico ($26\text{ m}\to 33\text{ m}$) e desvio do AGV ($46\text{ m}\to 75\text{ m}$); 5 cenários de estresse (incluindo falha dupla $88\text{ m}$, `TRIP` em ponte `TAG-04` e sanitização de `NaN`/`None`/negativos); Tarjan. |
| **16** | [Aula 16 (.md)](./16%20-%20Problemas%20Eulerianos%20e%20Inspecao%20de%20Malhas.md) | [Aula 16 (.ipynb)](./16%20-%20Problemas%20Eulerianos%20e%20Inspecao%20de%20Malhas.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/16%20-%20Problemas%20Eulerianos%20e%20Inspecao%20de%20Malhas.ipynb) | Mesma topologia `ST-01`..`DEP-401`; `verificar_condicoes_eulerianas()` valida **conectividade BFS + paridade de graus**; teste negativo `assert` rejeitando grafo desconexo de graus pares ($C_3 \cup C_3$); Carteiro Chinês via Dijkstra ($144\text{ m} + 26\text{ m} = 170.0\text{ m}$) e Hierholzer $\mathcal{O}(|E|)$. |
| **17** | [Aula 17 (.md)](./17%20-%20Problemas%20Hamiltonianos%20e%20Roteamento%20de%20AGV.md) | [Aula 17 (.ipynb)](./17%20-%20Problemas%20Hamiltonianos%20e%20Roteamento%20de%20AGV.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/17%20-%20Problemas%20Hamiltonianos%20e%20Roteamento%20de%20AGV.ipynb) | Desigualdade triangular auditada ($216$ triplas, $0$ violações); Vizinho Mais Próximo ($155.62\text{ m}$) vs. **2-Opt ($135.62\text{ m}$, economia absoluta de $20.00\text{ m}$ e relativa de $12.85\%$)**; ótimo global certificado por Força Bruta ($120$ perms) e **Held-Karp**; cota MST ($105.62\text{ m}$) e **1-Tree ($135.62\text{ m}$, gap $0.00\%$)**. |
| **18** | [Aula 18 (.md)](./18%20-%20Grafos%20de%20Logistica%20de%20Insumos%20e%20Produtos%20Acabados.md) | [Aula 18 (.ipynb)](./18%20-%20Grafos%20de%20Logistica%20de%20Insumos%20e%20Produtos%20Acabados.ipynb) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/18%20-%20Grafos%20de%20Logistica%20de%20Insumos%20e%20Produtos%20Acabados.ipynb) | Redes Multicamada $\mathcal{M}=(G_M, G_V, G_E)$; **Ordenação Topológica de Kahn** e prova DFS ($0$ arestas `BACK` em $G_M$); menor caminho ($308\text{ m}$ líquido / $327\text{ m}$ sólido) vs. Caminho Crítico `AND` ($168\text{ m}$ até silos); quarentena via `AMO-301`; $6$ pontes e $7$ vértices de articulação. |

### Arquivos Complementares na Pasta
* [`aux_plantafabril.md`](./aux_plantafabril.md) — Memorial descritivo do layout funcional da planta de manufatura e logística AGV em Itajubá-MG e acoplamento com o Setor 300 do AGV.
* [`Grafo_Logitica.jpeg`](./Grafo_Logitica.jpeg) — Diagrama esquemático da unidade fabril (Portaria, Galpão A, Área de Processo, Galpão B e Docas).
* [`Roteiro_Apresentacao_Etapa_02.md`](./Roteiro_Apresentacao_Etapa_02.md) / [`Roteiro_Apresentacao_Etapa_02.pdf`](./Roteiro_Apresentacao_Etapa_02.pdf) — Roteiro executivo de apresentação da Etapa 02.
* [`validar_notebooks.py`](./validar_notebooks.py) — Script automatizado de execução, auditoria de saídas e contagem de `assert`s dos 8 notebooks.

---

## ⚠️ Escopo Didático e Limitações do Modelo (Simulação Algorítmica vs. Certificação Física SIL)

Para rigor de Engenharia de Controle e Automação, destacamos explicitamente a fronteira entre os modelos computacionais validados nesta etapa e uma implementação física certificada em chão de fábrica:

1. **Validação Algorítmica vs. Certificação Física IEC 61511 / IEC 61508 / ISO 3691-4:**
   - Os testes com instruções `assert` e injeção de falhas nos notebooks (Aulas 11 a 18) comprovam a **corretude matemática e lógica dos algoritmos de grafos** (conservação de Kirchhoff, otimalidade de caminhos, detecção de pontes e sanitização de dados em Python).
   - Em uma planta real, atingir um **Nível de Integridade de Segurança (ex: SIL 2 ou SIL 3 segundo a IEC 61511)** ou conformidade para veículos autônomos (**ISO 3691-4**) exige **hardware dedicado de segurança** (CLPs *Safety* com arquitetura redundante $1\text{oo}2$ ou $2\text{oo}3$, *watchdogs* independentes, relés guiados positivamente, sensores certificados com diagnóstico de falha segura e sistema operacional de tempo real determinístico — RTOS), não podendo depender de um interpretador Python de uso geral.
2. **Pesos Escalares Estáticos vs. Dinâmica Fluido-Mecânica Contínua:**
   - As arestas da tubulação e dos corredores são ponderadas por comprimentos equivalentes ($L\text{ [m]}$) ou fluxos médios ($\text{m}^3\text{/h}$, $\text{AGVs/h}$). Efeitos transientes contínuos — como golpe de aríete no fechamento rápido da válvula `XV-101`, perda de carga não-linear de Darcy-Weisbach, derrapagem de rodas do AGV ou latência de rede sem fio — requerem acoplamento com simuladores dinâmicos contínuos (EDOs/EDPs).
3. **Resolução de Conflitos Multi-AGV:**
   - O roteamento ótimo via Dijkstra/2-Opt resolve o caminho de um veículo por vez ou o fluxo médio estacionário ($B\vec{Q}=\vec{S}$). O bloqueio mútuo (*deadlock*) em tempo discreto entre múltiplos AGVs disputando simultaneamente o mesmo cruzamento é tratado na **Etapa 03 (Aula 24 — Redes de Petri e Árvores de Cobertura)**.

---

## ✅ Como Executar e Validar Automaticamente Todos os Notebooks

Para auditar a integridade de todos os 8 notebooks (`.ipynb`), reexecutar suas 40 células de código e verificar as **104 instruções `assert`** em menos de 1 segundo, execute a partir da raiz do repositório:

```bash
python etapa-02-grafos/validar_notebooks.py
```

Saída esperada do validador:
```text
==================================================================================================
 AUDITORIA AUTOMATIZADA DOS NOTEBOOKS — ETAPA 02: TEORIA DOS GRAFOS (SCADA-CORE / VISÃO-AGV)
==================================================================================================
Aula / Notebook                                            | Células | Outputs | Asserts | Status    
--------------------------------------------------------------------------------------------------
11 - Modelagem da Malha de Navegação do AGV Logístico.ipyn |       5 |       5 |      18 | OK (100%) 
12 - Matrizes de Incidência, Adjacência e Balanço de Tráfe |       5 |       5 |      15 | OK (100%) 
13 - Algoritmos de Busca BFS e DFS em Redes de Mapeamento  |       5 |       5 |      11 | OK (100%) 
14 - Dijkstra e Roteamento Dinamico em AGVs.ipynb          |       5 |       5 |       9 | OK (100%) 
15 - Desvio Automatico de Obstaculos em AGVs.ipynb         |       5 |       5 |      11 | OK (100%) 
16 - Problemas Eulerianos e Inspecao de Malhas.ipynb       |       5 |       5 |      15 | OK (100%) 
17 - Problemas Hamiltonianos e Roteamento de AGV.ipynb     |       5 |       5 |      15 | OK (100%) 
18 - Grafos de Logistica de Insumos e Produtos Acabados.ip |       5 |       5 |      10 | OK (100%) 
--------------------------------------------------------------------------------------------------
TOTAL CONSOLIDADO (8 NOTEBOOKS — AULAS 11 A 18)            |      40 |      40 |     104 | APROVADO  
==================================================================================================
```
