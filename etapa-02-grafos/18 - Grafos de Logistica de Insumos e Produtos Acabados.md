# Aula 18: Grafos de Logística de Insumos, Processo e Produtos Acabados

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/LuizFellipiFreire25/Projeto-ECAA08/blob/main/etapa-02-grafos/18%20-%20Grafos%20de%20Logistica%20de%20Insumos%20e%20Produtos%20Acabados.ipynb)
**Notebook Executável:** [`18 - Grafos de Logistica de Insumos e Produtos Acabados.ipynb`](./18%20-%20Grafos%20de%20Logistica%20de%20Insumos%20e%20Produtos%20Acabados.ipynb)

## 1. Situação-problema

Nas aulas anteriores (Aulas 11 a 17), modelamos com rigor a malha topológica interna de navegação do **AGV Logístico Visão-Computacional (Setor 300 — Modo *Follow-Me*)**, conectando as estações `ST-01`, `DOC-101`, `ALM-201`, `AMO-301`, `CEL-101` e `DEP-401`. Contudo, a operação industrial completa de uma planta de manufatura e logística AGV paletizados e organominerais exige integrar essa malha robótica à **cadeia macro-logística da fábrica**: decidir **como os insumos chegam dos fornecedores ao processo produtivo** e **como o produto acabado alcança as docas de expedição**.

A imagem [Grafo_Logitica.jpeg](./Grafo_Logitica.jpeg) (detalhada no documento auxiliar [aux_plantafabril.md](./aux_plantafabril.md)) apresenta o layout funcional completo da unidade fabril em Itajubá-MG. Ela identifica os seguintes subsistemas integrados:

* **Portaria e balança rodoviária de entrada** (controle de acesso e pesagem *inbound*);
* **Galpão A (Recebimento e Insumos — interface com `DOC-101` e `ALM-201`)**, contendo os boxes a granel de ureia (N), fosfato (P), cloreto de potássio (KCl), área de matéria orgânica/micronutrientes e bacia de tanques de aditivos líquidos;
* **Núcleo Fabril de Processamento (interface com `AMO-301` e `CEL-101`)**, composto por moega de recepção, silos de dosagem automática, moinho/misturador, unidade de usinagem CNC/montagem robotizada e paletizadora rotativo/classificação;
* **Galpão B (Embalagem e Produtos Acabados — interface com `DEP-401`)**, compreendendo ensacamento/paletização e os estoques segregados de **Lote Padrão A1**, **Lote Especial B2** e **Lote Industrial C3 Premium**;
* **Docas de carregamento e balança de saída** (expedição *outbound*).

O objetivo desta aula de encerramento da Etapa 02 é construir uma arquitetura de **Redes Multicamada** que conecte todos esses setores ao controle lógico-operacional desenvolvido na Etapa 01, sem confundir fluxos fisicamente distintos (fluxo de transformação de matéria-prima vs. circulação de veículos e AGVs).

> **Nota metodológica:** os comprimentos empregados nesta aula são estimativas didáticas para comparação algorítmica de rotas. A imagem [Grafo_Logitica.jpeg](./Grafo_Logitica.jpeg) é uma planta esquemática; portanto, ela não deve ser usada para medir distâncias operacionais em escala real.

---

## 2. Fundamentos Teóricos: Redes Multicamada e Grafos Acíclicos Dirigidos

### 2.1. Por que a Cadeia de Transformação de Materiais é um DAG

Diferente da malha de circulação do AGV das Aulas 11–17 (que contém o corredor de retorno `TAG-08: DEP-401 -> ST-01` fechando ciclos operacionais contínuos), o grafo de fluxo de materiais $G_M$ — desde a portaria de recebimento até as docas de expedição — é, por natureza dimensional e operacional e termodinâmica do processo, um **Grafo Acíclico Dirigido (DAG — *Directed Acyclic Graph*)**: não existe caminho que retorne a um vértice já visitado, pois cada etapa de transformação industrial (dosagem $\to$ moagem $\to$ usinagem CNC $\to$ secagem $\to$ ensaque) é irreversível dentro do fluxo nominal de fabricação.

**Definição formal:** um dígrafo $G = (V, E)$ é um DAG se não contém nenhum ciclo dirigido, isto é, não existe sequência de vértices $v_0, v_1, \dots, v_k = v_0$ ($k \geq 1$) tal que $(v_{i-1}, v_i) \in E$ para todo $i \in \{1, \dots, k\}$.

**Propriedade fundamental (Ordenação Topológica):** todo DAG admite pelo menos uma **ordenação topológica**, definida como uma bijeção $\text{ord}: V \rightarrow \{1, 2, \dots, |V|\}$ tal que, para toda aresta dirigida $(u, v) \in E$, vale estritamente:

$$\text{ord}(u) < \text{ord}(v)$$

Essa propriedade torna o grafo de processo matematicamente auditável pelo sistema SCADA: qualquer ordem de produção emitida pelo MES (*Manufacturing Execution System*) pode ser validada verificando se ela respeita a ordenação topológica do DAG. Por exemplo, o modelo proíbe formalmente que `Estação de Paletização` ocorra antes de `Usinagem CNC` ou `Bancada de Teste e Calibração`, pois não existe ordenação topológica compatível com essa inversão.

**Algoritmo de Kahn (1962):** calcula uma ordenação topológica em tempo linear $O(|V| + |E|)$ mantendo o grau de entrada dinâmico $\deg^-(v)$ de cada nó:
1. Insere em uma fila $Q$ todos os vértices com $\deg^-(v) = 0$ (fontes puras do DAG, como `Portaria`).
2. Enquanto $Q$ não estiver vazia, remove $u$ de $Q$, anexa $u$ à lista ordenada `ordem_topologica` e, para cada vizinho $v$ de $u$, decrementa $\deg^-(v) \leftarrow \deg^-(v) - 1$; se $\deg^-(v)$ atingir $0$, insere $v$ em $Q$.
3. Ao término, se `len(ordem_topologica) == |V|`, o grafo é comprovadamente um **DAG válido**; se restarem vértices com $\deg^-(v) > 0$, o grafo possui pelo menos um ciclo dirigido (teste algorítmico exato de aciclicidade, complementar à detecção de arestas de retorno via DFS vista na Aula 13).

### 2.2. Redes Multicamada (*Multilayer Networks*)

A estratégia de engenharia adotada nesta aula — modelar **três grafos distintos** ($G_M$, $G_V$, $G_E$) sobre o mesmo layout físico da fábrica — é uma aplicação direta da teoria de **Redes Multicamada**: o mesmo conjunto de instalações físicas é representado por múltiplas camadas topológicas, cada qual codificando uma relação operacional específica. Formalmente, definimos a estrutura multicamada como a tupla:

$$\mathcal{M} = \left(\{G_\alpha\}_{\alpha \in L},\; \{V_\alpha\}_{\alpha \in L},\; \{E_{\alpha\beta}\}_{\alpha, \beta \in L}\right)$$

onde $L = \{\text{Materiais } (M),\; \text{Veículos/AGVs } (V),\; \text{Estoque } (E)\}$ é o conjunto de camadas, $G_\alpha = (V_\alpha, E_\alpha, W_\alpha)$ é o grafo intracamada da camada $\alpha$, e $E_{\alpha\beta}$ representa as **arestas de acoplamento intercamadas** (por exemplo, acoplando a estação `ALM-201` e `DOC-101` da malha do AGV em $G_V$ ao vértice `Recebimento / Galpão A` de $G_M$, ou `DEP-401` ao setor de estoques do `Galpão B`).

**Por que não colapsar tudo em um único grafo monolítico?** Misturar arestas de diferentes camadas em um grafo único causa um erro clássico e perigoso de automação: aplicar um algoritmo de rota veicular (como Dijkstra sobre $G_V$) e obter um caminho que manda um caminhão ou AGV atravessar por dentro de uma correia transportadora de moega ou do tambor rotativo do paletizadora (arestas exclusivas de $G_M$). Vértices que compartilham o mesmo espaço físico (`Galpão A`, `Processo`, `Galpão B`, `Docas`) possuem conectividades e restrições cinemáticas completamente distintas em $G_M$ e em $G_V$.

### 2.3. A Cadeia de Suprimentos e Automação como Composição de Grafos

Toda a operação integrada da fábrica pode ser decomposta nos blocos algorítmicos fundamentais dominados ao longo da Etapa 02:

| Subproblema Operacional da Planta | Algoritmo / Ferramenta da Etapa 02 | Camada Aplicada |
| --- | --- | --- |
| Auditoria de graus de entrada/saída e integridade do mapa | Lema do Aperto de Mãos Dirigido (Aula 11) | $G_M, G_V, G_E$ |
| Balanço de conservação de massa ou de tráfego de AGVs/caminhões | Sistema Matricial $B \cdot \vec{Q} = \vec{S}$ e Laplaciana (Aula 12) | $G_M$ e $G_V$ |
| Rota com menor número de manobras angulares (Servo Eixo X) | Busca em Largura — BFS (Aula 13) | $G_V$ (Malha AGV) |
| Enumeração de todas as rotas alternativas de processo/transporte | Busca em Profundidade — DFS (Aula 13) | $G_M$ e $G_V$ |
| Caminho de menor distância física entre portaria, galpões e expedição | Algoritmo de Dijkstra com *Min-Heap* (Aula 14) | $G_M$ e $G_V$ |
| Desvio dinâmico de obstáculos (`CAM-102`) ou vazamento de $V_{\text{rms}}$ (`AT-201`) | Reponderação $W(u,v) \leftarrow \infty$ + Trip SIS (Aula 15) | $G_V$ (Malha AGV) |
| Vistoria completa de todos os corredores sem repetição | Teorema de Euler, Hierholzer e Carteiro Chinês (Aula 16) | $G_V$ (Manutenção) |
| Coleta otimizada de amostras em múltiplas estações com braço `A-301` | TSP com *Nearest Neighbor* + Refinamento 2-Opt (Aula 17) | $G_V$ (Amostragem) |
| Validação da precedência dimensional e operacional de fabricação sem ciclos | Ordenação Topológica via Algoritmo de Kahn (Aula 18) | $G_M$ (DAG Processo) |

### 2.4. Limitações do Modelo com Peso Escalar Único e Otimização Multiobjetivo (Fronteira de Pareto)

Nos grafos $G_M$ e $G_V$ implementados no notebook, cada aresta $(u, v)$ é ponderada por um escalar único $w(u, v) \in \mathbb{R}_{\geq 0}$ (distância interna estimada em metros). Em sistemas industriais avançados de apoio à decisão, cada arco logístico carrega um **vetor multidimensional de custos**:

$$\vec{w}(u, v) = \begin{bmatrix} w_{\text{distância}}(u,v) & w_{\text{tempo}}(u,v) & w_{\text{energia\_BT201}}(u,v) & w_{\text{risco\_AT201}}(u,v) \end{bmatrix}^T$$

Quando múltiplos critérios conflitantes são otimizados simultaneamente (por exemplo, minimizar o tempo de entrega vs. minimizar a exposição do AGV a zonas de risco de vibração/guia próximas a `CEL-101`), deixa de existir um único caminho ótimo isolado, surgindo o conceito de **Fronteira de Pareto**: o conjunto de todas as rotas **não-dominadas** (aquelas para as quais é impossível melhorar um indicador sem degradar pelo menos outro). Uma abordagem prática no SCADA consiste em combinar os objetivos em uma função de custo escalar ponderada $W_{\text{composto}} = \alpha_1 w_{\text{dist}} + \alpha_2 w_{\text{tempo}} + \alpha_3 w_{\text{risco}}$ ajustada pelo modo operacional vigente.

---

## 3. Três Grafos Complementares para o Mesmo Layout Fabril

Para representar com fidelidade todas as regras de engenharia da planta ilustrada em [Grafo_Logitica.jpeg](./Grafo_Logitica.jpeg), estruturamos três redes sobrepostas:

| Grafo (Camada) | Conjunto de Vértices ($V_\alpha$) | Arestas Dirigidas ($E_\alpha$) | Ponderação ($W_\alpha$) | Pergunta de Engenharia Respondida |
| --- | --- | --- | --- | --- |
| **$G_M$ — Fluxo de Materiais (DAG)** | $19$ nós: portaria, balança, Galpão A, 5 boxes/tanques, moega, dosagem, moinho, usinagem CNC, paletizadora, ensaque, 3 estoques AGV e docas | $23$ transferências físicas/industriais de transformação | Distância interna equivalente de transporte (m) | *Como um insumo bruto recebido na portaria se transforma e chega à doca como produto acabado?* |
| **$G_V$ — Circulação de Veículos e AGVs** | $8$ macro-nós viários (portaria, balanças, pátio, Galpão A, Processo, Galpão B, docas) acoplados às $6$ estações do AGV (`ST-01` a `DEP-401`) | Vias de rolamento de caminhões, empilhadeiras e corredores `TAG-01` a `TAG-08` do AGV | Distância real de rolamento viário (m) | *Qual rota física o veículo ou AGV Visão-Computacional pode percorrer com segurança?* |
| **$G_E$ — Alocação de Estoque** | Linhas de paletização, endereços de *racks* no Galpão B (`DEP-401`) e docas de carregamento | Regras de endereçamento FIFO/FEFO e separação (*picking*) | Custo de manuseio ou tempo de empilhamento (s) | *Em qual posição estocar e de qual lote retirar cada formulação AGV/Lote Industrial C3?* |

---

## 4. Grafo Dirigido do Fluxo de Materiais ($G_M$ — 19 Nós e 23 Arestas)

Definimos formalmente a camada de transformação produtiva como o DAG ponderado:

$$G_M = (V_M, E_M, w_M), \qquad |V_M| = 19,\quad |E_M| = 23,\quad w_M: E_M \rightarrow \mathbb{R}_{\geq 0}$$

A topologia completa de $G_M$, com seus $19$ vértices e $23$ arestas ponderadas (em metros estimados de transferência), é representada no diagrama a seguir:

```mermaid
flowchart LR
    P["Portaria"] -->|25m| B["Balança de entrada"]
    B -->|40m| A["Recebimento / Galpão A"]
    A -->|18m| U["Box: Chassi e Eixos"]
    A -->|20m| F["Box: Motores e Redutores"]
    A -->|22m| K["Box: Baterias LiFePO4"]
    A -->|25m| O["Box: Sensores e Chicotes"]
    A -->|28m| T["Estoque de Controladores"]
    U -->|35m| M["Triagem de Subconjuntos"]
    F -->|32m| M
    K -->|30m| M
    O -->|38m| M
    T -->|45m| D["Buffer de Kitting AGV"]
    M -->|40m| D
    D -->|25m| X["Célula de Pré-Montagem"]
    X -->|30m| G["Usinagem CNC"]
    G -->|28m| S["Bancada de Teste e Calibração"]
    S -->|35m| E["Estação de Paletização"]
    E -->|22m| N1["Estoque Lote Padrão A1"]
    E -->|24m| N2["Estoque Lote Especial B2"]
    E -->|26m| N3["Estoque Lote Industrial C3"]
    N1 -->|30m| C["Docas de expedição"]
    N2 -->|28m| C
    N3 -->|32m| C
```

As arestas de `Portaria` até `Recebimento / Galpão A` representam a entrada física e pesagem do lote de matéria-prima. A partir do Galpão A, as arestas modelam o escoamento produtivo interno pelos equipamentos de processo até a consolidação nos estoques do Galpão B e despacho nas `Docas de expedição`.

### 4.1. Correspondência entre os Insumos, o Processo e a Malha do AGV (Setor 300)

| Insumo / Etapa Produtiva | Vértice em $G_M$ | Estação Acoplada do AGV ($G_V$) | Papel Integrado na Automação da Planta |
| --- | --- | --- | --- |
| Recepção de caminhões de insumos | `Recebimento / Galpão A` | `DOC-101` (Doca Recebimento) | Conferência inicial de chegada e despacho para o almoxarifado via `TAG-03` |
| Ureia (N), Fosfato (P), KCl (K) | `Box: Chassi e Eixos`, `Box: Motores e Redutores`, `Box: Baterias LiFePO4` | `ALM-201` (Almoxarifado) | Alimentação sólida da `Triagem de Subconjuntos` ($30\text{--}35\text{ m}$) e coleta de insumos pelo AGV |
| Matéria orgânica e micronutrientes | `Box: Sensores e Chicotes` | `ALM-201` / `AMO-301` | Insumos para linha Lote Industrial C3 Premium; triagem de qualidade em `AMO-301` via `TAG-04` |
| Aditivos e condicionadores líquidos | `Estoque de Controladores` | `AMO-301` (Posto Amostragem) | Bombeamento direto aos `Buffer de Kitting AGV` ($45\text{ m}$, sem passar pela moega de sólidos) |
| Reação industrial e usinagem CNC | `Usinagem CNC` / `Moinho` | `CEL-101` (Célula de Montagem Industrial) | Coleta robotizada de amostras em processo pelo braço `A-301` (Eixo Y) sob supervisão de `AT-201` |
| Estoques de Produtos Prontos | `Estoque Lote Padrão A1`, `10-10-10`, `Lote Industrial C3` | `DEP-401` (Depósito Final) | Armazenamento paletizado no Galpão B e expedição nas `Docas de expedição` |

---

## 5. Grafo de Circulação de Veículos e AGVs ($G_V$)

Enquanto $G_M$ é estritamente acíclico (não se devolve adubo ensacado para a moega de matéria-prima), a camada de tráfego veicular $G_V$ precisa permitir que caminhões deixem a fábrica pela portaria e que o **AGV Visão-Computacional** retorne do depósito `DEP-401` para a base `ST-01` (via `TAG-08`), além de possuir vias internas bidirecionais para manobra de empilhadeiras e AGVs entre os galpões:

```mermaid
flowchart LR
    P["Portaria"] -->|30m| BI["Balança de entrada"]
    BI <-->|55m| R["Pátio de recebimento"]
    R <-->|35m| GA["Galpão A (DOC-101 / ALM-201)"]
    GA <-->|60m| PR["Área de processo (ST-01 / AMO-301 / CEL-101)"]
    PR <-->|50m| GB["Galpão B (DEP-401)"]
    GB <-->|40m| D["Docas de expedição"]
    D -->|45m| BS["Balança de saída"]
    BS -->|35m| P
```

### 5.1. O Anel Viário como Ciclo Dirigido e Acoplamento com o TSP

Observe que $G_V$, ao contrário de $G_M$, **possui ciclos dirigidos por exigência funcional**: o anel viário externo `Portaria -> Balança de entrada -> Pátio de recebimento -> Galpão A -> Área de processo -> Galpão B -> Docas de expedição -> Balança de saída -> Portaria` soma $30 + 55 + 35 + 60 + 50 + 40 + 45 + 35 = \mathbf{350.0\text{ m}}$, permitindo que qualquer veículo logístico complete o ciclo de atendimento e retorne ao ponto inicial. No nível micro-logístico interno (entre `Galpão A`, `Área de processo` e `Galpão B`), esse anel se acopla diretamente ao ciclo do AGV estudado nas Aulas 11 a 17: quando o AGV precisa percorrer todas as estações internas para amostragem e retornar a `ST-01`, o problema reduz-se exatamente ao Ciclo Hamiltoniano ótimo resolvido com *Nearest Neighbor* + 2-Opt na Aula 17 ($135.62\text{ m}$).

---

## 6. Exemplo Resolvido

**Pergunta:** Calcule o caminho mínimo global de `Portaria` até `Docas de expedição` no grafo de materiais $G_M$ usando o Algoritmo de Dijkstra e explique matematicamente por que a rota ótima passa por `Estoque de Controladores` e `Estoque Lote Especial B2` ($321.0\text{ m}$), em vez de passar por qualquer um dos boxes de insumos sólidos (ureia, fosfato, KCl ou orgânicos). Esse resultado significa que podemos fabricar AGV sólido usando apenas tanques líquidos?

**Resolução:**
1. **Cálculo algébrico dos subcaminhos em $G_M$:**
   * Trecho inicial comum: `Portaria -> Balança de entrada` ($25\text{ m}$) + `Balança de entrada -> Recebimento / Galpão A` ($40\text{ m}$) $= \mathbf{65.0\text{ m}}$.
   * De `Recebimento / Galpão A` até `Buffer de Kitting AGV`, existem $5$ ramos paralelos:
     * Via `Box: Chassi e Eixos`: $18 + 35\text{ (Moega)} + 40\text{ (Dosagem)} = 93.0\text{ m}$.
     * Via `Box: Motores e Redutores`: $20 + 32\text{ (Moega)} + 40\text{ (Dosagem)} = 92.0\text{ m}$.
     * Via `Box: Baterias LiFePO4`: $22 + 30\text{ (Moega)} + 40\text{ (Dosagem)} = 92.0\text{ m}$.
     * Via `Box: Sensores e Chicotes`: $25 + 38\text{ (Moega)} + 40\text{ (Dosagem)} = 103.0\text{ m}$.
     * Via `Estoque de Controladores` (alimentação direta por tubulação aos silos de dosagem, sem passar pela moega de sólidos): $28 + 45 = \mathbf{73.0\text{ m}}$.
   * Trecho central de processo (comum a todos os insumos):
     `Buffer de Kitting AGV -> Célula de Pré-Montagem` ($25\text{ m}$) + `Moinho -> Usinagem CNC` ($30\text{ m}$) + `Usinagem CNC -> Bancada de Teste e Calibração` ($28\text{ m}$) + `Paletizadora -> Estação de Paletização` ($35\text{ m}$) $= \mathbf{118.0\text{ m}}$.
   * De `Estação de Paletização` até `Docas de expedição`, existem $3$ ramos de estoque no Galpão B:
     * Via `Estoque Lote Padrão A1`: $22 + 30 = \mathbf{52.0\text{ m}}$.
     * Via `Estoque Lote Especial B2`: $24 + 28 = \mathbf{52.0\text{ m}}$ *(empate técnico em $52.0\text{ m}$)*.
     * Via `Estoque Lote Industrial C3`: $26 + 32 = 58.0\text{ m}$.
   * Somando os quatro blocos ótimos:
     $$C_{\min}(G_M) = 65.0 + 73.0 + 118.0 + 52.0 = \mathbf{308.0\text{ m}}$$
     *(Já para uma rota de insumo sólido específico, como `Box: Motores e Redutores` ou `Box: Baterias LiFePO4` até `Estoque Lote Especial B2`, o custo acumulado é $65.0 + 92.0 + 118.0 + 52.0 = \mathbf{327.0\text{ m}}$, ou partindo diretamente de `Box: Motores e Redutores` até `Docas de expedição` sem o trecho de portaria: $32 + 40 + 118 + 52 = \mathbf{242.0\text{ m}}$).*

2. **Interpretação de Engenharia de Processos:**
   * O fato de a rota topológica mais curta entre `Recebimento / Galpão A` e `Buffer de Kitting AGV` passar por `Estoque de Controladores` ($73.0\text{ m}$ vs. $92.0\text{ m}$ via KCl/fosfato) **não significa** que os tanques líquidos substituem os macronutrientes sólidos AGV! Na produção real de um lote de `Lote Especial B2`, o processo exige a **convergência simultânea (operador lógico `AND` nos Silos de Dosagem)** de Ureia, Fosfato, KCl e aditivos líquidos. Logo, enquanto o menor caminho indica a linha física mais curta, o tempo de prontidão para iniciar a batelada em `Buffer de Kitting AGV` é governado pelo **Caminho Crítico (maior caminho necessário entre os insumos da receita)**.

---

## 7. Atividades de Investigação

1. Execute o notebook e determine o caminho mínimo em $G_M$ partindo especificamente de cada um dos 5 pontos de estocagem do Galpão A (`Box: Chassi e Eixos`, `Box: Motores e Redutores`, `Box: Baterias LiFePO4`, `Box: Sensores e Chicotes` e `Estoque de Controladores`) até cada um dos 3 estoques de produto acabado no Galpão B.
2. Simule a indisponibilidade operacional (bloqueio por lotação máxima ou manutenção) da aresta `Estação de Paletização -> Estoque Lote Especial B2` em $G_M$. O que o algoritmo de Dijkstra retorna ao consultar uma rota específica para o `Estoque Lote Especial B2`? Como o grafo de estoque $G_E$ e o AGV em `DEP-401` devem tratar essa contingência?
3. No grafo de veículos $G_V$, altere a via `Galpão A <-> Área de processo` de mão dupla para mão única (`Galpão A -> Área de processo`). Verifique se ainda existe o ciclo global do anel viário `Portaria -> ... -> Portaria` ($350.0\text{ m}$) e explique qual movimento interno de retorno de empilhadeiras/AGVs passa a ser bloqueado.
4. Substitua os pesos em metros de $G_M$ pelo **tempo médio de residência/processamento** (em minutos) de cada etapa (por exemplo: paletizadora rotativo $= 45\text{ min}$, usinagem CNC $= 20\text{ min}$, correias $= 2\text{ min}$). Explique por que, sob a métrica de tempo, a comparação entre rotas alternativas muda drasticamente em relação à métrica puramente geométrica.
5. Insira um novo vértice `Área de Quarentena / Laboratório AMO-301` entre `Recebimento / Galpão A` e os boxes de insumos sólidos em $G_M$, exigindo que o AGV colete uma amostra com o braço `A-301` antes da descarga na moega. Verifique se a inserção desse vértice preserva a propriedade de **DAG** (existência de Ordenação Topológica pelo Algoritmo de Kahn) e escreva a condição lógica booleana que libera a aresta de saída da quarentena.

---

## 8. Entregável da Aula 18

* **Arquitetura `GrafoLogistico` Multicamada em Python:** Implementação completa do DAG de fluxo de materiais $G_M$ ($19$ vértices e $23$ arestas ponderadas), do grafo de circulação de veículos/AGVs $G_V$ e do grafo de endereçamento de estoque $G_E$, com validação dupla de aciclicidade (**Ordenação Topológica de Kahn** + **Prova de Ausência de Arestas de Retorno `BACK` via DFS**), cálculo de rotas ótimas via Dijkstra vs. Caminho Crítico `AND`, simulação de bloqueio/quarentena de lote via `AMO-301` e identificação automatizada de **Arestas Críticas (6 Pontes em série) e Vértices de Articulação (7 gargalos)** integrada ao layout [Grafo_Logitica.jpeg](./Grafo_Logitica.jpeg).