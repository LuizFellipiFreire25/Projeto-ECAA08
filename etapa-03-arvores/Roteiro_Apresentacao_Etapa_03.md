# 🎙️ Roteiro Oficial de Apresentação — Etapa 03: Estruturas em Árvores Aplicadas ao Visão-AGV & SCADA-Core

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática: Sistema de Controle Visão-AGV (Planta Industrial & Navegação Autônoma)  
**Grupo 1:** Luiz Fellipi Daniel Freire • Daniel de Souza Melo • Vinicius Kody Murakami • Vinicius Resende  
**Tempo Total Recomendado:** 10 a 12 minutos (~3 min por integrante)  
**Apoio Visual:** Portal Web Interativo (`docs/etapa-03-arvores.html`) + Notebooks Executáveis (`etapa-03-arvores/aula_19` a `aula_27`)

---

## 📋 Divisão Estratégica entre os 4 Integrantes

| Ordem | Integrante | Tempo Estimado | Escopo Técnico (Aulas & Slides) | Ação Visual na Tela |
| :---: | :--- | :---: | :--- | :--- |
| **1º** | **Luiz Fellipi Daniel Freire** | `00:00 – 03:00` *(3m00s)* | **Abertura + Aulas 19 e 20** *(Slides 01, 02 e 03)*: Transição de Grafos Cíclicos (Etapa 02) para Árvores ($G$ conexo acíclico, $|E|=|V|-1$); **Aula 19 (Kruskal vs. Prim — MST)** para otimização de *pipe racks*, barramento SCADA e balizas RFID ($72\text{ m}$ no núcleo de 6 unidades e $139\text{ m}$ vs. $289\text{ m}$ nas 8 estações AGV = $-150\text{ m}$ / $-51,90\%$); **Aula 20 (Codificação de Huffman)** para compressão *lossless* de telemetria ($H(S)=0,6480$, $L=1,1850\text{ bits}$ vs. $5\text{ bits}$ = **$76,30\%$ de economia de banda** + quadro `CRC-16`). | Exibir **Slides 01, 02 e 03** em `docs/etapa-03-arvores.html#apresentacao` e tabelas dos Notebooks `19` e `20`. |
| **2º** | **Daniel de Souza Melo** | `03:00 – 06:00` *(3m00s)* | **Aulas 21 e 22** *(Slides 04, 05 e 06)*: **Aula 21 Parte A — Árvore Binária de Decisão (BDT)** no Sistema Instrumentado de Segurança (SIS / AGV) com altura fixa $h=5$ ($\mathcal{O}(1) < 10\text{ ms}$); **Aula 21 Parte B — Árvore Binária de Busca Auto-Balanceada (AVL)** no Historiador SCADA-Core ($BF \in \{-1,0,+1\}$, Rotações LL, RR, LR, RL em $\mathcal{O}(1)$ evitando degeneração $\mathcal{O}(N)$); **Aula 22 — RRT (*Rapidly-exploring Random Trees*)** para desvio cinemático contínuo em $\mathcal{C}_{\text{free}}$. | Exibir **Slides 04, 05 e 06** + diagramas da BDT, rotações AVL e trajetória RRT (Notebooks `21` e `22`). |
| **3º** | **Vinicius Kody Murakami** | `06:00 – 09:00` *(3m00s)* | **Aulas 23, 24 e 25** *(Slides 07, 08 e 09)*: **Aula 23 — Protocolos STP e RSTP (IEEE 802.1D / 802.1w)** eliminando *broadcast storms* na malha de Switches/Access Points Wi-Fi do AGV (*failover* $< 50\text{ ms}$); **Aula 24 — Árvore de Atingibilidade e Cobertura ($\omega$) em Redes de Petri** provando exclusão mútua ($M(p_{\text{cruz}})\le 1$) e ausência de *deadlock*; **Aula 25 — Behavior Trees ($50\text{ Hz}$)** com retorno ternário (`SUCCESS`, `FAILURE`, `RUNNING`). | Exibir **Slides 07, 08 e 09** + saídas dos Notebooks `23`, `24` e `25`. |
| **4º** | **Vinicius Resende** | `09:00 – 12:00` *(3m00s)* | **Aulas 26, 27 e 28 + Demo Ao Vivo** *(Slides 10, 11, 12 + Simulador)*: **Aula 26 — KD-Trees ($2\text{D}/3\text{D}$)** para busca de obstáculo mais próximo (*Nearest Neighbor*) na nuvem LiDAR em $\mathcal{O}(\log_2 N)$; **Aula 27 — Árvores de Decisão ID3 (Entropia/Ganho de Informação) e CART (Impureza de Gini)** para diagnóstico preditivo de motor `M-301` e bateria `BT-201`; **Aula 28 — Demonstração Ao Vivo dos 5 Modos do Simulador de Árvores**. | Exibir **Slides 10, 11 e 12** e operar ao vivo o **Simulador Multi-Modo de Árvores** (`docs/etapa-03-arvores.html#simulador`). |

---

## ⚠️ Lembretes de Ouro (Baseados no Feedback do Professor na Etapa 02)
1. **Sempre diferenciar valor absoluto (metros/bits) de porcentagem relativa (%):**
   - Na **Aula 19 (MST)**: na malha completa de 8 estações do AGV, o cabeamento cai de $289\text{ m}$ para $139\text{ m}$ $\implies$ **economia absoluta de $150\text{ metros}$**, o que representa **$51,90\%$ de redução percentual**. No núcleo de 6 unidades de processo, o comprimento ótimo é de **exatos $72\text{ metros}$** tanto por Kruskal quanto por Prim.
   - Na **Aula 20 (Huffman)**: a palavra de telemetria cai de $5,000\text{ bits}$ fixos para comprimento médio $L = 1,1850\text{ bits/símbolo}$ (com Entropia de Shannon $H(S) = 0,6480\text{ bits/símbolo}$) $\implies$ **economia absoluta de $3,815\text{ bits por pacote}$**, o que equivale a **$76,30\%$ de redução percentual de banda**.
2. **Conexão Física Dupla (Planta Industrial ISA-5.1 + Visão-AGV):**
   - Deixe claro que o nosso AGV (`Visão-AGV`) opera **dentro de uma planta industrial automatizada** (Setores 100, 200 e 300 com célula `CEL-101`, tanques `SUB-301`/`SUB-302` e sensores ISA-5.1 `LID-102`, `TT-301`, `VIB-201`, `BT-201`, `ESD-200/200`), acoplando a infraestrutura fixa da planta à navegação móvel do robô.
3. **Apoio Visual Direto no Simulador:**
   - Nunca tente explicar rotações AVL, construção de Huffman ou corte de ciclos de Kruskal "apenas falando": aponte diretamente para as árvores visuais nos slides e no simulador interativo!

---

## 🗣️ PARTE 1: Luiz Fellipi Daniel Freire (`00:00 – 03:00`)
**Tema:** Abertura da Etapa 03, Otimização de Infraestrutura com Kruskal e Prim (Aula 19) e Compressão de Telemetria com Huffman (Aula 20)  
**Tela:** Abrir `docs/etapa-03-arvores.html` nos **Slides 01, 02 e 03**.

### Roteiro de Fala Sugerido:

> **[Slide 01 — Abertura e Conceito de Árvore | 00:00 – 00:45]**  
> "Olá professor, olá colegas. Na Etapa 02, nós modelamos a planta e os corredores do nosso sistema **SCADA-Core / Visão-AGV** como grafos gerais com ciclos, essenciais para criar rotas alternativas de desvio.  
> Agora, na **Etapa 03 (Aulas 19 a 28)**, estudamos uma classe especial de grafos: as **Árvores**. Matematicamente, uma árvore $T = (V, E_T)$ é um **grafo conexo e estritamente acíclico**, onde para $|V|$ vértices existem exatamente $|E_T| = |V| - 1$ arestas e um único caminho simples entre quaisquer dois nós.  
> Na engenharia de controle e automação, remover os ciclos e organizar os dados hierarquicamente resolve três problemas críticos da nossa planta e do nosso AGV: **eliminar custos redundantes de cabeamento e tubulação**, **comprimir a telemetria sem perda de dados** e **garantir tomada de decisão e busca em tempo logarítmico $\mathcal{O}(\log N)$ ou constante $\mathcal{O}(1)$**."

> **[Slide 02 — Aula 19: Algoritmos de Kruskal e Prim (MST) | 00:45 – 01:55]**  
> "Começando pela **Aula 19**, aplicamos os algoritmos gulosos de **Kruskal** e **Prim** para determinar a **Árvore Geradora Mínima (MST — *Minimum Spanning Tree*)** da infraestrutura física que alimenta os setores de processo e as estações de recarga e balizas RFID do AGV.  
> - O **Algoritmo de Kruskal**, com complexidade $\mathcal{O}(|E| \log |E|)$, tem abordagem **orientada a arestas**: ordenamos todos os trechos possíveis em ordem crescente de distância e inserimos cada trecho apenas se ele não fechar ciclo, validado em tempo quase constante pela estrutura **Union-Find (*Disjoint Set*)** com compressão de caminho e união por *rank*.  
> - Já o **Algoritmo de Prim**, com complexidade $\mathcal{O}(|E| + |V| \log |V|)$, tem abordagem **orientada a vértices**: expandimos uma única arborescência contínua a partir do nó raiz usando uma fila de prioridades **Min-Heap**.  
> No Notebook 19, validamos duas escalas complementares:  
> 1. No **núcleo de 6 unidades de processo** (`SUB-301`, `SUB-302`, `CEL-101`, `BUF-303`, `USIN-201`, `PAL-201`), ambos selecionam exatamente $|V|-1 = 5$ arestas e convergem para o comprimento mínimo de **$72,0\text{ metros}$** (rejeitando as 4 arestas mais caras que fechariam ciclos).  
> 2. Na **malha expandida das 8 estações do Visão-AGV** (`ST-01` a `EXP-601`), onde a interligação bruta dos 13 corredores exigiria $289\text{ m}$ de eletrodutos e cabos, a MST conecta 100% das estações com apenas 7 trechos e **$139,0\text{ metros}$** — uma **economia absoluta de $150,0\text{ metros}$, o que corresponde a $51,90\%$ de redução de CAPEX**!  
> Além disso, destacamos o critério prático de engenharia: **Kruskal** é ideal na fase de projeto básico (*FEED*), quando analisamos a matriz global offline para orçar tubulações; já **Prim** é ideal para a **montagem eletromecânica em campo**, pois permite lançar o barramento SCADA continuamente a partir do painel central sem deixar trechos isolados durante a obra."

> **[Slide 03 — Aula 20: Codificação de Huffman na Telemetria SCADA/AGV | 01:55 – 03:00]**  
> "Na **Aula 20**, resolvemos o gargalo de largura de banda na transmissão contínua de telemetria (varreduras de $10\text{ a }50\text{ ms}$) entre o CLP/AGV e o servidor SCADA-Core usando a **Codificação de Huffman**.  
> Sem compressão, o vetor de estado dos 5 instrumentos críticos (`LID-102` Pressão, `TT-301` Temperatura, `VIB-201` Vibração/Guia, `BT-201` Nível/Bateria e `ESD-200` Emergência) exige uma palavra binária fixa de **5 bits** por pacote. Porém, como a planta e o AGV operam em regime nominal estável (`00000`) durante **$90,0\%$ do tempo**, enviar `00000` repetidamente desperdiça banda.  
> Construindo a **Árvore Binária de Huffman** de baixo para cima a partir das probabilidades operacionais, atribuímos apenas **1 bit (`0`)** ao estado nominal `00000` ($90\%$), **2 bits (`10`)** ao alerta transitório `00010` ($5\%$), **3 bits (`110`)** a `10000` ($2,5\%$), **4 bits (`1110`)** a `01000` ($1,5\%$) e **5 bits (`11110` e `11111`)** aos eventos raros de vazamento e parada de emergência ($0,9\%$ e $0,1\%$).  
> Comprovamos no Notebook 20 que a **Entropia Teórica de Shannon** da fonte é $H(S) = -\sum P(s_i)\log_2 P(s_i) = \mathbf{0,6480\text{ bits/símbolo}}$, e o comprimento médio de Huffman atinge **$L = 1,1850\text{ bits/símbolo}$**, respeitando o Teorema de Shannon ($H(S) \le L < H(S)+1$) e a Desigualdade de Kraft ($\sum 2^{-l_i} = 1$). Comparado aos $5\text{ bits}$ fixos, economizamos **$3,815\text{ bits por mensagem}$, o que representa exatos $76,30\%$ de redução de tráfego na rede**!  
> Para robustez industrial, encapsulamos o *payload* em um quadro com cabeçalho `0xA5`, campo de comprimento e **checksum `CRC-16`**: se um ruído eletromagnético inverter qualquer bit na linha, o `CRC-16` reprova o pacote e o SCADA mantém o último estado seguro. Passo agora a palavra ao Daniel."

---

## 🗣️ PARTE 2: Daniel de Souza Melo (`03:00 – 06:00`)
**Tema:** Árvore Binária de Decisão no SIS (Aula 21-A), Árvore AVL Auto-Balanceada no Historiador SCADA (Aula 21-B) e Planejamento Contínuo via RRT (Aula 22)  
**Tela:** Avançar para os **Slides 04, 05 e 06** em `docs/etapa-03-arvores.html#apresentacao`.

### Roteiro de Fala Sugerido:

> **[Slide 04 — Aula 21 Parte A: Árvore Binária de Decisão (BDT) no SIS e AGV | 03:00 – 03:55]**  
> "Obrigado, Luiz. Na **Aula 21**, aplicamos duas estruturas distintas de **Árvores Binárias**: uma estática para segurança funcional em tempo real e outra dinâmica auto-balanceada para indexação de dados.  
> A primeira é a **Árvore Binária de Decisão (BDT)** embarcada no Sistema Instrumentado de Segurança (SIS) do Setor 100 e do AGV.  
> Como reações exotérmicas no célula `CEL-101` ($\Delta H^\circ = -135\text{ kJ/mol}$) ou obstáculos frontais no caminho do AGV exigem resposta imediato, estruturamos os predicados booleanos das tags ISA-5.1 em uma árvore de altura estritamente fixa **$h = 5$**, avaliada por **curto-circuito em ordem decrescente de severidade**:  
> - Nível 0 (Raiz): Botão de Emergência `ESD-200/200` ($e_1=1 \implies$ Trip Total imediato: fecha válvulas $v_1=0, v_2=0$, corta motor `M-301` e aciona alarme $a_1=1$);  
> - Nível 1: Sobrepressão `LID-102` ($\ge 180\text{ bar}$) ou Obstáculo Crítico `CAM-102`;  
> - Nível 2: Sobretemperatura `TT-301` ($\ge 200^\circ\text{C}$) ou Aquecimento do Motor `M-301`;  
> - Nível 3: Anomalia de Vibração na Guia `VIB-201` ($\ge 25\text{ ppm} \implies$ isola válvula de $V_{\text{rms}}$ $v_1=0$);  
> - Nível 4: Nível Alto `BT-201` ($\ge 90\%$) ou Bateria Crítica `BT-201`.  
> Como a altura é fixa $h=5$, o tempo de varredura de pior caso no CLP é limitado superiormente por $\mathcal{O}(h) = \mathcal{O}(5) = \mathbf{\mathcal{O}(1)}$, garantindo execução determinística muito abaixo de $10\text{ ms}$."

> **[Slide 05 — Aula 21 Parte B: Árvore Binária Auto-Balanceada (AVL) no Historiador SCADA | 03:55 – 05:00]**  
> "Já a segunda estrutura da Aula 21 resolve um problema clássico de engenharia de dados industriais: o **Historiador de Processos (*Process Historian*)** do SCADA-Core recebe amostras de telemetria em ordem cronológica estritamente crescente de *timestamp* UNIX ($\tau_1 < \tau_2 < \tau_3 \dots$ a cada $10\text{ ms}$).  
> Se inserirmos chaves crescentes em uma **Árvore Binária de Busca (BST) comum**, todos os nós caem apenas à direita, **degenerando a árvore em uma lista encadeada de altura $h = N$** e degradando a busca para $\mathcal{O}(N)$!  
> Para impedir isso, implementamos no Notebook 21 uma **Árvore AVL (Adelson-Velsky e Landis)**, que monitora em cada nó o **Fator de Balanceamento**:
> $$BF(n) = h(T_{\text{direita}}) - h(T_{\text{esquerda}}) \in \{-1, \; 0, \; +1\}$$
> Sempre que uma inserção faz $|BF(n)| = 2$, a árvore executa automaticamente em tempo constante $\mathcal{O}(1)$ uma das **4 Rotações de Rebalanceamento**:  
> - **Rotação Simples à Esquerda (RR)** ou **à Direita (LL)** quando o desbalanceamento é alinhado;  
> - **Rotação Dupla Direita-Esquerda (RL)** ou **Esquerda-Direita (LR)** quando o desbalanceamento ocorre em zigue-zague.  
> Comprovamos via `assert` no Notebook 21 que, mesmo inserindo 2.000 *timestamps* sequenciais, a Árvore AVL mantém $|BF(n)| \le 1$ em 100% dos nós, garantindo auditoria ponto a ponto em $\mathcal{O}(\log_2 N)$ e extração de gráficos de tendência por intervalo $[\tau_{\text{início}}, \tau_{\text{fim}}]$ via **Percurso em Ordem (*In-Order Traversal*)** em $\mathcal{O}(\log_2 N + K)$."

> **[Slide 06 — Aula 22: Rapidly-exploring Random Trees (RRT) | 05:00 – 06:00]**  
> "Avançando para a **Aula 22**, saímos da memória do servidor e vamos para a cinemática contínua do AGV no chão de fábrica com as **Árvores Aleatórias Exploradas Rapidamente (RRT — LaValle, 1998)**.  
> Enquanto o algoritmo de Dijkstra da Etapa 02 escolhe o melhor corredor no grafo discreto da fábrica, o que acontece se um palete cair no meio do corredor deixando metade da passagem livre? Em vez de abortar a missão, o AGV ativa o planejador local **RRT** sobre o espaço de configuração livre $\mathcal{C}_{\text{free}} \subset \mathbb{R}^2$:  
> 1. A árvore cresce a partir da pose atual do AGV $q_{\text{init}}$ amostrando coordenadas aleatórias $q_{\text{rand}}$ (com *goal bias* de $15\%$ em direção ao destino $q_{\text{goal}}$);  
> 2. Localiza o nó mais próximo $q_{\text{near}}$ na árvore e avança um passo cinemático $\Delta q$ gerando $q_{\text{new}}$;  
> 3. Se o segmento $\overline{q_{\text{near}}q_{\text{new}}}$ respeita o raio de segurança dos obstáculos inflados pelo tamanho do chassi do AGV, o ramo é adicionado à árvore.  
> No Notebook 22, além de encontrar a trajetória livre de colisão em milissegundos, aplicamos o pós-processamento de **Poda Gulosa (*Shortcut Smoothing*)**, eliminando o zigue-zague estocástico da RRT e entregando uma curva suave para o servo de direção do Eixo X. Passo agora a palavra ao Vinicius Kody."

---

## 🗣️ PARTE 3: Vinicius Kody Murakami (`06:00 – 09:00`)
**Tema:** Resiliência de Rede com STP/RSTP (Aula 23), Verificação Formal com Redes de Petri (Aula 24) e Controle Reativo com Behavior Trees (Aula 25)  
**Tela:** Avançar para os **Slides 07, 08 e 09** em `docs/etapa-03-arvores.html#apresentacao`.

### Roteiro de Fala Sugerido:

> **[Slide 07 — Aula 23: Protocolo de Árvore Geradora STP e RSTP (IEEE 802.1D / 802.1w) | 06:00 – 07:00]**  
> "Obrigado, Daniel. Na **Aula 23**, aplicamos a teoria de árvores diretamente na infraestrutura de comunicação Ethernet Industrial e nos *Access Points* Wi-Fi que conectam a frota de AGVs ao SCADA-Core, utilizando os protocolos **STP (IEEE 802.1D)** e **RSTP (IEEE 802.1w)**.  
> Na automação industrial, nós instalamos cabos de fibra óptica redundantes formando anéis físicos entre os *switches* dos setores da fábrica para que o AGV nunca perca conexão. Porém, em redes Ethernet de Camada 2, um ciclo físico ativo causa **Tempestade de Broadcast (*Broadcast Storm*)** e corrupção da tabela MAC, travando a rede em milissegundos!  
> O protocolo **RSTP** resolve esse paradoxo transformando a malha física cíclica em uma **Árvore Geradora Lógica Acíclica** através da troca de quadros **BPDU**:  
> 1. Primeiro, elege o switch central do SCADA como **Root Bridge** pelo menor *Bridge ID*;  
> 2. Segundo, cada switch elege sua **Root Port (RP)** calculando o menor custo acumulado (*Root Path Cost*, inversamente proporcional à largura de banda dos links de $1\text{ Gbps}$ e $100\text{ Mbps}$);  
> 3. Terceiro, os enlaces redundantes que fechariam laço são colocados em estado lógico **Alternate / Discarding (Bloqueado)**.  
> No Notebook 23, simulamos o rompimento do link óptico primário: o RSTP promove instantaneamente a porta *Alternate* para *Forwarding* via handshake *Proposal/Agreement* em **menos de $50\text{ ms}$** (contra $30\text{ a }50\text{ segundos}$ do STP clássico), preservando o *heartbeat* de segurança do AGV sem perder nenhum pacote."

> **[Slide 08 — Aula 24: Árvores de Atingibilidade e Cobertura em Redes de Petri | 07:00 – 08:00]**  
> "Na **Aula 24**, enfrentamos o problema de concorrência e sincronismo quando **múltiplos AGVs** disputam simultaneamente um cruzamento estreito ou uma única baia de inspeção de qualidade robótica, utilizando **Redes de Petri Lugar-Transição** e sua **Árvore de Atingibilidade e Cobertura ($\omega$)**.  
> Modelamos o sistema como uma quíntupla $PN = (P, T, Pre, Post, M_0)$, onde o estado da planta é o vetor de marcação $M$ distribuindo fichas (*tokens*) entre os lugares dos AGVs e o lugar do **Semáforo de Exclusão Mútua (`p_semaforo`)**, inicializado com 1 ficha.  
> A partir da marcação inicial $M_0$, nosso algoritmo no Notebook 24 expande em largura a **Árvore de Atingibilidade** aplicando a equação fundamental de estado:
> $$M' = M + C \cdot u, \quad \text{onde } C = Post - Pre$$
> detectando nós terminais, nós duplicados e introduzindo o símbolo $\omega$ caso algum buffer cresça indefinidamente.  
> Com essa árvore gerada, provamos matematicamente via `assert` três propriedades formais de *Model Checking*:  
> 1. **Segurança (*Safety* / Exclusão Mútua):** Em 100% das marcações atingíveis, a soma de AGVs dentro da zona crítica satisfaz $M(\text{AGV1}_{\text{cruz}}) + M(\text{AGV2}_{\text{cruz}}) \le 1$, provando que é fisicamente impossível ocorrer colisão no cruzamento;  
> 2. **Limitação (*1-Boundedness*):** Nenhum lugar acumula fichas infinitas (sem símbolos $\omega$);  
> 3. **Vivacidade (*Deadlock-Freedom*):** Nenhuma marcação da árvore é um nó morto sem transições habilitadas."

> **[Slide 09 — Aula 25: Árvores de Comportamento (Behavior Trees) a 50 Hz | 08:00 – 09:00]**  
> "Na **Aula 25**, estruturamos o cérebro de decisão em tempo real do Visão-AGV usando **Árvores de Comportamento (*Behavior Trees* — BTs)**.  
> Nas arquiteturas antigas baseadas em Máquinas de Estados Finitos (FSM), adicionar novos comportamentos — como modo *Follow-Me*, desvio RRT, ida ao carregador e parada de emergência — criava uma explosão quadrática de transições $O(N^2)$ difícil de auditar.  
> Na **Behavior Tree**, o controlador executa um pulso periódico (**Tick a $50\text{ Hz}$, a cada $20\text{ ms}$**) da raiz para as folhas, e cada nó retorna um de três estados: **`SUCCESS`**, **`FAILURE`** ou **`RUNNING`**.  
> Organizamos a árvore do AGV com um nó raiz **`Selector (?)`** (que testa os filhos da esquerda para a direita em ordem estrita de prioridade):  
> - **1º Ramo (Prioridade Máxima — Segurança):** Se `ESD-200` ou `CAM-102` detectar perigo, corta o motor `M-301` imediatamente e retorna `SUCCESS`;  
> - **2º Ramo (Gestão Energética):** Um nó **`Sequence (→)`** verifica se `BT-201 < 20%`; se verdadeiro, retorna `RUNNING` navegando para a doca `ST-01`;  
> - **3º Ramo (Desvio Local):** Se há obstáculo parcial no corredor, aciona o planejador RRT;  
> - **4º Ramo (Missão Nominal):** Executa o rastreamento *Follow-Me* (MobileNet V2) ou a coleta de amostras com o braço `A-301`.  
> Dessa forma, a árvore é 100% modular e reativa: qualquer emergência no 1º ramo preempta a missão no próximo ciclo de $20\text{ ms}$. Passo agora a palavra ao Vinicius Resende."

---

## 🗣️ PARTE 4: Vinicius Resende (`09:00 – 12:00`)
**Tema:** Indexação Espacial LiDAR com KD-Trees (Aula 26), Diagnóstico Preditivo com ID3 e CART (Aula 27) e Demonstração Ao Vivo do Simulador de Árvores (Aula 28)  
**Tela:** Avançar para os **Slides 10, 11 e 12** e, em seguida, operar ao vivo o **Simulador Multi-Modo de Árvores (`#simulador`)** em `docs/etapa-03-arvores.html`.

### Roteiro de Fala Sugerido:

> **[Slide 10 — Aula 26: KD-Trees ($k$-d Trees) na Percepção LiDAR e Visão | 09:00 – 09:55]**  
> "Obrigado, Kody. Na **Aula 26**, resolvemos o gargalo computacional da percepção espacial do AGV utilizando **Árvores $k$-Dimensionais (KD-Trees — Bentley, 1975)**.  
> A cada rotação, o sensor LiDAR e a câmera estereoscópica do AGV geram milhares de coordenadas $(x, y, z)$ representando paredes, colunas, prateleiras e operadores. Para que o planejador RRT (Aula 22) e a Behavior Tree (Aula 25) saibam instantaneamente qual é o obstáculo mais próximo do chassi, uma busca linear $\mathcal{O}(N)$ teria que calcular a distância euclidiana contra todos os pontos da nuvem a cada milissegundo.  
> A **KD-Tree** particiona recursivamente o espaço alternando o eixo de corte a cada nível da árvore ($\text{axis} = \text{depth} \bmod k$: níveis pares dividem o plano verticalmente pelo eixo $X$ na mediana; níveis ímpares dividem horizontalmente pelo eixo $Y$).  
> Na busca de **Vizinho Mais Próximo (*Nearest Neighbor*)** e **Busca por Raio (*Radius Search*)**, o algoritmo desce até a região folha do AGV e aplica o **Critério Geométrico de Poda de Hiperplano**: se a distância perpendicular da pose do AGV até a linha divisória $|q_{\text{axis}} - p_{\text{axis}}|$ for maior que a menor distância $d_{\text{best}}$ já encontrada, **toda a subárvore do outro lado do plano é descartada sem ser visitada**!  
> No Notebook 26, validamos por força bruta exata que a KD-Tree encontra exatamente o mesmo obstáculo crítico a $0,42\text{ m}$ do AGV, mas inspecionando uma fração mínima dos nós em $\mathcal{O}(\log_2 N)$."

> **[Slide 11 — Aula 27: Árvores de Decisão Clássicas (ID3 e CART) para Diagnóstico Preditivo | 09:55 – 10:50]**  
> "Na **Aula 27**, fechamos a teoria unindo aprendizado de máquina interpretável (*White-Box Machine Learning*) ao diagnóstico preditivo do AGV através dos algoritmos clássicos de indução de **Árvores de Decisão: ID3 e CART**.  
> Enquanto na Aula 21 um engenheiro escreveu manualmente as regras de *trip* do SIS, na Aula 27 o algoritmo **aprende automaticamente a árvore ótima** a partir do histórico de falhas do motor de tração `M-301`, da bateria `BT-201` e da vibração mecânica do chassi:  
> 1. O algoritmo **ID3 (Quinlan, 1986)** seleciona como nó raiz o atributo que maximiza o **Ganho de Informação ($IG$)**, baseado na redução da **Entropia de Shannon**:
> $$H(D) = -\sum_{i=1}^{c} p_i \log_2(p_i), \qquad IG(D, A) = H(D) - \sum_{v} \frac{|D_v|}{|D|} H(D_v)$$
> 2. Já o algoritmo **CART (Breiman, 1984)** constrói árvores estritamente binárias escolhendo o limiar contínuo (ex: `Vibração > 6,5 mm/s` ou `Temperatura M-301 > 75 °C`) que minimiza a **Impureza de Gini**:
> $$Gini(D) = 1 - \sum_{i=1}^{c} p_i^2$$
> No Notebook 27, implementamos ambos do zero e provamos 100% de acurácia na classificação entre **Operação Normal**, **Manutenção Preventiva (Desgaste de Rolamento/Bateria)** e **Bloqueio Crítico de Partida**, gerando regras transparentes auditáveis pela equipe de manutenção."

> **[Slide 12 + Demonstração Ao Vivo do Simulador (`#simulador`) | 10:50 – 12:00]**  
> *(Rolar a página `docs/etapa-03-arvores.html` até o painel **SIMULADOR INTERATIVO MULTI-MODO DE ÁRVORES — VISÃO-AGV & SCADA-CORE**)*  
> "Para demonstrar todas as 9 aulas integradas na prática (Aula 28), construímos o nosso **Simulador Interativo Multi-Modo da Etapa 03** diretamente no portal web do projeto:  
> 1. *(Clicar na aba **🔌 1. MST (Kruskal & Prim)**)*: Aqui visualizamos a malha das estações do AGV e executamos passo a passo tanto Kruskal quanto Prim, destacando em verde as arestas da árvore geradora mínima e em vermelho tracejado as arestas descartadas pelo detector de ciclo *Union-Find*.  
> 2. *(Clicar na aba **📡 2. Compressão Huffman**)*: Ao selecionar diferentes estados dos sensores (`00000` nominal até `00001` emergência ESD), o simulador ilumina o caminho binário na Árvore de Huffman, monta o pacote com `CRC-16` comprobatório da economia de **$76,30\%$**, e permite injetar ruído de bit para ver o descarte seguro do pacote corrompido.  
> 3. *(Clicar na aba **⚖️ 3. BST vs. Árvore AVL**)*: Aqui podemos inserir *timestamps* sequenciais e ver ao vivo a diferença entre a BST comum degenerando e a **Árvore AVL** calculando o Fator de Balanceamento $BF$ e executando automaticamente as rotações LL, RR, LR e RL!  
> 4. *(Clicar nas abas **🧭 4. RRT + KD-Tree LiDAR** e **🤖 5. Behavior Tree + ID3/CART**)*: Podemos adicionar obstáculos no corredor para ver a RRT desviar em espaço contínuo com consulta rápida via KD-Tree, e alterar os sensores do AGV ao vivo para assistir ao pulso de *Tick* da Behavior Tree (`SUCCESS`, `RUNNING`, `FAILURE`) e ao diagnóstico preditivo ID3/CART.  
> Com isso, concluímos a apresentação da Etapa 03 e estamos à disposição para perguntas!"

---

## 🛡️ Folha Rápida de Defesa Técnica (Possíveis Perguntas da Banca)

| Pergunta Provável do Professor | Resposta Direta e Rigorosa |
| :--- | :--- |
| **1. "Qual a diferença fundamental entre o que o algoritmo de Dijkstra (Etapa 02) faz e o que Kruskal/Prim (Aula 19) fazem?"** | "**Dijkstra** calcula a *Árvore de Caminhos Mínimos (SPT)* a partir de uma origem $s$, minimizando a distância individual $d(s, v)$ da origem até cada nó (ideal para o AGV navegar de A até B). Já **Kruskal e Prim** calculam a *Árvore Geradora Mínima (MST)*, que minimiza a **soma global dos pesos de todas as arestas** $\sum_{e \in T} w(e)$ para interconectar todos os nós da planta (ideal para minimizar o comprimento total de cabos SCADA, *pipe racks* e balizas RFID)." |
| **2. "Por que o código de Huffman (Aula 20) não precisa de um caractere separador entre cada mensagem transmitida no fluxo de bits?"** | "Porque o código de Huffman é um **Código Livre de Prefixo (*Prefix-Free Code*)**: como todos os símbolos residem exclusivamente nas **folhas** da árvore binária, nenhuma palavra-código é prefixo de outra (ex: como `0` é folha, nenhum outro código começa com `0`). Isso garante decodificação instantânea e determinística em $\mathcal{O}(k)$ sem ambiguidade, bastando descer da raiz até uma folha." |
| **3. "Por que usar uma Árvore AVL (Aula 21) no Historiador do SCADA em vez de uma BST simples?"** | "Porque no Historiador SCADA os *timestamps* $\tau$ chegam em ordem estritamente crescente ($\tau_1 < \tau_2 < \dots < \tau_N$). Em uma BST simples sem balanceamento, inserções ordenadas criam uma árvore degenerada (uma linha reta à direita de altura $h = N-1$), degradando a busca para $\mathcal{O}(N)$. A **Árvore AVL** impõe $|BF(n)| = |h_{\text{dir}} - h_{\text{esq}}| \le 1$ via rotações LL, RR, LR e RL em $\mathcal{O}(1)$, garantindo altura estritamente logarítmica $h < 1,44 \log_2(N+2)$ e buscas em $\mathcal{O}(\log_2 N)$ no pior caso." |
| **4. "Como a Árvore de Cobertura em Redes de Petri (Aula 24) prova que dois AGVs nunca vão bater no cruzamento?"** | "A Árvore de Atingibilidade enumera exaustivamente todas as marcações $M'$ alcançáveis a partir de $M_0$ pela equação $M' = M + (Post - Pre)\cdot u$. Como o lugar do semáforo do cruzamento inicia com 1 ficha ($M_0(p_{\text{sem}})=1$) e cada transição de entrada no cruzamento consome essa ficha, provamos um **invariante de lugar (P-invariante)**: $M(\text{AGV1}_{\text{cruz}}) + M(\text{AGV2}_{\text{cruz}}) + M(p_{\text{sem}}) = 1$ em 100% dos nós da árvore, garantindo exclusão mútua absoluta." |
| **5. "Qual a diferença matemática entre o critério do ID3 e do CART na Aula 27?"** | "Ambos buscam a divisão que gera nós filhos mais puros (homogêneos), mas usam métricas diferentes: o **ID3** usa a **Entropia de Shannon** $H(D) = -\sum p_i \log_2 p_i$ (que envolve logaritmo base 2 e pode gerar ramos múltiplos para atributos categóricos), enquanto o **CART** usa a **Impureza de Gini** $Gini(D) = 1 - \sum p_i^2$ (puramente quadrática, mais rápida de calcular em sistemas embarcados e gera divisões estritamente binárias tanto para classificação quanto para regressão)." |
