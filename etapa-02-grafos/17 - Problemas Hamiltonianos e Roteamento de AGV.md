# Aula 17: Problemas Hamiltonianos e Roteamento Logístico de AGVs (TSP)

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/17%20-%20Problemas%20Hamiltonianos%20e%20Roteamento%20de%20AGV.ipynb)
**Notebook Executável:** [`17 - Problemas Hamiltonianos e Roteamento de AGV.ipynb`](./17%20-%20Problemas%20Hamiltonianos%20e%20Roteamento%20de%20AGV.ipynb)

## 1. Fundamentos Matemáticos: Ciclos Hamiltonianos, TSP e Coleta de Amostras

No sistema **SCADA-Core / Visão-AGV**, uma das missões mais críticas do turno produtivo é a **ronda de inspeção de qualidade robótica e abastecimento**: o AGV parte da Estação Base (`ST-01`), precisa visitar **cada uma das demais estações da planta exatamente uma única vez** (`DOC-101`, `ALM-201`, `AMO-301`, `CEL-101`, `DEP-401`) para coletar amostras com seu **Braço Robótico `A-301` (Eixo Y)** ou entregar kits de reagentes, e retornar à base `ST-01` percorrendo a **menor distância total possível** com o **Motor de Tração `M-301` (Eixo Z)**.

Um ciclo fechado que visita todos os vértices $v \in V$ de um grafo exatamente uma única vez é denominado **Ciclo Hamiltoniano**, e a determinação do Ciclo Hamiltoniano de custo mínimo em um grafo completo ponderado é o célebre **Problema do Caixeiro-Viajante (TSP — *Traveling Salesperson Problem*)**.

```mermaid
graph LR
    subgraph "1. Heurística Vizinho Mais Próximo (Com Cruzamento Geométrico — 155.62 m)"
        direction LR
        N1["ST-01 (0,0)"] -->|15.00m| N2["DEP-401 (15,0)"]
        N2 -->|25.00m - CRUZAMENTO| N3["DOC-101 (0,20)"]
        N3 -->|20.62m| N4["ALM-201 (20,25)"]
        N4 -->|25.00m| N5["AMO-301 (45,25)"]
        N5 -->|25.00m| N6["CEL-101 (45,0)"]
        N6 -->|45.00m - SALTO LONGO| N1
    end
```

```mermaid
graph LR
    subgraph "2. Refinamento Local 2-Opt (Sem Cruzamentos / Ótimo Global — 135.62 m)"
        direction LR
        O1["ST-01 (0,0)"] ==>|20.00m| O2["DOC-101 (0,20)"]
        O2 ==>|20.62m| O3["ALM-201 (20,25)"]
        O3 ==>|25.00m| O4["AMO-301 (45,25)"]
        O4 ==>|25.00m| O5["CEL-101 (45,0)"]
        O5 ==>|30.00m| O6["DEP-401 (15,0)"]
        O6 ==>|15.00m| O1
    end
```

---

## 2. Aprofundamento Teórico

### 2.1. Ciclo Hamiltoniano vs. Circuito Euleriano — Contraste Fundamental

Embora pareçam visualmente semelhantes, os problemas das Aulas 16 e 17 possuem natureza matemática e complexidade computacional radicalmente opostas:

| Propriedade | Circuito Euleriano (Aula 16) | Ciclo Hamiltoniano / TSP (Aula 17) |
| --- | --- | --- |
| **Objeto visitado sem repetição** | Cada **aresta (corredor)** exatamente uma vez | Cada **vértice (estação)** exatamente uma vez |
| **Vértices podem se repetir?** | Sim (ex: `DOC-101` e `DEP-401` têm grau 4 e são visitados 2 vezes) | **Não**, exceto a estação inicial/final `ST-01` no fechamento |
| **Critério de existência e complexidade** | Condição local de grau par verificável em **$O(|V|+|E|)$** (Classe **P**) | **Não existe caracterização local simples**; decisão é **NP-completa** e otimização é **NP-difícil** |
| **Aplicação típica do AGV na fábrica** | Inspeção de piso, limpeza e leitura de todas as *tags* dos corredores | Coleta de amostras com o braço `A-301` nas 6 estações da planta |

O termo "Hamiltoniano" homenageia o matemático irlandês Sir William Rowan Hamilton, que em 1857 propôs o *Icosian Game*: o desafio de encontrar um ciclo passando pelos $20$ vértices de um dodecaedro regular sem repetir nenhum vértice.

### 2.2. Complexidade Computacional: Força Bruta $O(n!)$ vs. Held-Karp $O(n^2 2^n)$

O TSP pertence à classe **NP-difícil** (*NP-hard*). Nenhum algoritmo de tempo polinomial $O(n^k)$ é conhecido para resolvê-lo exatamente no caso geral:
1. **Enumeração Exaustiva (Força Bruta):** Fixando a estação inicial `ST-01`, existem $(n - 1)!$ permutações direcionadas (ou $(n-1)!/2$ em grafos simétricos). Para a nossa malha com $n = 6$ estações, são apenas $5! = 120$ rotas (imediato para o computador). Porém, para um armazém automatizado com $n = 21$ pontos de coleta, $20! \approx 2.43 \times 10^{18}$ rotas levariam décadas de processamento.
2. **Programação Dinâmica de Bellman-Held-Karp (1962):** Elimina a recomputação de subcaminhos armazenando, para cada subconjunto $S \subseteq V \setminus \{\text{ST-01}\}$ e cada estação final $v \in S$, o menor custo de visitar todos os nós de $S$ terminando em $v$. Isso reduz a complexidade de $O(n!)$ para **$O(n^2 \cdot 2^n)$** — um avanço teórico monumental (viabiliza solução exata para $n \approx 20\text{--}25$), mas ainda exponencial.

Para operação em tempo real no SCADA com dezenas ou centenas de *waypoints*, combina-se uma **heurística construtiva rápida** com um **algoritmo de busca local**.

### 2.3. Coordenadas Canônicas da Planta e Heurística do Vizinho Mais Próximo ($O(n^2)$)

Consideremos a posição física das 6 estações da planta no referencial cartesiano do galpão (em metros), onde a distância euclidiana entre duas estações $u = (x_u, y_u)$ e $v = (x_v, y_v)$ é $d(u, v) = \sqrt{(x_u - x_v)^2 + (y_u - y_v)^2}$:

| Estação (Vértice) | Coordenada $(x, y)\text{ [m]}$ | Distância a `ST-01` $(0,0)$ | Operação de Campo do AGV (Etapa 01) |
| --- | --- | --- | --- |
| `ST-01` (Base) | $(0, 0)$ | $0.00\text{ m}$ | Partida e recarga de bateria (`BT-201`) |
| `DOC-101` (Doca) | $(0, 20)$ | $20.00\text{ m}$ | Coleta de amostra de insumo bruto com braço `A-301` |
| `DEP-401` (Depósito) | $(15, 0)$ | $15.00\text{ m}$ | Conferência de lote acabado no Galpão B |
| `ALM-201` (Almoxarifado) | $(20, 25)$ | $32.02\text{ m}$ | Retirada de reagente padrão |
| `AMO-301` (Amostragem) | $(45, 25)$ | $51.48\text{ m}$ | Entrega parcial / calibração no laboratório |
| `CEL-101` (Célula de Montagem) | $(45, 0)$ | $45.00\text{ m}$ | Coleta crítica no célula de montagem (`A-301`, com monitor `AT-201`) |

A heurística construtiva do **Vizinho Mais Próximo (*Nearest Neighbor* — NN)** opera em $O(n^2)$ escolhendo gulosamente, a cada passo, a estação ainda não visitada mais próxima da posição atual:
1. Parte de **`ST-01` $(0, 0)$**: entre as 5 estações restantes, a mais próxima é **`DEP-401` $(15, 0)$** a **$15.00\text{ m}$** (mais perto que `DOC-101` a $20.00\text{ m}$).
2. De **`DEP-401` $(15, 0)$**: calcula distâncias para as 4 não visitadas:
   * $d(\text{DEP-401}, \text{DOC-101}) = \sqrt{(0-15)^2 + (20-0)^2} = \sqrt{225 + 400} = \sqrt{625} = \mathbf{25.00\text{ m}}$
   * $d(\text{DEP-401}, \text{ALM-201}) = \sqrt{(20-15)^2 + (25-0)^2} = \sqrt{25 + 625} = \mathbf{25.50\text{ m}}$
   * $d(\text{DEP-401}, \text{CEL-101}) = \mathbf{30.00\text{ m}}$
   * O algoritmo escolhe **`DOC-101` $(0, 20)$** ($25.00\text{ m}$), cruzando diagonalmente o pátio!
3. De **`DOC-101` $(0, 20)$**: a mais próxima não visitada é **`ALM-201` $(20, 25)$** a $\sqrt{20^2 + 5^2} = \sqrt{425} \approx \mathbf{20.62\text{ m}}$.
4. De **`ALM-201` $(20, 25)$**: a mais próxima é **`AMO-301` $(45, 25)$** a $\mathbf{25.00\text{ m}}$.
5. De **`AMO-301` $(45, 25)$**: resta apenas **`CEL-101` $(45, 0)$** a $\mathbf{25.00\text{ m}}$.
6. Retorno obrigatório à base: de **`CEL-101` $(45, 0)$** até **`ST-01` $(0, 0)$** custa **$\mathbf{45.00\text{ m}}$** (passando reto por cima de `DEP-401`, que já havia sido visitada prematuramente no passo 1!).

$$\text{Rota NN: } \text{ST-01} \to \text{DEP-401} \to \text{DOC-101} \to \text{ALM-201} \to \text{AMO-301} \to \text{CEL-101} \to \text{ST-01}$$

$$C_{\text{NN}} = 15.00 + 25.00 + 20.62 + 25.00 + 25.00 + 45.00 = \mathbf{155.62\text{ m}}$$

### 2.4. Refinamento por Busca Local 2-Opt ($O(n^3)$) e Remoção de Cruzamentos

A miopia gulosa do Vizinho Mais Próximo (ir a `DEP-401` logo no início apenas porque $15\text{ m} < 20\text{ m}$) gerou um **cruzamento geométrico** e um salto final longo de $45.00\text{ m}$. O algoritmo de busca local **2-Opt** (Croes, 1958) corrige sistematicamente esse defeito:
* Dada uma rota $R$, o 2-Opt testa todos os pares de arestas não-adjacentes $(u_i, u_{i+1})$ e $(u_j, u_{j+1})$, remove-as e reconecta os dois caminhos invertendo o subsegmento intermediário `R[i+1 : j+1] = reversed(R[i+1 : j+1])`.
* Pela **desigualdade triangular euclidiana**, sempre que duas arestas de um ciclo se cruzam no plano, trocá-las pelas duas arestas descruzadas reduz estritamente o comprimento total do ciclo.
* Cada varredura completa testa $O(n^2)$ pares, levando a uma complexidade prática de $O(n^3)$ até convergir para um ótimo local 2-Opt.

Aplicando o 2-Opt sobre a Rota NN (`[ST-01, DEP-401, DOC-101, ALM-201, AMO-301, CEL-101, ST-01]`), o algoritmo inverte o subsegmento interno `[DEP-401, DOC-101, ALM-201, AMO-301, CEL-101]` (ou realiza duas trocas 2-Opt equivalentes), posicionando `DEP-401` no retorno natural entre `CEL-101` e `ST-01`:

$$\text{Rota 2-Opt: } \text{ST-01} \to \text{DOC-101} \to \text{ALM-201} \to \text{AMO-301} \to \text{CEL-101} \to \text{DEP-401} \to \text{ST-01}$$

$$C_{\text{2-Opt}} = 20.00 + 20.62 + 25.00 + 25.00 + 30.00 + 15.00 = \mathbf{135.62\text{ m}}$$

* **Economia Absoluta Exata Obtida:** $\Delta C = 155.62 - 135.62 = \mathbf{20.00\text{ m}}$.
* **Economia Percentual Relativa:** $\frac{20.00}{155.6155} \times 100\% = \mathbf{12.85\%}$ de redução na distância percorrida a cada ciclo de amostragem!

### 2.5. Auditoria da Desigualdade Triangular, Held-Karp $\mathcal{O}(n^2 2^n)$, Cota MST e Cota 1-Tree (`Gap 0.00%`)

Como certificar matematicamente que a solução 2-Opt é o ótimo global? No notebook desta aula, executamos quatro verificações formais:
1. **Auditoria Exaustiva da Desigualdade Triangular ($d(u, w) \le d(u, v) + d(v, w)$):** testamos todas as $6^3 = 216$ triplas ordenadas $(u, v, w)$ da matriz de distâncias euclidianas das 6 estações, comprovando $0$ violações (instância estritamente métrica).
2. **Certificação Dupla do Ótimo Global (`135.62 m`):** implementamos tanto a **Força Bruta Exata ($\mathcal{O}(n!)$, avaliando as $5! = 120$ permutações)** quanto a **Programação Dinâmica de Bellman-Held-Karp ($\mathcal{O}(n^2 2^n)$ com máscara de bits)**, confirmando que ambos convergem exatamente para $C^* = 135.62\text{ m}$.
3. **Cota Inferior por MST (`105.62 m`) e Cota Inferior 1-Tree (`135.62 m`):** se removermos qualquer vértice $v$ de um Ciclo Hamiltoniano ótimo, o caminho restante é uma árvore geradora sobre $V \setminus \{v\}$ conectada a $v$ por duas arestas incidentes. Calculando a Árvore Geradora Mínima global ($\text{MST}(G) = 105.62\text{ m}$) e maximizando a **cota 1-Tree** $\text{MST}(V \setminus \{v\}) + e_1(v) + e_2(v)$ sobre $v \in V$, obtemos exatamente a cota justa (**tight bound**) de **$135.62\text{ m}$**, certificando um **Gap de Otimalidade de `0.00%`** entre o 2-Opt e o ótimo global!
4. **Integração com o Intertravamento Cinemático da Etapa 01 ($a_1 \rightarrow \neg m_1$):** em cada um dos 5 vértices visitados durante o ciclo TSP (`DOC-101`, `ALM-201`, `AMO-301`, `CEL-101`, `DEP-401`), o AGV desenergiza o motor de tração no Eixo Z (`M-301 = 0`, $m_1 = 0$) antes de acionar a descida vertical do **Braço de Amostragem `A-301` no Eixo Y** ($a_1 = 1$). Ao longo de $40$ ciclos diários, a otimização 2-Opt poupa **$800.0\text{ m/dia}$** de deslocamento na bateria `BT-201`.

---

## 3. Exemplo Resolvido

**Pergunta:** Demonstre algebricamente como o refinamento 2-Opt transforma a rota do Vizinho Mais Próximo (`155.62 m`) na rota ótima (`135.62 m`), detalhando quais arestas são removidas e quais são inseridas.

**Resolução:**
1. Na rota gerada pelo Vizinho Mais Próximo:
   $$R_{\text{NN}} = [\text{ST-01},\; \text{DEP-401},\; \text{DOC-101},\; \text{ALM-201},\; \text{AMO-301},\; \text{CEL-101},\; \text{ST-01}]$$
   Observamos que o subcaminho interno `DOC-101 -> ALM-201 -> AMO-301 -> CEL-101` já percorre perfeitamente o contorno superior e direito do galpão ($20.62 + 25.00 + 25.00 = 70.62\text{ m}$). O problema reside nas conexões de extremidade que posicionaram `DEP-401` antes de `DOC-101`, utilizando as arestas:
   * `ST-01 -> DEP-401` ($15.00\text{ m}$)
   * `DEP-401 -> DOC-101` ($25.00\text{ m}$) — *diagonal cruzada*
   * `CEL-101 -> ST-01` ($45.00\text{ m}$) — *salto longo passando sobre `DEP-401`*
   Soma desses três trechos na rota NN: $15.00 + 25.00 + 45.00 = \mathbf{85.00\text{ m}}$.
2. Ao aplicar as trocas 2-Opt (primeiro invertendo `[DEP-401, ..., CEL-101]` para eliminar o salto de $45.00\text{ m}$ e em seguida desfazendo o cruzamento entre `[DOC-101, ..., CEL-101]`), esses três trechos são substituídos por:
   * `ST-01 -> DOC-101` ($20.00\text{ m}$) — *subida vertical limpa*
   * `CEL-101 -> DEP-401` ($30.00\text{ m}$) — *retorno horizontal alinhado*
   * `DEP-401 -> ST-01` ($15.00\text{ m}$) — *fechamento curto até a base*
   Soma desses três novos trechos: $20.00 + 30.00 + 15.00 = \mathbf{65.00\text{ m}}$.
3. Mantendo os mesmos $70.62\text{ m}$ do contorno superior, a redução líquida é exatamente:
   $$\Delta L = 85.00 - 65.00 = \mathbf{20.00\text{ m}} \implies C_{\text{2-Opt}} = 70.62 + 65.00 = \mathbf{135.62\text{ m}}$$

---

## 4. Atividades de Investigação

1. Implemente em Python a avaliação por **força bruta** de todas as $5! = 120$ permutações possíveis das estações `[DOC-101, ALM-201, AMO-301, CEL-101, DEP-401]` (partindo e retornando a `ST-01`). Confirme que nenhuma das 120 permutações possui distância inferior a $135.62\text{ m}$ e explique por que existem exatamente duas permutações empatadas com $135.62\text{ m}$.
2. Execute manualmente a heurística do Vizinho Mais Próximo iniciando a busca a partir de **`DOC-101` $(0, 20)$** em vez de `ST-01` $(0, 0)$. Qual rota o Vizinho Mais Próximo constrói a partir de `DOC-101` e qual é o seu custo total? Por que a escolha do vértice inicial altera o desempenho da heurística gulosa?
3. Considerando que o AGV trafega a uma velocidade média de cruzeiro $v = 1.2\text{ m/s}$ (quando `M-301 = 1`) e permanece estacionado por $t_{\text{coleta}} = 18.0\text{ s}$ em cada uma das 5 estações visitadas para operação do braço `A-301` ($a_1 = 1, m_1 = 0$), calcule o tempo total de ciclo da missão antes e depois da otimização 2-Opt. Ao longo de $40$ ciclos diários, quantos metros de deslocamento são poupados?
4. Construa a Árvore Geradora Mínima (MST) das 6 estações usando o Algoritmo de Kruskal (ordenando os pares de estações por distância crescente) e verifique que os graus dos vértices na MST são todos $1$ ou $2$ (formando um caminho Hamiltoniano aberto de $105.62\text{ m}$).

---

## 5. Entregável da Aula 17

* **Otimizador de Rotas Hamiltonianas (`OtimizadorTSP_AGV`) em Python:** Cálculo da matriz de distâncias euclidianas das 6 estações, construção gulosa via *Nearest Neighbor* ($155.62\text{ m}$), refinamento local **2-Opt** ($135.62\text{ m}$, economia de $20.00\text{ m}$ / $12.85\%$) e validação contra o ótimo global de força bruta.
