# Aula 13: Algoritmos de Busca (BFS e DFS) em Redes de Mapeamento e Roteamento Industrial

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/13%20-%20Algoritmos%20de%20Busca%20BFS%20e%20DFS%20em%20Redes%20de%20Mapeamento%20e%20Roteamento%20Industrial.ipynb)
**Notebook Executável:** [`13 - Algoritmos de Busca BFS e DFS em Redes de Mapeamento e Roteamento Industrial.ipynb`](./13%20-%20Algoritmos%20de%20Busca%20BFS%20e%20DFS%20em%20Redes%20de%20Mapeamento%20e%20Roteamento%20Industrial.ipynb)

## 1. Fundamentos Matemáticos: Travessia Sistemática em Grafos de Navegação

No sistema **SCADA-Core / Visão-AGV**, antes mesmo de ponderar distâncias métricas ou consumo de bateria, o controlador lógico precisa responder a questões puramente **topológicas**: *Existe caminho viável entre a base e o depósito? Qual rota exige o menor número de manobras angulares nas intersecções? Quais são todas as rotas simples possíveis em caso de interdição de um setor?*

Para responder a essas perguntas em tempo linear $O(|V| + |E|)$, utilizamos os dois algoritmos fundamentais de busca em grafos sobre a malha canônica do AGV:

1. **Busca em Largura (BFS — *Breadth-First Search*):** Opera com uma fila **FIFO** (*First-In, First-Out*). Explora a malha em camadas concêntricas de distância topológica, garantindo encontrar o caminho com o **menor número de saltos (arestas/corredores)** e, portanto, o **menor número de inflexões e manobras do Servo de Esterçamento (Eixo X)**.
2. **Busca em Profundidade (DFS — *Depth-First Search*):** Opera com recursão ou pilha **LIFO** (*Last-In, First-Out*). Avança profundamente por cada ramal antes de retroceder (*backtracking*), permitindo detectar ciclos dirigidos e enumerar exaustivamente todas as rotas simples de contingência entre dois pontos da planta.

```mermaid
graph LR
    ST01["ST-01: Estação Base"] -->|TAG-01: Camada 1| DOC101["DOC-101: Doca Recebimento"]
    ST01 ==>|TAG-02: Camada 1 - BFS| ALM201["ALM-201: Almoxarifado"]
    DOC101 -->|TAG-03: Camada 2| ALM201
    ALM201 ==>|TAG-04: Camada 2 - BFS| AMO301["AMO-301: Posto Amostragem"]
    AMO301 -->|TAG-05: Camada 3| R101["CEL-101: Célula de Montagem"]
    AMO301 ==>|TAG-06: Camada 3 - BFS| DEP401["DEP-401: Depósito Final"]
    R101 -->|TAG-07: Camada 4| DEP401
    DEP401 -->|TAG-08: Retorno Base| ST01
```

---

## 2. Aprofundamento Teórico

### 2.1. Busca em Largura (BFS) — Definição Formal e Minimização de Manobras no Eixo X

O algoritmo BFS explora o dígrafo $G = (V, E)$ **por camadas de saltos (*hops*)**: partindo da estação de origem $s = \text{ST-01}$ (camada $0$), visita primeiro todos os vértices alcançáveis em $1$ salto (`DOC-101` e `ALM-201`), depois todos os vértices a $2$ saltos (`AMO-301`), depois a $3$ saltos (`CEL-101` e `DEP-401`), e assim sucessivamente. Seja $d_{\text{hops}}(s, v)$ o número mínimo de arestas de $s$ até $v$. O uso da fila FIFO garante a seguinte invariante matemática:

$$\text{Se } v \text{ é desenfileirado antes de } u, \text{ então } d_{\text{hops}}(s, v) \leq d_{\text{hops}}(s, u).$$

Graças a essa invariante, **a primeira vez que o destino `DEP-401` é alcançado pela BFS fornece, com garantia matemática, a rota com o menor número de corredores atravessados**:

$$\text{Rota BFS}(\text{ST-01} \to \text{DEP-401}) = [\text{ST-01} \xrightarrow{\text{TAG-02}} \text{ALM-201} \xrightarrow{\text{TAG-04}} \text{AMO-301} \xrightarrow{\text{TAG-06}} \text{DEP-401}] \quad (3\text{ saltos})$$

**Justificativa física na Engenharia de Controle e Automação:** Embora a BFS ignore os comprimentos em metros (critério de Dijkstra na Aula 14), minimizar o número de saltos tem significado mecânico direto para o AGV no modo *Follow-Me*: cada transição de estação exige desaceleração do motor de tração `M-301` (Eixo Z), leitura de *tag* de cruzamento pela câmera `CAM-101` e atuação angular do **Servo de Esterçamento no Eixo X** ($\Delta x$). Menos saltos significam menos curvas fechadas, menor desgaste mecânico do sistema de direção e menor risco de perda de enquadramento visual do marcador guia.

**Complexidade:** Cada estação é enfileirada no máximo uma vez ($O(|V|)$) e cada corredor de saída é inspecionado exatamente uma vez ($O(|E|)$), resultando em complexidade linear ótima $O(|V| + |E|)$.

### 2.2. Busca em Profundidade (DFS) — Teorema do Parêntese, Classificação de Arestas e Enumeração de Rotas

O algoritmo DFS aprofunda-se ao máximo ao longo de um corredor até atingir o destino ou um vértice já visitado no ramo atual, realizando então o retrocesso (*backtracking*). Durante uma varredura DFS completa sobre um dígrafo, registramos para cada estação $u \in V$ o instante de descoberta $d[u]$ (quando $u$ passa de `BRANCO` para `CINZA`) e o instante de finalização $f[u]$ (quando $u$ passa de `CINZA` para `PRETO`, com $1 \le d[u] < f[u] \le 2|V|$).

**Teorema do Parêntese:** Para quaisquer dois vértices distintos $u, v \in V$ em uma busca DFS, exatamente uma das três condições se verifica:
1. Os intervalos $[d[u], f[u]]$ e $[d[v], f[v]]$ são **totalmente disjuntos** ($f[u] < d[v]$ ou $f[v] < d[u]$), e nenhum dos dois é descendente do outro na floresta DFS;
2. O intervalo $[d[u], f[u]]$ está **inteiramente contido** em $[d[v], f[v]]$ ($d[v] < d[u] < f[u] < f[v]$), caso em que $u$ é descendente de $v$;
3. O intervalo $[d[v], f[v]]$ está **inteiramente contido** em $[d[u], f[u]]$ ($d[u] < d[v] < f[v] < f[u]$), caso em que $v$ é descendente de $u$.

Com base nesses intervalos e nas cores dos vértices, toda aresta $(u, v) \in E$ é classificada formalmente em uma de quatro categorias (`TREE`, `BACK`, `FORWARD`, `CROSS`):

| Tipo de Aresta | Definição Formal | Exemplo na Malha do AGV (partindo de `ST-01`) | Interpretação Operacional na Planta |
| --- | --- | --- | --- |
| **Aresta de Árvore** (*tree edge*) | Leva a um vértice branco (ainda não descoberto) | `TAG-01` (`ST-01 -> DOC-101`), `TAG-03` (`DOC-101 -> ALM-201`), `TAG-04`, `TAG-05`, `TAG-07` | Corredor principal que expande a árvore de exploração pela primeira vez |
| **Aresta de Retorno** (*back edge*) | Leva a um vértice cinza (ancestral ativo na pilha de recursão) | `TAG-08` (`DEP-401 -> ST-01`) | Comprova formalmente a existência de um **ciclo dirigido** (retorno do AGV à base) |
| **Aresta de Avanço** (*forward edge*) | Leva a um descendente preto (já totalmente explorado na mesma subárvore) | `TAG-02` (`ST-01 -> ALM-201`, se `DOC-101` for explorado primeiro) ou `TAG-06` (`AMO-301 -> DEP-401`, se `CEL-101` for explorado primeiro) | *Bypass* ou atalho direto que salta uma estação intermediária (`DOC-101` ou `CEL-101`) |
| **Aresta de Cruzamento** (*cross edge*) | Leva a um vértice preto em outro ramo distinto (nem ancestral, nem descendente) | `TAG-03` (`DOC-101 -> ALM-201`, caso o ramo `TAG-02` seja explorado antes de `TAG-01`) | Convergência lateral entre dois corredores paralelos de abastecimento |

Ao utilizar a DFS modificada com *backtracking* (desmarcando o vértice ao retornar da chamada recursiva) para listar todos os caminhos simples de `ST-01` até `DEP-401`, obtemos exatamente as **4 rotas simples** possíveis na malha:

1. **Rota 1 (Via Doca e Célula de Montagem — 5 saltos):** `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401`
2. **Rota 2 (Via Doca e Direta — 4 saltos):** `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> DEP-401`
3. **Rota 3 (Direta ao Almoxarifado e Via Célula de Montagem — 4 saltos):** `ST-01 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401`
4. **Rota 4 (Expresso Direto — 3 saltos):** `ST-01 -> ALM-201 -> AMO-301 -> DEP-401`

### 2.3. BFS vs. DFS: Quando Usar Cada Algoritmo no Supervisório

| Critério de Engenharia | Busca em Largura (BFS) | Busca em Profundidade (DFS) |
| --- | --- | --- |
| Garante caminho com menor nº de curvas/saltos | **Sim** (ótimo em número de arestas) | **Não** (depende da ordem dos vizinhos na lista) |
| Estrutura auxiliar de memória | Fila FIFO (`collections.deque`) — $O(|V|)$ | Pilha LIFO / Recursão — $O(\text{profundidade})$ |
| Enumeração de todas as rotas de contingência | Inadequada (explosão de caminhos na fila) | **Natural** via *backtracking* (lista as 4 rotas) |
| Detecção de ciclos de recirculação | Indireta | **Direta** via detecção de arestas de retorno (`TAG-08`) |
| Aplicação no AGV Visão-Computacional | Rota padrão com mínima atuação do Servo Eixo X | Auditoria de rotas alternativas e teste de conectividade |

### 2.4. Bloqueio Dinâmico de Nós: Estações Redundantes vs. Vértices de Articulação

A classe de busca implementada no notebook aceita um conjunto `nos_bloqueados`, permitindo simular em tempo real ($O(1)$ por consulta ao conjunto `set`) a interdição de uma estação (por exemplo, manutenção mecânica, derramamento industrial detectado por `AT-201` ou obstrução total reportada por `CAM-102`). Essa simulação revela uma distinção estrutural crítica na nossa malha:

* **Bloqueio de Nó Redundante (`DOC-101` ou `CEL-101`):**
  * Se `DOC-101` for interditada (`nos_bloqueados = {'DOC-101'}`), o AGV ainda dispõe do corredor direto `TAG-02` (`ST-01 -> ALM-201`), mantendo a conectividade até `DEP-401` (restam as Rotas 3 e 4).
  * Se `CEL-101` for interditada por alerta de bloqueio/vibração no sensor `AT-201` (`nos_bloqueados = {'CEL-101'}`), o AGV utiliza o *bypass* `TAG-06` (`AMO-301 -> DEP-401`), mantendo a fábrica operando (restam as Rotas 2 e 4).
* **Bloqueio de Vértice de Articulação (`ALM-201` ou `AMO-301`):**
  * Todas as 4 rotas simples obrigatoriamente atravessam `ALM-201` e `AMO-301` (conectados pela ponte `TAG-04`). Se `AMO-301` for bloqueado (`nos_bloqueados = {'AMO-301'}`), **tanto a BFS quanto a DFS retornam `None` (lista vazia de rotas)**. Em termos de Teoria dos Grafos, `ALM-201` e `AMO-301` são **vértices de articulação** (*cut vertices*) para o par `(ST-01, DEP-401)`: sua remoção divide a malha e exige parada segura do motor de tração `M-301` ($m_1 = 0$) com disparo do alarme `ALM-301`.

---

## 3. Exemplo Resolvido

**Pergunta:** Trace passo a passo a evolução da fila FIFO na Busca em Largura (BFS) partindo de `ST-01` até encontrar `DEP-401`, e explique por que a BFS escolhe a rota de 3 saltos (`ST-01 -> ALM-201 -> AMO-301 -> DEP-401`) mesmo que `DOC-101` apareça antes de `ALM-201` na lista de adjacência de `ST-01`.

**Resolução:**
1. **Inicialização (Camada 0):**
   * Fila: `[ ['ST-01'] ]`, Visitados: `{'ST-01'}`.
2. **Passo 1 (Desenfileira `['ST-01']` — expande Camada 1):**
   * Vizinhos de `ST-01`: `DOC-101` (via `TAG-01`) e `ALM-201` (via `TAG-02`).
   * Mesmo que `DOC-101` seja inserido primeiro na fila, `ALM-201` também é descoberto imediatamente como vizinho direto de `ST-01` (Camada 1) e marcado como visitado!
   * Fila: `[ ['ST-01', 'DOC-101'], ['ST-01', 'ALM-201'] ]`, Visitados: `{'ST-01', 'DOC-101', 'ALM-201'}`.
3. **Passo 2 (Desenfileira `['ST-01', 'DOC-101']` — expande a partir de `DOC-101`):**
   * Único vizinho de `DOC-101`: `ALM-201` (via `TAG-03`). Porém, `ALM-201` **já está no conjunto `Visitados`** (foi alcançado diretamente na Camada 1). Logo, a BFS descarta o caminho mais longo `['ST-01', 'DOC-101', 'ALM-201']`.
   * Fila: `[ ['ST-01', 'ALM-201'] ]`.
4. **Passo 3 (Desenfileira `['ST-01', 'ALM-201']` — expande Camada 2):**
   * Vizinho de `ALM-201`: `AMO-301` (via `TAG-04`).
   * Fila: `[ ['ST-01', 'ALM-201', 'AMO-301'] ]`, Visitados: `{'ST-01', 'DOC-101', 'ALM-201', 'AMO-301'}`.
5. **Passo 4 (Desenfileira `['ST-01', 'ALM-201', 'AMO-301']` — expande Camada 3):**
   * Vizinhos de `AMO-301`: `CEL-101` (via `TAG-05`) e `DEP-401` (via `TAG-06`).
   * Ao inspecionar `DEP-401`, o algoritmo detecta o destino buscado e retorna imediatamente `['ST-01', 'ALM-201', 'AMO-301', 'DEP-401']` com **3 saltos** (apenas 2 estações intermediárias para manobra do Servo Eixo X).

---

## 4. Atividades de Investigação

1. Execute manualmente a BFS partindo de `DOC-101` com destino a `ST-01` (rota de retorno de emergência quando o sensor de bateria `BT-201` dispara $b_1 = 1$ na doca). Qual é a camada (número de saltos) de cada estação visitada ao longo desse trajeto?
2. Considere o subgrafo obtido ao remover apenas a aresta de retorno `TAG-08` (`DEP-401 -> ST-01`). Existe alguma aresta de retorno (*back edge*) nesse subgrafo de 7 arestas? Justifique formalmente por que a remoção de `TAG-08` transforma a malha de navegação em um **DAG (Grafo Acíclico Dirigido)**.
3. Simule o bloqueio simultâneo das estações `DOC-101` e `CEL-101` (`nos_bloqueados = {'DOC-101', 'CEL-101'}`). Quantas rotas a DFS encontra entre `ST-01` e `DEP-401`? Compare com o resultado obtido ao bloquear apenas `AMO-301` (`nos_bloqueados = {'AMO-301'}`) e explique o impacto de cada caso na lógica de intertravamento do motor `M-301`.
4. Modifique o algoritmo de enumeração DFS para interromper a busca assim que encontrar $k = 2$ rotas viáveis de contingência, e discuta por que limitar $k$ é fundamental em malhas industriais em grade com centenas de vértices (onde o número total de caminhos simples pode crescer exponencialmente com $|V|$).

---

## 5. Entregável da Aula 13

* **Motor de Busca Topológica (`NavegadorGrafos`) em Python:** Implementação dos algoritmos BFS (fila FIFO para rota de menor número de manobras de direção) e DFS (recursão/*backtracking* para enumeração das 4 rotas de contingência), com suporte nativo a conjunto de estações bloqueadas (`nos_bloqueados`).