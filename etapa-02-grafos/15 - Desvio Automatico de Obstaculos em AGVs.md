# Aula 15: Desvio Automático de Obstáculos e Co-Simulação Hidráulica + AGV em Malha Fechada

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/15%20-%20Desvio%20Automatico%20de%20Obstaculos%20em%20AGVs.ipynb)
**Notebook Executável:** [`15 - Desvio Automatico de Obstaculos em AGVs.ipynb`](./15%20-%20Desvio%20Automatico%20de%20Obstaculos%20em%20AGVs.ipynb)

## 1. Fundamentos Matemáticos: Reconfiguração Dinâmica de Grafos em Tempo Real

No ecossistema **SCADA-Core / Visão-AGV**, a operação em chão de fábrica compartilhado com operadores humanos e células de montagem industriais exige reação autônoma instantânea a eventos de campo detectados pelos sensores da **Etapa 01**:
* **`CAM-102` (Câmera de Profundidade / Detecção de Obstáculos):** Acusa $d_1 = 1$ ao identificar um palete caído, empilhadeira parada ou pedestre dentro da *bounding box* de segurança de um corredor.
* **`AT-201` (Sensor de Vibração e Desalinhamento Óptico de Rota):** Acusa $g_1 = 1$ quando a concentração atmosférica ultrapassa o limite de tolerância de $25\text{ ppm}$ em um trecho da planta.

Ao receber o disparo lógico $d_1 = 1$ ou $g_1 = 1$ associado a um corredor dirigido $e = (u, v) \in E$, o supervisor de malha fechada aplica imediatamente a **punição topológica de isolamento** sobre o grafo dinâmico $G_t = (V, E, W_t)$:

$$W_t(u, v) \leftarrow \infty$$

Instantaneamente (em janela temporal $< 0.2\text{ ms}$), o controlador invoca o motor de Dijkstra sobre a matriz reponderada $W_t$:

$$\left(\vec{P}_{\text{contingência}}, C_{\text{contingência}}\right) = \text{Dijkstra}\left(G_t, \text{ST-01}, \text{DEP-401}\right)$$

* Se $C_{\text{contingência}} < \infty$, o AGV comuta suavemente o **Servo de Esterçamento (Eixo X)** para a rota de desvio mantendo o **Motor de Tração `M-301` (Eixo Z)** ativo ($m_1 = 1$).
* Se $C_{\text{contingência}} = \infty$ (bloqueio de uma **ponte crítica** sem rota alternativa), a lógica de proteção **SIS IEC 61511** atua imediatamente cortando a tração (`M-301 = 0`, $m_1 = 0$) e disparando o alarme audiovisual de emergência (`ALM-301 = 1`).

```mermaid
graph LR
    ST01["ST-01: Estação Base"] -->|10.0m - TAG-01| DOC101["DOC-101: Doca Recebimento"]
    ST01 ==>|12.0m - TAG-02| ALM201["ALM-201: Almoxarifado"]
    DOC101 -->|15.0m - TAG-03| ALM201
    ALM201 ==>|20.0m - TAG-04: PONTE CRÍTICA| AMO301["AMO-301: Posto Amostragem"]
    AMO301 ==>|18.0m - TAG-05: Rota de Desvio A| R101["CEL-101: Célula de Montagem"]
    AMO301 -.->|CAM-102: d1=1 / W = ∞| DEP401["DEP-401: Depósito Final"]
    R101 ==>|25.0m - TAG-07: Rota de Desvio A| DEP401
    DEP401 -->|30.0m - TAG-08| ST01
```

---

## 2. Aprofundamento Teórico

### 2.1. Grafos Dinâmicos e os Três Cenários Canônicos de Reponderação

Um **grafo dinâmico** $G_t = (V, E, W_t)$ é aquele cujos pesos de arestas variam em função de eventos discretos no tempo $t$. A técnica de reponderação $W_t(u, v) \leftarrow \infty$ permite injetar falhas e bloqueios sem destruir a estrutura matricial cadastrada no CLP/SCADA (basta restaurar $W_t(u, v) \leftarrow W_0(u, v)$ quando o sensor `CAM-102` ou `AT-201` normalizar para $0$).

Na malha canônica do AGV (onde a rota nominal `ST-01 -> ALM-201 -> AMO-301 -> DEP-401` custa $46.0\text{ m}$), a injeção de obstáculos revela três comportamentos estruturais distintos:

| Cenário de Contingência | Corredor Bloqueado ($W_t \leftarrow \infty$) | Sensor Causador (Etapa 01) | Nova Rota Calculada por Dijkstra | Custo ($L$) | Ação dos Atuadores (`M-301` / `ALM-301`) |
| --- | --- | --- | --- | --- | --- |
| **Nominal (Sem Falha)** | Nenhum | $d_1=0, g_1=0$ | `ST-01 -> ALM-201 -> AMO-301 -> DEP-401` | $46.0\text{ m}$ | `M-301 = 1` (Tração Normal), `ALM-301 = 0` |
| **Cenário A (Obstrução no Bypass)** | `TAG-06` (`AMO-301 -> DEP-401`) | `CAM-102` ($d_1=1$) | `ST-01 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401` | $75.0\text{ m}$ ($+29.0\text{ m}$) | `M-301 = 1`, Servo Eixo X desvia via `CEL-101` |
| **Cenário B (Obstrução na Saída Base)** | `TAG-02` (`ST-01 -> ALM-201`) | `CAM-102` ($d_1=1$) | `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> DEP-401` | $59.0\text{ m}$ ($+13.0\text{ m}$) | `M-301 = 1`, Servo Eixo X desvia via `DOC-101` |
| **Cenário C (Bloqueio de Ponte Crítica)** | `TAG-04` (`ALM-201 -> AMO-301`) | `AT-201` ($g_1=1$, $V_{\text{rms}} > 25\text{ ppm}$) | `None` (Grafo Desconectado) | $\infty$ (`Sem Rota`) | **Trip SIS IEC 61511:** `M-301 = 0` (Freio), `ALM-301 = 1` |

### 2.2. Recomputar do Zero vs. Algoritmos Incrementais

A estratégia implementada no notebook — **reexecutar Dijkstra do zero** a cada evento de sensor — possui complexidade $O((|V| + |E|)\log |V|)$ e leva menos de $0.2\text{ ms}$ para a nossa planta ($|V|=6, |E|=8$). Para frotas industriais em plantas com dezenas ou centenas de nós, recomputar do zero continua sendo a abordagem mais segura e livre de estados inconsistentes. Entretanto, em malhas logísticas continentais ou grades robóticas de altíssima resolução (como mapas de ocupação *grid* com $10^6$ células), recomputar do zero a cada leitura de LiDAR/câmera torna-se proibitivo. Nesses casos, empregam-se algoritmos incrementais como **D\* Lite** ou **LPA\*** (*Lifelong Planning A\**), que mantêm a árvore de caminhos mínimos em memória e atualizam apenas os vértices diretamente afetados pela aresta que mudou de peso.

### 2.3. Tempo de Decisão como Métrica de Engenharia e Conformidade IEC 61511

O notebook mede explicitamente a latência de CPU (`Tempo_Decisao_ms`) do recálculo de rota. Em Engenharia de Controle e Automação, essa grandeza compõe o **Tempo de Resposta do Sistema Instrumentado de Segurança** (*Process Safety Time* — PST, regido pela norma **IEC 61511** para a indústria de processos e **ISO 3691-4** para AGVs industriais):

$$t_{\text{total\_parada}} = t_{\text{detecção\_sensor}} + t_{\text{decisão\_CPU}} + t_{\text{atuação\_mecânica}}$$

Enquanto a câmera `CAM-102` opera a $30\text{--}60\text{ Hz}$ ($t_{\text{detecção}} \approx 16\text{--}33\text{ ms}$) e a frenagem eletromecânica do motor `M-301` exige $t_{\text{atuação}} \approx 200\text{--}500\text{ ms}$, o tempo de decisão do algoritmo de grafos ($t_{\text{decisão\_CPU}} < 0.2\text{ ms}$) é **mais de três ordens de magnitude menor que a inércia mecânica do veículo**. Isso comprova que o roteamento dinâmico via Dijkstra pode ser embarcado diretamente no ciclo de varredura (*scan cycle*) do controlador sem jamais constituir gargalo de segurança.

### 2.4. Conectividade, Pontes, Vértices de Articulação e Algoritmo de Tarjan

O contraste entre os Cenários A/B e o Cenário C motiva duas definições topológicas fundamentais:
* **Ponte (*Bridge* / Aresta de Corte):** Uma aresta $e \in E$ cuja remoção interrompe todos os caminhos entre a origem e o destino (ou aumenta o número de componentes conexos do grafo). Na nossa malha, **`TAG-04` (`ALM-201 -> AMO-301`)** e **`TAG-08` (`DEP-401 -> ST-01`)** são **pontes críticas**: não pertencem a nenhum caminho alternativo paralelo.
* **Vértice de Articulação (*Cut Vertex*):** Um vértice $v \in V$ cuja remoção desconecta a rede. Como vimos na Aula 13, `ALM-201` e `AMO-301` são vértices de articulação entre a base e o depósito.

**Algoritmo de Tarjan para Detecção de Pontes (1974):** Em vez de testar a falha de cada corredor um por um em $O(|E| \cdot (|V| + |E|))$, o algoritmo clássico de Tarjan identifica **todas as pontes de um grafo em uma única passada de DFS**, com complexidade linear $O(|V| + |E|)$. Para isso, calcula para cada vértice $u$ o seu tempo de descoberta $\text{disc}[u]$ e o menor tempo de descoberta alcançável a partir da subárvore de $u$ usando no máximo uma aresta de retorno ($\text{low}[u]$). Uma aresta de árvore $(u, v)$ é provada ser uma **ponte** se, e somente se:

$$\text{low}[v] > \text{disc}[u]$$

Isto é, não existe nenhuma aresta de retorno ou alternativa que permita sair da subárvore de $v$ e alcançar $u$ ou um ancestral de $u$.

### 2.5. Resiliência de Rede: $k$-Aresta-Conectividade

Um grafo (ou sub-rede entre dois polos $s$ e $t$) é dito **$k$-aresta-conexo** se é necessário remover no mínimo $k$ arestas para desconectar $s$ de $t$. Pelo **Teorema de Menger** (caso particular do Teorema de Fluxo Máximo / Corte Mínimo de Ford-Fulkerson), o número mínimo de arestas cuja falha desconecta $s$ de $t$ é exatamente igual ao número máximo de caminhos disjuntos em arestas entre $s$ e $t$:
* No subtrecho `ST-01 -> ALM-201`, existem $2$ caminhos disjuntos (`TAG-02` direto vs. `TAG-01 + TAG-03` via `DOC-101`): conectividade local $k = 2$.
* No subtrecho `AMO-301 -> DEP-401`, existem $2$ caminhos disjuntos (`TAG-06` direto vs. `TAG-05 + TAG-07` via `CEL-101`): conectividade local $k = 2$.
* No gargalo central `ALM-201 -> AMO-301` (`TAG-04`), há apenas $1$ corredor: conectividade global $k = 1$, o que explica por que uma única falha em `TAG-04` derruba a conectividade de toda a planta (Cenário C).

### 2.6. Co-Simulação em Malha Fechada (Vazamento Hidráulico + AGV) e Teste de Estresse de 5 Cenários

No notebook desta aula, implementamos dois módulos adicionais de engenharia de segurança:
1. **Co-Simulação Hidráulica + AGV em Malha Fechada:** um vazamento detectado pelo **resíduo de Kirchhoff** ($\vec{r} = B\vec{Q} - \vec{S} \neq \vec{0}$, queda de vazão entre `B-101` e `FT-102` na válvula `XV-101`) e confirmado pelo sensor `AT-201` ($V_{\text{rms}} > 25\text{ ppm}$) comanda simultaneamente: (a) o fechamento de `XV-101` e **desvio automático do fluido pelo bypass hidráulico (`B-101 -> XV-102_BYP -> CEL-101`, $26\text{ m} \to 33\text{ m}$) via Dijkstra**, e (b) a interdição industrial imediata do corredor adjacente do AGV (`TAG-06`, $w \to \infty$) com **reencaminhamento dinâmico do AGV ($46\text{ m} \to 75\text{ m}$)**.
2. **Teste de Estresse Multi-Falhas em Série (Cenários 1 a 5):**
   - **Cenário 1 (Nominal):** $46.0\text{ m}$, `M-301 = 1`, `ALM-301 = 0`.
   - **Cenário 2 (Falha Simples / Vazamento Localizado em `TAG-06`):** desvio para $75.0\text{ m}$ via `CEL-101`.
   - **Cenário 3 (Falha Dupla em Cascata `TAG-02` + `TAG-06`):** rota de contingência `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401` ($88.0\text{ m}$).
   - **Cenário 4 (Falha Catastrófica na Ponte `TAG-04`):** subgrafo desconexo ($d = \infty$) acionando `TRIP / SAFE_STOP` (`M-301 = 0`, `ALM-301 = 1`).
   - **Cenário 5 (Sanitização de Entradas Inválidas):** rejeição segura de leituras corrompidas (`NaN`, `None`, peso negativo `-15.0` e *tag* inexistente).

---

## 3. Exemplo Resolvido

**Pergunta:** Compare matematicamente os Cenários A, B e C quando o AGV precisa ir de `ST-01` a `DEP-401`. Qual é a penalidade percentual de distância nos Cenários A e B, e qual é a equação booleana de comando do motor `M-301` e do alarme `ALM-301` no Cenário C?

**Resolução:**
1. **Rota Nominal:** `ST-01 -> ALM-201 -> AMO-301 -> DEP-401`, custo $C_0 = 12.0 + 20.0 + 14.0 = 46.0\text{ m}$.
2. **Cenário A (Bloqueio de `TAG-06` por `CAM-102`, $W(\text{AMO-301}, \text{DEP-401}) \leftarrow \infty$):**
   * Ao chegar em `AMO-301` ($d = 32.0\text{ m}$), a aresta `TAG-06` tem custo $\infty$. Dijkstra relaxa `TAG-05` para `CEL-101` ($32.0 + 18.0 = 50.0\text{ m}$) e em seguida `TAG-07` para `DEP-401` ($50.0 + 25.0 = 75.0\text{ m}$).
   * Penalidade de desvio: $\Delta L_A = 75.0 - 46.0 = +29.0\text{ m}$ (aumento de $+63.04\%$), executado em $< 0.2\text{ ms}$ sem parar o AGV.
3. **Cenário B (Bloqueio de `TAG-02` por `CAM-102`, $W(\text{ST-01}, \text{ALM-201}) \leftarrow \infty$):**
   * Na saída de `ST-01`, `TAG-02` vale $\infty$. Dijkstra seleciona `TAG-01` até `DOC-101` ($10.0\text{ m}$) e `TAG-03` até `ALM-201` ($10.0 + 15.0 = 25.0\text{ m}$), seguindo então por `TAG-04` ($+20.0\text{ m}$) e `TAG-06` ($+14.0\text{ m}$) até `DEP-401`, totalizando $C_B = 59.0\text{ m}$.
   * Penalidade de desvio: $\Delta L_B = 59.0 - 46.0 = +13.0\text{ m}$ (aumento de $+28.26\%$).
4. **Cenário C (Bloqueio da Ponte `TAG-04` por vazamento de $V_{\text{rms}}$ em `AT-201`, $W(\text{ALM-201}, \text{AMO-301}) \leftarrow \infty$):**
   * Dijkstra alcança `DOC-101` ($10.0\text{ m}$) e `ALM-201` ($12.0\text{ m}$), mas não consegue relaxar nenhuma aresta para `AMO-301`. O *Min-Heap* esvazia com $d[\text{DEP-401}] = \infty$.
   * Integrando com as proposições lógicas da Etapa 01 (onde $r_{\text{viavel}} \equiv (d[\text{DEP-401}] < \infty)$): como $\neg r_{\text{viavel}} = 1$, o intertravamento SIS atua imediatamente forçando:
     $$m_1 (\text{M-301}) \leftarrow 0 \quad (\text{Parada Segura no Eixo Z}), \qquad \text{ALM-301} \leftarrow 1 \quad (\text{Alarme Crítico de Isolamento Topológico})$$

---

## 4. Atividades de Investigação

1. Escreva um procedimento sistemático em Python que itere sobre todas as 8 arestas da malha (`TAG-01` a `TAG-08`), aplique temporariamente $W(u, v) \leftarrow \infty$ para cada uma isoladamente, execute Dijkstra de `ST-01` a `DEP-401` e classifique automaticamente cada corredor como **Redundante (Com Desvio)** ou **Ponte Crítica (Sem Desvio)**. Quais das 8 arestas são pontes para a missão `ST-01 -> DEP-401` e para o ciclo completo `ST-01 -> DEP-401 -> ST-01`?
2. Suponha uma falha dupla simultânea: `CAM-102` detecta um obstáculo em `TAG-02` (`ST-01 -> ALM-201`) no mesmo instante em que uma empilhadeira obstrui `TAG-06` (`AMO-301 -> DEP-401`). O AGV ainda consegue completar a missão `ST-01 -> DEP-401`? Calcule a rota resultante e sua distância total.
3. Compare quantitativamente o tempo de recálculo de Dijkstra ($t_{\text{CPU}} \approx 0.05\text{ ms}$) com a distância de frenagem de um AGV trafegando a $v_0 = 1.5\text{ m/s}$ quando o freio mecânico leva $t_{\text{atuação}} = 0.4\text{ s}$ para atuar. Quanto o AGV se desloca durante o cálculo do grafo versus durante o acionamento mecânico do freio?
4. Para elevar a conectividade global da malha entre `ST-01` e `DEP-401` de $k = 1$ para $k = 2$ (eliminando a vulnerabilidade de ponte única no Cenário C), qual novo corredor físico `TAG-09` você projetaria no layout da planta? Verifique que, com esse novo corredor, nenhuma falha simples de aresta gera $d = \infty$.

---

## 5. Entregável da Aula 15

* **Simulador de Desvio Dinâmico e Intertravamento SIS em Python:** Módulo de injeção de falhas de sensores (`CAM-102` e `AT-201`) com reponderação $W(u,v) \leftarrow \infty$, medição de latência em milissegundos e validação dos Cenários A ($75.0\text{ m}$), B ($59.0\text{ m}$) e C (Ponte Crítica $\infty \implies \text{M-301}=0, \text{ALM-301}=1$).
