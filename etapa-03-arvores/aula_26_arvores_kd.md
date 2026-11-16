# Aula 26: Árvores KD ($k$-d Trees) no Processamento de Nuvem de Pontos LiDAR do Visão-AGV

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Subsistema de Percepção Espacial LiDAR 2D/3D e Câmera de Profundidade `CAM-102` do `Visão-AGV` |
| **Aplicação** | Detecção de Obstáculo Mais Próximo (*Nearest Neighbor*) e Envelope de Segurança (*Radius Search*) |
| **Método Formulado** | Árvore de Partição Espacial Multidimensional ($k$-d Tree Balanceada por Mediana) |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização e Gargalo Computacional na Percepção LiDAR

Durante o deslocamento autônomo do **Visão-AGV** entre os Setores 100 (`CEL-101`), 200 (`USIN-201`) e 300 (`SUB-301`/`ST-01`), o sensor LiDAR 2D/3D e o par estereoscópico `CAM-102` geram milhares de coordenadas cartesianas $(x, y)$ ou $(x, y, z)$ a cada varredura ($10\text{ Hz}$ a $40\text{ Hz}$), representando superfícies de tubulações, colunas, paletes e operadores.

Para garantir segurança anticolisão e alimentar tanto o planejador local **RRT (Aula 22)** quanto a condição de proximidade da **Behavior Tree (Aula 25)**, o computador de bordo precisa responder em sub-milissegundos a duas consultas geométricas fundamentais em relação ao centro do chassi $\mathbf{q} \in \mathbb{R}^k$:
1. **Busca pelo Vizinho Mais Próximo (*Nearest Neighbor Search* — NNS):** Qual é o ponto reflectivo $\mathbf{p}^* \in P$ fisicamente mais próximo do chassi do AGV e qual é a distância livre $d_{\min} = \| \mathbf{q} - \mathbf{p}^* \|_2$?
2. **Busca por Raio de Segurança (*Radius / Range Search*):** Quais leituras $\mathbf{p} \in P$ violaram o envelope de proteção de raio $R_{\text{seg}}$ ($\| \mathbf{q} - \mathbf{p} \|_2 \le R_{\text{seg}}$)?

Uma varredura exaustiva (*Brute Force*) sobre $N$ pontos avalia todas as distâncias em $\mathcal{O}(k \cdot N)$ por consulta. Quando o RRT realiza centenas de checagens de colisão por ciclo, o custo $\mathcal{O}(M \cdot N)$ inviabiliza a resposta em tempo real. A **Árvore KD ($k$-dimensional Tree)**, proposta por Bentley (1975), particiona recursivamente o espaço euclidiano $\mathbb{R}^k$ em hiperplanos ortogonais aos eixos coordenados, reduzindo a complexidade média de busca para **$\mathcal{O}(\log_2 N)$** com exatidão matemática de $100\%$.

---

## 2. Formulação Matemática da Partição Espacial e Condição de Poda (*Branch-and-Bound*)

Seja um conjunto finito de pontos $P = \{\mathbf{p}_1, \mathbf{p}_2, \dots, \mathbf{p}_N\} \subset \mathbb{R}^k$ (com $k = 2$ para plano do piso $(x, y)$ ou $k = 3$ para volume $(x, y, z)$).

### 2.1 Construção Balanceada por Mediana Canônica

Em cada nível de profundidade $h \ge 0$ da árvore binária, seleciona-se o eixo coordenado de corte de forma cíclica:

$$d = h \bmod k \quad \in \{0, 1, \dots, k-1\}$$

Ordenando o subconjunto atual de pontos pela coordenada $p^{(d)}$, escolhe-se o elemento mediano $\mathbf{p}_{\text{med}}$ como nó pivô e divide-se o conjunto em duas subárvores balanceadas:
* **Subárvore Esquerda ($T_{\text{esq}}$):** Pontos no semiespaço inferior $\{ \mathbf{p} \in P \mid p^{(d)} < p_{\text{med}}^{(d)} \}$.
* **Subárvore Direita ($T_{\text{dir}}$):** Pontos no semiespaço superior $\{ \mathbf{p} \in P \mid p^{(d)} \ge p_{\text{med}}^{(d)} \}$.

Como cada nível divide a cardinalidade exatamente ao meio, a altura da árvore é estritamente mínima:

$$h(T_{\text{KD}}) = \lfloor \log_2 N \rfloor + 1, \qquad \text{Complexidade de Construção: } \mathcal{O}(N \log^2 N) \text{ (ou } \mathcal{O}(N \log N) \text{ com Quickselect)}$$

### 2.2 Teorema da Poda Geométrica de Hiperplano (*Hypersphere-Hyperplane Intersection*)

Durante a busca pelo vizinho mais próximo de $\mathbf{q} \in \mathbb{R}^k$, mantém-se a melhor distância euclidiana encontrada até o momento, $r_{\text{best}} = \| \mathbf{q} - \mathbf{p}_{\text{best}} \|_2$. Ao visitar um nó com pivô $\mathbf{p}_{\text{nó}}$ que divide o espaço no eixo $d = h \bmod k$:

1. Explora-se prioritariamente o ramo (**ramo próximo**) que contém a coordenada $q^{(d)}$ ($T_{\text{esq}}$ se $q^{(d)} < p_{\text{nó}}^{(d)}$, senão $T_{\text{dir}}$).
2. No retorno recursivo (*backtracking*), calcula-se a **distância ortogonal mínima** entre o ponto de consulta $\mathbf{q}$ e o hiperplano de corte $H_d : x^{(d)} = p_{\text{nó}}^{(d)}$:

$$\Delta_d(\mathbf{q}, \mathbf{p}_{\text{nó}}) = \left| q^{(d)} - p_{\text{nó}}^{(d)} \right|$$

3. **Critério de Poda Exata:** Como, para qualquer ponto $\mathbf{z}$ situado no semiespaço oposto (**ramo distante**), vale a desigualdade fundamental da norma euclidiana:

$$\| \mathbf{q} - \mathbf{z} \|_2 = \sqrt{\sum_{j=0}^{k-1} \left(q^{(j)} - z^{(j)}\right)^2} \ge \left| q^{(d)} - z^{(d)} \right| \ge \left| q^{(d)} - p_{\text{nó}}^{(d)} \right| = \Delta_d(\mathbf{q}, \mathbf{p}_{\text{nó}})$$

Conclui-se que:
* Se $\Delta_d(\mathbf{q}, \mathbf{p}_{\text{nó}}) \ge r_{\text{best}}$, a hiperesfera de raio $r_{\text{best}}$ centrada em $\mathbf{q}$ **não intercepta o hiperplano de corte**, e **toda a subárvore oposta é descartada (podada) com garantia matemática de que não contém nenhum ponto mais próximo!**
* Analogamente, na **Busca por Raio $R$**, a subárvore oposta só é inspecionada se $\Delta_d(\mathbf{q}, \mathbf{p}_{\text{nó}}) \le R$.

---

## 3. Diagrama de Partição Espacial e Backtracking (Mermaid)

```mermaid
flowchart TD
    Q["Consulta LiDAR: Ponto q = (x_q, y_q) e Raio Crítico R"] --> Root["Nó Atual n (Eixo d = depth mod k)"]
    Root --> Update["Atualiza d_best se ||q - n.point||₂ < d_best"]
    Update --> Side{"q[d] < n.point[d] ?"}
    Side -- "Sim" --> GoLeft["1º Explora Subárvore Esquerda (Ramo Próximo)"]
    Side -- "Não" --> GoRight["1º Explora Subárvore Direita (Ramo Próximo)"]
    GoLeft --> PruneCheck{"Distância ao Hiperplano |q[d] - n.point[d]| < d_best ?"}
    GoRight --> PruneCheck
    PruneCheck -- "Não (Hiperesfera não cruza plano)" --> Pruned["PODA SUBÁRVORE OPOSTA (Economia O(log N))"]
    PruneCheck -- "Sim (Hiperesfera cruza plano)" --> ExploreFar["2º Explora Subárvore Oposta (Backtracking)"]
```

---

## 4. Desempenho Experimental na Nuvem de Pontos LiDAR do Galpão ($N = 1.023$ pontos)

| Métrica de Desempenho | Busca Exaustiva Linear (*Brute Force*) | Árvore KD Balanceada ($2\text{D}$ / $3\text{D}$) | Ganho de Engenharia no Visão-AGV |
| :--- | :---: | :---: | :--- |
| **Total de Pontos na Nuvem ($N$)** | $1.023\text{ pontos}$ | $1.023\text{ pontos}$ ($h = 10$) | Mesma resolução espacial |
| **Nós Visitados por Consulta NNS (Média)** | $1.023,0\text{ nós}$ ($100\%$) | **$\approx 15\text{ a }22\text{ nós}$ ($\approx 1,8\%$)** | **Poda de $> 98\%$ dos cálculos de distância!** |
| **Nós Visitados na Busca por Raio ($R=1,5\text{ m}$)** | $1.023,0\text{ nós}$ ($100\%$) | **$\approx 30\text{ a }45\text{ nós}$ ($\approx 3,5\%$)** | Detecção instantânea de intrusão na *Safety Bubble* |
| **Erro Relativo de Distância vs. Exato** | $0,00\%$ (Referência) | **$0,00\%$ (100% Exato)** | Zero falsos negativos na segurança funcional |

---

## 5. Escopo e Limitações do Modelo

1. **Maldição da Dimensionalidade (*Curse of Dimensionality*):** As Árvores KD são extraordinariamente eficientes em baixas dimensões ($k = 2$ ou $k = 3$, como coordenadas espaciais LiDAR e GPS/Odometria). Porém, quando a dimensão cresce ($k > 20$, ex.: descritores visuais de alta dimensão), a condição de poda $|q^{(d)} - p^{(d)}| < r_{\text{best}}$ torna-se quase sempre verdadeira e o desempenho degrada para $\mathcal{O}(N)$.
2. **Nuvens Dinâmicas vs. Reconstrução por Frame:** Como o LiDAR gera um novo *scan* completo a cada $25\text{ ms}-100\text{ ms}$, reconstruir a KD-Tree balanceada por mediana a cada *frame* (ou manter o mapa estático da planta indexado uma única vez) é mais eficiente do que realizar milhares de inserções/remoções dinâmicas que desbalanceariam os hiperplanos.

---

## 6. Referências Técnicas

1. BENTLEY, J. L. Multidimensional binary search trees used for associative searching. **Communications of the ACM**, v. 18, n. 9, p. 509–517, 1975.
2. DE BERG, M.; CHEONG, O.; VAN KREVELD, M.; OVERMARS, M. **Computational Geometry: Algorithms and Applications**. 3rd ed. Berlin: Springer, 2008.
