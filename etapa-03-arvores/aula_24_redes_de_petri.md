# Aula 24: Árvores de Atingibilidade e Cobertura em Redes de Petri no Controle Concorrente do Visão-AGV

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Interseção Crítica do Corredor Central (Acesso ao Setor 100 `CEL-101` e Estação `ST-01`) |
| **Aplicação** | Verificação Formal (*Model Checking*) de Exclusão Mútua, Ausência de *Deadlock* e Saturação de Buffer ($\omega$) |
| **Método Formulado** | Redes de Petri Lugar-Transição com Árvore de Atingibilidade e Árvore de Cobertura de Karp-Miller |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização: Sistemas a Eventos Discretos (SED) Concorrentes na Planta

Na operação integrada do **SCADA-Core / Visão-AGV**, múltiplos veículos autônomos (`AGV-01`, `AGV-02`) compartilham recursos físicos estritamente finitos no chão de fábrica:
* **Cruzamento de Via Única ($P_{\text{sem}}$):** Corredor estreito blindado que dá acesso à válvula de descarga do Célula `CEL-101` (`CEL-301`) e ao tanque `BUF-303`. Dois AGVs jamais podem ocupar simultaneamente a zona de conflito sob pena de colisão frontal ou bloqueio mútuo (*Deadlock*).
* **Fila de Ordens de Produção no SCADA-Core ($P_{\text{fila}}$):** O sistema MES/ERP despacha continuamente ordens de transporte de matéria-prima enquanto os AGVs executam ciclos de coleta e entrega.

Para projetar o semáforo virtual do supervisor SCADA com garantia matemática de segurança funcional, modelamos a malha como uma **Rede de Petri** e verificamos todas as trajetórias de estados possíveis por meio de duas estruturas em árvore: a **Árvore de Atingibilidade** (para espaços de estados finitos) e a **Árvore de Cobertura ($\omega$-Tree de Karp-Miller)** (para detecção de crescimento ilimitado de filas).

---

## 2. Formulação Matemática das Redes de Petri e Equação de Estado

Uma **Rede de Petri Marcada** é uma quíntupla formal $N = (P, T, \text{Pre}, \text{Post}, M_0)$, onde:
* $P = \{p_1, p_2, \dots, p_m\}$ é o conjunto finito de **Lugares** (*Places*, representando condições locais ou recursos).
* $T = \{t_1, t_2, \dots, t_n\}$ é o conjunto finito de **Transições** (*Transitions*, representando eventos discretos de entrada/saída), disjunto de $P$ ($P \cap T = \emptyset$).
* $\text{Pre}: P \times T \to \mathbb{N}_0$ e $\text{Post}: P \times T \to \mathbb{N}_0$ são as matrizes de incidência de entrada (pré-condições) e saída (pós-condições).
* $M_0 \in \mathbb{N}_0^{m}$ é o vetor coluna de **Marcação Inicial** (número inicial de fichas/*tokens* em cada lugar).

### 2.1 Regra de Habilitação e Equação Fundamental de Transição de Estado

1. **Condição de Habilitação:** Uma transição $t_j \in T$ está habilitada na marcação $M$ (denotado por $M[t_j\rangle$) se, e somente se, todos os lugares de entrada possuem fichas suficientes:

$$M[t_j\rangle \iff \forall p_i \in P, \quad M(p_i) \ge \text{Pre}(p_i, t_j)$$

2. **Disparo e Equação Matricial de Estado:** Sendo $\mathbf{C} = \text{Post} - \text{Pre} \in \mathbb{Z}^{m \times n}$ a **Matriz de Incidência** da Rede de Petri e $\mathbf{e}_j$ o vetor canônico do disparo da transição $t_j$, a nova marcação $M'$ resultante do disparo $M[t_j\rangle M'$ é dada por:

$$M' = M + \mathbf{C} \cdot \mathbf{e}_j \quad \Longleftrightarrow \quad M'(p_i) = M(p_i) - \text{Pre}(p_i, t_j) + \text{Post}(p_i, t_j)$$

---

## 3. Modelo 1: Semáforo de Exclusão Mútua de 2 AGVs no Cruzamento `CEL-101` (Árvore de Atingibilidade)

Definimos os $|P| = 7$ lugares e $|T| = 6$ transições do controlador de tráfego para dois veículos (`AGV-1` e `AGV-2`) disputando o cruzamento central protegido pelo semáforo $p_7$ (`SEM_LIVRE`):

* **Lugares ($P$):**
  * $p_1$ (`AGV1_ROTA`), $p_2$ (`AGV1_FILA`), $p_3$ (`AGV1_CRUZ`): Estados de aproximação, espera e ocupação crítica do `AGV-1`.
  * $p_4$ (`AGV2_ROTA`), $p_5$ (`AGV2_FILA`), $p_6$ (`AGV2_CRUZ`): Estados análogos do `AGV-2`.
  * $p_7$ (`SEM_LIVRE`): Credencial de exclusão mútua (*mutex token*) da zona de conflito.
* **Marcação Inicial ($M_0$):** $M_0 = [1, \; 0, \; 0, \; 1, \; 0, \; 0, \; 1]^T$ (ambos os AGVs em rota de aproximação e cruzamento livre).
* **Transições ($T$):**
  * $t_1$: `AGV-1` chega à fila ($p_1 \to p_2$); $t_2$: `AGV-1` obtém semáforo e entra no cruzamento ($p_2 + p_7 \to p_3$); $t_3$: `AGV-1` libera o cruzamento e retorna à rota ($p_3 \to p_1 + p_7$).
  * $t_4$: `AGV-2` chega à fila ($p_4 \to p_5$); $t_5$: `AGV-2` obtém semáforo e entra no cruzamento ($p_5 + p_7 \to p_6$); $t_6$: `AGV-2` libera o cruzamento e retorna à rota ($p_6 \to p_4 + p_7$).

```mermaid
graph LR
    subgraph "Árvore de Atingibilidade (12 Estados Alcançáveis - 0 Deadlocks)"
        M0["M₀ = (1,0,0, 1,0,0, 1)<br/>Ambos em Rota, Semáforo Livre"]
        M1["M₁ = (0,1,0, 1,0,0, 1)<br/>AGV1 na Fila"]
        M2["M₂ = (1,0,0, 0,1,0, 1)<br/>AGV2 na Fila"]
        M3["M₃ = (0,0,1, 1,0,0, 0)<br/>AGV1 no Cruzamento (Mutex=0)"]
        M4["M₄ = (0,1,0, 0,1,0, 1)<br/>Ambos na Fila"]
        M5["M₅ = (1,0,0, 0,0,1, 0)<br/>AGV2 no Cruzamento (Mutex=0)"]
        M6["M₆ = (0,0,1, 0,1,0, 0)<br/>AGV1 no Cruzamento, AGV2 Aguarda"]
        M7["M₇ = (0,1,0, 0,0,1, 0)<br/>AGV2 no Cruzamento, AGV1 Aguarda"]
    end
    M0 -->|"t₁"| M1
    M0 -->|"t₄"| M2
    M1 -->|"t₂"| M3
    M1 -->|"t₄"| M4
    M2 -->|"t₁"| M4
    M2 -->|"t₅"| M5
    M3 -->|"t₄"| M6
    M4 -->|"t₂"| M6
    M4 -->|"t₅"| M7
    M5 -->|"t₁"| M7
    M6 -->|"t₃ (Libera Mutex)"| M2
    M7 -->|"t₆ (Libera Mutex)"| M1
```

### 3.1 Invariantes de Lugar (P-Invariantes) Provados na Árvore de Atingibilidade

A exploração exaustiva em largura (BFS) da Árvore de Atingibilidade revela exatamente **$|\mathcal{R}(M_0)| = 12$ marcações alcançáveis** e comprova formalmente quatro propriedades de segurança funcional:
1. **Invariante de Conservação do AGV-1:** $\forall M \in \mathcal{R}(M_0), \quad M(p_1) + M(p_2) + M(p_3) = 1$.
2. **Invariante de Conservação do AGV-2:** $\forall M \in \mathcal{R}(M_0), \quad M(p_4) + M(p_5) + M(p_6) = 1$.
3. **Invariante de Exclusão Mútua (*Mutual Exclusion*):** $\forall M \in \mathcal{R}(M_0), \quad M(p_3) + M(p_6) + M(p_7) = 1 \implies M(p_3) + M(p_6) \le 1$ (nunca há 2 AGVs no cruzamento simultaneamente!).
4. **Ausência de Deadlock e Liveness ($L_4$-Viva):** Em todas as $12$ marcações, o conjunto de transições habilitadas é não-vazio ($\text{Enabled}(M) \neq \emptyset$) e a marcação inicial $M_0$ é sempre re-alcançável (rede reversível e $1$-limitada / segura).

---

## 4. Modelo 2: Árvore de Cobertura de Karp-Miller ($\omega$) no Buffer de Despacho SCADA

Quando o produtor de ordens MES ($t_{\text{prod}}$) gera missões sem limite de contrapressão (*backpressure*) para o buffer $p_{\text{buffer}}$, uma transição $t_{\text{prod}}$ com $\text{Pre}(p_{\text{prod}}, t_{\text{prod}}) = 1$ e $\text{Post}(p_{\text{prod}}, t_{\text{prod}}) = 1, \; \text{Post}(p_{\text{buffer}}, t_{\text{prod}}) = 1$ produz uma marcação $M' > M$ ao longo do caminho ancestral:

$$\Big(\forall p \in P, \; M'(p) \ge M(p)\Big) \;\land\; \Big(\exists p^* \in P \text{ tal que } M'(p^*) > M(p^*)\Big) \implies M'(p^*) \leftarrow \omega$$

Na **Árvore de Cobertura**, o lugar $p_{\text{buffer}}$ recebe o símbolo $\omega$ logo na primeira repetição do ciclo produtor, provando em tempo finito que a rede sem controle de janela é **ilimitada ($\text{Unbounded}$)** e causaria *buffer overflow* na memória do CLP caso não seja adicionado um lugar complementar de capacidade máxima $K_{\max}$ (*Kanban* / semáforo contador).

---

## 5. Escopo e Limitações do Modelo

1. **Explosão Combinatória do Espaço de Estados:** À medida que o número de AGVs e cruzamentos cresce, o número de marcações na Árvore de Atingibilidade cresce exponencialmente. Para frotas grandes ($> 20$ AGVs), utiliza-se análise algébrica estrutural via **Invariantes Matriciais de Lugar ($\mathbf{y}^T \mathbf{C} = \mathbf{0}$)** e **Invariantes de Transição ($\mathbf{C} \mathbf{x} = \mathbf{0}$)**, que independem da enumeração completa do grafo.
2. **Redes de Petri Temporizadas:** O modelo clássico analisa apenas a ordem causal lógica dos eventos. Para avaliar *throughput* em caixas/hora, associa-se tempo determinístico ou exponencial às transições (*Timed / Stochastic Petri Nets*).

---

## 6. Referências Técnicas

1. MURATA, T. Petri nets: Properties, analysis and applications. **Proceedings of the IEEE**, v. 77, n. 4, p. 541–580, 1989.
2. CASSANDRAS, C. G.; LAFORTUNE, S. **Introduction to Discrete Event Systems**. 3rd ed. Cham: Springer, 2021.
