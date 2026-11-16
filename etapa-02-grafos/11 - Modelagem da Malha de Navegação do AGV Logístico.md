# Aula 11: Teoria dos Grafos — Modelagem da Malha de Navegação do AGV Logístico e Planta Acoplada ISA-5.1

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/11%20-%20Modelagem%20da%20Malha%20de%20Navega%C3%A7%C3%A3o%20do%20AGV%20Log%C3%ADstico.ipynb)
**Notebook Executável:** [`11 - Modelagem da Malha de Navegação do AGV Logístico.ipynb`](./11%20-%20Modelagem%20da%20Malha%20de%20Navega%C3%A7%C3%A3o%20do%20AGV%20Log%C3%ADstico.ipynb)

## 1. Fundamentos Matemáticos: Definição Formal de Dígrafos Ponderados

No projeto **SCADA-Core / Visão-AGV** (Setor 300 — Modo *Follow-Me*), a malha de movimentação autônoma do veículo guiado por visão computacional no chão de fábrica é formalmente definida como um **Grafo Dirigido e Ponderado (Dígrafo)** pela tripla:

$$G = (V, E, W)$$

Onde:
1. **$V = \{v_1, v_2, \dots, v_n\}$** é o conjunto finito de **vértices (nós)**: na malha primária de navegação do AGV ($|V| = 6$), compreende `ST-01` ($v_1$: Recarga/Base), `DOC-101` ($v_2$: Doca/Cruzamento Primário), `ALM-201` ($v_3$: Almoxarifado/Cruzamento Secundário), `AMO-301` ($v_4$: Posto de Amostragem/Inspeção), `CEL-101` ($v_5$: Célula de Montagem/Processo) e `DEP-401` ($v_6$: Descarga/Expedição); na **malha industrial acoplada expandida ($|V| = 12$)**, incorpora também os equipamentos e instrumentos de tubulação ISA-5.1 (`TK-101`, `B-101`, `XV-101`, `FT-102`, `PT-201`, `TK-201`).
2. **$E \subseteq V \times V$** é o conjunto de **arestas dirigidas (arcos)**: corredores industriais de tráfego com sentido operacional permitido e monitorados por visão computacional (`CAM-101` / `CAM-102`) e *tags* de referência ($|E| = 8$ na malha primária do AGV e $|E| = 16$ na malha industrial acoplada).
3. **$W: E \rightarrow \mathbb{R}^+$** é a **função de ponderação**, que associa a cada corredor um custo operacional estritamente positivo (comprimento físico $L\text{ [m]}$ percorrido pelo motor de tração `M-301` no Eixo Z ou extensão equivalente de linha hidráulica).

```mermaid
graph LR
    ST01["ST-01: Estação Base / Recarga"] -->|10.0m - TAG-01| DOC101["DOC-101: Doca Recebimento"]
    ST01 -->|12.0m - TAG-02| ALM201["ALM-201: Almoxarifado"]
    DOC101 -->|15.0m - TAG-03| ALM201
    ALM201 -->|20.0m - TAG-04| AMO301["AMO-301: Posto Amostragem"]
    AMO301 -->|18.0m - TAG-05| R101["CEL-101: Célula de Montagem"]
    AMO301 -->|14.0m - TAG-06| DEP401["DEP-401: Depósito Final"]
    R101 -->|25.0m - TAG-07| DEP401
    DEP401 -->|30.0m - TAG-08| ST01
```

A leitura do diagrama acima é direta: cada seta representa um corredor físico de navegação com sentido de tráfego fixo (definido pelas regras de segurança viária da planta para evitar colisões frontais), e o rótulo indica o comprimento em metros ($L$) e a *tag* de identificação (`TAG-01` a `TAG-08`) lida pelo sistema embarcado do AGV.

---

## 2. Por que um Grafo e não uma Lista de Estações?

Uma planta industrial automatizada pode, em princípio, ser descrita apenas por uma lista de estações de trabalho e uma planilha de corredores — e é exatamente assim que cadastros estáticos de layout costumam armazenar a informação. A diferença ao adotar a **estrutura de grafo** no supervisório SCADA é que ela expõe propriedades topológicas que uma tabela simples esconde:

1. **Conectividade e Alcançabilidade:** É possível provar formalmente se existe (ou não) uma rota segura da Estação Base (`ST-01`) até o Depósito Final (`DEP-401`) ou de retorno para recarga quando o sensor de bateria `BT-201` acusa estado crítico, sem inspecionar manualmente a planta.
2. **Redundância de Tráfego:** O grau de entrada do Almoxarifado ($\deg^-(\text{ALM-201}) = 2$, alimentado diretamente por `ST-01` via `TAG-02` ou indiretamente por `DOC-101` via `TAG-03`) e do Depósito Final ($\deg^-(\text{DEP-401}) = 2$, via `AMO-301` ou via `CEL-101`) evidencia a existência de rotas alternativas de desvio caso a câmera de profundidade `CAM-102` detecte um obstáculo em um corredor.
3. **Composição de Algoritmos Clássicos:** Uma vez que a malha viária do AGV é representada como um grafo, toda a teoria matemática consolidada ao longo de séculos (Euler, 1736; Dijkstra, 1959; Hierholzer, 1873) torna-se diretamente aplicável pelo controlador de rotas — é exatamente isso que exploraremos nas Aulas 12 a 18.

### 2.1. Definições Fundamentais de Teoria dos Grafos

Para tornar o vocabulário de engenharia preciso, formalizamos os conceitos que serão utilizados ao longo de toda a Etapa 02:

* **Ordem** do grafo: $|V| = n$, o número de vértices (nesta malha canônica, $n = 6$ estações).
* **Tamanho** do grafo: $|E| = m$, o número de arestas dirigidas (nesta malha canônica, $m = 8$ corredores).
* **Passeio (*walk*):** sequência alternada $v_0, e_1, v_1, e_2, \dots, e_k, v_k$ onde cada $e_i = (v_{i-1}, v_i) \in E$. Representa fisicamente qualquer percurso contínuo executado pelo AGV ao longo dos turnos de operação, podendo repetir estações e corredores.
* **Caminho (*path*):** um passeio sem vértices repetidos. É o objeto central de interesse quando desejamos comandar o deslocamento direto do AGV entre uma origem e um destino (ex: de `ST-01` a `DEP-401`) sem laços ou retrocessos desnecessários.
* **Trilha (*trail*):** um passeio sem arestas repetidas (embora vértices possam se repetir). Será fundamental na Aula 16, quando o AGV de inspeção precisa varrer todos os corredores da fábrica sem repetir nenhum trecho já vistoriado.
* **Ciclo (*cycle*):** um caminho fechado ($v_0 = v_k$) com $k \geq 1$ arestas e sem repetição de vértices intermediários. Na nossa malha, a presença da aresta de retorno `TAG-08` (`DEP-401 -> ST-01`) fecha múltiplos ciclos dirigidos globais, garantindo que o AGV sempre possa retornar à base `ST-01` após concluir uma entrega.
* **Grau de saída** $\deg^+(v)$: número de arestas que partem da estação $v$ (quantidade de bifurcações/corredores de saída disponíveis para o servo de esterçamento no Eixo X ao deixar $v$).
* **Grau de entrada** $\deg^-(v)$: número de arestas que chegam à estação $v$ (quantidade de corredores que convergem para $v$).

### 2.2. Lema do Aperto de Mãos Dirigido e Tabela de Graus da Malha

Para qualquer dígrafo $G = (V, E)$, vale a identidade fundamental de conservação topológica:

$$\sum_{v \in V} \deg^+(v) = \sum_{v \in V} \deg^-(v) = |E|$$

**Justificativa:** cada corredor dirigido $e = (u, v)$ possui exatamente uma estação de origem $u$ e uma estação de destino $v$, contribuindo $+1$ para $\deg^+(u)$ e $+1$ para $\deg^-(v)$ — nunca mais, nunca menos. Essa identidade é a base da auditoria automática de integridade de qualquer malha de navegação carregada no SCADA: se a soma dos graus de saída diferir da soma dos graus de entrada ou do total de *tags* cadastradas, há um erro de configuração no mapa topológico.

**Verificação na malha canônica do AGV:** avaliando as 6 estações e os 8 corredores (`TAG-01` a `TAG-08`), obtemos a distribuição exata de graus:

| Vértice (Estação) | Corredores de Entrada | $\deg^-(v)$ | Corredores de Saída | $\deg^+(v)$ | Grau Total $\deg(v)$ | Papel Topológico na Planta |
| --- | --- | --- | --- | --- | --- | --- |
| `ST-01` (Base) | `TAG-08` | $1$ | `TAG-01`, `TAG-02` | $2$ | $3$ | Bifurcação inicial de despacho |
| `DOC-101` (Doca) | `TAG-01` | $1$ | `TAG-03` | $1$ | $2$ | Estação de passagem (recebimento) |
| `ALM-201` (Almoxarifado) | `TAG-02`, `TAG-03` | $2$ | `TAG-04` | $1$ | $3$ | Nó de convergência no Galpão A |
| `AMO-301` (Amostragem) | `TAG-04` | $1$ | `TAG-05`, `TAG-06` | $2$ | $3$ | Bifurcação de decisão (Processo vs. Bypass) |
| `CEL-101` (Célula de Montagem) | `TAG-05` | $1$ | `TAG-07` | $1$ | $2$ | Ponto de coleta com braço `A-301` (Eixo Y) |
| `DEP-401` (Depósito) | `TAG-06`, `TAG-07` | $2$ | `TAG-08` | $1$ | $3$ | Nó de convergência final e retorno à base |
| **Soma Global** | — | **$8$** | — | **$8$** | **$16 = 2|E|$** | **Consistência verificada ($|E| = 8$)** |

Somando a coluna $\deg^-(v)$: $1 + 1 + 2 + 1 + 1 + 2 = 8 = |E|$. Somando a coluna $\deg^+(v)$: $2 + 1 + 1 + 2 + 1 + 1 = 8 = |E|$. A identidade se confirma com exatidão.

### 2.3. Representações Computacionais e Trade-offs

| Representação | Estrutura de Dados | Custo de Espaço | Consulta "existe corredor $(u,v)$?" | Quando usar no Controle de AGVs |
| --- | --- | --- | --- | --- |
| Matriz de Adjacência | `float[n][n]` | $O(n^2)$ | $O(1)$ | Malhas compactas ou quando se requer álgebra matricial direta (Aula 12) |
| Lista de Adjacência | `dict[str, list]` | $O(n + m)$ | $O(\deg^+(u))$ | Malhas industriais esparsas ($m \approx 1.5n$), ideal para BFS/DFS e Dijkstra (Aulas 13–15) |
| Matriz de Incidência | `int[n][m]` | $O(n \cdot m)$ | — (usada para conservação de fluxo) | Balanço de tráfego de frotas e análise de espaço de ciclos (Aula 12) |

A classe `GrafoNavegacaoAGV` implementada no notebook desta aula constrói simultaneamente a **matriz de adjacência binária** (`adj_binaria`, indicando a permissão lógica de tráfego entre pares de estações) e a **matriz de pesos/custos** (`adj_pesos`, inicializada com $\infty$ fora da diagonal principal e $0$ na diagonal — convenção essencial para algoritmos de caminho mínimo, onde $\infty$ denota ausência de corredor direto e $0$ o custo nulo de permanecer estacionado na própria estação).

### 2.4. Grafo Simples vs. Multigrafo

Se duas estações da fábrica forem conectadas por **duas faixas paralelas de mesmo sentido** (por exemplo, uma faixa rápida para AGVs leves e uma faixa pesada entre `ALM-201` e `AMO-301`), a topologia deixa de ser um grafo simples e passa a ser um **multigrafo dirigido**, pois coexistem múltiplas arestas entre o mesmo par ordenado $(u, v)$. Uma matriz de adjacência escalar $n \times n$ não consegue distinguir duas arestas paralelas de mesmo sentido (uma sobrescreveria a outra), exigindo uma lista de adjacência que armazene tuplas `(destino, peso, tag_corredor)` ou uma matriz tridimensional/lista de arestas.

### 2.5. Explicitação Separada: Matriz de Adjacência Binária ($A$) vs. Matriz de Pesos ($W$)

Para evitar ambiguidade algébrica entre conectividade topológica e ponderação métrica, explicitamos separadamente as duas matrizes $6 \times 6$ na ordenação $V = [\text{ST-01}, \text{DOC-101}, \text{ALM-201}, \text{AMO-301}, \text{CEL-101}, \text{DEP-401}]$:

$$A = \begin{array}{c|cccccc}
 & \text{ST-01} & \text{DOC-101} & \text{ALM-201} & \text{AMO-301} & \text{CEL-101} & \text{DEP-401} \\
\hline
\text{ST-01}   & 0 & 1 & 1 & 0 & 0 & 0 \\
\text{DOC-101} & 0 & 0 & 1 & 0 & 0 & 0 \\
\text{ALM-201} & 0 & 0 & 0 & 1 & 0 & 0 \\
\text{AMO-301} & 0 & 0 & 0 & 0 & 1 & 1 \\
\text{CEL-101}   & 0 & 0 & 0 & 0 & 0 & 1 \\
\text{DEP-401} & 1 & 0 & 0 & 0 & 0 & 0
\end{array}, \qquad
W = \begin{array}{c|cccccc}
 & \text{ST-01} & \text{DOC-101} & \text{ALM-201} & \text{AMO-301} & \text{CEL-101} & \text{DEP-401} \\
\hline
\text{ST-01}   & 0.0 & 10.0 & 12.0 & \infty & \infty & \infty \\
\text{DOC-101} & \infty & 0.0 & 15.0 & \infty & \infty & \infty \\
\text{ALM-201} & \infty & \infty & 0.0 & 20.0 & \infty & \infty \\
\text{AMO-301} & \infty & \infty & \infty & 0.0 & 18.0 & 14.0 \\
\text{CEL-101}   & \infty & \infty & \infty & \infty & 0.0 & 25.0 \\
\text{DEP-401} & 30.0 & \infty & \infty & \infty & \infty & 0.0
\end{array}$$

### 2.6. Malha Industrial Acoplada Expandida (12 Vértices e 16 Arcos: AGV + Tubulação ISA-5.1)

As estações atendidas pelo Visão-AGV não são pontos isolados no espaço: elas abrigam tanques de armazenamento, bombas de recalque, válvulas solenoides de bloqueio e transmissores de vazão/pressão segundo a norma **ISA-5.1**. No notebook desta aula, modelamos também o **grafo industrial acoplado de 12 vértices e 16 arcos dirigidos**, integrando os 6 waypoints do AGV aos 6 equipamentos de processo (`TK-101`, `B-101`, `XV-101`, `FT-102`, `PT-201`, `TK-201`) através das linhas hidráulicas `LIN-101` a `LIN-202` e do ramal de bypass `LIN-106_BYP`, validando o Lema do Aperto de Mãos Dirigido na planta expandida ($\sum \deg^-(v) = \sum \deg^+(v) = 16$).

---

## 3. Exemplo Resolvido

**Pergunta:** Qual é o grau de saída total da malha de navegação do AGV, como ele se distribui entre as estações e o que os vértices com $\deg^+(v) > 1$ representam fisicamente para o sistema de controle do veículo?

**Resolução:**
Somando os graus de saída de todas as 6 estações da tabela topológica:

$$\sum_{v \in V} \deg^+(v) = \deg^+(\text{ST-01}) + \deg^+(\text{DOC-101}) + \deg^+(\text{ALM-201}) + \deg^+(\text{AMO-301}) + \deg^+(\text{CEL-101}) + \deg^+(\text{DEP-401})$$

$$\sum_{v \in V} \deg^+(v) = 2 + 1 + 1 + 2 + 1 + 1 = 8 = |E|$$

Fisicamente, esse total de $8$ corresponde exatamente aos $8$ segmentos de corredor demarcados por *tags* (`TAG-01` a `TAG-08`). Além disso, apenas duas estações possuem $\deg^+(v) = 2$: **`ST-01`** e **`AMO-301`**. Para a engenharia de controle do AGV, vértices com $\deg^+(v) > 1$ são **nós de decisão ativa de roteamento**: ao chegar em `ST-01` ou `AMO-301`, o controlador embarcado precisa consultar a rota planejada e comandar o **Servo de Esterçamento (Eixo X)** para escolher qual ramal seguir (`TAG-01` vs. `TAG-02` na base; `TAG-05` para o Célula de Montagem vs. `TAG-06` direto ao Depósito). Nos demais vértices ($\deg^+(v) = 1$), o fluxo de saída é determinístico (há apenas um corredor permitido para prosseguir).

---

## 4. Atividades de Investigação

1. Prove formalmente, a partir do Lema do Aperto de Mãos Dirigido, que em qualquer malha de AGVs a soma das diferenças $(\deg^+(v) - \deg^-(v))$ sobre todos os vértices $v \in V$ é identicamente igual a zero: $\sum_{v \in V} (\deg^+(v) - \deg^-(v)) = 0$. Verifique essa soma na tabela da Seção 2.2.
2. Suponha que a engenharia de segurança instale um corredor redundante de emergência `TAG-04B` ligando `ALM-201 -> AMO-301` (com $22.0\text{ m}$ de extensão, paralelo ao `TAG-04` de $20.0\text{ m}$). Explique por que a matriz de adjacência simples $6 \times 6$ perde informação nesse caso e proponha como a estrutura de dados em Python deve ser adaptada.
3. Considere a sequência de visita `ST-01 -> ALM-201 -> AMO-301 -> DEP-401 -> ST-01`. Classifique essa sequência segundo as definições da Seção 2.1 (passeio, trilha, caminho, ciclo) e calcule a distância física total que o motor de tração `M-301` (Eixo Z) percorre ao completá-la.
4. Enumere todos os **ciclos dirigidos simples** existentes na malha canônica do AGV (dica: observe quantos caminhos simples distintos vão de `ST-01` até `DEP-401` antes de retornar pelo corredor `TAG-08`).

---

## 5. Entregável da Aula 11

* **Classe `GrafoNavegacaoAGV` em Python:** Estrutura orientada a objetos para cadastro das 6 estações (`ST-01` a `DEP-401`) e dos 8 corredores dirigidos (`TAG-01` a `TAG-08`), cálculo automático de graus de entrada/saída ($\deg^-, \deg^+$) e exportação das matrizes de adjacência binária e de distâncias físicas.