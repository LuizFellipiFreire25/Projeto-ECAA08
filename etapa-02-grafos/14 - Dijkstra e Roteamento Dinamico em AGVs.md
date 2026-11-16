# Aula 14: Menor Caminho — Algoritmo de Dijkstra, Floyd-Warshall e Roteamento Dinâmico em AGVs

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/14%20-%20Dijkstra%20e%20Roteamento%20Dinamico%20em%20AGVs.ipynb)
**Notebook Executável:** [`14 - Dijkstra e Roteamento Dinamico em AGVs.ipynb`](./14%20-%20Dijkstra%20e%20Roteamento%20Dinamico%20em%20AGVs.ipynb)

## 1. Fundamentos Matemáticos: Algoritmo Guloso de Dijkstra para Navegação Autônoma

Dado um dígrafo ponderado com custos estritamente não-negativos $G = (V, E, W)$, onde $W: E \rightarrow \mathbb{R}_{\geq 0}$ representa o comprimento físico $L\text{ [m]}$ de cada corredor percorrido pelo **Motor de Tração `M-301` (Eixo Z)**, o **Algoritmo de Dijkstra** (1959) determina a árvore de caminhos de custo mínimo a partir de uma estação fonte $s \in V$ até todas as demais estações $v \in V$ em complexidade assintótica $O((|V| + |E|) \log |V|)$ utilizando uma Fila de Prioridades baseada em *Min-Heap*.

```mermaid
graph LR
    ST01["ST-01: Base (d = 0m)"] -->|10.0m - TAG-01| DOC101["DOC-101: Doca (d = 10.0m)"]
    ST01 ==>|12.0m - TAG-02| ALM201["ALM-201: Almoxarifado (d = 12.0m)"]
    DOC101 -->|15.0m - TAG-03| ALM201
    ALM201 ==>|20.0m - TAG-04| AMO301["AMO-301: Amostragem (d = 32.0m)"]
    AMO301 -->|18.0m - TAG-05| R101["CEL-101: Célula Montagem (d = 50.0m)"]
    AMO301 ==>|14.0m - TAG-06| DEP401["DEP-401: Depósito (d = 46.0m)"]
    R101 -->|25.0m - TAG-07| DEP401
    DEP401 -->|30.0m - TAG-08| ST01
```

Na malha canônica do AGV, a rota nominal de menor distância física entre a Estação Base (`ST-01`) e o Depósito Final (`DEP-401`) é:

$$\text{Rota Ótima Nominal: } \text{ST-01} \xrightarrow{12.0\text{ m}} \text{ALM-201} \xrightarrow{20.0\text{ m}} \text{AMO-301} \xrightarrow{14.0\text{ m}} \text{DEP-401} \quad \left(C_{\text{total}} = 46.0\text{ m}\right)$$

---

## 2. Aprofundamento Teórico

### 2.1. O Princípio de Relaxação de Arestas

O mecanismo elementar do algoritmo de Dijkstra é a **operação de relaxação** (*edge relaxation*): mantemos para cada estação $v \in V$ uma estimativa superior de distância acumulada $d[v]$ (inicializada com $d[s] = 0$ na origem e $d[v] = \infty$ nas demais estações). Ao inspecionar um corredor dirigido $(u, v) \in E$ de comprimento $w(u, v) \geq 0$, testamos se passar por $u$ melhora o caminho conhecido até $v$:

$$\text{Se } d[u] + w(u, v) < d[v] \implies \begin{cases} d[v] \leftarrow d[u] + w(u, v) \\ \text{pred}[v] \leftarrow u \end{cases}$$

Essa condição corresponde exatamente ao bloco condicional `if nova_dist < dist[vizinho]:` na classe `RoteadorDijkstra`. A estratégia **gulosa** (*greedy*) de Dijkstra consiste em extrair repetidamente da fila de prioridades a estação não finalizada $u$ que possui a menor distância provisória $d[u]$ e relaxar todos os corredores que partem de $u$.

### 2.2. Prova por Indução sob Pesos Não-Negativos e o Contraexemplo da Regeneração de Bateria

A validade matemática da escolha gulosa depende de forma absoluta da hipótese $w(u, v) \geq 0$ para todo $(u, v) \in E$.

**Teorema (Corretude de Dijkstra):** Se $w(e) \geq 0$ para toda aresta $e \in E$, então, no instante em que um vértice $u$ é extraído do *Min-Heap* e inserido no conjunto de vértices finalizados $S$, sua estimativa $d[u]$ é igual à distância real do caminho mínimo $\delta(s, u)$.

**Prova por Indução sobre $|S|$:**
* **Caso Base ($|S| = 1$):** O primeiro vértice extraído é a própria origem $s$, onde $d[s] = \delta(s, s) = 0$ (pois não há pesos negativos).
* **Hipótese de Indução:** Suponha que para todos os vértices $x \in S$ já finalizados vale $d[x] = \delta(s, x)$.
* **Passo Indutivo:** Seja $u \notin S$ o vértice recém-extraído do *Min-Heap* (logo, $d[u] \leq d[y]$ para todo $y \notin S$). Suponha, por absurdo, que $d[u] > \delta(s, u)$, isto é, existe um caminho físico $P$ de $s$ até $u$ com custo real menor que $d[u]$. Como $s \in S$ e $u \notin S$, esse caminho $P$ deve cruzar a fronteira de $S$ em alguma primeira aresta $(x, y)$ com $x \in S$ e $y \notin S$. Pela hipótese de indução, quando $x$ foi finalizado, a aresta $(x, y)$ foi relaxada, garantindo que $d[y] \leq \delta(s, x) + w(x, y) = \delta(s, y)$. Como o subcaminho de $y$ até $u$ ao longo de $P$ possui apenas arestas de peso **não-negativo** ($w \geq 0$), temos obrigatoriamente:
  $$d[y] \leq \delta(s, y) \leq \delta(s, u) < d[u]$$
  Mas $d[y] < d[u]$ contradiz o fato de que o *Min-Heap* selecionou $u$ como o vértice fora de $S$ com o menor valor de $d$! Portanto, a suposição é falsa e conclui-se que $d[u] = \delta(s, u)$. $\blacksquare$

**Por que pesos negativos quebram Dijkstra (Exemplo Industrial da Bateria `BT-201`):**
Suponha que o peso $w(u, v)$ não represente distância em metros, mas sim o **consumo líquido de energia da bateria** monitorada pelo sensor `BT-201`. Se o corredor `TAG-05` (`AMO-301 -> CEL-101`) estivesse instalado em uma **rampa descendente** onde o motor de tração `M-301` atua como freio regenerativo (recarregando a bateria durante a descida), esse trecho teria **custo energético negativo** (ex: $w(\text{AMO-301}, \text{CEL-101}) = -15\text{ Wh}$). Nesse cenário, a desigualdade $\delta(s, y) \leq \delta(s, u)$ da prova acima deixa de valer: um vértice já "fechado" pelo algoritmo poderia ter seu custo reduzido posteriormente ao passar pela rampa regenerativa. Quando o modelo energético inclui pesos negativos (sem ciclos negativos), não se pode usar Dijkstra; torna-se obrigatório empregar o **Algoritmo de Bellman-Ford**, que relaxa todas as $|E|$ arestas por $|V| - 1$ iterações ao custo de complexidade $O(|V| \cdot |E|)$.

### 2.3. Análise de Complexidade Computacional Detalhada

A eficiência de Dijkstra depende diretamente da estrutura de dados escolhida para manter a fila de prioridades dos vértices não finalizados:

| Estrutura da Fila de Prioridade | Extração do Mínimo ($\times |V|$) | Relaxação / `Decrease-Key` ($\times |E|$) | Complexidade Total | Adequação na Engenharia de Controle |
| --- | --- | --- | --- | --- |
| **Busca Linear em Array/Lista** | $O(|V|)$ | $O(1)$ | $O(|V|^2 + |E|) = O(|V|^2)$ | Ideal para grafos densos ($|E| \approx |V|^2$) ou CLPs com memória estática pequena |
| **Min-Heap Binário (`heapq`)** | $O(\log |V|)$ | $O(\log |V|)$ | $O((|V| + |E|) \log |V|)$ | **Padrão industrial** para malhas esparsas de AGVs (dezenas a milhares de nós) |
| **Heap de Fibonacci** | $O(\log |V|)$ amortizado | $O(1)$ amortizado | $O(|E| + |V| \log |V|)$ | Ótimo teórico assintótico, porém com alto *overhead* de ponteiros na prática |

Para a malha canônica da nossa fábrica ($|V| = 6$, $|E| = 8$), a implementação com `heapq` realiza poucas dezenas de operações elementares, executando em frações de milissegundo no controlador do AGV.

### 2.4. Reconstrução da Rota Ótima via Vetor de Predecessores

Em vez de copiar listas de rotas dentro do *heap* a cada relaxação, o algoritmo armazena apenas um dicionário de ponteiros reversos `pred[v] = u`. Quando o destino `DEP-401` é finalizado, a sequência exata de estações e *tags* é reconstruída por **retropropagação** (*backtracking* sobre a árvore de caminhos mínimos):

$$\text{DEP-401} \xleftarrow{\text{TAG-06}} \text{AMO-301} \xleftarrow{\text{TAG-04}} \text{ALM-201} \xleftarrow{\text{TAG-02}} \text{ST-01}$$

Invertendo a lista resultante, o módulo de navegação entrega a sequência ordenada `['ST-01', 'ALM-201', 'AMO-301', 'DEP-401']` diretamente para a malha de controle dos atuadores (`M-301` e Servo Eixo X).

### 2.5. Corretude sob Bloqueios, Floyd-Warshall $\mathcal{O}(|V|^3)$ e Validação Cruzada (Oráculo Formal)

Quando o supervisório recebe um alerta de congestionamento ou interdição de estação/corredor, atribuir peso $w(u, v) = \infty$ (ou ignorar arestas incidentes a `bloqueios`) preserva integralmente o invariante $w(e) \geq 0$. Assim, o algoritmo de Dijkstra recalcula a rota ótima sob contingência sem qualquer modificação em sua estrutura lógica.

Além de Dijkstra (*Single-Source Shortest Path* com `heapq`), o notebook desta aula implementa o **Algoritmo de Floyd-Warshall em $\mathcal{O}(|V|^3)$** (*All-Pairs Shortest Paths* por programação dinâmica: $D[i,j] \leftarrow \min(D[i,j], D[i,k] + D[k,j])$) e executa uma **Validação Cruzada Exaustiva (Oráculo Formal)** comparando todos os $|V| \times |V| = 36$ pares ordenados $(u, v)$ entre Dijkstra e Floyd-Warshall tanto na malha nominal quanto sob múltiplas perturbações severas de peso, comprovando divergência zero ($0/144$).

---

## 3. Exemplo Resolvido

**Pergunta:** Rastreie passo a passo o estado do *Min-Heap*, do vetor de distâncias $d[\cdot]$ e dos predecessores $\text{pred}[\cdot]$ durante a execução completa do Algoritmo de Dijkstra de `ST-01` até `DEP-401` na malha nominal, explicando todas as 4 rotas simples comparadas implicitamente pelo algoritmo.

**Resolução:**
* **Inicialização:**
  * $d = \{\text{ST-01}: 0.0,\; \text{DOC-101}: \infty,\; \text{ALM-201}: \infty,\; \text{AMO-301}: \infty,\; \text{CEL-101}: \infty,\; \text{DEP-401}: \infty\}$
  * $\text{Min-Heap} = [(0.0, \text{ST-01})]$, Finalizados $S = \emptyset$.

* **Iteração 1 — Extrai `(0.0, ST-01)`:** $S = \{\text{ST-01}\}$.
  * Relaxa `TAG-01` (`ST-01 -> DOC-101`, peso $10.0$): $0.0 + 10.0 = 10.0 < \infty \implies d[\text{DOC-101}] = 10.0$, $\text{pred}[\text{DOC-101}] = \text{ST-01}$.
  * Relaxa `TAG-02` (`ST-01 -> ALM-201`, peso $12.0$): $0.0 + 12.0 = 12.0 < \infty \implies d[\text{ALM-201}] = 12.0$, $\text{pred}[\text{ALM-201}] = \text{ST-01}$.
  * $\text{Min-Heap} = [(10.0, \text{DOC-101}),\; (12.0, \text{ALM-201})]$.

* **Iteração 2 — Extrai `(10.0, DOC-101)`:** $S = \{\text{ST-01}, \text{DOC-101}\}$.
  * Testa `TAG-03` (`DOC-101 -> ALM-201`, peso $15.0$): custo candidato $= 10.0 + 15.0 = 25.0\text{ m}$. Como $25.0 \not< d[\text{ALM-201}] = 12.0\text{ m}$, **a relaxação é rejeitada** (ir direto por `TAG-02` economiza $13.0\text{ m}$ em relação a passar pela doca).
  * $\text{Min-Heap} = [(12.0, \text{ALM-201})]$.

* **Iteração 3 — Extrai `(12.0, ALM-201)`:** $S = \{\text{ST-01}, \text{DOC-101}, \text{ALM-201}\}$.
  * Relaxa `TAG-04` (`ALM-201 -> AMO-301`, peso $20.0$): $12.0 + 20.0 = 32.0 < \infty \implies d[\text{AMO-301}] = 32.0$, $\text{pred}[\text{AMO-301}] = \text{ALM-201}$.
  * $\text{Min-Heap} = [(32.0, \text{AMO-301})]$.

* **Iteração 4 — Extrai `(32.0, AMO-301)`:** $S = \{\text{ST-01}, \text{DOC-101}, \text{ALM-201}, \text{AMO-301}\}$.
  * Relaxa `TAG-05` (`AMO-301 -> CEL-101`, peso $18.0$): $32.0 + 18.0 = 50.0 < \infty \implies d[\text{CEL-101}] = 50.0$, $\text{pred}[\text{CEL-101}] = \text{AMO-301}$.
  * Relaxa `TAG-06` (`AMO-301 -> DEP-401`, peso $14.0$): $32.0 + 14.0 = 46.0 < \infty \implies d[\text{DEP-401}] = 46.0$, $\text{pred}[\text{DEP-401}] = \text{AMO-301}$.
  * $\text{Min-Heap} = [(46.0, \text{DEP-401}),\; (50.0, \text{CEL-101})]$.

* **Iteração 5 — Extrai `(46.0, DEP-401)`:** $S = \{\text{ST-01}, \text{DOC-101}, \text{ALM-201}, \text{AMO-301}, \text{DEP-401}\}$.
  * O destino `DEP-401` foi extraído do topo do *Min-Heap*! Pela prova da Seção 2.2, sua distância ótima está definitivamente cravada em **$46.0\text{ m}$** (mesmo antes de expandir `CEL-101`, que já está a $50.0\text{ m} > 46.0\text{ m}$, e cuja aresta `TAG-07` daria $50.0 + 25.0 = 75.0\text{ m}$).

Compilando os custos das 4 rotas simples entre `ST-01` e `DEP-401`:
1. `ST-01 -> ALM-201 -> AMO-301 -> DEP-401`: $12 + 20 + 14 = \mathbf{46.0\text{ m}}$ *(Ótimo Global)*
2. `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> DEP-401`: $10 + 15 + 20 + 14 = 59.0\text{ m}$
3. `ST-01 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401`: $12 + 20 + 18 + 25 = 75.0\text{ m}$
4. `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401`: $10 + 15 + 20 + 18 + 25 = 88.0\text{ m}$

---

## 4. Atividades de Investigação

1. Na malha canônica da nossa fábrica, tanto a BFS (Aula 13, menor número de saltos $= 3$) quanto o algoritmo de Dijkstra (Aula 14, menor distância $= 46.0\text{ m}$) selecionam a mesma rota `ST-01 -> ALM-201 -> AMO-301 -> DEP-401`. Altere apenas o peso do corredor `TAG-02` (`ST-01 -> ALM-201`) de $12.0\text{ m}$ para $30.0\text{ m}$ (simulando uma rota sinuosa lenta) e mostre que a BFS e o Dijkstra passam a escolher rotas diferentes. Qual é a nova rota ótima de Dijkstra e seu custo?
2. Suponha que o corredor `TAG-07` (`CEL-101 -> DEP-401`) esteja em um declive acentuado com regeneração de bateria, atribuindo-se a ele um "custo energético líquido" de $-35.0\text{ Wh}$, enquanto os demais pesos da malha representam o consumo positivo em $\text{Wh}$ numericamente igual às distâncias originais. Mostre passo a passo que, se pararmos Dijkstra assim que `DEP-401` é retirado do *Min-Heap* na Iteração 5 ($46.0\text{ Wh}$), o algoritmo perderá a rota regenerativa via `CEL-101` ($50.0 - 35.0 = 15.0\text{ Wh}$).
3. Calcule a rota de menor distância para um ciclo completo de operação em que o AGV é obrigado a visitar o Célula de Montagem Industrial `CEL-101` (para coleta de amostra com o braço `A-301`) antes de entregar no `DEP-401` e retornar à base `ST-01`. Qual é a distância total percorrida pelo motor `M-301`?
4. Se o posto `AMO-301` entrar em bloqueio operacional (`bloqueios = {'AMO-301'}`), qual é o valor de $d[\text{DEP-401}]$ ao término de Dijkstra e como o código reconstrutor de predecessores identifica que não há rota disponível?

---

## 5. Entregável da Aula 14

* **Módulo `RoteadorDijkstra` em Python:** Implementação do algoritmo de caminho mínimo com fila de prioridades (`heapq`), reconstrução exata de trajetória e *tags* via vetor de predecessores, e validação do custo ótimo nominal de $46.0\text{ m}$.