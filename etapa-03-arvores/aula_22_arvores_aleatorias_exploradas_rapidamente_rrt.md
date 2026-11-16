# Aula 22: Árvores Aleatórias Exploradas Rapidamente (RRT) na Navegação Reativa do Visão-AGV

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Corredor Industrial Integrado (`DOC-101` $\to$ Setor 100 `CEL-101` / `CEL-301`) |
| **Aplicação** | Planejamento Local de Trajetória (*Local Planner*) e Desvio Reativo de Obstáculos em $\mathcal{C}_{\text{free}}$ |
| **Método Formulado** | *Rapidly-exploring Random Tree* (RRT Goal-Biased) com Poda Gulosa (*Shortcutting*) |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização e Objetivo de Engenharia

Na navegação intralogística do ecossistema **Visão-AGV / SCADA-Core**, os algoritmos de menor caminho em grafos discretos (como Dijkstra e $A^*$, modelados na Etapa 02) operam sobre a malha topológica estática de corredores e balizas RFID. No entanto, quando um obstáculo inesperado bloqueia um corredor principal — como um palete caído, uma empilhadeira em manobra ou isolamento temporário de manutenção junto ao célula `CEL-101` detectado pelas câmeras estereoscópicas `CAM-102` e pelo LiDAR 2D —, o veículo precisa sintetizar uma rota de contorno em tempo real dentro do **espaço de configuração contínuo** $\mathcal{C} \subset \mathbb{R}^2$.

O algoritmo **Rapidly-exploring Random Tree (RRT)**, introduzido por LaValle (1998), constrói incrementalmente uma árvore de busca $T = (V, E)$ que se expande rapidamente pelo espaço livre de colisões $\mathcal{C}_{\text{free}}$, garantindo completude probabilística e suporte direto a restrições geométricas e cinemáticas do chassi do AGV.

---

## 2. Formulação Matemática do Espaço de Configuração e Expansão RRT

Seja o espaço de estados bidimensional do galpão $\mathcal{C} = [0, X_{\max}] \times [0, Y_{\max}] \subset \mathbb{R}^2$:
* **Espaço de Obstáculos ($\mathcal{C}_{\text{obs}} \subset \mathcal{C}$):** Conjunto fechado das regiões ocupadas por máquinas, colunas estruturais e zonas de exclusão dilatadas pelo raio de segurança do chassi do AGV ($R_{\text{seg}} = R_{\text{AGV}} + \delta_{\text{folga}}$):
  $$\mathcal{C}_{\text{obs}} = \bigcup_{k=1}^{M} \left\{ (x, y) \in \mathcal{C} \;\middle|\; \| (x, y) - \mathbf{c}_k \|_2 \le r_k + R_{\text{seg}} \right\}$$
* **Espaço Livre ($\mathcal{C}_{\text{free}}$):** $\mathcal{C}_{\text{free}} = \mathcal{C} \setminus \mathcal{C}_{\text{obs}}$.
* **Problema de Planejamento:** Encontrar uma sequência finita de configurações conectadas por segmentos livres de colisão partindo de $q_{\text{start}} \in \mathcal{C}_{\text{free}}$ até a vizinhança $\mathcal{B}_{\epsilon}(q_{\text{goal}})$ do objetivo $q_{\text{goal}} \in \mathcal{C}_{\text{free}}$.

### 2.1 Operadores Matemáticos da Iteração RRT

Em cada iteração $i = 1, \dots, N_{\max}$, a árvore $T = (V, E)$ enraizada em $q_{\text{start}}$ executa quatro operadores fundamentais:

1. **Amostragem Estocástica com Viés de Objetivo ($\text{Sample}_{\text{bias}}$):** Com probabilidade $p_{\text{bias}} \in (0, 1)$ (tipicamente $0,10$ a $0,15$), sorteia-se diretamente $q_{\text{rand}} = q_{\text{goal}}$ para acelerar a convergência; caso contrário, amostra-se uniformemente no espaço contínuo:

$$q_{\text{rand}} = \begin{cases} q_{\text{goal}}, & \text{se } u \sim \mathcal{U}(0, 1) < p_{\text{bias}} \\ \text{Uniforme}(\mathcal{C}), & \text{caso contrário} \end{cases}$$

2. **Busca do Vizinho Mais Próximo ($\text{Nearest}$):** Determina o vértice existente $q_{\text{near}} \in V$ que minimiza a métrica euclidiana:

$$q_{\text{near}} = \arg\min_{v \in V} \| v - q_{\text{rand}} \|_2$$

3. **Expansão Incremental Limitada pelo Passo $\eta$ ($\text{Steer}$):** Avança no máximo um passo cinemático $\eta > 0$ na direção unitária de $q_{\text{rand}}$:

$$q_{\text{new}} = q_{\text{near}} + \min\big(\eta, \; \| q_{\text{rand}} - q_{\text{near}} \|_2\big) \cdot \frac{q_{\text{rand}} - q_{\text{near}}}{\| q_{\text{rand}} - q_{\text{near}} \|_2}$$

4. **Verificação Contínua de Colisão ($\text{CollisionFree}$) e Poda Gulosa (*Shortcutting*):**
   O segmento parametrizado $\overline{q_{\text{near}} q_{\text{new}}}(\lambda) = (1 - \lambda) q_{\text{near}} + \lambda q_{\text{new}}$ para $\lambda \in [0, 1]$ é validado contra todos os obstáculos. A distância mínima de um centro de obstáculo $\mathbf{c}_k$ ao segmento é dada pela projeção ortogonal truncada:

$$\lambda^* = \text{clip}\left( \frac{(\mathbf{c}_k - q_{\text{near}}) \cdot (q_{\text{new}} - q_{\text{near}})}{\| q_{\text{new}} - q_{\text{near}} \|_2^2}, \; 0, \; 1 \right), \quad d_{\min} = \| \overline{q_{\text{near}} q_{\text{new}}}(\lambda^*) - \mathbf{c}_k \|_2$$

Se $d_{\min} > r_k + R_{\text{seg}}$ para todo $k$, insere-se $q_{\text{new}}$ em $V$ e $(q_{\text{near}}, q_{\text{new}})$ em $E$. Após atingir $\| q_{\text{new}} - q_{\text{goal}} \|_2 \le \epsilon$, reconstrói-se a trajetória pelos ponteiros `parent` e aplica-se a **poda gulosa por visibilidade direta (*Line-of-Sight Shortcutting*)**, eliminando o efeito de "zigue-zague" estocástico antes de enviar os *setpoints* $(\nu, \omega)$ ao controlador de tração `M-301`.

---

## 3. Fluxograma da Arquitetura de Planejamento Local RRT (Mermaid)

```mermaid
flowchart TD
    Start["Início: q_start (Odometria AGV) e q_goal (Doca CEL-301)"] --> Sample["Sorteia q_rand com Goal-Bias (p_bias = 15%)"]
    Sample --> Nearest["Busca Vizinho Mais Próximo: q_near ∈ V"]
    Nearest --> Steer["Avança Passo η = 1.5 m → q_new"]
    Steer --> ColCheck{"Segmento q_near → q_new Livre de Colisão?"}
    ColCheck -- "Não (Intercepta C_obs)" --> Sample
    ColCheck -- "Sim (Em C_free)" --> AddNode["Insere q_new em V e aresta (q_near, q_new) em E"]
    AddNode --> GoalCheck{"||q_new - q_goal||₂ ≤ ε?"}
    GoalCheck -- "Não" --> Sample
    GoalCheck -- "Sim" --> Backtrack["Backtracking Folha → Raiz (Caminho Bruto RRT)"]
    Backtrack --> Shortcut["Poda Gulosa Line-of-Sight (Caminho Suavizado)"]
    Shortcut --> Output["Envia Waypoints Suavizados para Controlador M-301"]
```

---

## 4. Comparativo Técnico e Resultados de Simulação no Galpão ($20\text{ m} \times 20\text{ m}$)

| Métrica / Característica | Grafo Estático ($A^*$ / Dijkstra) | RRT Bruto ($\eta = 1,5\text{ m}$, $p_{\text{bias}}=0,15$) | RRT + Poda Gulosa (*Shortcutting*) |
| :--- | :---: | :---: | :---: |
| **Domínio de Busca** | Vértices discretos pré-fixados | Espaço contínuo $\mathcal{C}_{\text{free}} \subset \mathbb{R}^2$ | Espaço contínuo $\mathcal{C}_{\text{free}} \subset \mathbb{R}^2$ |
| **Número de Waypoints na Rota** | Fixo pelas balizas | $18$ nós (trajetória serrilhada) | **$4$ a $5$ waypoints** (retas diretas) |
| **Comprimento Total da Rota** | Bloqueado por obstáculo imprevisto | $\approx 25,95\text{ m}$ | **$\approx 22,55\text{ m}$ (redução de $13,1\%$)** |
| **Margem de Segurança Mínima** | — | $> R_{\text{obs}} + R_{\text{seg}}$ ($100\%$ livre) | $> R_{\text{obs}} + R_{\text{seg}}$ ($100\%$ livre) |

---

## 5. Escopo e Limitações do Modelo

1. **Subotimalidade Assintótica do RRT Clássico:** O algoritmo RRT padrão é *probabilisticamente completo* (A probabilidade de encontrar um caminho válido tende a $1$ quando $N \to \infty$), mas **não é assintoticamente ótimo** (não converge para o caminho geodésico mínimo sem pós-processamento). A etapa de *Line-of-Sight Shortcutting* implementada neste projeto corrige essa limitação na prática em $\mathcal{O}(K^2)$ verificações, enquanto variantes como **RRT*** reconfiguram a árvore localmente a custo computacional maior.
2. **Restrições Não-Holonômicas:** Em velocidades elevadas, o raio mínimo de curvatura do chassi diferencial/Ackermann exige substituição dos segmentos de reta por curvas de Dubins ou *splines* cúbicas contínuas em curvatura ($\kappa$).

---

## 6. Referências Técnicas

1. LAVALLE, S. M. **Planning Algorithms**. Cambridge: Cambridge University Press, 2006.
2. KARAMAN, S.; FRAZZOLI, E. Sampling-based algorithms for optimal motion planning. **The International Journal of Robotics Research**, v. 30, n. 7, p. 846–894, 2011.
