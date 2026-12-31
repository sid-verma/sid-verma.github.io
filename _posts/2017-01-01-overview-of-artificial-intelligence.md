---
title: "An Overview of Artificial Intelligence: From Turing and Symbolic Rules to Deep Learning"
date: 2017-01-01
categories:
  - Artificial Intelligence
  - Machine Learning
tags:
  - ai-history
  - deep-learning
  - neural-networks
  - machine-learning-fundamentals
  - agi
  - sequence
---

> *"I believe that at the end of the century the use of words and general educated opinion will have altered so much that one will be able to speak of machines thinking without expecting to be contradicted."*
> — **Alan Turing**, "Computing Machinery and Intelligence" (1950)

When I started putting together notes on AI before heading into grad school, it was easy to get the impression that the whole field began in 2012 with AlexNet—or in 2016 with AlphaGo. Almost every exciting headline right now revolves around deep neural networks, GPUs, and reinforcement learning.

Zooming out even a little makes the story much more interesting. What we call "AI" today is the product of sixty-plus years of wild optimism, genuine breakthroughs, painful winters, and ideas that sat quietly on the shelf for decades before the hardware and data finally caught up. This post is my attempt to stitch together that arc as of early 2017: from Turing's Imitation Game and symbolic expert systems to the deep learning boom reshaping vision, language, and game-playing right now.

> **Related reading**: For a closer look at strategic reasoning and AlphaGo's game-theoretic roots, see [Musings on Game Theory: From Poker and Ad Auctions to GANs and AlphaGo](/posts/musings-on-game-theory/).

---

## 1. The Dream of Thinking Machines (1950–1956)

### Turing's Imitation Game

In 1950, Alan Turing published *"Computing Machinery and Intelligence"* in the journal *Mind*. Rather than getting stuck trying to define consciousness or "true" thought, Turing proposed an operational test: if a human interrogator communicating over text cannot reliably tell a machine from a person, we have a practical standard for machine intelligence.

His move to sidestep the philosophical deadlock set the tone for the next several decades:

> *"The original question, 'Can machines think?' I believe to be too meaningless to deserve discussion."*

### Dartmouth and Early Optimism

Six years later, in the summer of 1956, a small group of researchers—including John McCarthy (who coined the term *artificial intelligence*), Marvin Minsky, Claude Shannon, Nathaniel Rochester, Allen Newell, and Herbert Simon—gathered at Dartmouth College. Their proposal made a bold bet:

> *"Every aspect of learning or any other feature of intelligence can in principle be so precisely described that a machine can be made to simulate it."*

Early enthusiasm was extraordinary. In 1958, Herbert Simon predicted that within ten years a digital computer would be world chess champion (in reality, IBM's Deep Blue defeated Garry Kasparov in 1997—nearly forty years later). That gap between grand predictions and hard reality would define AI's first few decades.

---

## 2. Symbolic AI, Expert Systems, and the Two Winters

### Good Old-Fashioned AI

Through the 1960s and 1970s, the dominant paradigm was **symbolic AI**: intelligence as logical manipulation of explicit, human-readable rules.

- **Logic Theorist (1956)**: Newell, Shaw, and Simon's program proved dozens of theorems from Russell and Whitehead's *Principia Mathematica*.
- **ELIZA (1966)**: Joseph Weizenbaum's pattern-matching chatbot surprised everyone—including Weizenbaum—by how quickly users projected understanding onto simple text rules.
- **SHRDLU (1972)**: Terry Winograd's system reasoned about and manipulated objects in a simulated blocks world using natural language.
- **Expert Systems (1970s–1980s)**: Programs like MYCIN (medical diagnosis), DENDRAL (mass-spectrometry analysis), and XCON (configuring DEC computer systems) encoded domain expertise as thousands of `IF ... THEN ...` rules.

By the mid-1980s, commercial expert systems were a booming industry.

### Why the Winters Hit

Progress stalled twice—first in the **mid-to-late 1970s** (after DARPA tightened funding and the UK's 1973 Lighthill Report questioned AI's practical payoff), and again in the **late 1980s to early 1990s**, when the expert-systems bubble burst and specialized Lisp machines lost out to general-purpose hardware.

Looking back, the root flaw of pure symbolic AI is obvious in hindsight: **we cannot write down explicit rules for most of what we know**. You recognize a friend's face in a crowd instantly, or judge whether a sentence sounds sarcastic, without being able to formalize the exact feature list in `IF-THEN` logic. Maintaining thousands of brittle, hand-crafted rules turned out not to scale to the messy real world.

At the same time, neural network research had suffered its own freeze after Minsky and Papert's *Perceptrons* (1969) highlighted the mathematical limits of single-layer linear perceptrons (such as their inability to learn `XOR`). It took years for the field to look past that setback.

---

## 3. The Connectionist Revival

While symbolic AI cooled off, a small group of researchers kept pushing **connectionism**—learning representations directly from data rather than hand-coding rules.

- **Backpropagation (1986)**: Rumelhart, Hinton, and Williams popularized reverse-mode automatic differentiation for training multi-layer networks via gradient descent in *"Learning Representations by Back-Propagating Errors"*.
- **Universal Approximation (1989, 1991)**: Cybenko and Hornik proved that a feedforward network with a single hidden layer and suitable nonlinear activations can approximate any continuous function on a compact subset of $$\mathbb{R}^n$$ arbitrarily well. (Existence doesn't guarantee easy learning, though—a caveat worth keeping in mind!)
- **Convolutional Neural Networks (1989–1998)**: Yann LeCun and colleagues showed with **LeNet** that weight-sharing convolutional filters could read handwritten ZIP codes and bank checks directly from pixels.
- **LSTM (1997)**: Hochreiter and Schmidhuber introduced **Long Short-Term Memory** units with gated memory cells to fight the vanishing-gradient problem in recurrent networks.

Even with those building blocks in place, deep networks remained hard to train on 1990s–2000s CPUs and small datasets. For most of the 2000s, support vector machines (SVMs), random forests, and carefully engineered features dominated practical machine learning.

---

## 4. The Deep Learning Boom (2012–2016)

### The ImageNet Moment and Deeper Architectures

Everything flipped in September 2012 when **AlexNet** (Krizhevsky, Sutskever, and Hinton) won the ImageNet Large Scale Visual Recognition Challenge with a **15.3%** top-5 error rate—crushing the runner-up at **26.2%**. Nothing in the core theory was completely alien to the 1990s; what came together was:

1. **Data**: ImageNet supplied ~1.2 million labeled training images across 1,000 categories.
2. **Compute**: Training on NVIDIA GPUs turned weeks of CPU work into days.
3. **Training tricks**: **ReLU** activations sped up convergence and eased gradient flow, while **dropout** helped curb overfitting.

Over the next three years, vision architectures raced forward: **VGG (2014)** and **GoogLeNet (2014)** went deeper, and **ResNet (He et al., 2015)** pushed to 152 layers—driving top-5 ImageNet error down to **3.57%**, below commonly cited human benchmarks (~5.1%). The key trick in ResNet—**skip connections** $$y = F(x) + x$$—gives gradients an unobstructed path backward through the network.

### Learning as Optimization (and Why Gradients Vanish)

At its core, supervised deep learning fits parameters $$\theta$$ by minimizing an empirical loss:

$$\theta^* = \arg\min_\theta \frac{1}{n} \sum_{i=1}^{n} L(f_\theta(x_i), y_i)$$

Backpropagation applies the chain rule across layers $$a_1, \dots, a_L$$ using Jacobian products:

$$\frac{\partial L}{\partial a_k} = \frac{\partial L}{\partial a_L} \prod_{j=k+1}^{L} \frac{\partial a_j}{\partial a_{j-1}}$$

Writing it as a product immediately reveals the classic headache of deep networks: if each Jacobian factor tends to shrink gradients (as with saturating sigmoid activations, whose derivative peaks at $$0.25$$), the product decays **exponentially** with depth—early layers barely learn. If factors grow larger than $$1$$, gradients **explode**.

Here is a quick Python 3.5 / NumPy experiment that made this click for me far more than any equation alone:

```python
import numpy as np


def simulate_gradient_flow(depth, width=64, activation='sigmoid', seed=0):
    """Compare average gradient norm reaching the first layer for deep MLPs."""
    rng = np.random.RandomState(seed)
    x = rng.randn(1, width)

    # Xavier-style scaling for sigmoid; He-style scaling for ReLU
    if activation == 'sigmoid':
        scale = np.sqrt(1.0 / width)
    else:
        scale = np.sqrt(2.0 / width)

    weights = [rng.randn(width, width) * scale for _ in range(depth)]

    # Forward pass
    activations = [x]
    pre_acts = []
    h = x
    for W in weights:
        z = np.dot(h, W)
        pre_acts.append(z)
        if activation == 'sigmoid':
            h = 1.0 / (1.0 + np.exp(-z))
        else:
            h = np.maximum(0.0, z)
        activations.append(h)

    # Backward pass from a unit gradient at the output layer
    grad = np.ones_like(h)
    for z, W in zip(reversed(pre_acts), reversed(weights)):
        if activation == 'sigmoid':
            s = 1.0 / (1.0 + np.exp(-z))
            local = s * (1.0 - s)
        else:
            local = (z > 0.0).astype(float)
        grad = np.dot(grad * local, W.T)

    return float(np.linalg.norm(grad))


for depth in [2, 5, 10, 20]:
    sig_norm = simulate_gradient_flow(depth, activation='sigmoid')
    relu_norm = simulate_gradient_flow(depth, activation='relu')
    print('depth={:2d} | sigmoid grad norm={:.2e} | relu grad norm={:.2e}'.format(
        depth, sig_norm, relu_norm
    ))
```

By depth 20, the sigmoid gradient shrinks by roughly twelve orders of magnitude (down near $$10^{-13}$$), while the He-initialized ReLU network keeps its gradient norm right around the output scale ($$\sqrt{64} = 8$$, hovering near $$10$$–$$20$$). Seeing that gap makes the rise of ReLU, Batch Normalization (Ioffe & Szegedy, 2015), and residual connections feel completely inevitable.

---

## 5. Beyond Vision: Language, Games, and Generative Models

What made 2013–2016 feel like a real paradigm shift—rather than just a vision trick—is how quickly the same toolkit spilled into completely different domains:

```mermaid
flowchart LR
    Data["Raw Data / Interaction"] --> Rep["Learned Representations"]
    Rep --> Vision["Vision: AlexNet (2012), ResNet (2015)"]
    Rep --> NLP["NLP: Word2Vec (2013), Seq2Seq + Attention (2014-2015)"]
    Rep --> RL["RL & Games: DQN (2013/2015), AlphaGo (2016)"]
    Rep --> Gen["Generative: VAEs (2013), GANs (2014)"]
```

- **Distributed Word Representations**: **Word2Vec** (Mikolov et al., 2013) and **GloVe** (Pennington et al., 2014) replaced sparse one-hot word vectors with dense embeddings capturing semantic relationships directly from raw text corpora.
- **Sequence-to-Sequence Learning & Attention**: Sutskever et al. (2014) and Cho et al. (2014) showed that encoder-decoder RNNs could translate sentences end-to-end. Shortly after, **Bahdanau, Cho, and Bengio (2015)** added an **attention mechanism**, letting the decoder look back at every encoder hidden state instead of cramming an entire sentence into a single fixed-size vector. By late 2016, Google had already rolled out neural machine translation (**GNMT**) in production.
- **Deep Reinforcement Learning**: DeepMind's **DQN** (Mnih et al., 2013/2015) learned to play dozens of Atari 2600 games straight from raw pixels and game scores, and **AlphaGo** (Silver et al., March 2016) defeated 18-time world champion Lee Sedol 4–1 by pairing deep policy and value networks with Monte Carlo Tree Search.
- **Deep Generative Models**: **Variational Autoencoders (VAEs)** (Kingma & Welling, 2013) paired neural networks with variational inference, while **Generative Adversarial Networks (GANs)** (Goodfellow et al., 2014) framed generation as a two-player minimax game between a generator and a discriminator.

---

## 6. Open Questions Entering 2017

Looking around at the start of 2017, it is tempting to extrapolate straight up—better vision, better translation, better game agents. At the same time, the gaps between today's best systems and general human intelligence feel pretty stark:

1. **Sample efficiency and common sense**: Humans can recognize a new object after seeing it once or twice; deep networks still crave huge labeled datasets or millions of simulated frames. Papers like Lake et al. (2016), *"Building Machines That Learn and Think Like People"*, make a strong case that we are still missing compositional reasoning and intuitive physics.
2. **Sequential bottlenecks in language**: Even with LSTMs and attention, RNNs process tokens one step at a time, making long sequences slow to train and hard to parallelize on GPUs. Finding architectures that capture long-range dependencies without strict sequential recurrence feels like an obvious next frontier.
3. **Robustness, interpretability, and AI safety**: Deep networks can be fooled by tiny adversarial perturbations (Goodfellow et al., 2015), and it is still hard to explain *why* a deep model made a particular decision. Work like Amodei et al.'s *"Concrete Problems in AI Safety"* (2016)—alongside broader debates sparked by Nick Bostrom's *Superintelligence* (2014)—highlights that reward hacking, distributional shift, and safe exploration are real engineering problems, not just sci-fi.
4. **Hype vs. reality**: Having read about two AI winters, I am trying to stay grounded. The progress since 2012 is undeniably real, but AI history is full of moments where early demos made the remaining 90% of the problem look much easier than it was.

If I am lucky, over the next few years of grad school I will get to watch at least a couple of those open questions crack—and maybe contribute a small piece of the story myself.

---

## References

- Turing, A. M. (1950). ["Computing Machinery and Intelligence."](https://doi.org/10.1093/mind/LIX.236.433) *Mind*, 59(236), 433–460.
- McCarthy, J., Minsky, M. L., Rochester, N., & Shannon, C. E. (1955). ["A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence."](http://jmc.stanford.edu/articles/dartmouth.html)
- Minsky, M., & Papert, S. (1969). [*Perceptrons*](https://mitpress.mit.edu/9780262630221/perceptrons/). MIT Press.
- Lighthill, J. (1973). ["Artificial Intelligence: A General Survey."](https://www.chilton-computing.org.uk/inf/literature/reports/lighthill_report/overview.htm) *Science Research Council*.
- Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). ["Learning Representations by Back-Propagating Errors."](https://doi.org/10.1038/323533a0) *Nature*, 323, 533–536.
- Cybenko, G. (1989). ["Approximation by Superpositions of a Sigmoidal Function."](https://doi.org/10.1007/BF02551274) *Mathematics of Control, Signals, and Systems*.
- Hornik, K. (1991). ["Approximation Capabilities of Multilayer Feedforward Networks."](https://doi.org/10.1016/0893-6080(91)90009-T) *Neural Networks*.
- Hochreiter, S., & Schmidhuber, J. (1997). ["Long Short-Term Memory."](https://doi.org/10.1162/neco.1997.9.8.1735) *Neural Computation*.
- LeCun, Y., Bottou, L., Bengio, Y., & Haffner, P. (1998). ["Gradient-Based Learning Applied to Document Recognition."](https://doi.org/10.1109/5.726791) *Proceedings of the IEEE*.
- Russell, S., & Norvig, P. (2009). [*Artificial Intelligence: A Modern Approach*](https://aima.cs.berkeley.edu/3rd-ed/) (3rd ed.). Prentice Hall.
- Krizhevsky, A., Sutskever, I., & Hinton, G. E. (2012). ["ImageNet Classification with Deep Convolutional Neural Networks."](https://proceedings.neurips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) *NIPS*.
- Mikolov, T., Chen, K., Corrado, G., & Dean, J. (2013). ["Efficient Estimation of Word Representations in Vector Space"](https://arxiv.org/abs/1301.3781) (Word2Vec). arXiv:1301.3781.
- Kingma, D. P., & Welling, M. (2013). ["Auto-Encoding Variational Bayes."](https://arxiv.org/abs/1312.6114) arXiv:1312.6114.
- Pennington, J., Socher, R., & Manning, C. D. (2014). ["GloVe: Global Vectors for Word Representation."](https://aclanthology.org/D14-1162/) *EMNLP*.
- Sutskever, I., Vinyals, O., & Le, Q. V. (2014). ["Sequence to Sequence Learning with Neural Networks."](https://proceedings.neurips.cc/paper/2014/hash/5a18e133cbf9f257297f410bb7eca942-Abstract.html) *NIPS*.
- Goodfellow, I., et al. (2014). ["Generative Adversarial Nets."](https://proceedings.neurips.cc/paper/2014/hash/f033ed80deb0234979a61f95710dbe25-Abstract.html) *NIPS*.
- Bostrom, N. (2014). [*Superintelligence: Paths, Dangers, Strategies*](https://global.oup.com/academic/product/superintelligence-9780199678112). Oxford University Press.
- Bahdanau, D., Cho, K., & Bengio, Y. (2015). ["Neural Machine Translation by Jointly Learning to Align and Translate."](https://arxiv.org/abs/1409.0473) *ICLR*.
- Ioffe, S., & Szegedy, C. (2015). ["Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift."](https://proceedings.mlr.press/v37/ioffe15.html) *ICML*.
- He, K., Zhang, X., Ren, S., & Sun, J. (2015). ["Deep Residual Learning for Image Recognition."](https://arxiv.org/abs/1512.03385) arXiv:1512.03385.
- Mnih, V., et al. (2015). ["Human-level Control through Deep Reinforcement Learning."](https://doi.org/10.1038/nature14236) *Nature*, 518, 529–533.
- Goodfellow, I., Shlens, J., & Szegedy, C. (2015). ["Explaining and Harnessing Adversarial Examples."](https://arxiv.org/abs/1412.6572) *ICLR*.
- Silver, D., et al. (2016). ["Mastering the Game of Go with Deep Neural Networks and Tree Search."](https://doi.org/10.1038/nature16961) *Nature*, 529, 484–489.
- Lake, B. M., Ullman, T. D., Tenenbaum, J. B., & Gershman, S. J. (2016). ["Building Machines That Learn and Think Like People."](https://doi.org/10.1017/S0140525X16001837) *Behavioral and Brain Sciences*.
- Amodei, D., Olah, C., Steinhardt, J., Christiano, P., Schulman, J., & Mané, D. (2016). ["Concrete Problems in AI Safety."](https://arxiv.org/abs/1606.06565) arXiv:1606.06565.
- Crevier, D. (1993). [*AI: The Tumultuous History of the Search for Artificial Intelligence*](https://archive.org/details/aitumultuoushist00crev). Basic Books.
