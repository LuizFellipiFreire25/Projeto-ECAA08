# 🌲 Etapa 03: Estruturas em Árvores Aplicadas ao Sistema Visão-AGV & SCADA-Core (Aulas 19 a 28)

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática: Sistema de Controle Visão-AGV (Planta Industrial & Navegação Autônoma)  
**Grupo 1:** Luiz Fellipi Daniel Freire • Daniel de Souza Melo • Vinicius Kody Murakami • Vinicius Resende  

---

## 🎯 Visão Geral e Arquitetura Acoplada (Planta Industrial ISA-5.1 + Visão-AGV)

Nesta **Etapa 03 (Módulo 3: Árvores)**, expandimos a modelagem em grafos da Etapa 02 para estruturas acíclicas e hierárquicas ($T = (V, E_T)$ conexo sem ciclos, com $|E_T| = |V| - 1$). O veículo autônomo guiado por visão computacional (**Visão-AGV**) opera integrado aos **Setores 100, 200 e 300 da planta industrial**, interagindo tanto com a instrumentação fixa de campo (norma **ISA-5.1**: `LID-102`, `TT-301`, `VIB-201`, `BT-201`, `ESD-200`, `CEL-101`, `SUB-301`, `SUB-302`, `USIN-201`, `PAL-201`) quanto com seus sensores e atuadores embarcados (`CAM-101` MobileNet V2, `CAM-102` LiDAR/Obstáculo, `M-301` Motor DC Eixo Z, Servo Direção Eixo X, `A-301` Braço Amostrador Eixo Y, `BT-201` Bateria e `ESD-200`).

---

## 📚 Índice Completo de Entregáveis e Resultados Numéricos (Aulas 19 a 28)

| Aula | Tópico de Matemática Discreta & Automação | Síntese dos Resultados Validados (`assert`) | Memorial Teórico (`.md`) | Notebook Executável (`.ipynb`) |
| :---: | :--- | :--- | :--- | :--- |
| **19** | **Algoritmos de Kruskal e Prim (MST)** | **Escala 1 (Núcleo 6 Subestações AGV):** $W_{\text{Kruskal}} = W_{\text{Prim}} = \mathbf{72,0\text{ m}}$ ($5$ arestas, $4$ rejeitadas por ciclo).<br>**Escala 2 (8 Estações Visão-AGV):** Redução de $289,0\text{ m}$ para $\mathbf{139,0\text{ m}}$ (**economia absoluta de $150,0\text{ m} = 51,90\%$ de CAPEX**). Distinção entre Kruskal (*FEED* offline) e Prim (montagem contínua em campo). | [aula_19_algoritmos_de_kruskal_e_prim.md](./aula_19_algoritmos_de_kruskal_e_prim.md) | [aula_19_kruskal_prim.ipynb](./aula_19_kruskal_prim.ipynb) |
| **20** | **Codificação de Huffman & Quadro CRC-16** | Compressão *lossless* da telemetria (`00000` nominal $90\% \to 1\text{ bit}$ até `00001` ESD $0,1\% \to 5\text{ bits}$). **Entropia de Shannon:** $H(S) = \mathbf{0,6480\text{ bits/símbolo}}$; **Comprimento Médio:** $L = \mathbf{1,1850\text{ bits/símbolo}}$ vs. $5\text{ bits}$ fixos (**economia de $3,815\text{ bits} = 76,30\%$ de redução de banda**). Quadro `[0xA5 \| Len \| Payload \| CRC-16]` com rejeição de ruído EMI. | [aula_20_codificacao_de_huffman.md](./aula_20_codificacao_de_huffman.md) | [aula_20_codificacao_huffman.ipynb](./aula_20_codificacao_huffman.ipynb) |
| **21** | **Árvores Binárias: Decisão (BDT) & Busca Auto-Balanceada (AVL)** | **Parte A (BDT no SIS/AGV):** Altura fixa $h=5$ avaliada por curto-circuito de severidade ($\mathcal{O}(1)$ determinístico $< 10\text{ ms}$).<br>**Parte B (AVL no Historiador SCADA):** Indexação de $1.000$ *timestamps* sequenciais mantendo altura $h = 10 \le 14$ e $|BF(n)| \le 1$ via **Rotações LL, RR, LR e RL** em $\mathcal{O}(1)$ (contra degeneração $h=1.000$ na BST simples) + consulta de intervalo $[\tau_1, \tau_2]$ via travessia *In-Order*. | [aula_21_arvores_binarias.md](./aula_21_arvores_binarias.md) | [aula_21_arvores_binarias.ipynb](./aula_21_arvores_binarias.ipynb) |
| **22** | **Rapidly-exploring Random Trees (RRT)** | Planejamento local de trajetória em espaço contínuo livre $\mathcal{C}_{\text{free}} \subset \mathbb{R}^2$ com *Goal Bias* ($15\%$) para contornar obstáculos inesperados no corredor, seguido de **Poda Gulosa (*Shortcut Smoothing*)** que elimina o zigue-zague estocástico. | [aula_22_arvores_aleatorias_exploradas_rapidamente_rrt.md](./aula_22_arvores_aleatorias_exploradas_rapidamente_rrt.md) | [aula_22_rrt_agv.ipynb](./aula_22_rrt_agv.ipynb) |
| **23** | **Protocolos STP (802.1D) e RSTP (802.1w)** | Eliminação de *broadcast storms* na malha em anel de *switches* e *Access Points* Wi-Fi do AGV: eleição de `SW-SCADA` como *Root Bridge* (prioridade $4096$), $4$ enlaces em *Forwarding*, $2$ enlaces redundantes em *Discarding/Alternate* e *failover* RSTP $< 50\text{ ms}$ após queda de fibra óptica. | [aula_23_protocolo_de_arvore_geradora_stp_e_rstp.md](./aula_23_protocolo_de_arvore_geradora_stp_e_rstp.md) | [aula_23_stp_rstp.ipynb](./aula_23_stp_rstp.ipynb) |
| **24** | **Redes de Petri: Árvore de Atingibilidade e Cobertura ($\omega$)** | Verificação formal (*Model Checking*) da disputa de cruzamento entre 2 AGVs controlados por semáforo: expansão exaustiva de $M' = M + (Post - Pre)\cdot u$, provando **Exclusão Mútua** ($M(\text{AGV1}_{\text{cruz}}) + M(\text{AGV2}_{\text{cruz}}) \le 1$), P-invariante ($=1$), *1-Boundedness* e ausência de *deadlocks*. | [aula_24_redes_de_petri.md](./aula_24_redes_de_petri.md) | [aula_24_redes_de_petri.ipynb](./aula_24_redes_de_petri.ipynb) |
| **25** | **Árvores de Comportamento (*Behavior Trees*)** | Controle reativo a $50\text{ Hz}$ ($20\text{ ms}$) com retorno ternário (`SUCCESS`, `FAILURE`, `RUNNING`) e nós `Selector (?)` e `Sequence (→)`, garantindo preempção em $2$ passos de *Tick* para Parada de Emergência (`ESD-200`/`CAM-102`) sobre Recarga (`BT-201 < 20%`), Desvio RRT e Navegação *Follow-Me*. | [aula_25_arvores_de_comportamento.md](./aula_25_arvores_de_comportamento.md) | [aula_25_behavior_trees.ipynb](./aula_25_behavior_trees.ipynb) |
| **26** | **KD-Trees ($k$-d Trees) na Percepção LiDAR** | Particionamento espacial 2D/3D de nuvem de $500$ pontos LiDAR para busca de **Vizinho Mais Próximo (*Nearest Neighbor*)** e **Busca por Raio** com poda geométrica de hiperplano ($|q_{\text{axis}} - p_{\text{axis}}| < d_{\text{best}}$), inspecionando $< 5\%$ dos nós com $100\%$ de exatidão validada contra Força Bruta em $50$ consultas aleatórias. | [aula_26_arvores_kd.md](./aula_26_arvores_kd.md) | [aula_26_arvores_kd.ipynb](./aula_26_arvores_kd.ipynb) |
| **27** | **Árvores de Decisão Clássicas (ID3 e CART)** | Indução automática de árvores de diagnóstico preditivo (`M-301`, `BT-201`, vibração e RSSI) via **ID3** (Entropia de Shannon $H(D)=\log_2(3)=1,5850\text{ bits}$ e Ganho de Informação) e **CART** (Impureza de Gini $Gini(D)=0,6667$), atingindo $100\%$ de acurácia nas 3 classes operacionais. | [aula_27_arvores_de_decisao.md](./aula_27_arvores_de_decisao.md) | [aula_27_arvores_de_decisao.ipynb](./aula_27_arvores_de_decisao.ipynb) |
| **28** | **Apresentação Interativa, Simulador Web & Roteiro** | Apresentação executiva em **12 Slides**, **Simulador Interativo Multi-Modo (5 Modos)** e **Roteiro de Apresentação** dividido entre os 4 integrantes do grupo. | [Roteiro_Apresentacao_Etapa_03.md](./Roteiro_Apresentacao_Etapa_03.md) / [PDF](./Roteiro_Apresentacao_Etapa_03.pdf) | [Portal Web: docs/etapa-03-arvores.html](../docs/etapa-03-arvores.html) |

---

## ⚖️ Escopo Didático e Limitações do Modelo

1. **Validação Algorítmica vs. Certificação Física de Segurança:** Os algoritmos implementados nos 9 notebooks (`.ipynb`) comprovam matematicamente as propriedades discretas de otimalidade (Kruskal, Prim, Huffman), complexidade logarítmica/constante (BDT, AVL, KD-Tree), convergência de grafos (RSTP, Redes de Petri) e aprendizado supervisionado (ID3, CART) usando a biblioteca padrão do Python (`stdlib`). Em uma planta real, a certificação de malhas SIL-2/SIL-3 segundo a norma **IEC 61511 / IEC 61508** e a segurança de AGVs segundo a **ISO 3691-4** requerem adicionalmente hardware redundante certificado (CLPs * safety*, relés guiados e *scanners* LiDAR homologados).
2. **Independência e Reprodutibilidade dos Notebooks:** Todos os 9 notebooks foram construídos utilizando **exclusivamente a biblioteca padrão do Python 3 (`stdlib`)**, sem depender de pacotes externos compilados, garantindo execução determinística em qualquer ambiente local ou Google Colab.

---

## 🧪 Auditoria e Validação Automatizada (`validar_notebooks.py`)

Para reexecutar do início ao fim todos os 9 notebooks da Etapa 03 e auditar todas as células de código, saídas gravadas e as **121 instruções `assert`**, execute:

```bash
python etapa-03-arvores/validar_notebooks.py
```
