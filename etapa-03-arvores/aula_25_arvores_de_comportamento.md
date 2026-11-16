# Aula 25: Árvores de Comportamento (*Behavior Trees*) na Arquitetura Autônoma do Visão-AGV

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Controlador Embarcado do Veículo Autônomo `Visão-AGV` ($50\text{ Hz}$) & Supervisor `SCADA-Core` |
| **Aplicação** | Orquestração Reativa Hierárquica de Segurança (`ESD-200`), Energia (`BT-201`), Desvio (`RRT`) e Missão |
| **Método Formulado** | *Behavior Trees* (BT) com Quadro de Memória Compartilhada (*Blackboard*) e Varredura por *Tick* |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização e Superação das Máquinas de Estados Finitos (FSM)

Na operação autônoma do **Visão-AGV** pelos Setores 100, 200 e 300 da planta industrial, o controlador embarcado precisa arbitrar múltiplas tarefas concorrentes e preemptivas a uma frequência de varredura de $50\text{ Hz}$ ($\Delta t = 20\text{ ms}$):
1. Monitorar intertravamentos de segurança (`ESD-200`/`ESD-200`, colisão LiDAR/câmera `CAM-102` e alarme de gás tóxico `VIB-201`).
2. Gerenciar o estado de carga (*State of Charge* — SoC) da bateria `BT-201`.
3. Contornar obstáculos inesperados via planejador local `RRT` (Aula 22).
4. Seguir o operador humano no modo colaborativo *Follow-Me* (`CAM-102`) ou navegar sobre a trilha óptica (`CAM-101`).

Em uma **Máquina de Estados Finitos (FSM)** tradicional com $N$ estados, a adição de novas regras de segurança exige transições cruzadas entre todos os pares de estados, escalando em complexidade quadrática $\mathcal{O}(N^2)$ (*state & transition explosion*). As **Árvores de Comportamento (*Behavior Trees* — BT)**, padrão da indústria robótica moderna (ROS 2 `Nav2` / `BehaviorTree.CPP`), substituem a malha de transições por uma **árvore hierárquica acíclica modular** onde cada subárvore é autocontida e a prioridade é definida estritamente pela ordem topológica esquerda-direita.

---

## 2. Formulação Matemática e Semântica Operacional das Behavior Trees

Uma *Behavior Tree* é uma árvore enraizada ordenada $T = (V, E, \tau)$, avaliada periodicamente por um sinal de relógio denominado **Tick** que se propaga da raiz às folhas. Cada nó $v \in V$ implementa uma função de transição de estado sobre o *Blackboard* (memória compartilhada $\mathcal{B}$) e retorna um valor no conjunto ternário:

$$\mathcal{S}_{\text{BT}} = \{\texttt{SUCCESS}, \; \texttt{FAILURE}, \; \texttt{RUNNING}\}$$

### 2.1 Operadores Algébricos dos Nós de Controle (Composites)

Seja uma lista ordenada de $m$ nós filhos $(c_1, c_2, \dots, c_m)$:

1. **Nó Seletor / Fallback (`?` — Disjunção Priorizada Curto-Circuitada):** Avalia os filhos sequencialmente da esquerda ($c_1$, maior prioridade) para a direita ($c_m$, menor prioridade). Retorna imediatamente ao encontrar o primeiro filho que **não falhe** (`SUCCESS` ou `RUNNING`):

$$\text{Selector}(c_1, \dots, c_m) = \begin{cases}
\texttt{SUCCESS}, & \text{se } \exists k \in \{1..m\} : S(c_k) = \texttt{SUCCESS} \land \forall j < k, S(c_j) = \texttt{FAILURE} \\
\texttt{RUNNING}, & \text{se } \exists k \in \{1..m\} : S(c_k) = \texttt{RUNNING} \land \forall j < k, S(c_j) = \texttt{FAILURE} \\
\texttt{FAILURE}, & \text{se } \forall j \in \{1..m\}, \; S(c_j) = \texttt{FAILURE}
\end{cases}$$

2. **Nó Sequência (`→` — Conjunção Ordenada Curto-Circuitada):** Avalia os filhos da esquerda para a direita exigindo sucesso em cada etapa pré-requisito. Aborta imediatamente se qualquer filho retornar `FAILURE` ou aguarda em `RUNNING`:

$$\text{Sequence}(c_1, \dots, c_m) = \begin{cases}
\texttt{FAILURE}, & \text{se } \exists k \in \{1..m\} : S(c_k) = \texttt{FAILURE} \land \forall j < k, S(c_j) = \texttt{SUCCESS} \\
\texttt{RUNNING}, & \text{se } \exists k \in \{1..m\} : S(c_k) = \texttt{RUNNING} \land \forall j < k, S(c_j) = \texttt{SUCCESS} \\
\texttt{SUCCESS}, & \text{se } \forall j \in \{1..m\}, \; S(c_j) = \texttt{SUCCESS}
\end{cases}$$

3. **Nós Folha (*Execution Nodes*):**
   * **Condição (`Condition`):** Predicado booleano puro sobre leituras de sensores ISA-5.1 no *Blackboard* $\mathcal{B}$, livre de efeitos colaterais, retornando apenas $\{\texttt{SUCCESS}, \texttt{FAILURE}\}$ em $\mathcal{O}(1)$.
   * **Ação (`Action`):** Comando enviado aos atuadores (`M-301`, freio eletromagnético, sirene `ALM-101`), retornando `RUNNING` enquanto a manobra física progride, `SUCCESS` ao concluir ou `FAILURE` se inviável.

---

## 3. Topologia Completa da Behavior Tree do Visão-AGV (Mermaid)

```mermaid
graph TD
    Root["[ ? ] Root Selector (Arbitragem Global a 50 Hz)"]

    Root --> SeqP1["[ → ] P1: Emergência e Segurança Crítica"]
    Root --> SeqP2["[ → ] P2: Gerenciamento Crítico de Bateria"]
    Root --> SeqP3["[ → ] P3: Desvio Local Reativo (RRT)"]
    Root --> SeqP4["[ → ] P4: Modo Colaborativo Follow-Me"]
    Root --> SeqP5["[ → ] P5: Navegação Nominal de Missão"]

    SeqP1 --> CondP1["( Cond ) ESD-200 == 1 OR Dist_LiDAR < 0.40 m OR VIB-201 ≥ 7.5 mm/s?"]
    SeqP1 --> ActP1["[ Action ] Acionar Freio M-301 + Alarme ALM-101 (SUCCESS)"]

    SeqP2 --> CondP2["( Cond ) SoC Bateria BT-201 < 15%?"]
    SeqP2 --> ActP2["[ Action ] Navegar para Estação Base ST-01 (RUNNING/SUCCESS)"]

    SeqP3 --> CondP3["( Cond ) Obstáculo no Corredor (0.40 m ≤ Dist < 1.50 m)?"]
    SeqP3 --> ActP3["[ Action ] Executar Trajetória Local RRT (RUNNING/SUCCESS)"]

    SeqP4 --> CondP4["( Cond ) Operador Detectado por CAM-102 (Follow-Me)?"]
    SeqP4 --> ActP4["[ Action ] Seguir Operador a 1.2 m (RUNNING)"]

    SeqP5 --> CondP5["( Cond ) Trilha Óptica CAM-101 Visível e Missão Ativa?"]
    SeqP5 --> ActP5["[ Action ] Seguir Waypoints da Missão (RUNNING/SUCCESS)"]
```

---

## 4. Matriz de Preempção Determinística em 6 Cenários de Campo

| Tick | Cenário Operacional Injetado no *Blackboard* | Ramo Ativado (Preempção) | Estado Retornado pela Raiz | Comando no Motor `M-301` |
| :---: | :--- | :--- | :---: | :--- |
| **1** | Operação nominal (Trilha OK, $SoC = 82\%$, Livre) | **P5:** `Navegação Nominal` | `RUNNING` | Velocidade Nominal ($1,2\text{ m/s}$) |
| **2** | Operador entra no campo da `CAM-102` (Modo *Follow-Me*) | **P4:** `Follow-Me` (preempta P5) | `RUNNING` | Rastreamento Visual ($0,8\text{ m/s}$) |
| **3** | Palete detectado a $0,95\text{ m}$ no corredor | **P3:** `Desvio RRT` (preempta P4 e P5) | `RUNNING` | Contorno Cinemático RRT |
| **4** | Bateria `BT-201` cai para $12\%$ ($< 15\%$) | **P2:** `Recarga Crítica` (preempta P3..P5) | `RUNNING` | Rota Direta p/ `ST-01` |
| **5** | Emergência `ESD-200` ou Obstáculo a $0,25\text{ m}$ | **P1:** `Segurança SIS` (preempta TODOS) | `SUCCESS` (Intertravado) | **Freio Travado ($0,0\text{ m/s}$)** |
| **6** | Perda total de referência visual (`CAM-101` = False) | Todos os ramos retornam `FAILURE` | `FAILURE` (*Safe Stop*) | Parada Segura por Falha de Sensor |

---

## 5. Escopo e Limitações do Modelo

1. **Custo de Travessia por Tick vs. Árvores orientadas a Eventos:** Na formulação clássica, cada *Tick* reavalia a árvore desde a raiz. Como nossa árvore embarcada possui apenas $11$ nós, a varredura consome $< 5\text{ }\mu\text{s}$ (fração desprezível do ciclo de $20\text{ ms}$ a $50\text{ Hz}$). Em árvores gigantescas com centenas de nós, utiliza-se *Event-Driven Behavior Trees* com nós observadores no *Blackboard*.
2. **Preempção Abrupta de Ações (`RUNNING`):** Quando um ramo prioritário (ex.: P1 ou P2) preempta uma ação `RUNNING` de menor prioridade (ex.: P3 ou P5), o motor de execução deve invocar o método `halt()` do nó interrompido para limpar estados intermediários de controladores PID.

---

## 6. Referências Técnicas

1. COLLEDANCHISE, M.; ÖGREN, P. **Behavior Trees in Robotics and AI: An Introduction**. Boca Raton: CRC Press, 2018.
2. MACENSKI, S. et al. The Marathon 2: A Navigation System (ROS 2 Nav2 with Behavior Trees). **IEEE/RSJ International Conference on Intelligent Robots and Systems (IROS)**, 2020.
