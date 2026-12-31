---
title: "Musings on Game Theory: From Poker and Ad Auctions to GANs and AlphaGo"
date: 2016-12-01
categories:
  - Artificial Intelligence
  - Machine Learning
tags:
  - game-theory
  - nash-equilibrium
  - minimax
  - ai-algorithms
  - adversarial-learning
  - sequence
---

> *"Real life consists of bluffing, of little tactics of deception, of asking yourself what is the other man going to think I mean to do. And that is what games are about in my theory."*
> — **John von Neumann**

Earlier this year, I found myself glued to the live stream of AlphaGo playing Lee Sedol in Seoul. Like a lot of people getting ready to start grad school in machine learning, I had mostly thought of ML as optimization against a fixed world: pick a loss function, gather a dataset, run gradient descent, and hope your test distribution looks like your training distribution.

Watching Go—and then falling down a rabbit hole of papers on poker bots, ad auctions, and Generative Adversarial Networks—broke that mental model for me. In a surprising number of real problems, the environment is not passive. It is made up of other agents optimizing their own objectives, adapting to your moves, and occasionally trying to fool you.

That realization is what pulled me back into game theory. This post is a collection of notes and connections I have been working through over the past few months: starting from classical equilibrium theory, moving through algorithms like alpha-beta pruning and Counterfactual Regret Minimization, and ending with the two areas that feel most alive at the end of 2016—ad auctions and deep learning's sudden fascination with adversarial games.

---

## 1. Equilibria, Mixed Strategies, and Why Pure Intuitions Fail

Before reading more carefully, I used to blur together *optimization* and *game theory*. In single-agent optimization, you maximize $$u(s)$$ over a fixed feasible set. In a strategic game with players $$i \in \{1, \dots, n\}$$, strategy sets $$S_i$$, and utility functions $$u_i$$, your payoff depends on what everyone else picks: $$u_i(s_i, s_{-i})$$, where $$s_{-i}$$ denotes the strategies of all players other than $$i$$.

### Nash Equilibrium

A strategy profile $$s^* = (s_1^*, \dots, s_n^*)$$ is a **Nash equilibrium** if no player can improve their payoff by unilaterally deviating:

$$u_i(s_i^*, s_{-i}^*) \geq u_i(s_i, s_{-i}^*) \quad \forall s_i \in S_i,\ \forall i$$

John Nash proved in 1950 that every finite game has at least one Nash equilibrium—**provided you allow mixed strategies** (probability distributions over actions).

### The Minimax Theorem Needs Randomization

For two-player zero-sum games (where $$u_2 = -u_1$$), it is tempting to write von Neumann's 1928 minimax theorem over pure strategies: $$\max_{s_1} \min_{s_2} u_1(s_1, s_2) = \min_{s_2} \max_{s_1} u_1(s_1, s_2)$$. I caught myself making this mistake in my first scratch notes, and **Matching Pennies** immediately breaks it.

Suppose Player 1 (Row) wins $$+1$$ if both players choose the same side (`H` or `T`), and Player 2 (Column) wins $$+1$$ if they differ:

| Row \ Col | Heads | Tails |
| :--- | :---: | :---: |
| **Heads** | $$(+1, -1)$$ | $$(-1, +1)$$ |
| **Tails** | $$(-1, +1)$$ | $$(+1, -1)$$ |

Over *pure* strategies, no matter what Row commits to, Column can counter it:

$$\max_{s_1 \in \{H, T\}} \min_{s_2 \in \{H, T\}} u_1(s_1, s_2) = -1 \quad < \quad +1 = \min_{s_2 \in \{H, T\}} \max_{s_1 \in \{H, T\}} u_1(s_1, s_2)$$

To make the two sides equal, players must randomize. Let $$x \in \Delta(S_1)$$ and $$y \in \Delta(S_2)$$ be probability distributions over actions, and let $$A$$ be Row's payoff matrix. **von Neumann's minimax theorem** states:

$$\max_{x \in \Delta(S_1)} \min_{y \in \Delta(S_2)} x^\top A y = \min_{y \in \Delta(S_2)} \max_{x \in \Delta(S_1)} x^\top A y = v^*$$

In Matching Pennies, the unique equilibrium is $$(x^*, y^*) = (\frac{1}{2}, \frac{1}{2})$$, which guarantees value $$v^* = 0$$ for both players. Randomization isn't noise here—it is what makes your opponent indifferent so they cannot exploit you.

### Why Computing Equilibria Is Hard

One theoretical surprise for me when reading Nisan et al.'s *Algorithmic Game Theory* was how fragile Nash equilibrium is as a *computational* target. For two-player zero-sum games, finding a minimax equilibrium reduces to linear programming and runs in polynomial time. For general-sum games—even with just two players—Daskalakis, Goldberg, and Papadimitriou (2006) and Chen, Deng, and Teng (2006) showed that computing a Nash equilibrium is **PPAD-complete**.

That complexity barrier explains a big part of modern AI practice: instead of trying to solve for an exact Nash equilibrium directly, researchers lean on iterative search, **no-regret learning**, and approximations that converge in the average play or work well against realistic opponents.

---

## 2. From Game Trees to Hidden Information

### Alpha-Beta Pruning for Perfect Information

When both players see the full state of the game (chess, checkers, Tic-Tac-Toe), minimax turns into recursive tree search. Naive search explores $$O(b^d)$$ nodes for branching factor $$b$$ and depth $$d$$. Alpha-beta pruning skips any branch that cannot possibly affect the final decision because an opponent already has a better option elsewhere. With good move ordering, it shrinks the effective branching factor toward $$\sqrt{b}$$—roughly doubling the reachable search depth for the same compute budget.

Here is a small Python 3.5 implementation with a subtle detail I initially skipped: a **depth bonus** on terminal evaluations so the agent prefers winning quickly and losing slowly when multiple winning or losing lines exist.

```python
import math
from typing import List, Optional, Tuple


class GameState(object):
    """Minimal interface for a two-player zero-sum perfect-information game."""

    def is_terminal(self) -> bool:
        raise NotImplementedError

    def evaluate(self, depth: int) -> float:
        """Heuristic score from the maximizer's perspective."""
        raise NotImplementedError

    def get_moves(self) -> List['GameState']:
        raise NotImplementedError


def minimax_alpha_beta(
    state: GameState,
    depth: int,
    alpha: float,
    beta: float,
    maximizing: bool
) -> Tuple[float, Optional[GameState]]:
    """
    Minimax with alpha-beta pruning.

    alpha: best value guaranteed so far for the maximizer.
    beta:  best value guaranteed so far for the minimizer.
    """
    if depth == 0 or state.is_terminal():
        return state.evaluate(depth), None

    best_move = None

    if maximizing:
        best_val = -math.inf
        for child in state.get_moves():
            score, _ = minimax_alpha_beta(child, depth - 1, alpha, beta, False)
            if score > best_val:
                best_val = score
                best_move = child
            alpha = max(alpha, score)
            if beta <= alpha:
                break  # Beta cutoff: minimizer has a better option elsewhere
        return best_val, best_move
    else:
        best_val = math.inf
        for child in state.get_moves():
            score, _ = minimax_alpha_beta(child, depth - 1, alpha, beta, True)
            if score < best_val:
                best_val = score
                best_move = child
            beta = min(beta, score)
            if beta <= alpha:
                break  # Alpha cutoff: maximizer has a better option elsewhere
        return best_val, best_move


class TicTacToeState(GameState):
    WIN_LINES = (
        (0, 1, 2), (3, 4, 5), (6, 7, 8),
        (0, 3, 6), (1, 4, 7), (2, 5, 8),
        (0, 4, 8), (2, 4, 6),
    )

    def __init__(self, board: Optional[List[str]] = None, player: str = 'X'):
        self.board = list(board) if board is not None else [' '] * 9
        self.player = player

    def _winner(self) -> Optional[str]:
        for a, b, c in self.WIN_LINES:
            if self.board[a] == self.board[b] == self.board[c] != ' ':
                return self.board[a]
        return None

    def is_terminal(self) -> bool:
        return self._winner() is not None or ' ' not in self.board

    def evaluate(self, depth: int) -> float:
        winner = self._winner()
        if winner == 'X':
            return 1.0 + 0.01 * depth   # Prefer faster wins
        if winner == 'O':
            return -1.0 - 0.01 * depth  # Prefer slower losses
        return 0.0

    def get_moves(self) -> List['TicTacToeState']:
        next_player = 'O' if self.player == 'X' else 'X'
        moves = []
        for idx, cell in enumerate(self.board):
            if cell == ' ':
                new_board = list(self.board)
                new_board[idx] = self.player
                moves.append(TicTacToeState(new_board, next_player))
        return moves
```

### Imperfect Information and Counterfactual Regret Minimization (CFR)

Alpha-beta breaks down the moment information is hidden. In poker, you cannot evaluate a board position independently because your opponent's strategy depends on cards you cannot see—and bluffing only works if your hidden hands make it rational for you to mix strong and weak holdings together.

**Counterfactual Regret Minimization (CFR)**, introduced by Zinkevich et al. (2007), tackles this by grouping indistinguishable game histories $$h$$ into an **information set** $$I$$ (for instance, your hole cards plus the public betting history so far). At iteration $$t$$ under strategy profile $$\sigma^t$$, the **counterfactual value** of taking action $$a$$ at information set $$I$$ is:

$$v_i(\sigma^t, I \to a) = \sum_{h \in I} \pi_{-i}^{\sigma^t}(h)\, u_i(\sigma^t\vert_{I \to a}, h)$$

where $$\pi_{-i}^{\sigma^t}(h)$$ is the probability of reaching history $$h$$ due to *all players other than $$i$$ and chance*. The cumulative counterfactual regret for not always taking action $$a$$ at $$I$$ is:

$$R_i^T(I, a) = \sum_{t=1}^{T} \Bigl( v_i(\sigma^t, I \to a) - v_i(\sigma^t, I) \Bigr)$$

Each player then updates their next strategy using **regret matching**, choosing actions in proportion to their positive regret $$R_i^{T,+}(I, a) = \max(R_i^T(I, a), 0)$$ (or uniformly if all regrets are non-positive):

$$\sigma_i^{T+1}(I, a) = \frac{R_i^{T,+}(I, a)}{\sum_{a' \in A(I)} R_i^{T,+}(I, a')}$$

Why is this so nice? In **two-player zero-sum** games, the average regret $$\frac{1}{T} R_i^T(I, a)$$ shrinks at $$O(1/\sqrt{T})$$, and the **average strategy** $$\bar{\sigma}^T$$ converges to a Nash equilibrium. (In general-sum or 3+ player games, regret matching no longer guarantees convergence to a Nash equilibrium—only to a coarse correlated equilibrium, which is a much weaker notion.)

What makes this genuinely exciting in 2016 is how far CFR has already been pushed:

- **Cepheus** (Bowling et al., *Science* 2015) used a faster variant, **CFR+** (Tammelin, 2014), to essentially solve **heads-up limit Hold'em**—making it the largest imperfect-information game solved to date.
- **Claudico** (CMU, April 2015) took on top human pros in **heads-up no-limit Hold'em** and narrowly lost. No-limit Hold'em has a vastly larger action space because players can bet any chip amount, so bridging that gap feels like the big open challenge heading into 2017.
- Earlier this year, Heinrich and Silver (2016) introduced **Neural Fictitious Self-Play (NFSP)**, combining deep reinforcement learning with fictitious play to learn approximate equilibria directly from self-play in imperfect-information games without hand-built abstractions.

---

## 3. Ad Auctions: Mechanism Design in the Wild

One of the cleanest places where game theory stops feeling abstract is online advertising. Every time a query hits Google or a user scrolls through Facebook's News Feed, an auction allocates scarce ad slots in milliseconds.

### Google's GSP vs. Facebook's VCG

In a simplified **Generalized Second-Price (GSP)** auction, advertisers submit bids $$b_i$$ and receive a quality score $$q_i$$ (capturing predicted click-through rate and relevance). Ads are ranked by **Ad Rank** $$r_i = b_i q_i$$, and each winner pays the minimum bid required to stay ahead of the advertiser directly below them:

$$p_i^{\text{GSP}} = \frac{r_{i+1}}{q_i} + \epsilon$$

It is a famous fact that **truthful bidding is not a dominant strategy** in GSP—if the gap between slot 1 and slot 2 is large, the top bidder can sometimes shade their bid, drop a slot, and pay much less per click for a higher net surplus.

What surprised me when reading Edelman, Ostrovsky, and Schwarz (2007) and Varian (2007) is the *positive* result: even though GSP isn't truthful, it admits a **locally envy-free equilibrium** with the exact same allocation and revenue as the classic **Vickrey–Clarke–Groves (VCG)** mechanism.

By contrast, Facebook famously adopted a **VCG** auction for its ads (Varian & Harris, 2014). In a multi-slot position auction where slot $$j$$ has click-through rate $$\alpha_1 > \alpha_2 > \dots > \alpha_k > \alpha_{k+1} = 0$$, a winner's VCG payment equals the **externality** imposed on everyone displaced by one slot:

$$p_i^{\text{VCG, total}} = \sum_{j=i+1}^{k+1} (\alpha_{j-1} - \alpha_j)\, v_j$$

where $$v_j$$ is the value (or bid) of the advertiser originally in slot $$j$$. (In a quality-weighted auction, $$v_j = b_j q_j$$.) Because your payment depends only on *other* advertisers' bids—never your own—truthful bidding is a dominant strategy in the static single-shot game.

```mermaid
flowchart TB
    subgraph Bidders["Advertisers (Bid, Quality Score)"]
        A1["Nike: bid $5.00, QS 0.9 -> Rank 4.50"]
        A2["Adidas: bid $4.00, QS 1.0 -> Rank 4.00"]
        A3["Puma: bid $3.00, QS 0.9 -> Rank 2.70"]
    end

    subgraph Engine["GSP Auction Engine"]
        Sort["Sort by Ad Rank (bid * QS)"]
        Price["Price = next Rank / own QS + $0.01"]
    end

    subgraph Results["GSP Clearing Prices (per click)"]
        P1["1. Nike pays $4.45"]
        P2["2. Adidas pays $2.71"]
        P3["3. Puma pays $0.01 (reserve)"]
    end

    A1 & A2 & A3 --> Sort
    Sort --> Price
    Price --> P1 & P2 & P3
```

Here is a small Python 3.5 simulator comparing both mechanisms on the exact same inputs (with consistent Ad Ranks and slot click-through rates):

```python
from typing import Dict, List


def gsp_auction(
    bids: Dict[str, float],
    quality_scores: Dict[str, float],
    reserve: float = 0.01
) -> Dict[str, dict]:
    """Generalized Second-Price auction with quality-score ranking."""
    ad_ranks = {adv: bids[adv] * quality_scores[adv] for adv in bids}
    ranking = sorted(ad_ranks.keys(), key=lambda a: ad_ranks[a], reverse=True)

    results = {}
    for pos, adv in enumerate(ranking):
        if pos + 1 < len(ranking):
            next_rank = ad_ranks[ranking[pos + 1]]
            price = min(bids[adv], next_rank / quality_scores[adv] + reserve)
        else:
            price = reserve
        results[adv] = {
            'position': pos + 1,
            'ad_rank': round(ad_ranks[adv], 2),
            'cpc': round(price, 2),
        }
    return results


def vcg_position_auction(
    bids: Dict[str, float],
    quality_scores: Dict[str, float],
    slot_ctrs: List[float]
) -> Dict[str, dict]:
    """
    Multi-slot VCG position auction.

    Each winner's total payment equals the externality imposed on advertisers
    bumped down by one slot:
        sum_{j = i+1}^{k} (ctr[j-1] - ctr[j]) * ad_rank[j]
    """
    ad_ranks = {adv: bids[adv] * quality_scores[adv] for adv in bids}
    ranking = sorted(ad_ranks.keys(), key=lambda a: ad_ranks[a], reverse=True)
    num_slots = min(len(slot_ctrs), len(ranking))

    # Pad with a dummy zero slot CTR for the advertiser bumped off the page
    ctrs = list(slot_ctrs[:num_slots]) + [0.0]

    results = {}
    for i in range(num_slots):
        adv = ranking[i]
        total_externality = 0.0
        for j in range(i + 1, len(ranking)):
            ctr_before = ctrs[j - 1] if j - 1 < num_slots else 0.0
            ctr_after = ctrs[j] if j < num_slots else 0.0
            total_externality += (ctr_before - ctr_after) * ad_ranks[ranking[j]]
        results[adv] = {
            'position': i + 1,
            'total_payment': round(total_externality, 4),
            'expected_cpc': round(total_externality / (ctrs[i] * quality_scores[adv]), 2),
        }
    return results


bids = {'Nike': 5.00, 'Adidas': 4.00, 'Puma': 3.00}
quality = {'Nike': 0.9, 'Adidas': 1.0, 'Puma': 0.9}
slot_ctrs = [0.10, 0.06, 0.03]

print('GSP:', gsp_auction(bids, quality))
# GSP: Nike pos 1 ($4.45), Adidas pos 2 ($2.71), Puma pos 3 ($0.01)
print('VCG:', vcg_position_auction(bids, quality, slot_ctrs))
# VCG: Nike pos 1 (total 0.241, expected CPC $2.68), Adidas pos 2 (0.081, $1.35), Puma pos 3 (0.0, $0.00)
```

In real ad systems, even VCG gets complicated by repeated play, **budget pacing** (throttling participation so a campaign lasts the day), and advertisers adjusting bids over time. Papers like Nekipelov, Syrgkanis, and Tardos (2015) are fascinating precisely because they drop the assumption that bidders compute exact equilibria and instead assume they run **no-regret learning algorithms** over repeated auctions.

---

## 4. Deep Learning Meets Games: AlphaGo, GANs, and Multi-Agent RL

2016 was the year deep learning and game theory stopped sitting in separate hallways.

### AlphaGo (March 2016)

Go has roughly $$2.1 \times 10^{170}$$ legal board positions (compared to around $$10^{44}$$–$$10^{47}$$ in chess) and an even larger game-tree complexity (on the order of $$10^{360}$$). Exhaustive minimax isn't even on the table.

What struck me reading Silver et al. (*Nature*, 2016) is how cleanly AlphaGo separates intuition from lookahead across four components:

1. A **supervised-learning (SL) policy network** trained to imitate expert human moves.
2. A **reinforcement-learning (RL) policy network** initialized from the SL network and improved via self-play.
3. A **value network** predicting win probability, trained on *separate* RL self-play games specifically to avoid overfitting strongly correlated positions from the same game.
4. A **fast linear rollout policy** combined with the policy and value networks inside **Monte Carlo Tree Search (MCTS)**.

The match against Lee Sedol also offered a vivid lesson in **bounded rationality**. In Game 2, **Move 37** looked bizarre to human commentators and had a tiny probability under the human-imitation policy—yet search confirmed it was brilliant. Two games later, in Game 4, Lee Sedol played **Move 78**, a sharp wedge that knocked AlphaGo out of its comfortable distribution, exposing a blind spot in its value estimates and forcing a win. Even a system beating a world champion still has fragile corners when pushed off-policy.

### Generative Adversarial Networks (2014–2016)

Goodfellow et al. (2014) framed generative modeling directly as a two-player minimax game between a generator $$G$$ and a discriminator $$D$$:

$$\min_G \max_D\; \mathbb{E}_{x \sim p_{\text{data}}}[\log D(x)] + \mathbb{E}_{z \sim p_z}[\log(1 - D(G(z)))]$$

```mermaid
flowchart LR
    Z["Noise z ~ p_z"] --> G["Generator G"]
    G --> Fake["Fake x = G(z)"]
    Real["Real x ~ p_data"] --> D["Discriminator D"]
    Fake --> D
    D --> Loss["Minimax Loss"]
    Loss -.->|"Maximize"| D
    Loss -.->|"Minimize (or max log D)"| G
```

Two details from the 2014 paper matter a lot in practice:

1. For a fixed $$G$$, the optimal discriminator is $$D^*(x) = \frac{p_{\text{data}}(x)}{p_{\text{data}}(x) + p_g(x)}$$. Plugging $$D^*$$ back in shows that minimizing the generator objective is equivalent to minimizing the **Jensen–Shannon divergence** between $$p_{\text{data}}$$ and $$p_g$$ (up to a constant $$-\log 4$$).
2. Early in training, when $$G$$ is weak and $$D$$ easily rejects fakes, $$\log(1 - D(G(z)))$$ saturates and gives tiny gradients. In practice, people switch to the **non-saturating heuristic**: *maximizing* $$\mathbb{E}_{z \sim p_z}[\log D(G(z))]$$.

That still leaves GANs notoriously finicky to train—simultaneous gradient descent in a minimax game can **cycle** or suffer **mode collapse**, where $$G$$ concentrates all its mass on a few outputs that temporarily fool $$D$$. Much of the coolest work this year has been trying to tame those game dynamics: **DCGAN** (Radford et al., 2015/2016) stabilized architectures, **f-GAN** (Nowozin et al., 2016) generalized the objective beyond Jensen–Shannon divergence to arbitrary $$f$$-divergences, and **Improved Techniques for Training GANs** (Salimans et al., NIPS 2016) introduced feature matching, minibatch discrimination, historical averaging, and one-sided label smoothing. It feels like we still don't have a clean theoretical fix—just a growing bag of sharp heuristics.

### Adversarial Examples & Multi-Agent RL

Two other directions caught my eye this year:

- **Adversarial examples**: Szegedy et al. (2014) and Goodfellow et al.'s **Fast Gradient Sign Method (FGSM)** (2015) showed that tiny worst-case perturbations fool image classifiers. By 2016, Papernot et al. showed you can even mount **black-box attacks** by training a substitute model. Framing robustness as an attacker–defender game makes it immediately obvious why static train/test splits miss real vulnerabilities.
- **Multi-agent RL (MARL)**: If two agents run Q-learning independently in the same environment, each agent's world becomes **non-stationary** because the other agent's policy is changing too. That breaks single-agent convergence guarantees. Recent work like Foerster et al. (2016) on learning to communicate (**RIAL/DIAL**) hints at how rich cooperative and competitive dynamics get when agents co-adapt.
- **Mean Field Games (for large populations)**: When the number of players grows huge (traffic routing, crowds, markets), classical game theory blows up. Lasry and Lions (2007) approximated the population by a density $$\rho(x, t)$$ coupled to a representative agent's optimal control—combining a *forward* **Fokker–Planck (continuity) equation** for the population density with a *backward* **Hamilton–Jacobi–Bellman (HJB)** equation for each agent's value function $$u(x, t)$$:

$$\partial_t \rho - \nu \Delta \rho + \nabla \cdot (\rho\, \nabla_p H(x, \nabla u)) = 0$$

$$-\partial_t u - \nu \Delta u + H(x, \nabla u) = F(x, \rho)$$

I have only scratched the surface of the PDE side, but the forward-backward coupling makes intuitive sense: individuals optimize looking *forward* in time against where the crowd is going, while the crowd evolves according to what individuals actually do.

---

## 5. Open Questions Heading Into 2017

What excites me most about game theory in AI right now isn't what has been solved—it is what still feels wide open at the end of 2016:

- **No-limit Texas Hold'em**: After Cepheus solved limit Hold'em and Claudico fell short against pros in no-limit, can CFR-style algorithms (plus better abstraction or deep learning) finally beat top humans at heads-up no-limit Hold'em—or even multiplayer poker?
- **Stable GAN training**: Can someone replace the 2016 pile of stabilization tricks with a smoother divergence or a better optimization rule that actually converges reliably?
- **Multi-agent RL beyond toy environments**: How do we get agents that neither cycle forever nor collapse to brittle policies when trained simultaneously with friends and rivals?
- **Repeated learning in mechanisms**: Real ad auctions and recommender systems aren't one-shot games. Designing incentives when both platforms *and* users are running adaptive algorithms feels like a huge, underexplored space.

If there is one takeaway I want to carry into grad school, it is to always ask: *when I deploy this model, who else is optimizing against it?*

---

## References

- von Neumann, J., & Morgenstern, O. (1944). [*Theory of Games and Economic Behavior*](https://doi.org/10.1515/9781400829460).
- Nash, J. (1950). ["Equilibrium Points in N-Person Games."](https://doi.org/10.1073/pnas.36.1.48) *PNAS*.
- Daskalakis, C., Goldberg, P. W., & Papadimitriou, C. H. (2006). ["The Complexity of Computing a Nash Equilibrium."](https://doi.org/10.1137/070699652) *STOC* / *SIAM J. Comput.* (2009).
- Chen, X., Deng, X., & Teng, S.-H. (2006). ["Settling the Complexity of Computing Two-Player Nash Equilibria."](https://doi.org/10.1145/1516512.1516516) *FOCS* / *JACM* (2009).
- Edelman, B., Ostrovsky, M., & Schwarz, M. (2007). ["Internet Advertising and the Generalized Second-Price Auction."](https://doi.org/10.1257/aer.97.1.242) *American Economic Review*.
- Varian, H. R. (2007). ["Position Auctions."](https://doi.org/10.1016/j.ijindorg.2006.10.002) *International Journal of Industrial Organization*.
- Varian, H. R., & Harris, C. (2014). ["The VCG Auction in Theory and Practice."](https://doi.org/10.1257/aer.104.5.442) *American Economic Review*.
- Nekipelov, D., Syrgkanis, V., & Tardos, E. (2015). ["Econometrics for Learning Agents."](https://doi.org/10.1145/2764468.2764522) *EC*.
- Lasry, J.-M., & Lions, P.-L. (2007). ["Mean Field Games."](https://doi.org/10.1007/s11537-007-0657-8) *Japanese Journal of Mathematics*.
- Zinkevich, M., Johanson, M., Bowling, M., & Piccione, C. (2007). ["Regret Minimization in Games with Incomplete Information."](https://proceedings.neurips.cc/paper/2007/hash/08d98638c6fcd194a4b1e6992063e944-Abstract.html) *NIPS*.
- Tammelin, O. (2014). ["Solving Large Imperfect Information Games Using CFR+."](https://arxiv.org/abs/1407.5042) arXiv:1407.5042.
- Bowling, M., Burch, N., Johanson, M., & Tammelin, O. (2015). ["Heads-up Limit Hold'em Poker is Solved."](https://doi.org/10.1126/science.1259433) *Science*.
- Heinrich, J., & Silver, D. (2016). ["Deep Reinforcement Learning from Self-Play in Imperfect-Information Games"](https://arxiv.org/abs/1603.01121) (NFSP). arXiv:1603.01121.
- Silver, D., et al. (2016). ["Mastering the Game of Go with Deep Neural Networks and Tree Search."](https://doi.org/10.1038/nature16961) *Nature*.
- Goodfellow, I., et al. (2014). ["Generative Adversarial Nets."](https://proceedings.neurips.cc/paper/2014/hash/f033ed80deb0234979a61f95710dbe25-Abstract.html) *NIPS*.
- Goodfellow, I., Shlens, J., & Szegedy, C. (2015). ["Explaining and Harnessing Adversarial Examples."](https://arxiv.org/abs/1412.6572) *ICLR*.
- Papernot, N., et al. (2016). ["Practical Black-Box Attacks against Machine Learning."](https://arxiv.org/abs/1602.02697) *AsiaCCS* (arXiv:1602.02697).
- Radford, A., Metz, L., & Chintala, S. (2015). ["Unsupervised Representation Learning with Deep Convolutional Generative Adversarial Networks"](https://arxiv.org/abs/1511.06434) (DCGAN). arXiv:1511.06434.
- Nowozin, S., Cseke, B., & Tomioka, R. (2016). ["f-GAN: Training Generative Neural Samplers using Variational Divergence Minimization."](https://proceedings.neurips.cc/paper/2016/hash/cedebb6e872f539bef8c3f919874e9d7-Abstract.html) *NIPS*.
- Salimans, T., et al. (2016). ["Improved Techniques for Training GANs."](https://proceedings.neurips.cc/paper/2016/hash/8a3363abe792db2d8761d6403605aeb7-Abstract.html) *NIPS*.
- Foerster, J., et al. (2016). ["Learning to Communicate with Deep Multi-Agent Reinforcement Learning."](https://proceedings.neurips.cc/paper/2016/hash/c7635bfd99248a2cdef8249ef7bfbef4-Abstract.html) *NIPS*.
- Nisan, N., Roughgarden, T., Tardos, E., & Vazirani, V. (2007). [*Algorithmic Game Theory*](https://doi.org/10.1017/CBO9780511800481).
