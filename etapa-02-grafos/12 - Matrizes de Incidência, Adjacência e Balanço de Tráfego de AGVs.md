# Aula 12: Matrizes de Incidência, Adjacência e Balanço de Tráfego de AGVs

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/12%20-%20Matrizes%20de%20Incid%C3%AAncia%2C%20Adjac%C3%AAncia%20e%20Balan%C3%A7o%20de%20Tr%C3%A1fego%20de%20AGVs.ipynb)
**Notebook Executável:** [`12 - Matrizes de Incidência, Adjacência e Balanço de Tráfego de AGVs.ipynb`](./12%20-%20Matrizes%20de%20Incid%C3%AAncia%2C%20Adjac%C3%AAncia%20e%20Balan%C3%A7o%20de%20Tr%C3%A1fego%20de%20AGVs.ipynb)

## 1. Fundamentos Matemáticos: As 4 Matrizes Canônicas ($A, W, B/B_\tau, L$)

Seja um dígrafo $G = (V, E)$ representando a malha logística do **SCADA-Core / Visão-AGV**, com $|V| = n = 6$ estações (vértices) e $|E| = m = 8$ corredores dirigidos (arestas). A **Matriz de Incidência** $B \in \{-1, 0, +1\}^{n \times m}$ é definida formalmente por:

$$B[i, j] = \begin{cases} -1, & \text{se o corredor } e_j \text{ sai da estação } v_i \text{ (origem)} \\ +1, & \text{se o corredor } e_j \text{ entra na estação } v_i \text{ (destino)} \\ 0, & \text{se a estação } v_i \text{ não incide no corredor } e_j \end{cases}$$

Adotando a ordenação canônica de vértices $V = [\text{ST-01}, \text{DOC-101}, \text{ALM-201}, \text{AMO-301}, \text{CEL-101}, \text{DEP-401}]$ e de arestas $E = [\text{TAG-01}, \text{TAG-02}, \text{TAG-03}, \text{TAG-04}, \text{TAG-05}, \text{TAG-06}, \text{TAG-07}, \text{TAG-08}]$, a matriz $B \in \{-1, 0, +1\}^{6 \times 8}$ da nossa planta é expressa explicitamente como:

$$B = \begin{array}{c|cccccccc}
 & \text{TAG-01} & \text{TAG-02} & \text{TAG-03} & \text{TAG-04} & \text{TAG-05} & \text{TAG-06} & \text{TAG-07} & \text{TAG-08} \\
\hline
\text{ST-01}   & -1 & -1 &  0 &  0 &  0 &  0 &  0 & +1 \\
\text{DOC-101} & +1 &  0 & -1 &  0 &  0 &  0 &  0 &  0 \\
\text{ALM-201} &  0 & +1 & +1 & -1 &  0 &  0 &  0 &  0 \\
\text{AMO-301} &  0 &  0 &  0 & +1 & -1 & -1 &  0 &  0 \\
\text{CEL-101}   &  0 &  0 &  0 &  0 & +1 &  0 & -1 &  0 \\
\text{DEP-401} &  0 &  0 &  0 &  0 &  0 & +1 & +1 & -1
\end{array}$$

### Propriedades Formais na Logística Autônoma:
1. **Soma por Coluna Nula:** Para todo corredor $j \in \{1, \dots, m\}$, $\sum_{i=1}^n B[i, j] = 0$.
2. **Equação Matricial de Conservação de Tráfego:** $B \cdot \vec{Q} = \vec{S}$, onde $\vec{Q} \in \mathbb{R}^m$ é o vetor de fluxo de veículos nos corredores (em $\text{AGVs/h}$) e $\vec{S} \in \mathbb{R}^n$ é o vetor de acúmulo/despacho líquido em cada estação.

---

## 2. Aprofundamento Teórico

### 2.1. Interpretação Física da Soma Nula e Primeira Lei de Kirchhoff para Tráfego

A propriedade $\sum_{i=1}^n B[i,j] = 0$ decorre diretamente da definição topológica: cada corredor dirigido $e_j = (u, v)$ possui exatamente uma estação de partida $u$ (entrada $-1$ na linha de $u$) e uma estação de chegada $v$ (entrada $+1$ na linha de $v$), com $0$ em todas as demais linhas. Fisicamente, nenhum AGV é "criado" ou "destruído" no meio de um corredor: todo veículo que despacha de $u$ através da aresta $e_j$ obrigatoriamente ingressa em $v$.

Essa formulação é a versão discreta e matricial da **Primeira Lei de Kirchhoff (Lei dos Nós)**, originalmente enunciada para conservação de corrente elétrica em circuitos e de vazão mássica em redes hidráulicas, aplicada aqui à **conservação de fluxo de veículos autônomos**: em qualquer estação intermediária sem retenção de veículos, a taxa de AGVs que entram por hora deve ser exatamente igual à taxa de AGVs que saem por hora.

### 2.2. Matriz de Incidência vs. Matriz de Adjacência

| Aspecto | Matriz de Incidência $B$ | Matriz de Adjacência $A$ (ou $W$) |
| --- | --- | --- |
| Dimensão | $n \times m$ ($6 \times 8$: estações $\times$ corredores) | $n \times n$ ($6 \times 6$: estações $\times$ estações) |
| Entradas | $\{-1, 0, +1\}$ (puramente estrutural e orientada) | $\{0, 1\}$ (binária) ou $\mathbb{R}^+ \cup \{0, \infty\}$ (custos/distâncias) |
| Uso principal | Balanço de tráfego ($B\vec{Q}=\vec{S}$), análise de ciclos, espaço de cortes | Busca de rotas (BFS/DFS) e caminho mínimo (Dijkstra, Floyd-Warshall) |
| Relação algébrica | $L = B B^T$ é a **Matriz Laplaciana** do grafo não-dirigido subjacente | $A$ não expressa diretamente equações lineares de conservação nos corredores |

A relação $L = B B^T = D - A_{\text{sim}}$ (onde $D$ é a matriz diagonal dos graus totais $\deg(v)$ e $A_{\text{sim}}$ é a adjacência simétrica) conecta a topologia à álgebra linear espectral: a multiplicidade do autovalor $\lambda = 0$ da Matriz Laplaciana $L$ informa exatamente o número de componentes conexos da malha.

### 2.3. Posto (Rank) da Matriz de Incidência e Dimensão do Espaço de Ciclos

Para um grafo conexo com $n$ vértices e $m$ arestas, o **posto** (*rank*) da matriz de incidência $B \in \mathbb{R}^{n \times m}$ é sempre:

$$\text{rank}(B) = n - 1$$

Isso ocorre porque a soma de todas as $n$ linhas de $B$ é o vetor nulo ($\vec{1}^T B = \vec{0}^T$), o que implica que qualquer linha pode ser escrita como o negativo da soma das demais $n-1$ linhas. Pelo Teorema do Núcleo e da Imagem (*Rank-Nullity Theorem*), a dimensão do **núcleo à direita** ($\ker(B) = \{\vec{Q} \in \mathbb{R}^m \mid B \cdot \vec{Q} = \vec{0}\}$), conhecida como **número ciclomático** ou **dimensão do espaço de ciclos**, é dada por:

$$\dim(\ker(B)) = m - \text{rank}(B) = m - n + 1$$

Para a malha canônica do AGV ($n = 6$ estações e $m = 8$ corredores):
* **Posto da Matriz de Incidência:** $\text{rank}(B) = 6 - 1 = 5$.
* **Dimensão do Espaço de Ciclos:** $\dim(\ker(B)) = 8 - 6 + 1 = 3$.

Fisicamente, $\dim(\ker(B)) = 3$ significa que existem **3 ciclos fundamentais independentes** de circulação na fábrica. Qualquer regime estacionário de tráfego ($\vec{S} = \vec{0}$) é uma combinação linear de fluxos circulando por esses 3 ciclos fechados:
1. Ciclo Expresso Direto: `ST-01 -> ALM-201 -> AMO-301 -> DEP-401 -> ST-01`
2. Ciclo via Doca de Recebimento: `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> DEP-401 -> ST-01`
3. Ciclo via Célula de Montagem Industrial: `ST-01 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401 -> ST-01`
*(Nota: a quarta rota fechada combinando `DOC-101` e `CEL-101` é combinação linear dessas três bases!)*

### 2.4. Balanço de Tráfego como Sistema Linear: Regime Estacionário vs. Despacho e Retenção

A equação $B \cdot \vec{Q} = \vec{S}$ permite auditar em tempo real o comportamento da frota no supervisório SCADA através de dois cenários operacionais clássicos:

#### Cenário 1: Regime Estacionário em Malha Fechada ($\vec{S} = \vec{0}$)
Considere o vetor de fluxo nominal de AGVs por hora nos 8 corredores:

$$\vec{Q}_{\text{nominal}} = \begin{bmatrix} 4 & 6 & 4 & 10 & 6 & 4 & 6 & 10 \end{bmatrix}^T \text{ [AGVs/h]}$$

Multiplicando $B \cdot \vec{Q}_{\text{nominal}}$ estação por estação:
* `ST-01`: $-Q_1 - Q_2 + Q_8 = -4 - 6 + 10 = 0$
* `DOC-101`: $+Q_1 - Q_3 = +4 - 4 = 0$
* `ALM-201`: $+Q_2 + Q_3 - Q_4 = +6 + 4 - 10 = 0$
* `AMO-301`: $+Q_4 - Q_5 - Q_6 = +10 - 6 - 4 = 0$
* `CEL-101`: $+Q_5 - Q_7 = +6 - 6 = 0$
* `DEP-401`: $+Q_6 + Q_7 - Q_8 = +4 + 6 - 10 = 0$

Resultado: $\vec{S} = \begin{bmatrix} 0 & 0 & 0 & 0 & 0 & 0 \end{bmatrix}^T$. Ou seja, $\vec{Q}_{\text{nominal}} \in \ker(B)$: a frota circula em regime perfeitamente balanceado, sem formação de filas nem esvaziamento de nenhuma estação.

#### Cenário 2: Despacho na Base e Retenção para Amostragem no Célula de Montagem ($\vec{S} \neq \vec{0}$)
Considere agora o vetor de fluxo medido durante uma campanha de coleta industrial intensa no Célula `CEL-101`:

$$\vec{Q}_{\text{despacho}} = \begin{bmatrix} 4 & 6 & 4 & 10 & 6 & 4 & 4 & 8 \end{bmatrix}^T \text{ [AGVs/h]}$$

Calculando $B \cdot \vec{Q}_{\text{despacho}}$:
* `ST-01`: $-4 - 6 + 8 = -2\text{ AGVs/h}$ (Despacho líquido: a base libera $10\text{ AGVs/h}$ mas recebe apenas $8\text{ AGVs/h}$ de retorno).
* `DOC-101`: $+4 - 4 = 0$
* `ALM-201`: $+6 + 4 - 10 = 0$
* `AMO-301`: $+10 - 6 - 4 = 0$
* `CEL-101`: $+Q_5 - Q_7 = +6 - 4 = +2\text{ AGVs/h}$ (Acúmulo/Retenção líquida: entram $6\text{ AGVs/h}$, mas saem apenas $4\text{ AGVs/h}$).
* `DEP-401`: $+Q_6 + Q_7 - Q_8 = +4 + 4 - 8 = 0$

Resultado: $\vec{S} = \begin{bmatrix} -2 & 0 & 0 & 0 & +2 & 0 \end{bmatrix}^T$.
**Interpretação física e conexão com a Etapa 01:** A estação `CEL-101` apresenta acúmulo positivo ($S_{\text{CEL-101}} = +2\text{ AGVs/h}$) porque, ao chegar ao Célula de Montagem Industrial, o AGV precisa acionar o **Braço Robótico de Amostragem `A-301` (Eixo Y, $a_1 = 1$)**. Pela lei de intertravamento de segurança $a_1 \rightarrow \neg m_1$, o **Motor de Tração `M-301` (Eixo Z, $m_1 = 0$)** permanece obrigatoriamente bloqueado durante toda a coleta vertical da amostra, retendo veículos em `CEL-101` e exigindo o despacho compensatório ($S_{\text{ST-01}} = -2\text{ AGVs/h}$) a partir da Estação Base `ST-01`. Note que a soma global de $\vec{S}$ permanece nula ($-2 + 2 = 0$), preservando o número total de AGVs na fábrica.

#### Cenário 3: Regime Aberto com Injeção Externa em `ST-01` e Extração/Expedição em `DEP-401` ($\vec{S} \neq \vec{0}$)
Quando novos AGVs (ou lotes transportados) ingressam na malha a partir da base `ST-01` à taxa líquida de $3\text{ AGVs/h}$ e deixam a malha no depósito de expedição `DEP-401` com $\vec{Q}_{\text{aberto}} = [5, 8, 5, 13, 7, 6, 7, 10]^T$, obtemos $\vec{S} = B \cdot \vec{Q}_{\text{aberto}} = [-3, 0, 0, 0, 0, +3]^T$, comprovando que todos os nós intermediários (`DOC-101`, `ALM-201`, `AMO-301`, `CEL-101`) conservam fluxo zero enquanto `ST-01` atua como fonte líquida ($S_1 = -3$) e `DEP-401` como sumidouro líquido ($S_6 = +3$).

#### Cenário 4: Detecção de Vazamento / Anomalia Operacional via Vetor Resíduo ($\vec{r} = B\vec{Q}_{\text{medido}} - \vec{S}_{\text{esperado}} \neq \vec{0}$)
Se o sistema espera regime estacionário ($\vec{S}_{\text{esperado}} = \vec{0}$), mas ocorre um vazamento físico na tubulação do Célula `CEL-101` ou uma retenção não autorizada de AGVs na saída `TAG-07` ($\vec{Q}_{\text{anomalia}} = [4, 6, 4, 10, 6, 4, 4.5, 10]^T$), o **vetor resíduo de Kirchhoff** resulta em:

$$\vec{r} = B\vec{Q}_{\text{anomalia}} - \vec{S}_{\text{esperado}} = \begin{bmatrix} 0 & 0 & 0 & 0 & +1.5 & -1.5 \end{bmatrix}^T \neq \vec{0}$$

A norma $\|\vec{r}\|_1 = 3.0 > 0$ e os sinais opostos em `CEL-101` ($+1.5$) e `DEP-401` ($-1.5$) isolam matematicamente e em tempo real a anomalia no trecho entre `CEL-101` e `DEP-401`! Além disso, o notebook implementa a **Matriz de Incidência Parametrizada por Pesos/Tempos** $B_\tau \in \mathbb{R}^{6 \times 8}$, onde cada coluna $j$ carrega $-w_j$ na origem e $+w_j$ no destino.

### 2.5. Matriz de Custos Ponderada e Comparação: Dijkstra vs. Floyd-Warshall

A matriz de adjacência ponderada $W \in (\mathbb{R}^+ \cup \{0, \infty\})^{6 \times 6}$ armazena as distâncias físicas em metros de cada corredor:

$$W = \begin{array}{c|cccccc}
 & \text{ST-01} & \text{DOC-101} & \text{ALM-201} & \text{AMO-301} & \text{CEL-101} & \text{DEP-401} \\
\hline
\text{ST-01}   & 0 & 10.0 & 12.0 & \infty & \infty & \infty \\
\text{DOC-101} & \infty & 0 & 15.0 & \infty & \infty & \infty \\
\text{ALM-201} & \infty & \infty & 0 & 20.0 & \infty & \infty \\
\text{AMO-301} & \infty & \infty & \infty & 0 & 18.0 & 14.0 \\
\text{CEL-101}   & \infty & \infty & \infty & \infty & 0 & 25.0 \\
\text{DEP-401} & 30.0 & \infty & \infty & \infty & \infty & 0
\end{array}$$

Essa matriz $W$ é a entrada direta para os algoritmos de caminho mínimo:
* **Algoritmo de Dijkstra (Aula 14):** Resolve o problema de caminho mínimo de **fonte única** (*Single-Source Shortest Path*) em $O((n + m)\log n)$ com Min-Heap. Para obter a distância entre *todos os pares* de estações, pode-se executar Dijkstra $n$ vezes, resultando em $O(n(n + m)\log n)$.
* **Algoritmo de Floyd-Warshall:** Resolve o problema entre **todos os pares** (*All-Pairs Shortest Path*) diretamente sobre a matriz $W$ via programação dinâmica em $O(n^3)$, usando três laços aninhados ($W[i,j] \leftarrow \min(W[i,j], W[i,k] + W[k,j])$). Em grafos esparsos de grande porte ($m \ll n^2$), executar Dijkstra $n$ vezes é assintoticamente mais rápido; porém, em malhas industriais compactas e densas (ou quando se deseja simplicidade matricial de código sem estrutura de fila de prioridade), Floyd-Warshall em $O(n^3)$ (para $n=6$, apenas $6^3 = 216$ operações!) é extremamente competitivo e pré-computa todas as rotas de contingência de uma só vez.

---

## 3. Exemplo Resolvido

**Pergunta:** Verifique manualmente a coluna referente ao corredor `TAG-04` (`ALM-201 -> AMO-301`) na matriz de incidência $B \in \mathbb{R}^{6 \times 8}$ e demonstre por que a soma de todos os elementos do vetor de balanço $\vec{S} = B \cdot \vec{Q}$ é sempre zero para qualquer vetor de tráfego $\vec{Q} \in \mathbb{R}^8$.

**Resolução:**
1. Na coluna 4 (`TAG-04`), o corredor parte de `ALM-201` (linha 3, valor $-1$) e entra em `AMO-301` (linha 4, valor $+1$). Todas as outras 4 entradas (`ST-01`, `DOC-101`, `CEL-101`, `DEP-401`) valem $0$. Somando os elementos da coluna:
   $$\sum_{i=1}^6 B[i, 4] = 0 + 0 + (-1) + (+1) + 0 + 0 = 0 \quad \checkmark$$
2. Para qualquer vetor de tráfego $\vec{Q} = [Q_1, Q_2, \dots, Q_8]^T$, a soma das componentes de $\vec{S} = B \cdot \vec{Q}$ é dada por $\vec{1}^T \vec{S} = \vec{1}^T (B \cdot \vec{Q}) = (\vec{1}^T B) \cdot \vec{Q}$. Como a soma de cada coluna de $B$ é zero ($\vec{1}^T B = \vec{0}^T$), segue imediatamente que:
   $$\sum_{i=1}^6 S_i = \vec{0}^T \cdot \vec{Q} = 0$$
   Isso prova algebricamente que o número total de AGVs na malha é conservado: qualquer acúmulo em uma estação ($S_i > 0$) é exatamente compensado por um despacho equivalente em outra estação ($S_k < 0$).

---

## 4. Atividades de Investigação

1. Calcule manualmente a Matriz Laplaciana $L = B B^T \in \mathbb{R}^{6 \times 6}$ da malha do AGV usando a matriz de incidência $B$ da Seção 1. Verifique que a diagonal principal de $L$ coincide exatamente com o grau total $\deg(v) = \deg^-(v) + \deg^+(v)$ de cada estação calculado na Aula 11.
2. Suponha um terceiro cenário operacional onde $\vec{Q} = [5, 5, 5, 10, 4, 6, 4, 9]^T\text{ [AGVs/h]}$. Calcule o vetor $\vec{S} = B \cdot \vec{Q}$ e identifique em qual estação está ocorrendo retenção de veículos e qual estação está suprindo esse déficit.
3. Se a engenharia de tráfego inaugurar um nono corredor de emergência `TAG-09` ligando diretamente `CEL-101 -> ST-01` (retorno rápido do célula de montagem para a base sem passar por `DEP-401`), qual passa a ser o posto $\text{rank}(B)$ e a nova dimensão do espaço de ciclos $\dim(\ker(B))$? Descreva o novo ciclo fundamental criado.
4. Compare quantitativamente o número de operações de comparar/somar de (a) $n$ execuções de Dijkstra com Min-Heap, $n(n+m)\log_2 n$, versus (b) Floyd-Warshall, $n^3$, para a nossa malha atual ($n=6, m=8$) e para um complexo logístico expandido com $n=500$ estações e $m=800$ corredores. Em qual escala cada algoritmo vence?

---

## 5. Entregável da Aula 12

* **Motor Matricial de Balanço de Tráfego em Python:** Construção automatizada da Matriz de Incidência $B \in \{-1, 0, +1\}^{6 \times 8}$, da Matriz de Custos $W \in \mathbb{R}^{6 \times 6}$ e da Matriz Laplaciana $L = B B^T$, com validação numérica de $B \cdot \vec{Q} = \vec{S}$ nos regimes estacionário ($\vec{Q}_{\text{nominal}}$) e transiente de amostragem ($\vec{Q}_{\text{despacho}}$).
