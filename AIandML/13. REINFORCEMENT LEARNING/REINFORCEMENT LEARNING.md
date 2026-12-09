Notes are prepared by Harshal Dhake

```text
13. REINFORCEMENT LEARNING
│   │
│   ├── Agent and Environment
│   ├── States and Actions
│   ├── Rewards
│   ├── Markov Decision Processes
│   ├── Bellman Equation
│   ├── Q-Learning
│   ├── Deep Q-Networks
│   ├── Policy Gradients
│   ├── Actor-Critic
│   └── PPO
│
```

## Learning to Act Through Feedback

Reinforcement learning (RL) studies sequential decisions where an agent's actions affect future observations and rewards. Unlike supervised learning, a dataset of correct actions is not necessarily given; the agent gathers experience by interacting with an environment or a simulator. Specify the objective, horizon, safety constraints, and evaluation scenarios carefully: optimizing a poorly designed reward can produce unwanted behavior.

### Agent and Environment

The **agent** selects actions; the **environment** returns the next observation/state and reward. At time \(t\), the interaction is \((s_t,a_t,r_{t+1},s_{t+1})\). An environment can be a simulator, game, robot, or service. An observation may be incomplete, so the agent's input need not be the true state. Offline RL learns from a fixed logged dataset, while online RL collects new interactions; unsafe or costly exploration makes online experimentation inappropriate in many domains.

### States and Actions

A **state** should summarize information needed to predict future outcomes. A partially observable problem instead provides observations; a policy may need memory or a belief state. **Actions** can be discrete (choose a move) or continuous (set a torque/control value), affecting the method and output parameterization. State/action design is part of the modeling task: omitted history can violate the Markov assumption; overly large spaces make learning difficult.

### Rewards

Reward \(r_t\) is a numerical signal for immediate outcomes. The goal is commonly to maximize expected discounted return \(G_t=\sum_{k=0}^{\infty}\gamma^k r_{t+k+1}\), where \(0\le\gamma<1\). Large \(\gamma\) emphasizes long-term consequences. Reward shaping can speed learning, but changes can introduce loopholes or change the optimal policy. Treat constraints (safety, fairness, legal requirements) explicitly; a penalty alone may not guarantee they are respected.

### Markov Decision Processes

An MDP is \((S,A,P,R,\gamma)\): states, actions, transition distribution \(P(s'|s,a)\), reward rule \(R\), and discount. The Markov property says the next-state distribution depends on current state/action, not the full earlier history. A policy \(\pi(a|s)\) defines action choices. The state-value \(V^\pi(s)\) is expected return following \(\pi\); action-value \(Q^\pi(s,a)\) is expected return after choosing \(a\), then following \(\pi\). Episodic tasks terminate; continuing tasks do not.

### Bellman Equation

The Bellman expectation relation is \(V^\pi(s)=\mathbb E_\pi[r_{t+1}+\gamma V^\pi(s_{t+1})|s_t=s]\). The optimal relation is \(V^*(s)=\max_a\mathbb E[r+\gamma V^*(s')|s,a]\). It decomposes a long-horizon value into immediate reward plus discounted future value. These equations motivate dynamic programming and temporal-difference learning; they do not mean the agent knows the transition model.

### Q-Learning

Q-learning is a model-free, off-policy temporal-difference method:

```text
Q(s, a) <- Q(s, a) + alpha * [r + gamma * max_a' Q(s', a') - Q(s, a)]
```

`alpha` is step size, `gamma` discounts future reward, and the bracket is the TD error. The max target is greedy even if behavior explores (for example, epsilon-greedy). Q-learning assumes manageable state-action representations in its tabular form; function approximation raises stability challenges. Epsilon should be scheduled thoughtfully; a greedy evaluation policy is generally separate from exploratory training.

### Deep Q-Networks

A DQN approximates action values \(Q(s,a;\theta)\) with a neural network and chooses among discrete actions. Experience replay samples older transitions to reduce correlation; a target network updated periodically or softly stabilizes bootstrap targets. DQN is not a direct fit for arbitrary continuous actions without extensions. Overestimation, unstable learning, reward scaling, and exploration failures remain possible; compare multiple seeds and validate the observation/reward pipeline.

### Policy Gradients

Policy-gradient methods parameterize a stochastic policy and adjust its parameters to increase expected return. They directly support stochastic policies and continuous actions. The REINFORCE estimator uses sampled returns and can have high variance; baselines such as a value estimate reduce variance without changing the expected gradient under appropriate conditions. Policy gradients are on-policy in common forms and may need many environment samples.

### Actor-Critic

An **actor** selects actions (policy); a **critic** estimates value or advantage to guide updates. The advantage \(A(s,a)=Q(s,a)-V(s)\) measures how much better an action was than expected. Actor-critic combines policy learning with value-based variance reduction, but errors in the critic can bias or destabilize updates. Monitor value loss, policy entropy, returns, and constraint violations.

### PPO

Proximal Policy Optimization (PPO) is a widely used on-policy actor-critic method. It clips the policy probability ratio \(r_t(\theta)=\pi_\theta(a_t|s_t)/\pi_{\theta_{\mathrm{old}}}(a_t|s_t)\) in a surrogate objective, discouraging overly large policy changes in one update. Clipping is a practical stabilizer, not a guarantee of safe or monotonic improvement. PPO requires careful rollout length, batch size, learning rate, advantage normalization, and multiple seeds.

**Evaluation and practice.** Compare against a random policy and a meaningful heuristic; average returns over independent seeds and held-out environment configurations. Report variability (for example, confidence intervals) and safety/constraint metrics, not just the best episode. Separate training from evaluation, avoid selecting checkpoints on the test scenarios, and test sim-to-real differences before deployment. In high-stakes settings use action constraints, human oversight, and controlled rollout; unconstrained exploration on real systems can cause harm.

## Topic-by-Topic Interview Notes

### Agent and Environment

**Definition:** The agent chooses actions; the environment provides observations, rewards, and subsequent states.<br>
**Why it matters:** RL is defined by this interaction loop, so simulator assumptions and reward timing shape what is learned.<br>
**Interview answer:** “At each step the agent observes, acts, and receives feedback; I first verify that the environment transition and reward faithfully represent the intended task.”<br>
**Example:** A robot simulator returns a new pose and collision penalty after a movement action.<br>
**Pitfall:** Simulator bugs or reward timing errors can produce policies that exploit artifacts rather than solve the real problem.<br>

### States and Actions

**Definition:** State summarizes decision-relevant information; actions are choices available to the policy.<br>
**Why it matters:** Representation determines whether the process is Markov and how large or continuous the decision space is.<br>
**Interview answer:** “If history affects outcomes beyond the current observation, I need a richer state, memory, or belief representation; continuous actions need a suitable policy output.”<br>
**Example:** Position alone may not describe a moving object; velocity may also be needed to predict the next state.<br>
**Pitfall:** Missing variables create partial observability; an action set with unsafe choices should be constrained, not merely discouraged by reward.<br>

### Rewards

**Definition:** A reward is a scalar feedback signal for an outcome at a particular step.<br>
**Why it matters:** Cumulative reward defines the optimization target, so reward design influences learned behavior.<br>
**Interview answer:** “I design reward components to reflect the actual objective and constraints, then test for reward hacking and behavior that optimizes proxies.”<br>
**Worked example:** A one-time goal reward of 1 discounted by \(\gamma=0.9\) over three steps contributes \(0.9^2=0.81\) if received two transitions later.<br>
**Pitfall:** Dense shaping can alter the optimal policy; reward scale affects learning stability and does not guarantee safety.<br>

### Markov Decision Processes

**Definition:** An MDP specifies state/action spaces, transition probabilities, reward function, and discount factor.<br>
**Why it matters:** It provides a mathematical framework for value functions, policies, and sequential optimization.<br>
**Interview answer:** “The Markov property says the current state contains information needed to predict the next state and reward given an action.”<br>
**Example:** In a board game, the board arrangement plus player-to-move may be a state; turn count may also matter if rules depend on it.<br>
**Pitfall:** Omitting relevant history violates the assumption; partial-observation tasks need belief or recurrent methods.<br>

### Bellman Equation

**Definition:** A Bellman equation expresses value as expected immediate reward plus discounted value of subsequent states.<br>
**Why it matters:** It turns long-term return into a recursive relation that supports dynamic programming and TD methods.<br>
**Interview answer:** “For a fixed policy, state value is the expectation over the next reward and next-state value; the optimal equation additionally maximizes over actions.”<br>
**Worked example:** If immediate reward is 2, next-state value is 10, and \(\gamma=0.9\), that transition's backed-up target is \(2+0.9(10)=11\).<br>
**Pitfall:** The target depends on a valid state/value estimate and discount convention; bootstrapping from a poor estimate can propagate error.<br>

### Q-Learning

**Definition:** Q-learning estimates the optimal action-value function with a temporal-difference update.<br>
**Why it matters:** It learns a greedy policy from sampled transitions without needing a known transition model.<br>
**Interview answer:** “It is off-policy because the target uses the best next action even when behavior explores; epsilon-greedy commonly supplies exploration.”<br>
**Worked example:** With \(Q=4,\alpha=.5,r=1,\gamma=.9,\max Q'=6\), new Q is \(4+.5(1+5.4-4)=5.2\).<br>
**Pitfall:** Tabular convergence assumptions require sufficient visits and suitable learning rates; function approximation can destabilize the update.<br>

### Deep Q-Networks

**Definition:** A DQN uses a neural network to approximate Q-values for a discrete action set.<br>
**Why it matters:** It extends value learning to high-dimensional observations such as images.<br>
**Interview answer:** “Replay decorrelates sampled transitions and a target network stabilizes bootstrapping; both address instability but do not eliminate it.”<br>
**Example:** For four discrete actions, the network outputs four Q estimates and selects the largest at evaluation.<br>
**Pitfall:** DQN is not naturally suited to continuous actions; overestimation, sparse rewards, and unstable seeds require careful diagnosis.<br>

### Policy Gradients

**Definition:** Policy-gradient methods optimize a parameterized policy to increase expected return.<br>
**Why it matters:** They directly represent stochastic or continuous-action policies.<br>
**Interview answer:** “The gradient increases probability of actions associated with higher return; a baseline can reduce estimator variance without changing the expected gradient.”<br>
**Example:** A Gaussian policy outputs mean and variance for a continuous control action.<br>
**Pitfall:** Monte Carlo returns have high variance; policy collapse or insufficient exploration can occur.<br>

### Actor-Critic

**Definition:** Actor-critic combines a policy actor with a critic estimating value or advantage.<br>
**Why it matters:** A critic provides a lower-variance learning signal for improving the actor.<br>
**Interview answer:** “The actor chooses actions and the critic evaluates them; critic bias or training instability can affect policy updates.”<br>
**Worked example:** An advantage \(A=Q-V=2\) means the sampled action performed two return units better than the state baseline estimate.<br>
**Pitfall:** Actor and critic losses interact; monitor value error, entropy, returns, and constraint violations rather than reward alone.<br>

### PPO

**Definition:** Proximal Policy Optimization is an on-policy actor-critic algorithm that clips a policy probability ratio in a surrogate objective.<br>
**Why it matters:** Clipping limits how strongly one update changes the new policy relative to the rollout policy.<br>
**Interview answer:** “PPO is a practical stable baseline, but clipping is not a formal safety guarantee; rollout size, learning rate, and environment sampling still matter.”<br>
**Example:** A ratio \(r=1.5\) with clip range 0.2 limits the surrogate's incentive to increase that sample's probability beyond the clipped region.<br>
**Pitfall:** Excessive clipping or poor advantage estimates can stall learning; report multiple seeds and held-out scenario performance.<br>