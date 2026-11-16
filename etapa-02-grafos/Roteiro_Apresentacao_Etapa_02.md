# 🎙️ Roteiro Oficial de Apresentação — Etapa 02: Teoria dos Grafos & Roteamento Logístico

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática: Sistema de Controle Visão-AGV (Modo *Follow-Me*, Inspeção e Inspeção de Qualidade Robótica)  
**Tempo Total Recomendado:** 10 a 12 minutos (~2 min 45 s por integrante)  
**Apoio Visual:** Portal Web Interativo (`docs/etapa-02-grafos.html`) + Notebooks Executáveis (`etapa-02-grafos/11 a 18`)

---

## 📋 Divisão Estratégica entre os 4 Integrantes

| Ordem | Integrante | Tempo Estimado | Escopo Técnico (Aulas & Slides) | Ação Visual na Tela |
| :---: | :--- | :---: | :--- | :--- |
| **1º** | **Luiz Fellipi Daniel Freire** | `00:00 – 02:45` *(2m45s)* | **Abertura + Aulas 11 e 12** *(Slides 01, 02 e 03)*: Transição da Etapa 01 para Grafos, Dígrafo Ponderado $G=(V,E,W)$, Lema do Aperto de Mãos, Matriz de Incidência $B$, Lei de Kirchhoff ($B\cdot\vec{Q}=\vec{S}$), Laplaciana $L=BB^T$ e Espaço de Ciclos. | Exibir **Slides 01, 02 e 03** em `docs/etapa-02-grafos.html#apresentacao` e tabelas ASCII dos Notebooks `11` e `12`. |
| **2º** | **Daniel de Souza Melo** | `02:45 – 05:30` *(2m45s)* | **Aulas 13 e 14** *(Slides 04 e 05)*: Busca em Largura (BFS — mínimo de manobras no Servo Eixo X) vs. Profundidade (DFS — contingência e ciclos), Vértices de Articulação (`AMO-301`), Algoritmo de Dijkstra (*Min-Heap*) para economia de bateria (`BT-201`) e limite de pesos negativos (Bellman-Ford). | Exibir **Slides 04 e 05** + saídas dos Notebooks `13` e `14`. |
| **3º** | **Vinicius Kody Murakami** | `05:30 – 08:15` *(2m45s)* | **Aulas 15 e 16** *(Slides 06 e 07)*: Desvio dinâmico de obstáculos em malha fechada ($W\to\infty$) integrado a `CAM-102` e `AT-201`, Pontes de Tarjan (`TAG-04`) e *Trip* SIS IEC 61511; Inspeção Euleriana de corredores (Teorema de Euler, Carteiro Chinês e Algoritmo de Hierholzer). | Exibir **Slides 06 e 07** + saídas dos Notebooks `15` e `16`. |
| **4º** | **Vinicius Resende** | `08:15 – 11:30` *(3m15s)* | **Aulas 17 e 18 + Demo Ao Vivo** *(Slides 08, 09, 10 + Emulador)*: Roteamento Hamiltoniano / TSP (*Nearest Neighbor* vs. *2-Opt* poupando $20\text{ m}$ / $12,85\%$ de bateria) com coleta pelo Braço `A-301`; Redes Multicamada $\mathcal{M}=(G_M,G_V,G_E)$ e Ordenação Topológica de Kahn (DAG); **Demonstração Ao Vivo do Emulador SCADA-Graph**. | Exibir **Slides 08, 09 e 10** e operar ao vivo o **Emulador AGV** (`docs/etapa-02-grafos.html#simulador`). |

---

## 🗣️ PARTE 1: Luiz Fellipi Daniel Freire (`00:00 – 02:45`)
**Tema:** Contextualização Mecatrônica do Visão-AGV, Modelagem em Dígrafo Ponderado (Aula 11) e Balanço Matricial de Tráfego (Aula 12)  
**Tela:** Abrir `docs/etapa-02-grafos.html` nos **Slides 01, 02 e 03**.

### Roteiro de Fala Sugerido:

> **[Slide 01 — Abertura | 00:00 – 00:45]**  
> "Olá professor, olá pessoal. Dando continuidade ao projeto **SCADA-Core Automática: Sistema de Controle Visão-AGV**, na Etapa 01 nós garantimos a segurança local do nosso veículo autônomo guiado por visão computacional (MobileNet V2 em modo *Follow-Me*). Lá, mapeamos os sensores embarcados e os 3 eixos de atuação convertidos do controle de voo para o chassi terrestre: o **Eixo Z** no motor DC de tração `M-301`, o **Eixo X** no servo motor de esterçamento das rodas e o **Eixo Y** no atuador linear do braço robótico de inspeção de qualidade robótica `A-301`.  
> Agora, na **Etapa 02**, o nosso desafio sobe de escala: como fazer o AGV navegar de forma autônoma, eficiente e tolerante a falhas pelos corredores da planta logística de manufatura automatizada? Para isso, substituímos listas estáticas de coordenadas pela **Teoria dos Grafos**."

> **[Slide 02 — Aula 11: Modelagem e Lema do Aperto de Mãos | 00:45 – 01:45]**  
> "Na **Aula 11**, formalizamos a planta como um **Dígrafo Ponderado** $G = (V, E, W)$.  
> O conjunto de vértices $V$ possui $|V| = 6$ estações operacionais estratégicas: a Base de Recarga `ST-01`, a Doca de Insumos `DOC-101`, o Almoxarifado Industrial `ALM-201`, o Laboratório de Amostragem `AMO-301`, o Célula de Montagem de Neutralização `CEL-101` e o Depósito de Expedição `DEP-401`.  
> Já o conjunto $E$ possui $|E| = 8$ corredores dirigidos, identificados pelas tags `TAG-01` a `TAG-08`, cujos pesos $W(e)$ representam a extensão física em metros — de $10\text{ m}$ até $30\text{ m}$ — que impacta diretamente a descarga da bateria monitorada pelo sensor `BT-201`.  
> Computacionalmente, estruturamos a **Matriz de Adjacência Ponderada $W$ ($6\times 6$)** adotando rigorosamente $0,0$ na diagonal principal e $\infty$ (`float('inf')`) para pares sem corredor direto.  
> Além disso, implementamos no Notebook 11 a auditoria automática do cadastro da malha pelo **Lema do Aperto de Mãos Dirigido**:
> $$\sum_{v \in V} \deg^+(v) = \sum_{v \in V} \deg^-(v) = |E| = 8$$
> Somando os graus de saída e de entrada de todas as 6 estações, comprovamos via `assert` que não existem corredores órfãos ou referências corrompidas no banco de dados do supervisório."

> **[Slide 03 — Aula 12: Matriz de Incidência e Balanço de Tráfego | 01:45 – 02:45]**  
> "Avançando para a **Aula 12**, modelamos a relação vértice-aresta através da **Matriz de Incidência $B \in \{-1, 0, +1\}^{6 \times 8}$**, onde $-1$ indica partida do corredor, $+1$ chegada e $0$ não-incidência. Como todo corredor sai de uma estação e chega em outra, a soma de cada coluna de $B$ é identicamente nula.  
> Fisicamente, isso traduz a **Primeira Lei de Kirchhoff aplicada ao tráfego da frota**:
> $$B \cdot \vec{Q} = \vec{S}$$
> Onde $\vec{Q}$ é o vetor de fluxo de AGVs por hora nos 8 corredores e $\vec{S}$ é o vetor de saldo nodal. No Notebook 12, validamos dois cenários:  
> 1. No **regime estacionário em circuito fechado** ($\vec{Q} = [4, 6, 4, 10, 6, 4, 6, 10]^T$), o produto $B \cdot \vec{Q}$ resulta no vetor nulo $\vec{S} = \vec{0}$, provando que nenhum robô se perde ou acumula nos cruzamentos.  
> 2. No **regime de amostragem com retenção** ($\vec{Q} = [4, 6, 4, 10, 6, 4, 4, 8]^T$), obtemos $\vec{S} = [-2, 0, 0, 0, +2, 0]^T$, detectando algebricamente que a base `ST-01` despacha liquidamente $2\text{ AGVs/h}$ ($-2$) que ficam retidos em fila de coleta com o braço `A-301` no célula `CEL-101` ($+2$).  
> Por fim, extraímos a **Matriz Laplaciana $L = B B^T$** e demonstramos que, como o grafo é conexo com $n=6$ nós e $m=8$ arestas, o posto é $\text{rank}(B) = n - 1 = 5$ e a dimensão do espaço de ciclos (número ciclomático) é $\nu = m - n + 1 = 3$ ciclos fundamentais independentes. Passo agora a palavra ao Daniel."

---

## 🗣️ PARTE 2: Daniel de Souza Melo (`02:45 – 05:30`)
**Tema:** Algoritmos de Busca BFS/DFS, Vértices de Articulação (Aula 13) e Roteamento Dinâmico com Dijkstra (Aula 14)  
**Tela:** Avançar para os **Slides 04 e 05** em `docs/etapa-02-grafos.html#apresentacao`.

### Roteiro de Fala Sugerido:

> **[Slide 04 — Aula 13: BFS vs. DFS e Vértices de Articulação | 02:45 – 04:10]**  
> "Obrigado, Luiz. Na **Aula 13**, investigamos como o motor do SCADA explora topologicamente a malha em tempo linear $O(|V| + |E|)$ usando **Busca em Largura (BFS)** e **Busca em Profundidade (DFS)**.  
> A **BFS**, baseada em fila FIFO, explora o galpão por camadas concêntricas de distância em arestas. No contexto mecânico do nosso AGV, minimizar o número de arestas significa **minimizar o número de cruzamentos e paradas**, reduzindo o acionamento do **Servo Motor de Esterçamento no Eixo X** e as rampas de frenagem/aceleração do motor `M-301`. Partindo de `ST-01` até `DEP-401`, a BFS garante a rota ótima de apenas **3 saltos** (`ST-01 -> ALM-201 -> AMO-301 -> DEP-401`), exigindo apenas 2 manobras de curva.  
> Já a **DFS**, operando com pilha LIFO e *backtracking*, é utilizada para mapear exaustivamente todas as **4 rotas simples de contingência** entre a Base e o Depósito, além de classificar as arestas — identificando o corredor de retorno `TAG-08` (`DEP-401 -> ST-01`) como uma **aresta de retorno (*back edge*)** que fecha o ciclo operacional da planta.  
> No Notebook 13, fizemos um teste crucial de segurança bloqueando estações em tempo real com complexidade $O(1)$ via estrutura `set`:  
> - Quando interditamos `DOC-101` ou `CEL-101` (por exemplo, durante manutenção), o algoritmo encontra imediatamente rotas alternativas seguras.  
> - Porém, quando bloqueamos `AMO-301` (ou `ALM-201`), a busca retorna `None`! Isso comprova na prática que `AMO-301` e `ALM-201` são **Vértices de Articulação (*Cut Vertices*)**: sua indisponibilidade separa o grafo em componentes desconexos e aciona imediatamente o intertravamento de parada segura do motor `M-301`."

> **[Slide 05 — Aula 14: Algoritmo de Dijkstra e Energia da Bateria | 04:10 – 05:30]**  
> "Na **Aula 14**, passamos da contagem de paradas para a minimização da distância física real em metros utilizando o **Algoritmo de Dijkstra** implementado com Fila de Prioridade **Min-Heap (`heapq`)**, com complexidade $O((|V| + |E|)\log |V|)$.  
> O objetivo direto de engenharia aqui é preservar o estado de carga (SoC) da bateria monitorada pelo transmissor `BT-201`.  
> Um detalhe didático muito interessante que demonstramos no rastreamento passo a passo do *Min-Heap* no Notebook 14 ocorre logo na saída da base `ST-01`: o corredor para a Doca `DOC-101` é mais curto ($10\text{ m}$) do que o corredor para o Almoxarifado `ALM-201` ($12\text{ m}$). Por isso, `DOC-101` é extraído do *Min-Heap* primeiro! Contudo, ao aplicar a operação de relaxação:
> $$d[v] = \min\big(d[v],\; d[u] + W(u,v)\big)$$
> na aresta `DOC-101 -> ALM-201` ($10 + 15 = 25\text{ m}$), o algoritmo verifica que $25\text{ m} > 12\text{ m}$, rejeita o atalho ilusório pela Doca e consolida o caminho ótimo global `ST-01 -> ALM-201 -> AMO-301 -> DEP-401` com **exatos $46,0\text{ m}$**.  
> Também formalizamos no memorial por que o Dijkstra exige **pesos estritamente não-negativos** ($W \ge 0$): caso a planta possuísse rampas em declive onde o freio regenerativo do AGV recarregasse a bateria (gerando um custo energético líquido negativo na aresta), a premissa gulosa dos nós já fechados falharia, sendo obrigatório substituir o Dijkstra pelo **Algoritmo de Bellman-Ford** em $O(|V|\cdot|E|)$. Passo agora a palavra para o Vinicius Kody."

---

## 🗣️ PARTE 3: Vinicius Kody Murakami (`05:30 – 08:15`)
**Tema:** Desvio Automático de Obstáculos e Pontes SIS (Aula 15) e Inspeção Euleriana de Malhas (Aula 16)  
**Tela:** Avançar para os **Slides 06 e 07** em `docs/etapa-02-grafos.html#apresentacao`.

### Roteiro de Fala Sugerido:

> **[Slide 06 — Aula 15: Desvio Automático de Obstáculos e Pontes de Tarjan | 05:30 – 06:55]**  
> "Obrigado, Daniel. Na **Aula 15**, integramos diretamente a lógica de segurança da Etapa 01 com o roteamento dinâmico em grafos variantes no tempo $G_t = (V, E, W_t)$.  
> Quando o AGV está trafegando no modo *Follow-Me* ou autônomo e o algoritmo de visão `CAM-102` detecta um obstáculo invadindo a área crítica da *bounding box* ($d_1 = 1$), ou quando o detector eletroindustrial `AT-201` acusa vazamento de desalinhamento de guia acima de $25\text{ ppm}$ ($g_1 = 1$) em um corredor, o CLP embarcado não destrói nem realoca a matriz na memória — o que seria perigoso em tempo real. Em vez disso, aplicamos a **reponderação instantânea**:
> $$W(u, v) \leftarrow \infty$$
> e disparamos o recálculo via Dijkstra. No Notebook 15, comprovamos três cenários operacionais:  
> 1. **Cenário 1 (Obstrução no corredor direto `TAG-06`: `AMO-301 -> DEP-401`):** Como a sub-rede final possui 2-aresta-conectividade, o algoritmo isola `TAG-06` e redireciona o AGV pelo Célula `CEL-101`, elevando a rota de $46,0\text{ m}$ para $75,0\text{ m}$.  
> 2. **Cenário 2 (Interdição em `TAG-02`: `ST-01 -> ALM-201`):** O AGV desvia automaticamente pela Doca `DOC-101`, cumprindo $59,0\text{ m}$. Em ambos os casos, o tempo de decisão medido foi inferior a **$0,2\text{ ms}$** — milhares de vezes mais rápido que o tempo de frenagem mecânica do motor `M-301` ($0,5\text{ a } 2,0\text{ s}$), atendendo com folga à norma **IEC 61511**.  
> 3. **Cenário 3 (Falha em Ponte Estrutural):** Aplicando o critério do **Algoritmo de Tarjan** ($\text{low}[v] > \text{disc}[u]$), auditamos a malha e identificamos duas **pontes críticas**: `TAG-04` (`ALM-201 -> AMO-301`) e `TAG-08` (`DEP-401 -> ST-01`). Quando simulamos um bloqueio de corredor / vibração em `TAG-04`, o Dijkstra retorna distância $\infty$ e o SCADA aciona imediatamente o **Trip de Emergência**: corta o PWM de `M-301` e dispara a sirene `ALM-301`."

> **[Slide 07 — Aula 16: Problemas Eulerianos e Carteiro Chinês | 06:55 – 08:15]**  
> "Na **Aula 16**, mudamos a pergunta: para realizar a manutenção preditiva do galpão — aferindo todos os marcadores RFID no piso e escaneando fissuras — o AGV precisa percorrer **100% dos corredores (arestas) exatamente uma vez**. Esse é o clássico problema dos **Circuitos Eulerianos**, originado nas Sete Pontes de Königsberg por Euler em 1736.  
> Pelo **Teorema de Euler**, um grafo conexo não-dirigido só admite circuito euleriano se **todos os seus vértices tiverem grau par**.  
> Ao auditar a nossa malha base no Notebook 16, descobrimos que apenas `DOC-101` e `CEL-101` possuem grau par ($2$), enquanto **4 estações possuem grau ímpar ($3$)**: `ST-01`, `ALM-201`, `AMO-301` e `DEP-401`.  
> Para resolver esse impasse sem desperdiçar bateria, aplicamos o **Problema do Carteiro Chinês (Kwan Mei-Ko, 1962)**: testamos os 3 emparelhamentos perfeitos possíveis entre os 4 nós ímpares e provamos que o emparelhamento de custo mínimo consiste em duplicar apenas os corredores `TAG-02` ($12\text{ m}$) e `TAG-06` ($14\text{ m}$), acrescentando apenas $26\text{ m}$ aos $144\text{ m}$ originais (total de **$170,0\text{ m}$**). Com todos os graus agora pares ($2$ ou $4$), executamos o **Algoritmo de Hierholzer** baseado em pilha explícita em tempo linear $O(|E|)$, garantindo a varredura completa do galpão. Passo agora a palavra ao Vinicius Resende para as Aulas 17 e 18 e a demonstração ao vivo do nosso emulador."

---

## 🗣️ PARTE 4: Vinicius Resende (`08:15 – 11:30`)
**Tema:** Roteamento Hamiltoniano / TSP com 2-Opt (Aula 17), Logística Multicamada & DAG de Kahn (Aula 18) e Demonstração Ao Vivo do Emulador  
**Tela:** Avançar para os **Slides 08, 09 e 10** e, em seguida, rolar até o **Emulador Logístico (`#simulador`)** em `docs/etapa-02-grafos.html`.

### Roteiro de Fala Sugerido:

> **[Slide 08 — Aula 17: Ciclo Hamiltoniano, TSP e Refinamento 2-Opt | 08:15 – 09:20]**  
> "Obrigado, Kody. Na **Aula 17**, resolvemos a missão de inspeção de qualidade robótica: o AGV deve partir da base `ST-01`, visitar **cada uma das estações (vértices) exatamente uma vez** para coletar amostras nos tanques com o braço robótico `A-301`, e retornar à base percorrendo a menor distância total.  
> Ao contrário do circuito euleriano que é resolvido em tempo linear $O(|E|)$, encontrar o menor **Ciclo Hamiltoniano** é o **Problema do Caixeiro-Viajante (TSP)**, um problema **NP-difícil** cuja força bruta cresce em $O(n!)$.  
> No Notebook 17, implementamos uma arquitetura em dois estágios sobre as coordenadas métricas das 6 estações do galpão:  
> 1. Primeiro, a heurística gulosa **Nearest Neighbor ($O(n^2)$)** parte de `ST-01 (0,0)` e salta imediatamente para o vizinho mais próximo `DEP-401 (15,0)` ($15\text{ m}$), sendo forçada depois a cruzar diagonalmente o galpão até `DOC-101 (0,20)`. Isso gera uma rota com **cruzamento geométrico** no chão de fábrica, totalizando **$155,62\text{ m}$**.  
> 2. Em seguida, aplicamos o algoritmo de busca local **2-Opt (Croes, 1958)** em $O(n^3)$, que testa inversões de sub-segmentos `rota[i:j+1][::-1]`. Pela **desigualdade triangular**, o 2-Opt detecta e desfaz o cruzamento, reordenando o ciclo para `ST-01 -> DOC-101 -> ALM-201 -> AMO-301 -> CEL-101 -> DEP-401 -> ST-01` e caindo para **$135,62\text{ m}$** — uma **economia exata de $20,00\text{ m}$ ($12,85\%$ de redução no consumo de bateria por ciclo)**! Além disso, em cada vértice visitado, o código valida o intertravamento da Etapa 01 ($a_1 \rightarrow \neg m_1$): o motor de tração `M-301` zera ($m_1=0$) antes que o atuador linear `A-301` ($a_1=1$) se estenda para coletar a amostra."

> **[Slides 09 e 10 — Aula 18: Redes Multicamada e DAG com Algoritmo de Kahn | 09:20 – 10:15]**  
> "Na **Aula 18**, integramos toda a planta de manufatura e logística AGV através de uma **Rede Multicamada** $\mathcal{M} = (G_M, G_V, G_E)$:  
> - Enquanto a camada física de veículos $G_V$ contém ciclos para permitir o retorno dos AGVs à base, a camada lógica de transformação de materiais $G_M$ (composta por 19 nós e 23 arestas ponderadas, desde a Portaria e os 5 Boxes do Galpão A até a Moega, Célula de Montagem, Usinagem CNC, Secagem e os 3 Estoques AGV no Galpão B) é obrigatoriamente um **Grafo Acíclico Dirigido (DAG)**, pois a usinagem CNC e a montagem robotizada possuem precedência produtiva estrita.  
> - No Notebook 18, implementamos o **Algoritmo de Kahn (1962)** em $O(|V|+|E|)$, que remove iterativamente nós com grau de entrada zero ($\deg^- = 0$) para auditar a **Ordenação Topológica** da produção: se qualquer ordem de serviço tentar despachar o AGV para recolher produto acabado antes da etapa de reação ou usinagem CNC, ou se houver um ciclo espúrio no cadastro, o motor bloqueia a ordem imediatamente."

> **[Demonstração Prática Ao Vivo no Emulador (`#simulador`) | 10:15 – 11:30]**  
> *(Rolar a página `docs/etapa-02-grafos.html` até o painel **VISÃO-AGV: EMULADOR DE NAVEGAÇÃO & MALHA LOGÍSTICA**)*  
> "Para consolidar todas as entregas, adaptamos integralmente o nosso **Emulador Ciberfísico em JavaScript e SVG** aqui no portal do projeto:  
> 1. *(Clicar em **🟢 Cenário 1: Trajeto Nominal**)*: Vejam que o simulador calcula via Dijkstra a rota nominal `ST-01 ➔ ALM-201 ➔ AMO-301 ➔ DEP-401` com **$46\text{ m}$** em fração de milissegundo, mantendo os sensores `CAM-101`, `CAM-102` e `AT-201` em estado seguro e o motor `M-301` em tração PWM.  
> 2. *(Clicar em **🔴 Cenário 2: Obstáculo no Corredor Direto**)*: Ao injetar um obstáculo detectado pela *bounding box* de `CAM-102` no corredor direto `TAG-06`, o peso vai a $\infty$ e o AGV desvia automaticamente pelo Célula `CEL-101` (**$75\text{ m}$**) sem interromper a operação.  
> 3. *(Clicar em **⚡ Cenário 3: Bloqueio no Almoxarifado**)*: Bloqueando `TAG-02`, o AGV recalcula a rota secundária via `DOC-101` (**$59\text{ m}$**). E se clicarmos diretamente sobre a **ponte crítica `TAG-04`** no mapa *(clicar na linha `TAG-04` entre `ALM-201` e `AMO-301`)*, o sistema detecta a ruptura de ponte estrutural ($\infty$) e aciona o **Trip SIS IEC 61511**, travando `M-301` e disparando a sirene `ALM-301`!  
> 4. *(Clicar em **🚜 Cenário 4: Rota de Coleta Múltipla TSP 2-Opt** e depois em **🔍 Cenário 5: Varredura Completa Hierholzer**)*: Por fim, temos a simulação animada da coleta múltipla pelo algoritmo **2-Opt ($135,6\text{ m}$, ganho de $13\%$)** acionando o braço `A-301` nas paradas, a varredura euleriana completa de **$170\text{ m}$** via **Hierholzer**, e a validação da ordem produtiva pelo **Algoritmo de Kahn** *(clicar em **📦 Validar DAG Material**)*.  
> Com isso, encerramos a apresentação da Etapa 02 do Grupo 1 e estamos à disposição para perguntas!"

---

## 🛡️ Guia Rápido de Defesa (Perguntas Prováveis do Professor)

1. **"Por que usar `float('inf')` em vez de `0` para representar ausência de corredor na Matriz de Pesos $W$?"**
   * **Resposta:** Porque no problema de caminho mínimo, peso $0$ significa uma transição gratuita (custo zero, que é a distância de um nó para si mesmo na diagonal principal $W[i,i]=0$). Se colocássemos $0$ fora da diagonal, o algoritmo de Dijkstra interpretaria que existe um "teletransporte gratuito" entre estações desconectadas! O valor $\infty$ é o elemento neutro da operação $\min(a, b)$ usada na relaxação.
2. **"Qual a diferença prática entre usar BFS (Aula 13) e Dijkstra (Aula 14) no AGV de vocês?"**
   * **Resposta:** A BFS ignora os comprimentos em metros e minimiza o **número de arestas (paradas/cruzamentos)**, o que reduz o número de manobras angulares do **Servo Motor no Eixo X**. Já o Dijkstra minimiza a **distância física acumulada em metros**, o que minimiza o consumo de energia da bateria (`BT-201`) pelo **Motor de Tração `M-301` no Eixo Z**.
3. **"Por que o corredor `ALM-201 -> AMO-301` (`TAG-04`) causa parada de emergência quando bloqueado na Aula 15?"**
   * **Resposta:** Porque `TAG-04` é uma **ponte (*bridge*)** (1-aresta-conexa): ela não pertence a nenhum ciclo direcionado que leve do setor inicial ao setor final sem passar por ela. Pelo critério de Tarjan ($\text{low}[v] > \text{disc}[u]$), sua remoção divide a malha e torna o destino inalcançável ($d = \infty$), exigindo que o Sistema Instrumentado de Segurança (SIS) acione o *Trip* do motor `M-301`.
4. **"Como vocês resolveram o fato de a malha original ter 4 vértices de grau ímpar na Aula 16?"**
   * **Resposta:** Pelo Teorema de Euler, uma malha com 4 vértices de grau ímpar (`ST-01`, `ALM-201`, `AMO-301`, `DEP-401`) não admite circuito euleriano direto. Aplicamos a modelagem do **Problema do Carteiro Chinês**: calculamos o emparelhamento perfeito de custo mínimo entre os 4 nós ímpares e duplicamos os dois menores corredores (`TAG-02` de $12\text{ m}$ e `TAG-06` de $14\text{ m}$), tornando todos os graus pares com o menor acréscimo possível ($+26\text{ m}$) para então rodar o Algoritmo de Hierholzer em $O(|E|)$.
5. **"Por que o 2-Opt conseguiu reduzir em $20\text{ m}$ a rota do Nearest Neighbor na Aula 17?"**
   * **Resposta:** Porque o *Nearest Neighbor* é míope (guloso): na saída de `ST-01 (0,0)`, ele escolhe `DEP-401 (15,0)` ($15\text{ m}$) em vez de `DOC-101 (0,20)` ($20\text{ m}$), o que o obriga logo depois a cruzar o galpão em diagonal até `DOC-101`. O **2-Opt** detecta esse par de arestas que se cruzam e inverte o segmento intermediário; pela desigualdade triangular, descruzar duas diagonais em um quadrilátero convexo sempre reduz o perímetro total (de $155,62\text{ m}$ para $135,62\text{ m}$).
