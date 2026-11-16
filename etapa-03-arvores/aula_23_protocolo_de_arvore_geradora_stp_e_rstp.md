# Aula 23: Protocolo de Árvore Geradora (STP / RSTP) na Rede Industrial do Visão-AGV / SCADA-Core

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Anel Óptico Gigabit Ethernet entre Sala de Controle (Setor 300) e Células AGV (Setores 100/200) |
| **Aplicação** | Prevenção de *Broadcast Storms* em Camada 2 e *Failover* Determinístico de Links Redundantes |
| **Método Formulado** | *Spanning Tree Protocol* (IEEE 802.1D) e *Rapid Spanning Tree Protocol* (IEEE 802.1w) |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização e o Dilema da Redundância na Rede SCADA/AGV

Na Aula 19, vimos que uma Árvore Geradora Mínima (MST) conecta todos os pontos com o menor custo de cabeamento ($|E_T| = |V| - 1$), mas sofre de vulnerabilidade a falha simples: o rompimento de um único cabo parte a planta ao meio. Para garantir alta disponibilidade na comunicação entre o **SCADA-Core**, os Controladores Lógicos Programáveis (CLPs do Célula `CEL-101`) e os *Access Points* Wi-Fi 6 que guiam a frota **Visão-AGV**, a infraestrutura física de *switches* industriais é construída em **topologia em anel ou malha redundante** ($|E| \ge |V|$).

Todavia, redes Ethernet comutadas (Camada 2 do modelo OSI) que possuem ciclos físicos sofrem de três falhas catastróficas imediatas se todas as portas operarem simultaneamente em encaminhamento (*Forwarding*):
1. **Tempestade de Broadcast (*Broadcast Storm*):** Quadros de difusão (ARP Request, DHCP, *Discovery* Profinet/OPC-UA) circulam perpetuamente nos ciclos físicos, multiplicando-se exponencialmente até saturar $100\%$ da banda em milissegundos.
2. **Instabilidade da Tabela MAC (*MAC Address Table Flapping*):** Um mesmo endereço MAC de origem do AGV chega a um *switch* por múltiplas portas em microssegundos, corrompendo a tabela de comutação *Content-Addressable Memory* (CAM).
3. **Multiplicação de Quadros Unicast Desconhecidos:** Comandos críticos de parada (`ESD-200`/`ESD-200`) são entregues de forma duplicada e fora de ordem.

O **Spanning Tree Protocol (STP — IEEE 802.1D)** e sua evolução industrial, o **Rapid Spanning Tree Protocol (RSTP — IEEE 802.1w)**, resolvem esse problema executando um algoritmo distribuído em tempo real que **transforma um grafo físico com ciclos $G = (V, E)$ em uma Árvore Geradora Lógica Acíclica $T = (V, E_{\text{ativa}})$**, mantendo os enlaces redundantes em estado de bloqueio lógico (*Discarding / Alternate Port*) prontos para assumir o tráfego em milissegundos caso um cabo se rompa!

---

## 2. Formulação Matemática e Regras de Eleição por BPDU (IEEE 802.1D / 802.1w)

Os *switches* trocam quadros de controle denominados **BPDUs** (*Bridge Protocol Data Units*) contendo a tupla de decisão $(\text{Root\_BID}, \; \text{Root\_Path\_Cost}, \; \text{Sender\_BID}, \; \text{Port\_ID})$, comparada lexicograficamente em 4 etapas determinísticas:

### 2.1 Etapa 1: Eleição da Ponte Raiz (*Root Bridge*)

Cada *switch* $v \in V$ possui um identificador único de 8 bytes denominado **Bridge ID ($\text{BID}$)**:

$$\text{BID}(v) = \underbrace{\text{Prioridade}(v)}_{\text{2 bytes (múltiplo de 4096)}} \;\Vert\; \underbrace{\text{Endereço MAC}(v)}_{\text{6 bytes (48 bits)}}$$

O *switch* com o **menor $\text{BID}$ global** é eleito a **Root Bridge** ($v_{\text{root}}$) da árvore geradora:

$$v_{\text{root}} = \arg\min_{v \in V} \text{BID}(v)$$

### 2.2 Etapa 2: Seleção da Porta Raiz (*Root Port* — RP) em cada Switch Não-Raiz

Para cada *switch* $u \in V \setminus \{v_{\text{root}}\}$, calcula-se o **Root Path Cost** ($\text{RPC}$) acumulado de cada porta $p$ até $v_{\text{root}}$, somando os custos padronizados pela IEEE para a largura de banda de cada enlace $e$ ($10\text{ Gbps} \to 2$, $1\text{ Gbps} \to 4$, $100\text{ Mbps} \to 19$, $10\text{ Mbps} \to 100$):

$$\text{RPC}(u, p) = \text{RPC}(v_{\text{vizinho}}) + \text{Custo}_{\text{IEEE}}(e_{u, v_{\text{vizinho}}})$$

A porta $p^*$ que minimiza a tupla lexicográfica $\big(\text{RPC}(u, p), \; \text{BID}(v_{\text{vizinho}}), \; \text{Port\_ID}(v_{\text{vizinho}})\big)$ é eleita a **única Root Port (RP)** do *switch* $u$ (estado `Forwarding`).

### 2.3 Etapa 3: Seleção da Porta Designada (*Designated Port* — DP) em cada Segmento Físico

Em cada enlace físico $e = (u, v) \in E$, o *switch* extremidade que anuncia o menor custo até a raiz ($\min\{\text{RPC}(u), \text{RPC}(v)\}$, desempatado pelo menor $\text{BID}$) tem sua porta eleita como **Designated Port (DP)** daquele segmento (estado `Forwarding`). Todas as portas da *Root Bridge* são sempre **DP**.

### 2.4 Etapa 4: Bloqueio de Ciclos (*Alternate / Discarding Ports*)

Qualquer porta de um segmento que **não seja eleita nem RP nem DP** é colocada imediatamente no papel de **Alternate Port** com estado lógico **`Discarding` (`Blocking`)**. Como em cada enlace de árvore (que contém uma RP de um lado) o outro lado é obrigatoriamente DP, e nos enlaces que fecham ciclo ambas as extremidades já possuem RPs melhores por outros caminhos, uma extremidade torna-se DP e a outra torna-se **Alternate (`Discarding`)**, restando exatamente $|E_{\text{ativa}}| = |V| - 1$ enlaces ativos!

---

## 3. Topologia Industrial de 6 Switches do Ecossistema Visão-AGV / SCADA-Core

Modelamos o anel óptico com diagonais redundantes ($|V| = 6$ *switches* industriais gerenciáveis, $|E| = 9$ enlaces de fibra/par trançado, contendo $|E| - |V| + 1 = 4$ ciclos fundamentais):

```mermaid
graph TD
    SW1["SW1-CCM-SCADA (Root Bridge)<br/>BID: 4096:00:1A:2B:00:00:01<br/>RPC = 0"]
    SW2["SW2-SETOR100-R101<br/>BID: 8192:00:1A:2B:00:00:02<br/>RPC = 4 (via SW1)"]
    SW3["SW3-SETOR200-GRAN<br/>BID: 32768:00:1A:2B:00:00:03<br/>RPC = 4 (via SW1)"]
    SW4["SW4-DOCA-101<br/>BID: 32768:00:1A:2B:00:00:04<br/>RPC = 8 (via SW2)"]
    SW5["SW5-ALMOX-201<br/>BID: 32768:00:1A:2B:00:00:05<br/>RPC = 8 (via SW3)"]
    SW6["SW6-RECARGA-AGV<br/>BID: 32768:00:1A:2B:00:00:06<br/>RPC = 12 (via SW4)"]

    SW1 ===|"1 Gbps (Custo 4) [DP ↔ RP] ATIVO"| SW2
    SW1 ===|"1 Gbps (Custo 4) [DP ↔ RP] ATIVO"| SW3
    SW2 -.->|"1 Gbps (Custo 4) [DP ↔ ALT] BLOQUEADO"| SW3
    SW2 ===|"1 Gbps (Custo 4) [DP ↔ RP] ATIVO"| SW4
    SW3 ===|"1 Gbps (Custo 4) [DP ↔ RP] ATIVO"| SW5
    SW2 -.->|"100 Mbps (Custo 19) [DP ↔ ALT] BLOQUEADO"| SW5
    SW4 -.->|"1 Gbps (Custo 4) [DP ↔ ALT] BLOQUEADO"| SW5
    SW4 ===|"1 Gbps (Custo 4) [DP ↔ RP] ATIVO"| SW6
    SW5 -.->|"1 Gbps (Custo 4) [DP ↔ ALT] BLOQUEADO"| SW6
```

### 3.1 Tabela de Convergência Nominal e Reconvergência após Queda de Fibra (`SW1` $\leftrightarrow$ `SW2`)

| Switch | BID (`Prioridade:MAC`) | Papel no Grafo | Root Port (Nominal) | RPC Nominal | Root Port (Pós-Falha `SW1-SW2`) | RPC Pós-Falha |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `SW1-CCM-SCADA` | `4096:00:1A:2B:00:00:01` | **Root Bridge** | — (Todas DP) | $0$ | — (Todas DP) | $0$ |
| `SW2-SETOR100-R101` | `8192:00:1A:2B:00:00:02` | Non-Root | Porta p/ `SW1` | $4$ | Porta p/ `SW3` (era ALT!) | $8$ |
| `SW3-SETOR200-GRAN` | `32768:00:1A:2B:00:00:03` | Non-Root | Porta p/ `SW1` | $4$ | Porta p/ `SW1` | $4$ |
| `SW4-DOCA-101` | `32768:00:1A:2B:00:00:04` | Non-Root | Porta p/ `SW2` | $8$ | Porta p/ `SW2` (empate c/ `SW5`: menor BID `SW2`) | $12$ |
| `SW5-ALMOX-201` | `32768:00:1A:2B:00:00:05` | Non-Root | Porta p/ `SW3` | $8$ | Porta p/ `SW3` | $8$ |
| `SW6-RECARGA-AGV` | `32768:00:1A:2B:00:00:06` | Non-Root | Porta p/ `SW4` | $12$ | Porta p/ `SW5` (promovida de ALT p/ RP!) | $12$ |

---

## 4. Comparativo Tecnológico: STP (802.1D) vs. RSTP (802.1w) para Segurança do AGV

| Parâmetro de Engenharia | STP Clássico (IEEE 802.1D) | RSTP Industrial (IEEE 802.1w) | Impacto no Controle Tempo-Real do Visão-AGV |
| :--- | :--- | :--- | :--- |
| **Mecanismo de Transição** | Passivo por temporizadores (`Max Age` $20\text{ s}$ + $2 \times \text{Forward Delay}$ $15\text{ s}$) | Ativo por *Handshake Proposal/Agreement* ponto a ponto | O RSTP não aguarda expiração de *timers* para ativar *Alternate Ports*. |
| **Tempo de Failover** | $30\text{ s}$ a $50\text{ s}$ | **$15\text{ ms}$ a $200\text{ ms}$ ($< 1\text{ s}$)** | Como o *Watchdog* do AGV desarma os motores após $500\text{ ms}$ sem *heartbeat*, o STP causaria parada de emergência da frota; o **RSTP mantém a operação transparente**. |
| **Estados de Porta** | `Blocking`, `Listening`, `Learning`, `Forwarding`, `Disabled` | `Discarding`, `Learning`, `Forwarding` | Redução de complexidade na máquina de estados do *switch*. |

---

## 5. Escopo e Limitações do Modelo

1. **Subutilização de Banda nos Links Bloqueados:** No RSTP clássico (instância única), os enlaces em estado `Discarding` não transportam tráfego de dados enquanto a rede está íntegra. Em redes de grande porte, pode-se empregar **MSTP (IEEE 802.1s — Multiple Spanning Tree)** para balancear diferentes VLANs (ex.: VLAN 10 de Vídeo `CAM-101/102` e VLAN 20 de Segurança CIP/Profisafe) por árvores geradoras distintas.
2. **Diâmetro Máximo da Rede:** O padrão IEEE 802.1w recomenda diâmetro máximo de $7$ *switches* em cascata entre quaisquer duas extremidades. Para anéis industriais maiores, protocolos proprietários de anel como **MRP (Media Redundancy Protocol — IEC 62439-2)** suportam até 50 *switches* com recuperação $< 10\text{ ms}$.

---

## 6. Referências Técnicas

1. IEEE — INSTITUTE OF ELECTRICAL AND ELECTRONICS ENGINEERS. **IEEE Std 802.1D / 802.1w: Media Access Control (MAC) Bridges — Rapid Reconfiguration of Spanning Tree**. New York, 2004.
2. PERLMAN, R. **Interconnections: Bridges, Routers, Switches, and Internetworking Protocols**. 2nd ed. Boston: Addison-Wesley, 1999.
