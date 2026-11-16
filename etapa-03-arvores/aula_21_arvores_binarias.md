# Aula 21: Aplicações de Árvores Binárias (BDT e AVL) no Ecossistema SCADA-Core / Visão-AGV

### Informações do Projeto

| Especificação Técnica | Detalhes |
| :--- | :--- |
| **Unidade Operacional** | Setor 100 — Célula de Montagem *Pre-Neutralizer* (`CEL-101`), Frota `Visão-AGV` & Historiador `SCADA-Core` |
| **Domínio de Engenharia** | Automação Industrial, Segurança Funcional (IEC 61511 / SIL-3), Robótica Móvel e Matemática Discreta |
| **Estruturas de Dados** | Árvore Binária de Decisão (BDT), Árvore Binária de Busca Auto-Balanceada (AVL) e BST de Despacho |
| **Status do Documento** | Aprovado para Implementação em Controladores Programáveis (CLP/DCS) e Supervisor SCADA |

---

## 1. Árvore Binária de Decisão (BDT) — Sistema Instrumentado de Segurança (SIS) do Célula CEL-101 e AGV

### 1.1 Contextualização da Engenharia de Processos e Intralogística

O célula de montagem **CEL-101** é o elemento central do Setor 100 da planta industrial atendida pelo **Visão-AGV**, operando reações altamente exotérmicas de neutralização entre recarga rápida AGV líquida ($V_{\text{rms}}$) e ácido fosfórico ($I_{\text{chg}}$):

$$V_{\text{rms}}\text{ (liq)} + I_{\text{chg}}\text{ (aq)} \longrightarrow \text{NH}_4\text{H}_2\text{PO}_4\text{ (paletes WIP)} \quad (\Delta H^\circ = -135\text{ kJ/mol})$$

Simultaneamente, os veículos autônomos **Visão-AGV** circulam adjacentes aos setores 100, 200 e 300 transportando cargas e realizando inspeção instrumentada. Desvios críticos nas variáveis do processo ou nos sensores de segurança do AGV exigem tempo de resposta determinístico do sistema de intertravamento. Para evitar *runaway* térmico, sobrepressão explosiva, colisão física ou exposição tóxica (IDLH da vibração/guia: $300\text{ ppm}$), utiliza-se uma **Árvore Binária de Decisão (BDT)** de profundidade fixa $h = 5$ no firmware do Sistema Instrumentado de Segurança (SIS).

### 1.2 Formalização Matemática da Árvore de Decisão

Define-se a árvore de segurança como uma arborescência binária orientada acíclica $T = (V, E)$, em que:
* $V = V_{\text{interno}} \cup V_{\text{folha}}$ é o conjunto finito de nós.
* $V_{\text{interno}}$ contém predicados booleanos avaliados a partir da instrumentação **ISA-5.1** da planta e do AGV.
* $V_{\text{folha}}$ contém os vetores de comando dos atuadores de segurança: válvula solenoide de vibração/guia `XV-101` ($v_1$), válvula de ácido fosfórico / freio de tração `XV-102` ($v_2$) e sirene/beacon de alarme `ALM-101` ($a_1$).
* $E$ é o conjunto de arestas direcionadas rotuladas pelas transições $\{1 = \text{Verdadeiro (Trip)}, \; 0 = \text{Falso (Conformidade)}\}$.

### 1.3 Topologia da Árvore de Intertravamento (Mermaid)

```mermaid
graph TD
    Root{"ESD-200 / ESD-200 (e₁) == 1?"}
    
    Root -- "Sim (1)" --> TripESD["TRIP TOTAL (Emergência Manual)<br/>v₁=0, v₂=0, a₁=1"]
    Root -- "Não (0)" --> PT{"LID-102 ≥ 180 bar / CAM-102 Obst. Crítico (p₁) == 1?"}
    
    PT -- "Sim (1)" --> TripPT["TRIP SOBREPRESSÃO / COLISÃO<br/>v₁=0, v₂=0, a₁=1"]
    PT -- "Não (0)" --> TT{"TT-301 ≥ 200 °C / M-301 Sobretemp. (t₁) == 1?"}
    
    TT -- "Sim (1)" --> TripTT["TRIP SOBRETEMPERATURA<br/>v₁=0, v₂=0, a₁=1"]
    TT -- "Não (0)" --> AT{"VIB-201 NH₃ ≥ 7.5 mm/s (g₁) == 1?"}
    
    AT -- "Sim (1)" --> TripAT["CORTE VIBRAÇÃO / EVACUAÇÃO AGV<br/>v₁=0, v₂=1, a₁=1"]
    AT -- "Não (0)" --> LT{"BT-201 ≥ 90% / BT-201 Crítica (l_high) == 1?"}
    
    LT -- "Sim (1)" --> TripLT["BLOQUEIO ALIMENTAÇÃO / RECARGA<br/>v₁=0, v₂=0, a₁=0"]
    LT -- "Não (0)" --> Normal["OPERAÇÃO NORMAL<br/>v₁=1, v₂=1, a₁=0"]
```

### 1.4 Mapeamento Determinístico dos Estados dos Instrumentos ISA-5.1

A avaliação ocorre em regime de **avaliação por curto-circuito** ordenada estritamente pela gravidade do risco:

| Nível ($h$) | Nó de Decisão | Tag ISA-5.1 (Planta / AGV) | Condição Lógica Booleana | Atuação ($v_1, v_2, a_1$) | Estado Funcional |
| :---: | :---: | :--- | :--- | :---: | :--- |
| **0 (Raiz)** | `ESD-200` / `ESD-200` | Botão de Emergência | $e_1 = 1 \implies \text{Pressionado}$ | $v_1=0, v_2=0, a_1=1$ | Parada Crítica de Emergência (`TRIP_ESD_MANUAL`) |
| **1** | `LID-102` / `CAM-102` | Colisão Frontal LiDAR / Sobrecarga AGV | $p_1 = 1 \implies P \ge 180\text{ bar}$ | $v_1=0, v_2=0, a_1=1$ | Trip por Sobrepressão (`TRIP_SOBREPRESSAO`) |
| **2** | `TT-301` / `M-301` | Temperatura Célula de Montagem / Motor | $t_1 = 1 \implies T \ge 200^\circ\text{C}$ | $v_1=0, v_2=0, a_1=1$ | Trip por Sobretemperatura (`TRIP_SOBRETEMPERATURA`) |
| **3** | `VIB-201` | Analisador de Vibração/Guia Ambiente | $g_1 = 1 \implies C_{V_{\text{rms}}} \ge 25\text{ ppm}$ | $v_1=0, v_2=1, a_1=1$ | Isolamento de $V_{\text{rms}}$ Tóxica (`CORTE_VIB_VAZAMENTO`) |
| **4** | `BT-201` / `BT-201` | Nível Alto / Bateria Crítica | $l_{\text{high}} = 1 \implies \text{Nível} \ge 90\%$ | $v_1=0, v_2=0, a_1=0$ | Bloqueio Anti-Transbordamento (`BLOQUEIO_NIVEL_ALTO`) |
| **5 (Folha)** | Estado Seguro | Todos em conformidade | $e_1=p_1=t_1=g_1=l_{\text{high}}=0$ | $v_1=1, v_2=1, a_1=0$ | Operação Normal Contínua (`OPERACAO_NORMAL`) |

### 1.5 Análise de Complexidade Computacional e Tempo Real

1. **Determinismo Temporal $\mathcal{O}(1)$:** Como a árvore de decisão possui altura máxima estática $h = 5$, o número de comparações booleanas por ciclo de varredura é no máximo $5$, delimitado superiormente por $\mathcal{O}(h) = \mathcal{O}(5) = \mathcal{O}(1)$.
2. **Conformidade SIL-3 (IEC 61511):** O tempo médio de execução por amostra é inferior a $2\text{ }\mu\text{s}$ em processador moderno (e $< 1\text{ ms}$ em CLP de segurança), muito abaixo do limite normativo de $10\text{ ms}$.

---

## 2. Árvore Binária de Busca Auto-Balanceada (AVL) — Historiador de Séries Temporais SCADA-Core

### 2.1 Contextualização da Engenharia de Dados Industriais

O Historiador de Processos (*Process Historian*) do **SCADA-Core** registra telemetria contínua de alta frequência ($10\text{ Hz}$ a $100\text{ Hz}$) dos instrumentos do Setor 100 (`LID-102`, `TT-301`, `VIB-201`, `BT-201`) e dos robôs **Visão-AGV**.

> [!IMPORTANT]
> **Por que uma BST comum falha em séries temporais e a Árvore AVL é indispensável?**
>
> Como os *timestamps* UNIX ($\tau_1 < \tau_2 < \dots < \tau_N$) chegam em ordem estritamente crescente, a inserção sequencial em uma Árvore Binária de Busca (BST) sem balanceamento degenera a árvore em uma **lista encadeada inclinada à direita** de altura $h = N$, degradando a busca para $\mathcal{O}(N)$. A **Árvore AVL (Adelson-Velsky e Landis)** executa rotações automáticas em $\mathcal{O}(1)$ que mantêm a altura estritamente limitada a $h \le 1,44 \log_2(N + 2)$, garantindo buscas em $\mathcal{O}(\log_2 N)$ no pior caso!

### 2.2 Estrutura do Nó na Memória e Fator de Balanceamento ($BF$)

Cada nó $N$ na Árvore AVL armazena o *Timestamp* UNIX em milissegundos ($\tau \in \mathbb{N}$) como chave primária e o vetor de telemetria $\mathbf{D}(\tau)$ como *payload*:

$$N = \Big\langle \tau, \; h(N), \; BF(N), \; \text{Ponteiro}_{\text{Esq}}, \; \text{Ponteiro}_{\text{Dir}}, \; \mathbf{D}(\tau) \Big\rangle$$

$$\mathbf{D}(\tau) = \left[ P_{\text{LID-102}}, \; T_{\text{TT-301}}, \; C_{\text{VIB-201}}, \; L_{\text{BT-201}}, \; \text{Status}_{\text{SIS}}, \; \text{Estado}_{\text{AGV}} \right]$$

Para qualquer nó $n \in V$, o **Fator de Balanceamento** $BF(n)$ é definido e mantido no invariante AVL:

$$BF(n) = h(T_{\text{direita}}) - h(T_{\text{esquerda}}) \in \{-1, \; 0, \; +1\}$$

Sempre que uma inserção provoca $|BF(n)| = 2$, o rebalanceamento restaura a propriedade AVL em tempo constante $\mathcal{O}(1)$ por meio de uma das quatro rotações canônicas:
* **Rotação Simples à Direita (Caso LL):** Aplicada quando $BF(n) = -2$ e $BF(\text{filho}_{\text{esq}}) \le 0$.
* **Rotação Simples à Esquerda (Caso RR):** Aplicada quando $BF(n) = +2$ e $BF(\text{filho}_{\text{dir}}) \ge 0$ (caso típico da chegada monotônica de *timestamps*!).
* **Rotação Dupla Esquerda-Direita (Caso LR):** Aplicada quando $BF(n) = -2$ e $BF(\text{filho}_{\text{esq}}) > 0$.
* **Rotação Dupla Direita-Esquerda (Caso RL):** Aplicada quando $BF(n) = +2$ e $BF(\text{filho}_{\text{dir}}) < 0$.

### 2.3 Complexidade Computacional e Consulta por Intervalo (*Range Query*)

| Operação no Historiador SCADA-Core | Lista Linear / Array | BST Sem Balanceamento (Timestamps Crescentes) | Árvore AVL Auto-Balanceada |
| :--- | :---: | :---: | :---: |
| **Inserção de Amostra Telemetrada** | $\mathcal{O}(1)$ | $\mathcal{O}(N)$ (degenerada) | $\mathcal{O}(\log_2 N)$ |
| **Consulta Ponto a Ponto (Auditoria $\tau$)** | $\mathcal{O}(N)$ | $\mathcal{O}(N)$ (degenerada) | $\mathcal{O}(\log_2 N)$ |
| **Consulta por Intervalo $[\tau_1, \tau_2]$ ($K$ itens)** | $\mathcal{O}(N)$ | $\mathcal{O}(N)$ | $\mathcal{O}(\log_2 N + K)$ |

A recuperação de dados para gráficos de tendência da IHM e *Root Cause Analysis* (RCA) executa um **percurso em ordem (*In-Order Traversal*) com poda de subárvores** no intervalo $[\tau_{\text{início}}, \tau_{\text{fim}}]$:
1. Se $n.\tau > \tau_{\text{início}}$, explora recursivamente $n.\text{esquerda}$ (caso contrário, poda toda a subárvore esquerda!).
2. Se $\tau_{\text{início}} \le n.\tau \le \tau_{\text{fim}}$, adiciona $(n.\tau, \mathbf{D}(n.\tau))$ ao resultado em ordem cronológica estrita.
3. Se $n.\tau < \tau_{\text{fim}}$, explora recursivamente $n.\text{direita}$ (caso contrário, poda toda a subárvore direita!).

---

## 3. Aplicação Complementar no AGV: Fila de Despacho de Missões e Particionamento Espacial

Além do SIS (BDT) e do Historiador Temporal (AVL), o controlador embarcado do **Visão-AGV** emprega árvores binárias em duas tarefas adicionais:
1. **Despacho de Ordens de Missão por Prioridade ($P$):** Ordens enviadas pelo MES/SCADA (ex.: $P=1$ Recarga Crítica `BT-201`, $P=2$ Evacuação de Insumo `CEL-101`, $P=5$ Transporte de Palete `DOC-101`, $P=8$ Inspeção de Rotina) são indexadas pela chave de urgência $P$, permitindo extrair a missão mais crítica encontrando o nó mais à esquerda ($\min P$) em $\mathcal{O}(\log_2 N)$ e listar a fila ordenada via travessia *In-Order*.
2. **Travessias Clássicas (*Pre-Order*, *In-Order*, *Post-Order*):**
   * *Pre-Order (Raiz, Esq, Dir):* Serialização da topologia da árvore para backup no SCADA.
   * *In-Order (Esq, Raiz, Dir):* Extração ordenada por chave ($\tau$ no Historiador ou $P$ no Despacho).
   * *Post-Order (Esq, Dir, Raiz):* Agregação *bottom-up* de integridade de subsistemas e desalocação segura.

---

## 4. Síntese Comparativa e Diagrama Integrado

| Propriedade de Engenharia | Árvore Binária de Decisão (BDT - SIS) | Árvore Binária AVL (Historiador SCADA) |
| :--- | :--- | :--- |
| **Objetivo Industrial** | Intertravamento e Segurança Funcional (Célula de Montagem + AGV) | Indexação e Auditoria de Séries Temporais ($10\text{ Hz}-100\text{ Hz}$) |
| **Chave / Predicado** | Estado Booleano dos Sensores ISA-5.1 | *Timestamp* UNIX ($\tau$) em milissegundos |
| **Dinâmica da Estrutura** | Estática ($h = 5$ fixada em firmware CLP) | Dinâmica com Auto-Balanceamento via Rotações LL/RR/LR/RL |
| **Garantia de Pior Caso** | Latência determinística $\mathcal{O}(1)$ ($< 10\text{ ms}$) | Busca pontual $\mathcal{O}(\log_2 N)$ e intervalo $\mathcal{O}(\log_2 N + K)$ |
| **Conformidade Normativa** | IEC 61511 / IEC 61508 (SIL-3) | Auditoria de Processos Industriais e RCA |

![Figura 1](img/Arvore_binaria.jpeg)
*Figura 1: Arquitetura acoplada da Árvore Binária de Decisão (SIS do Célula CEL-101) e da Árvore Binária de Busca Balanceada AVL (Historiador de Séries Temporais SCADA-Core).*

---

## 5. Referências Técnicas

1. ADELSON-VELSKY, G.; LANDIS, E. M. An algorithm for the organization of information. **Proceedings of the USSR Academy of Sciences**, v. 146, p. 263–266, 1962.
2. IEC — INTERNATIONAL ELECTROTECHNICAL COMMISSION. **IEC 61511: Functional safety — Safety instrumented systems for the process industry sector**. Geneva, 2016.
3. CORMEN, T. H. et al. **Algoritmos: Teoria e Prática**. 3. ed. Rio de Janeiro: Elsevier, 2012.
