# Aula 19: Árvores Geradoras Mínimas — Algoritmos de Kruskal e Prim no Ecossistema Visão-AGV / SCADA-Core

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Industrial** | Planta Industrial Integrada (Setores 100, 200 e 300) & Malha Logística Visão-AGV |
| **Aplicação** | Interconexão de Leitos de Cabos (*Pipe Racks*), Trilha de Balizas RFID e Cabeamento SCADA |
| **Método Formulado** | Árvore Geradora Mínima (MST — *Minimum Spanning Tree*) via Kruskal e Prim |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização e Objetivo de Engenharia

No dimensionamento eletromecânico e de automação de uma planta industrial assistida por veículos autônomos guiados por visão (**Visão-AGV**) e supervisionada pelo **SCADA-Core**, a otimização dos leitos de cabos (*cable trays* / *pipe racks*), barramentos de campo (Modbus-RTU / Profinet) e linhas de alimentação das balizas RFID/ ópticas representa um fator crítico para a minimização de **CAPEX** (*Capital Expenditure*) e **OPEX** (*Operational Expenditure*).

O objetivo deste estudo é modelar o *layout* das unidades de processo (Setores 100, 200 e 300) e das estações logísticas do AGV como um grafo não direcionado, conexo e valorado $G = (V, E, w)$ e determinar a topologia de conexão de menor extensão linear contínua utilizando os algoritmos gulosos de **Kruskal** e **Prim**.

---

## 2. Formulação Matemática e Propriedades Estruturais da MST

Dado um grafo não direcionado e ponderado $G = (V, E, w)$, onde $V$ é o conjunto de vértices ($|V| = n$), $E$ é o conjunto de arestas viáveis ($|E| = m$) e $w: E \to \mathbb{R}^+$ é a função peso que quantifica a distância física em metros entre os ativos:

Uma **Árvore Geradora** (*Spanning Tree*) $T = (V, E_T)$ é um subgrafo de $G$ que satisfaz simultaneamente três invariantes topológicas:
1. **Abrangência (*Spanning*):** Contém todos os vértices do grafo original ($V(T) = V(G)$).
2. **Conectividade:** Existe um único caminho simples entre qualquer par de vértices $u, v \in V$.
3. **Aciclicidade e Cardinalidade Mínima:** Não possui ciclos fechados e contém exatamente $|E_T| = |V| - 1$ arestas.

A **Árvore Geradora Mínima (MST)** é a árvore geradora $T^*$ que minimiza o funcional de custo global:

$$W(T^*) = \min_{T \in \mathcal{T}(G)} \sum_{e \in E_T} w(e)$$

### 2.1 Teoremas de Otimalidade Gulosa

* **Propriedade do Corte (*Cut Property*):** Dado qualquer corte $(S, V \setminus S)$ do grafo $G$ que respeite um subconjunto de arestas $A \subseteq E_{T^*}$, se $e = (u, v)$ com $u \in S$ e $v \in V \setminus S$ é a aresta de menor peso cruzando o corte, então $A \cup \{e\}$ também está contido em uma MST. (Fundamento do **Algoritmo de Prim** e de **Kruskal**).
* **Propriedade do Ciclo (*Cycle Property*):** Para qualquer ciclo simples $C$ em $G$, a aresta de maior peso $e_{\max} \in C$ não pertence à MST (assumindo pesos distintos), pois sua remoção preserva a conectividade com menor custo.

---

## 3. Cenário 1: Malha de 6 Equipamentos dos Setores 100, 200 e 300 (Referencial de Processo)

As unidades de processo da planta que são inspecionadas e abastecidas pelo **Visão-AGV** compreendem $|V| = 6$ vértices principais e $|E| = 9$ interconexões viáveis de cabeamento SCADA e *pipe racks*:

* $v_1$: `SUB-301` — Subestação de Recarga Rápida AGV 1 (Setor 300)
* $v_2$: `SUB-302` — Subestação de Recarga Rápida AGV 2 (Setor 300)
* $v_3$: `CEL-101` — Célula de Montagem Robotizada Principal (Setor 100, monitorado por `LID-102`, `TT-301`, `VIB-201`, `BT-201`, `ESD-200`)
* $v_4$: `BUF-303` — Buffer Pulmão de Paletes WIP (Setor 300)
* $v_5$: `USIN-201` — Centro de Usinagem CNC (Setor 200)
* $v_6$: `PAL-201` — Estação de Paletização Automatizada (Setor 200)

### 3.1 Algoritmo de Kruskal (Abordagem Baseada em Arestas)

O algoritmo de Kruskal ordena todas as arestas em ordem não decrescente de peso e insere cada aresta na solução desde que seus extremos pertençam a componentes conexas distintas, verificadas em tempo quase constante $\mathcal{O}(\alpha(|V|))$ pela estrutura **Union-Find** (*Disjoint Set Union* com **Compressão de Caminho** e **União por Rank**).

Para $|V| = 6$ vértices, a MST contém exatamente $|V| - 1 = 5$ arestas:

| Ordem | Aresta $e$ | Trecho Conectado | Distância $w(e)$ | Ciclo Detectado? (*Union-Find*) | Decisão de Projeto |
| :---: | :---: | :--- | :---: | :--- | :---: |
| 1 | $(v_3, v_4)$ | `CEL-101` $\leftrightarrow$ `BUF-303` | $10\text{ m}$ | Não ($\text{find}(v_3) \neq \text{find}(v_4)$) | **INCLUÍDA** |
| 2 | $(v_5, v_6)$ | `USIN-201` $\leftrightarrow$ `PAL-201` | $12\text{ m}$ | Não ($\text{find}(v_5) \neq \text{find}(v_6)$) | **INCLUÍDA** |
| 3 | $(v_1, v_2)$ | `SUB-301` $\leftrightarrow$ `SUB-302` | $15\text{ m}$ | Não ($\text{find}(v_1) \neq \text{find}(v_2)$) | **INCLUÍDA** |
| 4 | $(v_4, v_5)$ | `BUF-303` $\leftrightarrow$ `USIN-201` | $15\text{ m}$ | Não ($\text{find}(v_4) \neq \text{find}(v_5)$) | **INCLUÍDA** |
| 5 | $(v_2, v_3)$ | `SUB-302` $\leftrightarrow$ `CEL-101` | $20\text{ m}$ | Não ($\text{find}(v_2) \neq \text{find}(v_3)$) | **INCLUÍDA** |
| 6 | $(v_1, v_3)$ | `SUB-301` $\leftrightarrow$ `CEL-101` | $25\text{ m}$ | Sim ($v_1 - v_2 - v_3$) | **REJEITADA** |
| 7 | $(v_4, v_6)$ | `BUF-303` $\leftrightarrow$ `PAL-201` | $28\text{ m}$ | Sim ($v_4 - v_5 - v_6$) | **REJEITADA** |
| 8 | $(v_3, v_5)$ | `CEL-101` $\leftrightarrow$ `USIN-201` | $30\text{ m}$ | Sim ($v_3 - v_4 - v_5$) | **REJEITADA** |
| 9 | $(v_2, v_4)$ | `SUB-302` $\leftrightarrow$ `BUF-303` | $35\text{ m}$ | Sim ($v_2 - v_3 - v_4$) | **REJEITADA** |

$$\text{Comprimento Total via Kruskal: } W_{\text{Kruskal}} = 10 + 12 + 15 + 15 + 20 = 72\text{ metros} \quad (\text{vs. } 190\text{ m da malha bruta, economia de } 62,11\%)$$

### 3.2 Algoritmo de Prim (Abordagem Baseada em Vértices)

O algoritmo de Prim expande uma única arborescência contínua a partir do nó raiz $v_1$ (`SUB-301`), extraindo de uma fila de prioridades (*Min-Heap*) a aresta de menor peso que atravessa a fronteira de corte $(S, V \setminus S)$:

| Iteração | Vértices na Árvore ($S$) | Arestas de Corte Elegíveis na *Min-Heap* | Aresta Selecionada | Nó Adicionado | Custo |
| :---: | :--- | :--- | :---: | :--- | :---: |
| **1** | $\{v_1\}$ | $(v_1, v_2): 15$, $(v_1, v_3): 25$ | $(v_1, v_2)$ | $v_2$ (`SUB-302`) | $15\text{ m}$ |
| **2** | $\{v_1, v_2\}$ | $(v_2, v_3): 20$, $(v_1, v_3): 25$, $(v_2, v_4): 35$ | $(v_2, v_3)$ | $v_3$ (`CEL-101`) | $20\text{ m}$ |
| **3** | $\{v_1, v_2, v_3\}$ | $(v_3, v_4): 10$, $(v_1, v_3): 25$, $(v_3, v_5): 30$, $(v_2, v_4): 35$ | $(v_3, v_4)$ | $v_4$ (`BUF-303`) | $10\text{ m}$ |
| **4** | $\{v_1, v_2, v_3, v_4\}$ | $(v_4, v_5): 15$, $(v_4, v_6): 28$, $(v_3, v_5): 30$ | $(v_4, v_5)$ | $v_5$ (`USIN-201`) | $15\text{ m}$ |
| **5** | $\{v_1, v_2, v_3, v_4, v_5\}$ | $(v_5, v_6): 12$, $(v_4, v_6): 28$ | $(v_5, v_6)$ | $v_6$ (`PAL-201`) | $12\text{ m}$ |

$$\text{Comprimento Total via Prim: } W_{\text{Prim}} = 15 + 20 + 10 + 15 + 12 = 72\text{ metros}$$

---

## 4. Cenário 2: Malha Completa de 8 Estações Logísticas do Visão-AGV

Expandindo a modelagem para as $|V| = 8$ estações operacionais atendidas pela frota **Visão-AGV** no chão de fábrica (`ST-01` Estação de Recarga CCM, `DOC-101` Doca de Recebimento, `ALM-201` Almoxarifado, `CEL-301` Célula Célula CEL-101, `CEL-302` Célula Usinagem CNC USIN-201, `LAB-401` Controle de Qualidade, `MAN-501` Oficina de Manutenção, `EXP-601` Expedição Final), com $|E| = 14$ corredores candidatos somando $289\text{ m}$:

| Ordem Kruskal | Aresta Selecionada | Corredor Físico | Custo ($w$) | Status |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `ST-01` $\leftrightarrow$ `DOC-101` | Ramal Energizado Base $\to$ Doca | $14\text{ m}$ | **INCLUÍDA (1/7)** |
| 2 | `CEL-301` $\leftrightarrow$ `CEL-302` | Ponte Setor 100 (`CEL-101`) $\to$ Setor 200 (`USIN-201`) | $16\text{ m}$ | **INCLUÍDA (2/7)** |
| 3 | `DOC-101` $\leftrightarrow$ `ALM-201` | Corredor deInsumos Recebimento $\to$ Almoxarifado | $18\text{ m}$ | **INCLUÍDA (3/7)** |
| 4 | `CEL-302` $\leftrightarrow$ `LAB-401` | Ramal Amostragem Usinagem CNC $\to$ Laboratório | $19\text{ m}$ | **INCLUÍDA (4/7)** |
| 5 | `LAB-401` $\leftrightarrow$ `MAN-501` |Acesso Técnico Laboratório $\to$ Manutenção | $21\text{ m}$ | **INCLUÍDA (5/7)** |
| 6 | `ALM-201` $\leftrightarrow$ `CEL-301` | Alimentação Almoxarifado $\to$ Célula `CEL-101` | $24\text{ m}$ | **INCLUÍDA (6/7)** |
| 7 | `MAN-501` $\leftrightarrow$ `EXP-601` | Tronco Final Manutenção $\to$ Expedição | $27\text{ m}$ | **INCLUÍDA (7/7)** |

* **Custo da Malha Bruta (14 corredores):** $289\text{ m}$
* **Custo Ótimo da MST (Kruskal e Prim, 7 arestas):** $W(T^*) = 14 + 16 + 18 + 19 + 21 + 24 + 27 = 139\text{ m}$
* **Redução Linear de Cabeamento e Balizas:** $150\text{ m}$ poupados (**economia de $51,90\%$**).

---

## 5. Representação Esquemática da Rede e Otimização MST

![Figura 1](img/Algo_Kruscal_Prim.jpeg)
*Figura 1: Diagrama conceitual comparativo entre os algoritmos de Kruskal (orientado a arestas) e Prim (orientado a vértices) aplicados à otimização da malha da planta e infraestrutura SCADA/AGV.*

---

## 6. Análise Comparativa e Decisão Industrial

> [!TIP]
> **Recomendações de Aplicação Industrial (FEED vs. Montagem em Campo)**
>
> Ambos os métodos garantem equivalência matemática no comprimento total da malha ($72\text{ m}$ no subsistema de processo e $139\text{ m}$ na malha logística completa). A escolha da metodologia depende da fase do projeto de engenharia:
>
> * **Algoritmo de Kruskal $\mathcal{O}(|E| \log |E|)$:** É ideal para a fase de projeto conceitual e básico (*FEED — Front-End Engineering Design*), onde a matriz global de distâncias extraída da planta baixa/LiDAR entre todos os setores pode ser analisada *offline* para definir o orçamento global de tubulação e eletrodutos, além de operar naturalmente sobre grafos esparsos ou múltiplos clusters inicialmente desconexos.
> * **Algoritmo de Prim $\mathcal{O}(|E| + |V| \log |V|)$:** É ideal para a etapa de execução e montagem eletromecânica em campo. Permite que a equipe de instalação lance o barramento SCADA RS-485/Profinet e energize as balizas do **Visão-AGV** de forma contínua a partir do painel central na Sala de Controle / CCM (`ST-01` / Setor 300), expandindo a rede conectada e testável sem deixar trechos isolados ("ilhas mortas") durante a obra.

---

## 7. Escopo e Limitações do Modelo

1. **Vulnerabilidade a Falha de Elo Único (*Single Point of Failure*):** Por definição, uma árvore $T$ é minimamente conexa ($|E_T| = |V| - 1$). O rompimento físico de qualquer cabo na MST particiona a rede em duas componentes desconexas. Para links críticos de comunicação Ethernet Industrial que exigem redundância em anel, aplica-se o protocolo **RSTP (IEEE 802.1w)** detalhado na **Aula 23**, que mantém links físicos redundantes em *standby* (*Alternate Port*) sem causar *broadcast storms*.
2. **Restrição de Grau e Queda de Tensão:** A MST clássica não limita o grau máximo de um vértice (número de cabos saindo de uma mesma caixa de derivação) nem a distância máxima da raiz para queda de tensão CC ($24\text{ Vdc}$). Quando há limite de portas por *switch* ou *fan-out*, o problema torna-se *Degree-Constrained MST*.

---

## 8. Referências Técnicas

1. CORMEN, T. H.; LEISERSON, C. E.; RIVEST, R. L.; STEIN, C. **Algoritmos: Teoria e Prática**. 3. ed. Rio de Janeiro: Elsevier, 2012.
2. PETERS, M. S.; TIMMERHAUS, K. D. **Plant Design and Economics for Chemical Engineers**. 5th ed. New York: McGraw-Hill, 2003.
3. ISA — INTERNATIONAL SOCIETY OF AUTOMATION. **ANSI/ISA-5.1: Instrumentation Symbols and Identification**. Research Triangle Park, 2009.
