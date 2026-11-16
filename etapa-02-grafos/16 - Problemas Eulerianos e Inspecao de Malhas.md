# Aula 16: Problemas Eulerianos e Inspeção Autônoma da Malha Logística

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/16%20-%20Problemas%20Eulerianos%20e%20Inspecao%20de%20Malhas.ipynb)
**Notebook Executável:** [`16 - Problemas Eulerianos e Inspecao de Malhas.ipynb`](./16%20-%20Problemas%20Eulerianos%20e%20Inspecao%20de%20Malhas.ipynb)

## 1. Fundamentos Matemáticos: Teorema de Euler e Circuitos Eulerianos

No sistema **SCADA-Core / Visão-AGV**, além do transporte diário de cargas e amostras, o veículo autônomo executa **rotinas periódicas de inspeção de infraestrutura** utilizando suas câmeras embarcadas (`CAM-101` e `CAM-102`) e o analisador ambiental (`AT-201`): varredura de desgaste do piso epóxi, calibração óptica de todas as *tags* RFID/visuais de chão e auditoria de vazamentos ao longo de **todos os corredores da fábrica**.

Diferente do problema de caminho mínimo entre dois pontos (Aula 14), o objetivo aqui é **atravessar cada aresta (corredor) da malha exatamente uma única vez** e retornar à Estação Base (`ST-01`), evitando o desperdício energético da bateria (`BT-201`) com repetições desnecessárias de corredores já inspecionados. Uma trilha fechada que percorre todas as arestas de um grafo $G = (V, E)$ exatamente uma vez é denominada **Circuito Euleriano**.

* **Teorema de Euler (Grafos Não-Dirigidos):** Um multigrafo não-dirigido conexo $G = (V, E)$ possui um Circuito Euleriano se, e somente se, **todos os seus vértices possuem grau par** ($\deg(v) \equiv 0 \pmod 2,\; \forall v \in V$).
* **Teorema de Euler (Dígrafos):** Um dígrafo fortemente conexo possui um Circuito Euleriano dirigido se, e somente se, **o grau de entrada é igual ao grau de saída em todos os vértices** ($\deg^-(v) = \deg^+(v),\; \forall v \in V$).

```mermaid
graph LR
    ST01["ST-01: Estação Base (Grau 2)"] ---|c1: 10.0m| DOC101["DOC-101: Doca (Grau 4)"]
    ST01 ---|c8: 30.0m| DEP401["DEP-401: Depósito (Grau 4)"]
    DOC101 ---|c2: 15.0m| ALM201["ALM-201: Almoxarifado (Grau 2)"]
    DOC101 ---|c3: 22.0m| R101["CEL-101: Célula de Montagem (Grau 2)"]
    DOC101 ---|c4: 25.0m| DEP401
    ALM201 ---|c5: 20.0m| AMO301["AMO-301: Posto Amostragem (Grau 2)"]
    AMO301 ---|c6: 14.0m| DEP401
    R101 ---|c7: 25.0m| DEP401
```

---

## 2. Aprofundamento Teórico

### 2.1. Contexto Histórico: O Problema das Sete Pontes de Königsberg (1736)

A Teoria dos Grafos nasceu formalmente em **1736**, quando Leonhard Euler solucionou o célebre problema das sete pontes da cidade prussiana de Königsberg (atual Kaliningrado). O rio Pregel dividia a cidade em quatro regiões terrestres ($A, B, C, D$) interligadas por sete pontes. Os cidadãos questionavam se era possível realizar um passeio que cruzasse cada uma das sete pontes exatamente uma única vez e retornasse ao ponto de partida.

Euler abstraiu a geometria geográfica reduzindo as quatro massas de terra a **vértices** e as sete pontes a **arestas** (com graus $\deg(A)=5$ e $\deg(B)=\deg(C)=\deg(D)=3$). Como todos os quatro vértices possuíam grau ímpar, Euler provou matematicamente a impossibilidade do passeio — inaugurando a topologia combinatória e fornecendo o critério exato que hoje aplicamos no planejamento de rotas de inspeção industrial.

### 2.2. Demonstração do Teorema de Euler (Necessidade e Suficiência)

**Teorema (Euler, 1736):** Um grafo não-dirigido conexo $G = (V, E)$ admite um circuito euleriano se, e somente se, todo vértice $v \in V$ tem grau par.

* **Prova da Necessidade ($\Rightarrow$):** Suponha que exista um circuito euleriano $C$ em $G$. Ao percorrer $C$, toda vez que o AGV entra em uma estação intermediária $v$ por um corredor inédito, ele deve obrigatoriamente sair de $v$ por outro corredor inédito distinto. Assim, cada passagem por $v$ consome exatamente um par de arestas incidentes ($+2$ no grau de $v$). Para a estação inicial/final $v_0$, a primeira saída no início da missão se emparelha com a última chegada ao encerrar o circuito. Como nenhuma aresta de $E$ fica de fora nem é repetida, o total de arestas incidentes a qualquer vértice $v \in V$ é soma de pares, logo $\deg(v)$ é necessariamente **par**.
* **Prova da Suficiência — Argumento Construtivo ($\Leftarrow$):** Suponha que $\deg(v)$ seja par para todo $v \in V$ e que todos os vértices com $\deg(v) > 0$ pertençam a um único componente conexo. Partindo de $v_0 = \text{ST-01}$, o AGV caminha escolhendo arestas inéditas arbitrárias. Sempre que o veículo ingressa em um vértice $v \neq v_0$, ele terá consumido um número ímpar de arestas incidentes a $v$ até aquele momento; como $\deg(v)$ é par, resta obrigatoriamente ao menos uma aresta inédita para sair de $v$. Portanto, o passeio jamais fica retido em um vértice diferente de $v_0$, devendo inevitavelmente retornar a $v_0$ formando um sub-ciclo fechado $C_1$. Se $C_1$ cobrir todas as arestas de $E$, a prova termina. Caso contrário, removendo as arestas de $C_1$, o subgrafo remanescente $G' = G \setminus E(C_1)$ ainda possui todos os vértices com grau par (par menos par é par!). Pela conexidade de $G$, existe ao menos um vértice $u$ em $C_1$ que ainda possui arestas não visitadas em $G'$. Partindo de $u$, construímos um segundo ciclo fechado $C_2$ em $G'$ e o intercalamos ("costuramos") em $C_1$ na posição de $u$. Repetindo esse processo um número finito de vezes, todas as arestas são absorvidas em um único Circuito Euleriano. $\blacksquare$

### 2.2.1. Por que Checar Apenas a Paridade dos Graus é Insuficiente (Contraexemplo $C_3 \cup C_3$)

Um erro comum de implementação em sistemas de rotas é verificar apenas a condição local $\deg(v) \equiv 0 \pmod 2$ sem validar a **conectividade global via BFS/DFS**. Considere a malha das 6 estações (`ST-01` a `DEP-401`) dividida em dois ciclos triangulares disjuntos após a queda de `TAG-04` e `TAG-08`:
* Triângulo 1 (Galpão A): `ST-01 — DOC-101 — ALM-201 — ST-01` ($\deg = 2$ nos 3 vértices).
* Triângulo 2 (Processo/Galpão B): `AMO-301 — CEL-101 — DEP-401 — AMO-301` ($\deg = 2$ nos 3 vértices).

Nesse grafo $C_3 \cup C_3$, **todos os 6 vértices têm grau estritamente par ($\deg(v) = 2$)**, mas existem $2$ componentes conexos isolados: é fisicamente impossível para um único AGV varrer as 6 arestas sem saltar entre componentes desconectados! Por isso, a função `verificar_condicoes_eulerianas()` implementada no notebook desta aula valida explicitamente a conjunção lógica **`eh_conexo_bfs AND todos_graus_pares`**, com teste unitário (`assert`) que rejeita formalmente o contraexemplo $C_3 \cup C_3$.

### 2.3. Adaptação para Dígrafos vs. Inspeção Bidirecional em Turno de Manutenção

No turno produtivo normal (Aulas 11 a 15), os corredores do AGV são estritamente unidirecionais para evitar conflitos de tráfego, e a existência de um circuito euleriano dirigido exigiria $\deg^-(v) = \deg^+(v)$ em todas as estações (o que falha na malha dirigida original em `ST-01`, `ALM-201`, `AMO-301` e `DEP-401`, onde $|\deg^+ - \deg^-| = 1$).

Já no **modo de inspeção de malha** (executado em janela de manutenção preventiva com um único AGV varrendo o piso e as *tags*), o veículo tem autorização do SCADA para trafegar nos dois sentidos de cada corredor (`adj[u].append(v); adj[v].append(u)`), modelando a planta como um **grafo não-dirigido**.

### 2.4. O Algoritmo de Hierholzer (1873) — Análise Detalhada em $O(|E|)$

A prova construtiva da Seção 2.2 foi transformada em um algoritmo linear ótimo por Carl Hierholzer em 1873, utilizando duas listas/pilhas (`pilha_caminho` e `circuito_final`):

1. Inicializa-se `pilha_caminho = [ST-01]` e `circuito_final = []`.
2. Enquanto `pilha_caminho` não estiver vazia, examina-se o vértice no topo `u = pilha_caminho[-1]`:
   * **Se `u` ainda possui arestas não inspecionadas:** seleciona-se uma aresta incidente `(u, v)`, remove-se essa aresta de ambas as listas de adjacência (`u` e `v`) e empilha-se `v` em `pilha_caminho`.
   * **Se `u` não possui mais arestas disponíveis ($\deg_{\text{residual}}(u) = 0$):** desempilha-se `u` de `pilha_caminho` e insere-se `u` em `circuito_final` (costura automática de sub-ciclos via retrocesso).
3. Ao final, inverte-se `circuito_final` (`circuito_final[::-1]`), obtendo a sequência exata de visita.

**Complexidade Computacional:** Cada uma das $|E|$ arestas é removida e percorrida exatamente uma vez, e cada operação de empilhar/desempilhar custa $O(1)$. Portanto, o algoritmo de Hierholzer executa em tempo estritamente linear **$O(|E|)$** e espaço $O(|V| + |E|)$, sendo assintoticamente imbatível.

### 2.5. O Problema do Carteiro Chinês (Kwan Mei-Ko, 1962) e a Eulerização da Malha do AGV

O que fazer quando precisamos inspecionar uma malha que **não** possui todos os graus pares? Se tomarmos a projeção não-dirigida direta dos 8 corredores das Aulas 11–15 (`TAG-01` a `TAG-08`), obtemos os seguintes graus totais:
* Graus pares: `DOC-101` ($\deg = 2$) e `CEL-101` ($\deg = 2$).
* Graus ímpares ($4$ vértices): `ST-01` ($\deg = 3$), `ALM-201` ($\deg = 3$), `AMO-301` ($\deg = 3$) e `DEP-401` ($\deg = 3$).

Como existem $4$ vértices de grau ímpar, o grafo original **não é Euleriano**: qualquer AGV que tente inspecionar todos os 8 corredores será forçado a repetir ao menos algumas arestas. O problema de encontrar o circuito fechado de **menor distância total** que percorra todas as arestas pelo menos uma vez é o famoso **Problema do Carteiro Chinês (CPP — *Chinese Postman Problem*)**, formulado pelo matemático chinês Kwan Mei-Ko em 1962.

Existem duas formas de **eulerizar** a malha da nossa fábrica (tornando todos os graus pares):

#### Abordagem 1: Reconfiguração de Layout com Corredores Transversais de Inspeção (Graus Pares Nativos)
No diagrama da Seção 1 (implementado na malha de inspeção do notebook), a engenharia de manutenção habilita corredores transversais a partir do pátio da doca (`DOC-101 --- DEP-401` e `DOC-101 --- CEL-101` no lugar das diagonais ímpares), resultando em 8 corredores de inspeção (`c1` a `c8`) onde **todas as 6 estações possuem grau estritamente par**:
* $\deg(\text{ST-01}) = 2$, $\deg(\text{DOC-101}) = 4$, $\deg(\text{ALM-201}) = 2$, $\deg(\text{AMO-301}) = 2$, $\deg(\text{CEL-101}) = 2$, $\deg(\text{DEP-401}) = 4$.
* Soma dos graus $= 2 + 4 + 2 + 2 + 2 + 4 = 16 = 2|E|$. O grafo é nativamente Euleriano e o AGV inspeciona 100% da malha sem repetir nenhum metro de corredor!

#### Abordagem 2: Eulerização Matemática via Emparelhamento Perfeito de Custo Mínimo (CPP Clássico)
Se não pudermos adicionar novos corredores físicos e tivermos que usar exatamente os 8 corredores originais (`TAG-01` a `TAG-08`, cuja soma de comprimentos é $\sum W = 10 + 12 + 15 + 20 + 18 + 14 + 25 + 30 = 144.0\text{ m}$), aplicamos o algoritmo do Carteiro Chinês:
1. Identificamos o conjunto de vértices de grau ímpar: $V_{\text{ímpar}} = \{\text{ST-01}, \text{ALM-201}, \text{AMO-301}, \text{DEP-401}\}$ (pelo Lema do Aperto de Mãos, $|V_{\text{ímpar}}|$ é sempre par).
2. Calculamos as menores distâncias entre todos os pares de vértices em $V_{\text{ímpar}}$ (usando Dijkstra da Aula 14) e avaliamos os $3$ **emparelhamentos perfeitos** possíveis para duplicar arestas:
   * **Emparelhamento 1:** `{ (ST-01, ALM-201), (AMO-301, DEP-401) }` $\implies$ custo extra $= d(\text{ST-01}, \text{ALM-201}) + d(\text{AMO-301}, \text{DEP-401}) = 12.0 + 14.0 = \mathbf{26.0\text{ m}}$.
   * **Emparelhamento 2:** `{ (ST-01, AMO-301), (ALM-201, DEP-401) }` $\implies$ custo extra $= (12.0 + 20.0) + (20.0 + 14.0) = 32.0 + 34.0 = 66.0\text{ m}$.
   * **Emparelhamento 3:** `{ (ST-01, DEP-401), (ALM-201, AMO-301) }` $\implies$ custo extra $= 30.0 + 20.0 = 50.0\text{ m}$.
3. O emparelhamento perfeito ótimo (em grafos gerais calculado em $O(n^3)$ pelo *Blossom Algorithm* de Edmonds) é o **Emparelhamento 1** ($26.0\text{ m}$): duplicamos virtualmente os corredores `TAG-02` (`ST-01 <-> ALM-201`) e `TAG-06` (`AMO-301 <-> DEP-401`).
4. No multigrafo aumentado ($8 + 2 = 10$ arestas), os novos graus passam a ser:
   $$\deg(\text{ST-01})=4,\; \deg(\text{DOC-101})=2,\; \deg(\text{ALM-201})=4,\; \deg(\text{AMO-301})=4,\; \deg(\text{CEL-101})=2,\; \deg(\text{DEP-401})=4$$
   Todos pares! Aplicando Hierholzer, o AGV completa a vistoria com distância total mínima de $144.0 + 26.0 = \mathbf{170.0\text{ m}}$.

---

## 3. Exemplo Resolvido

**Pergunta:** Trace passo a passo a execução do Algoritmo de Hierholzer sobre a malha de inspeção de 8 arestas da Seção 1 (`c1` a `c8`), partindo de `ST-01`, mostrando como a costura de sub-ciclos ocorre quando a pilha retrocede.

**Resolução:**
1. **Primeiro Sub-Ciclo Principal:**
   * O AGV parte de `ST-01` e avança consumindo arestas inéditas:
     `ST-01` $\xrightarrow{c_1}$ `DOC-101` $\xrightarrow{c_2}$ `ALM-201` $\xrightarrow{c_5}$ `AMO-301` $\xrightarrow{c_6}$ `DEP-401` $\xrightarrow{c_8}$ `ST-01`.
   * Ao retornar a `ST-01`, o vértice `ST-01` não possui mais arestas livres ($\deg_{\text{residual}}(\text{ST-01}) = 0$).
   * Contudo, ainda restam $3$ corredores não inspecionados no triângulo `{DOC-101, CEL-101, DEP-401}`: `c3` (`DOC-101 --- CEL-101`), `c4` (`DOC-101 --- DEP-401`) e `c7` (`CEL-101 --- DEP-401`).
2. **Retrocesso da Pilha e Costura do Sub-Ciclo Residual:**
   * Hierholzer desempilha `ST-01` para `circuito_final = ['ST-01']`.
   * O novo topo da pilha é `DEP-401`, que ainda possui grau residual $2$ (arestas `c4` e `c7`).
   * A partir de `DEP-401`, o algoritmo explora o sub-ciclo restante:
     `DEP-401` $\xrightarrow{c_7}$ `CEL-101` $\xrightarrow{c_3}$ `DOC-101` $\xrightarrow{c_4}$ `DEP-401`.
   * Agora todas as 8 arestas foram consumidas! Os vértices restantes na pilha são desempilhados em ordem reversa até esvaziar `pilha_caminho`.
3. **Circuito Euleriano Completo Consolidado ($8$ arestas, $9$ paradas):**
   $$\text{ST-01} \to \text{DOC-101} \to \text{ALM-201} \to \text{AMO-301} \to \text{DEP-401} \to \text{CEL-101} \to \text{DOC-101} \to \text{DEP-401} \to \text{ST-01}$$
   Distância total percorrida: $10 + 15 + 20 + 14 + 25 + 22 + 25 + 30 = 161.0\text{ m}$, com **zero repetição de corredores**.

---

## 4. Atividades de Investigação

1. Suponha que seja inaugurado um nono corredor de inspeção `c9` ligando diretamente `ALM-201 --- CEL-101` na malha da Seção 1. O grafo continua possuindo um **Circuito Euleriano** fechado? Existe, contudo, um **Caminho (Trilha) Euleriano aberto** (que percorre todas as 9 arestas sem repetir nenhuma, mas começa em uma estação e termina em outra)? Se sim, quais devem ser obrigatoriamente as estações de início e fim?
2. Para o grafo com a aresta `c9` adicionada no item anterior, aplique o Problema do Carteiro Chinês para que o AGV possa começar e terminar na base `ST-01`: qual é o caminho mais curto que deve ser duplicado entre os dois únicos vértices de grau ímpar?
3. Verifique o critério dirigido ($\deg^-(v) = \deg^+(v)$) na malha original das Aulas 11–15 (`TAG-01` a `TAG-08`). Se quisermos eulerizar a malha **respeitando estritamente o sentido dirigido** dos corredores (Problema do Carteiro Chinês Dirigido), quais corredores dirigidos precisam ser percorridos duas vezes para que $\deg^-(v) = \deg^+(v)$ em todas as 6 estações? *(Dica: observe como igualar o fluxo de entrada e saída nos vértices com $\deg^- \neq \deg^+$)*.
4. Desenhe o multigrafo clássico das Sete Pontes de Königsberg (4 vértices e 7 arestas) e determine o número mínimo de pontes que um carteiro precisaria atravessar uma segunda vez para cobrir todas as 7 pontes e retornar ao ponto de partida.

---

## 5. Entregável da Aula 16

* **Planejador de Inspeção Euleriana (`InspetorMalhaAGV`) em Python:** Verificação automática de paridade de graus pelo Teorema de Euler, resolução do Problema do Carteiro Chinês para eulerização de vértices ímpares e geração do circuito completo em tempo linear $O(|E|)$ via Algoritmo de Hierholzer.