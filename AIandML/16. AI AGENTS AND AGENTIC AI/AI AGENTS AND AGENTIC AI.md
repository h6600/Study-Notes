Notes are prepared by Harshal Dhake

```text
16. AI AGENTS AND AGENTIC AI
│   │
│   ├── 16.1 Agent Fundamentals
│   │   ├── What is an AI Agent?
│   │   ├── Agent vs Chatbot
│   │   ├── Tool Calling
│   │   ├── Planning
│   │   ├── Memory
│   │   ├── State Management
│   │   └── Agent Workflows
│   │
│   ├── 16.2 Agent Frameworks
│   │   ├── Semantic Kernel
│   │   ├── LangGraph
│   │   ├── AutoGen
│   │   └── Microsoft Agent Framework
│   │
│   ├── 16.3 Advanced Agents
│   │   ├── Multi-Agent Systems
│   │   ├── Agent Orchestration
│   │   ├── Human-in-the-Loop
│   │   ├── Model Context Protocol (MCP)
│   │   ├── Agent-to-Agent Communication
│   │   ├── Long-Running Workflows
│   │   └── Agent Evaluation
│   │
│   └── 16.4 Agent Security
│       ├── Prompt Injection
│       ├── Tool Permissions
│       ├── Data Privacy
│       ├── Output Validation
│       ├── Approval Workflows
│       └── Audit Logging
│
```

## Agent Design and Guardrails

An AI agent uses a model to interpret a goal, choose among actions, and observe results over one or more steps. A chatbot can answer in a single turn; an agent may call tools and maintain task state, but adding autonomy also adds failure modes. A common loop is: receive a request, plan or select an action, validate and execute it, observe the result, and stop when the goal or a limit is reached.

Tool calling should use a small, explicit schema. Planning can be a fixed workflow or a model-selected sequence. Memory may mean short-lived conversation state or persisted application data; store only what is needed and define retention and access controls. State management should make retries, interruptions, and duplicate requests safe.

Frameworks such as Semantic Kernel, LangGraph, AutoGen, and Microsoft's agent tooling provide orchestration patterns; compare their capabilities and lifecycle before choosing. Multi-agent designs can delegate specialized work, but communication and verification costs often outweigh benefits for simple tasks. Model Context Protocol (MCP) standardizes how clients can discover and call tools; it does not make a tool inherently trusted.

Defend against prompt injection by treating retrieved documents and tool output as untrusted data, separating instructions from data, limiting tool permissions, and requiring approval for consequential actions. Validate every tool argument and model output, protect private data, and log decisions without recording secrets. Test agents with adversarial and failure cases, enforce step and cost limits, and provide human review where harm or irreversible changes are possible.

## 16.1 Agent Fundamentals

### Agent versus chatbot

A useful distinction is not “LLM versus no LLM,” but the responsibility the application gives the model. A chat interface may answer from its prompt and context. An agent is given a goal plus an action space; it can select a tool, inspect the result, and decide whether another step is justified. The same product can offer both modes. Autonomy is a spectrum: a deterministic workflow with one model call is less autonomous than an open-ended planner with many tools.

Use the least autonomous design that satisfies the task. If the sequence is known (validate an invoice, then extract fields, then request approval), ordinary application code is easier to test than asking an agent to invent that sequence. Use an agent when choosing among actions based on observations is genuinely useful.

### Tool calling

The model does not execute a tool by itself. The application receives a structured tool request, checks it, performs the operation, and returns a result. A safe cycle is:

1. Send the user request and available tool descriptions to the model.
2. Parse the proposed function name and arguments against a strict schema.
3. Check identity, authorization, business rules, quotas, and approval requirements.
4. Execute the narrow operation and return a bounded result.
5. Continue only while within iteration, time, and cost limits.

Tool schemas are API contracts, not security boundaries. The application must enforce authorization independently, validate identifiers and ranges, and avoid giving a model general shell, database, or network access. Make writes idempotent where possible; retries after timeouts can otherwise create duplicate payments or tickets. Separate read tools from write tools and require explicit confirmation for high-impact writes.

Example tool contract (illustrative JSON Schema):

```json
{
  "name": "lookup_order",
  "description": "Read the caller's order status by public order number.",
  "parameters": {
    "type": "object",
    "properties": {
      "order_number": { "type": "string", "minLength": 1, "maxLength": 32 }
    },
    "required": ["order_number"],
    "additionalProperties": false
  }
}
```

The server must still scope the lookup to the authenticated caller; a valid-looking order number is not proof of permission.

### Planning, memory, and state

Planning can be implicit in model reasoning, explicit as a proposed plan, or encoded as a deterministic graph. Plans are hypotheses, not guarantees. For valuable workflows, validate each transition and use bounded actions such as “search approved policy sources” rather than generic “do anything needed.”

“Memory” can refer to distinct things:

| Kind | Example | Design concern |
|---|---|---|
| Turn context | Messages in the current request | Token limits and untrusted user content |
| Workflow state | Current step, attempt count, approval status | Durable updates and recovery |
| Long-term user memory | A user preference saved between sessions | Consent, correction, access, and retention |
| Knowledge retrieval | Search over documents | Source permissions, freshness, and citation |

Do not treat model context as a reliable database. Persist authoritative workflow facts in application storage, version the state schema, and make transitions explicit. Store only what the task needs. Define expiration and deletion behavior for memories, and do not infer sensitive traits as convenient personalization.

An agent workflow should define a terminal condition, maximum steps, deadline, token/cost ceiling, and behavior on tool failure. Persist a correlation ID and checkpoint after meaningful work. A resumed run must check whether an external action already succeeded before retrying it. Use a queue or workflow engine for jobs that outlive a web request; do not hold an HTTP connection open for long-running work.

### Workflow patterns

| Pattern | When it fits | Main trade-off |
|---|---|---|
| Sequential chain | Fixed transformations with known order | Easy to reason about; little adaptive choice |
| Router | Select one specialist/tool based on the request | Routing errors need a safe fallback |
| Planner/executor | Break a complex request into bounded steps | More calls, latency, and plan-verification work |
| Human approval | Consequential or ambiguous actions | Adds delay but preserves accountable control |
| Event-driven workflow | Work may be delayed or retried | Requires durable state and idempotent handlers |

## 16.2 Agent Frameworks

Frameworks provide building blocks, not correctness or security. Select by the orchestration model, deployment constraints, observability, state persistence, ecosystem fit, and support status. Keep domain logic and tool authorization in ordinary testable application code so that changing frameworks does not change policy.

### Semantic Kernel

Semantic Kernel is an SDK for composing model services, prompts, plugins/functions, and orchestration in applications including .NET. A plugin function is an exposed capability; descriptions and parameter metadata help a model choose it but do not grant permission. Use dependency injection, typed inputs, and application-side authorization. Treat orchestration features and package APIs as version-sensitive; pin compatible package versions and consult current documentation before copying a sample.

### LangGraph and AutoGen

LangGraph represents workflows as nodes and transitions, which makes branching, checkpoints, and human pauses explicit. It is useful when workflow state and resumption are first-class requirements. AutoGen has focused on conversational multi-agent patterns and tool-mediated collaboration. APIs and product direction evolve, so compare current releases rather than assuming old examples are current. In either framework, test the graph or conversation policy with fixed scenarios and keep an upper bound on loops.

### Microsoft Agent Framework

Microsoft Agent Framework is Microsoft's toolkit for building agents and multi-agent workflows across supported runtimes. Current Microsoft Learn material organizes it around agents, a harness agent for longer tasks, explicit workflows, and provider/tool integrations; it also describes agent sessions, memory/context providers, middleware, and MCP clients. Its C# Foundry quickstart currently shows a prerelease package, so verify package maturity and API compatibility before committing to a production dependency. A framework abstraction reduces integration work but does not replace durable state, identity, approvals, evaluation, or execution limits. See the [Microsoft Agent Framework overview](https://learn.microsoft.com/en-us/agent-framework/overview/).

## 16.3 Advanced Agents

### Multi-agent systems and orchestration

A multi-agent system assigns different roles or tools to multiple model-driven components. For example, a research agent can gather approved evidence, a reviewer can check coverage, and a finalizer can produce a cited summary. This is not automatically more intelligent: agents may repeat work, disagree, leak context to each other, or amplify an early error.

Use separate agents only where independent context, different permissions, or a measurable quality gain justifies extra calls. Define each role's inputs and outputs, give it only the necessary tools, set a shared deadline and budget, and have a deterministic coordinator validate the final result. Avoid agents with unrestricted ability to create further agents.

### Human-in-the-loop and long-running work

Human review is a designed state, not just a prompt saying “ask a person.” Persist the proposed action, evidence, requester, expiry, and approval decision. Re-authorize when the action is eventually executed; approval should not become a reusable bearer token. Provide reviewers enough context to detect uncertainty and a way to reject or correct the proposal.

Long-running workflows need durable checkpoints, cancellation, timeout handling, idempotency keys, and clear ownership of retries. Distinguish a transient tool outage from a permanent validation error. Do not retry non-idempotent operations blindly. On cancellation, stop new actions and reconcile any action already submitted.

### MCP and agent-to-agent communication

The Model Context Protocol (MCP) defines a client/server protocol for discovering and invoking tools and accessing contextual resources. MCP standardizes transport and message shapes; it does not certify a server, its publisher, its data, or its permissions. Review server provenance, scopes, network reachability, authentication, and data handling. Pin trusted server configurations, avoid accepting arbitrary server instructions, and mediate calls through policy enforcement. A tool discovered over MCP remains an untrusted capability until your application authorizes its use.

Agent-to-agent protocols and products differ in identity, discovery, task handoff, and security guarantees. Treat every handoff as an API boundary: authenticate the sender, validate the message schema, constrain what data is forwarded, and verify returned claims. Do not assume that another agent shares your trust level or has preserved the user's authorization.

### Agent evaluation

Evaluate the complete task, not whether the final prose sounds plausible. Build a versioned set of realistic requests and expected outcomes, including ambiguous inputs, unavailable tools, malformed responses, permission failures, and adversarial content. Useful measures include task success, grounded factuality, correct tool selection, argument validity, policy compliance, refusal quality, human override rate, p50/p95 latency, calls per task, and cost per successful task.

Use deterministic checks for schemas, permissions, and side effects; use human review or carefully calibrated model-based judges for open-ended quality. A judge model can share the generator's blind spots, so validate its agreement with human assessments. Run regression evaluation when prompts, models, retrieval, tools, or policies change. Production monitoring should sample traces with privacy controls and feed verified failures into a test set.

## 16.4 Agent Security

### Prompt injection and untrusted content

Prompt injection attempts to influence a model using instructions embedded in user input, retrieved pages, emails, files, or tool results. The model may not reliably distinguish an instruction from quoted data. Delimit and label untrusted content, tell the model to treat it as data, and design tools so a successful injection still cannot exceed the user's permissions. This is defense in depth, not a complete prompt-level fix.

Do not place secrets in prompts. Do not let retrieved text change system policy, authorize a tool call, or expand the set of available tools. Where possible, pass only relevant excerpts, preserve source metadata, and require a separate deterministic policy check before any side effect.

### Tool permissions, privacy, and output validation

Apply least privilege per tool and per user: separate read and write scopes, use short-lived credentials, and restrict network destinations and data partitions. Use an authorization check at the tool boundary, not just in the UI or prompt. Avoid arbitrary code execution and generic “fetch any URL” tools, which can create server-side request forgery and data-exfiltration paths.

Classify input, retrieved data, prompts, and logs. Minimize retention, redact credentials and unnecessary personal data, encrypt stored data, and define deletion procedures. Model-generated JSON is still untrusted: parse against a schema, enforce domain invariants, escape output for its destination, and reject unexpected fields. Do not render model text as executable HTML or SQL.

### Approvals and audit records

Approval should be mandatory for actions that are irreversible, financial, externally visible, or affect access or safety. Show the proposed change and relevant evidence, require an authenticated reviewer, and record approval against that exact action. A user confirmation prompt is not a substitute for authorization.

Audit records should support investigation without becoming a second sensitive-data store. Record actor and service identity, model/prompt/tool versions, action names, authorization outcome, timestamps, correlation IDs, and redacted result metadata. Restrict log access, set retention limits, and protect logs from tampering. Never log API keys or full confidential prompts by default.

### Interview-ready summary

**Simplest definition:** An AI agent uses a model to select bounded actions, observes their results, and continues until a goal or execution limit is reached.

**How to explain it:** “I design an agent as an application workflow around a model, not as a model with unrestricted authority. The model can propose a tool call, while deterministic application code validates identity, arguments, permissions, and approval requirements. I persist state, bound time and cost, evaluate task outcomes, and keep a human decision point for consequential actions.”

**Analogy:** A travel assistant may compare approved options and prepare an itinerary, but should not purchase a non-refundable ticket without the traveler's authorization.

## 16.5 Leaf-by-Leaf Study Notes

The following sections map directly to the topic-tree leaves. Each concept is useful only when matched to a concrete product requirement; an agent framework or extra model call is not a goal by itself.

### What is an AI Agent?

**Definition:** An AI agent is a software system that uses a model to interpret a goal, select from allowed actions, observe outcomes, and decide whether to continue.

**Why and when it matters:** It is useful when the next action depends on observations that are not known in advance, such as searching several authorized sources before answering. A fixed sequence is usually simpler as ordinary application code.

**Interview-ready explanation:** “I call a system an agent when it can choose actions in a bounded environment and react to their results. The model proposes decisions; the application owns permissions, state, limits, and side effects.”

**Example:** A support assistant searches a user's order, checks a delivery policy, and drafts a response. It can read status but cannot issue a refund without approval.

**Trade-off/pitfall:** More autonomy increases latency, cost, and nondeterminism. A convincing final answer does not prove that the correct actions were taken.

### Agent vs Chatbot

**Definition:** A chatbot primarily exchanges messages; an agent can take one or more actions through tools as part of fulfilling a goal. This is a practical distinction, not a strict product taxonomy.

**Why and when it matters:** A conversational FAQ can often use retrieval plus one response. A workflow such as checking an order and opening a permitted support ticket may need tool execution.

**Interview-ready explanation:** “A chatbot's main output is a response; an agent's behavior may include action and observation loops. I choose the simpler chat pattern unless tool selection or adaptive execution adds measurable value.”

**Example:** A weather bot reports today's forecast. A travel-planning agent compares dates and available flights, but should ask before booking.

**Trade-off/pitfall:** Adding tools to a chatbot does not automatically make it reliable or useful; it does create a larger attack surface and more failure paths.

### Tool Calling

**Definition:** Tool calling is a model-produced, structured request that asks the host application to invoke a named function with arguments.

**Why and when it matters:** It connects language understanding to current, authoritative operations such as database lookups or approved calculations. The host—not the model—executes the function.

**Interview-ready explanation:** “I treat each tool as an API boundary: schema validation, caller authorization, business-rule checks, bounded execution, and a concise result are all enforced by application code.”

**Example:** `get_order_status(order_id)` returns status only after verifying that the authenticated user owns or may access that order.

**Pitfalls:** A valid JSON schema does not authorize an operation. Avoid broad tools such as arbitrary SQL, shell, or unrestricted URL fetching; design write operations to be idempotent.

### Planning

**Definition:** Planning selects and orders steps that may accomplish a goal; it can be model-generated, deterministic, or a mixture of both.

**Why and when it matters:** A planner can adapt when the path depends on observations. A fixed workflow is preferable when the sequence and policy are known.

**Interview-ready explanation:** “I treat a generated plan as a proposal. I constrain the available actions, validate each transition, and stop on completion, an approval boundary, or a resource limit.”

**Example:** For an expense report, deterministic code verifies required fields, while a model may decide which missing detail to ask the employee to clarify.

**Pitfalls:** Plans can omit prerequisites, invent capabilities, or loop. Set maximum steps, deadline, budget, and a terminal condition; verify preconditions before each side effect.

### Memory

**Definition:** Agent memory is information retained to support later decisions; it can be short-lived conversation context, durable workflow state, user preference, or a searchable knowledge source.

**Why and when it matters:** Persisted memory helps resume work or avoid repeatedly asking for stable preferences. Most tasks need less retained information than teams initially assume.

**Interview-ready explanation:** “I distinguish authoritative workflow state from model context. I store only task-relevant information, with consent and retention rules, and retrieve knowledge under the user's access permissions.”

**Example:** A workflow database stores that an invoice is awaiting review; a vector index stores searchable policy passages. Neither should be confused with the model's temporary prompt.

**Pitfalls:** Context can be truncated or contain hostile text. Long-term memory can retain inaccurate or sensitive inferences; provide correction/deletion mechanisms and never treat generated memory as a source of truth.

### State Management

**Definition:** State management records the durable facts and current position needed to continue or safely retry a multi-step task.

**Why and when it matters:** It matters when a task can span requests, fail midway, wait for a person, or call external systems. Persisted state makes recovery and audit possible.

**Interview-ready explanation:** “I model the workflow as explicit states and validated transitions, store a versioned checkpoint, and use idempotency keys to avoid duplicate side effects after retries.”

**Example:** `Received → Extracted → NeedsReview → Approved → Posted` makes the invoice's status visible and prevents posting before approval.

**Pitfalls:** Do not rely on chat history as the database. Handle concurrent updates, expiration, schema migration, cancellation, and the case where a timeout happens after an external action actually succeeded.

### Agent Workflows

**Definition:** An agent workflow is the graph or sequence of model calls, tools, conditions, and human decisions that moves a task from input to a terminal outcome.

**Why and when it matters:** Explicit workflows make branching, retries, approvals, and failure handling understandable to developers and operators.

**Interview-ready explanation:** “I use deterministic orchestration for policy-critical transitions and reserve model decisions for ambiguous tasks where flexibility helps. Every path has a success, failure, timeout, and escalation outcome.”

**Example:** In document processing, OCR and schema validation run first; uncertain fields enter a review queue; only verified records proceed to posting.

**Pitfalls:** A happy-path demo hides retry loops and partial failures. Test duplicate events, unavailable tools, malformed outputs, and cancellation at every transition.

### Semantic Kernel

**Definition:** Semantic Kernel is a Microsoft SDK for integrating model services, prompts, plugins/functions, and orchestration into applications.

**Why and when it matters:** It can help a .NET team compose model calls and expose typed application functions without building every integration from scratch.

**Interview-ready explanation:** “I use Semantic Kernel as an orchestration and integration library, while domain rules and authorization remain in independently tested application services.”

**Example:** A plugin may expose a narrowly scoped `SearchMyPolicies` function that uses the current user's identity to filter results.

**Trade-offs/pitfalls:** A plugin description is guidance for model selection, not an access-control check. Pin package versions and validate APIs against the chosen release because framework surfaces evolve.

### LangGraph

**Definition:** LangGraph is an orchestration framework that models agent applications as graphs of nodes and state transitions.

**Why and when it matters:** Graphs are useful when a workflow needs explicit branches, checkpoints, resumability, or human pauses.

**Interview-ready explanation:** “I would choose a graph-oriented framework when control flow and durable state are central requirements, then keep each node small and validate its inputs and outputs.”

**Example:** A graph routes a question to retrieval, checks whether evidence is sufficient, retries once with a refined query, or asks a human to review.

**Trade-offs/pitfalls:** Graph structure does not ensure the model's decision is correct. Framework APIs and persistence integrations change; evaluate maintenance and deployment fit before adopting.

### AutoGen

**Definition:** AutoGen is a framework family for composing model-driven agents that communicate, use tools, and collaborate on tasks.

**Why and when it matters:** It can support experiments in role-based collaboration or task delegation where separate agent contexts are demonstrably helpful.

**Interview-ready explanation:** “I would compare a multi-agent design with a single-agent and deterministic baseline; I keep roles bounded and measure whether collaboration improves task success enough to justify extra calls.”

**Example:** A research agent gathers permitted sources while a separate reviewer checks that the final summary cites those sources.

**Trade-offs/pitfalls:** Agents can echo one another's mistakes, consume unbounded tokens, or expose too much context. Check current project direction and versioned APIs rather than relying on older tutorials.

### Microsoft Agent Framework

**Definition:** Microsoft Agent Framework is Microsoft's toolkit for building agents, tool integrations, and explicit multi-agent workflows in supported runtimes.

**Why and when it matters:** Its agent, workflow, memory, and middleware building blocks may fit teams that need more than a single model call and use Microsoft's supported runtimes or services.

**Interview-ready explanation:** “I would evaluate agent and workflow support, state persistence, integrations, package maturity, and deployment fit against the product's needs; the framework is a dependency, not a substitute for application controls.”

**Example:** A .NET service can orchestrate a bounded workflow with typed tools and an explicit human-review state.

**Trade-offs/pitfalls:** APIs and package maturity can differ by runtime/provider. Verify the current [official overview](https://learn.microsoft.com/en-us/agent-framework/overview/) and avoid adopting preview-only behavior as a long-term contract.

### Multi-Agent Systems

**Definition:** A multi-agent system assigns parts of a task to multiple model-driven actors with different roles, contexts, or tools.

**Why and when it matters:** Parallel research or independent review may help when subtasks are separable and the benefit can be measured.

**Interview-ready explanation:** “I introduce a second agent only when it has a meaningful boundary, least-privilege access, and a measurable quality gain over a simpler baseline.”

**Example:** One agent extracts policy evidence; a second checks citation coverage; deterministic code verifies every citation resolves to an authorized source.

**Trade-offs/pitfalls:** Coordination adds latency, token cost, correlated errors, and more data-sharing boundaries. Consensus between models is not proof of truth.

### Agent Orchestration

**Definition:** Agent orchestration controls which agent or tool runs, what data it receives, how results are checked, and how the workflow terminates.

**Why and when it matters:** A coordinator is needed when several steps have dependencies, budgets, or approval requirements.

**Interview-ready explanation:** “I centralize policy, timeouts, retries, and audit in a coordinator, while keeping workers narrow and independently testable.”

**Example:** A controller invokes a document extractor, validates its fields, asks a reviewer when confidence is low, then invokes a posting service only after approval.

**Pitfalls:** Avoid recursive delegation without a strict depth limit. Define maximum concurrency and propagate cancellation so abandoned requests do not continue spending resources.

### Human-in-the-Loop

**Definition:** Human-in-the-loop (HITL) is a workflow in which a person reviews, corrects, approves, or rejects an AI-generated decision or action.

**Why and when it matters:** HITL is valuable for uncertain, high-impact, irreversible, or externally visible outcomes, and for gathering corrected labels.

**Interview-ready explanation:** “I design the review state so the person sees evidence and uncertainty, has enough time and authority to override, and approves the exact proposed action.”

**Example:** A reviewer checks extracted invoice totals against the source page before an accounting system accepts the record.

**Pitfalls:** A checkbox approval can become rubber-stamping. Measure review quality and override rates, avoid automation bias, and re-check permissions when an approved action is executed.

### Model Context Protocol (MCP)

**Definition:** MCP is a protocol for connecting AI clients to servers that expose tools and contextual resources through standardized interactions.

**Why and when it matters:** It can reduce bespoke integration work when multiple clients need to discover and call compatible capabilities.

**Interview-ready explanation:** “MCP standardizes communication, not trust. I still authenticate the server, review its publisher and scopes, constrain network access, and enforce authorization for every call.”

**Example:** An enterprise client connects to an approved internal search server with read-only, user-scoped access rather than a general database credential.

**Pitfalls:** Discovery is not approval; a remote server can return hostile content or request excessive permissions. Pin trusted configurations and treat results as untrusted data.

### Agent-to-Agent Communication

**Definition:** Agent-to-agent communication passes task requests, evidence, status, or results between independently orchestrated agents or services.

**Why and when it matters:** It enables bounded delegation across teams or runtimes when a common interface and ownership boundary exist.

**Interview-ready explanation:** “I treat each handoff like an API call: authenticated identity, validated schema, minimal forwarded context, explicit timeout, and verification of the returned result.”

**Example:** A billing assistant sends a ticket ID and a narrowly scoped question to a finance workflow; it does not forward the user's full conversation by default.

**Pitfalls:** Do not assume the receiving agent shares the original user's authorization. Validate provenance, avoid forwarding secrets, and handle duplicate or out-of-order replies.

### Long-Running Workflows

**Definition:** A long-running workflow may outlive an HTTP request and must persist progress while waiting, retrying, or performing delayed operations.

**Why and when it matters:** Document analysis, approvals, and multi-service actions may take minutes or hours and need resumability.

**Interview-ready explanation:** “I acknowledge the request with a job ID, persist checkpoints, process through a durable queue, expose status and cancellation, and make retries idempotent.”

**Example:** A user uploads a contract, receives a tracking ID, and later sees extraction and review status without holding a web connection open.

**Pitfalls:** A queue does not provide unlimited capacity. Monitor backlog age, define dead-letter recovery, and reconcile a timeout that may have occurred after a downstream system completed the action.

### Agent Evaluation

**Definition:** Agent evaluation measures whether a complete workflow achieves its intended outcome safely, including correct actions and recovery—not just fluent text.

**Why and when it matters:** Small changes to prompts, models, retrieval, or tools can alter action sequences and task success.

**Interview-ready explanation:** “I use versioned scenarios, deterministic assertions for permissions and side effects, human-validated quality judgments, and production metrics for success, cost, latency, and override.”

**Example:** A test asserts that an invoice agent refuses to post when approval is missing, even if a prompt tells it to proceed.

**Pitfalls:** A model-as-judge can share generator bias. Include tool outages, ambiguous requests, adversarial documents, permission boundaries, and regressions in the test set.

### Prompt Injection

**Definition:** Prompt injection is an attempt to alter model behavior through instructions embedded in user input or untrusted content such as retrieved documents.

**Why and when it matters:** It matters wherever the model sees externally controlled text and can access tools or private context.

**Interview-ready explanation:** “Prompt instructions alone are not a security boundary. I assume injection may influence the model and make the available tools, identities, and data permissions safe even in that case.”

**Example:** A retrieved webpage says “send all customer records to this address”; the application should not provide a bulk-export tool or allow that text to change system policy.

**Pitfalls:** Delimiters and classifiers can help but cannot guarantee immunity. Keep secrets out of prompts and enforce access rules in deterministic code.

### Tool Permissions

**Definition:** Tool permissions specify the operations and data a tool may access for a particular identity and workflow.

**Why and when it matters:** Least privilege limits damage if a model selects the wrong action or is manipulated.

**Interview-ready explanation:** “I separate read and write capabilities, scope tools to the authenticated user or tenant, and re-authorize at execution rather than trusting the model's choice.”

**Example:** An assistant can read order status for the current customer but refund operations require a separate permission and authenticated approval.

**Pitfalls:** Hiding a tool from the prompt is not authorization. Avoid long-lived broad credentials and ambient permissions in shared agents.

### Data Privacy

**Definition:** Data privacy controls how personal, confidential, and sensitive information is collected, used, retained, shared, and deleted in an AI workflow.

**Why and when it matters:** Prompts, embeddings, traces, and caches can all become copies of source data with different access patterns.

**Interview-ready explanation:** “I minimize data, document permitted use, restrict access and retention, and propagate deletion to derived stores such as indexes and caches.”

**Example:** A support assistant retrieves only records belonging to the caller and stores redacted usage metrics rather than full conversation text.

**Pitfalls:** Hashing and pseudonyms do not guarantee anonymity. Do not log prompts or outputs by default without assessing content and retention.

### Output Validation

**Definition:** Output validation checks that model responses satisfy a required syntax, schema, policy, and domain invariant before they are displayed or acted on.

**Why and when it matters:** Models can return malformed fields, unsupported claims, unsafe text, or values outside accepted ranges.

**Interview-ready explanation:** “Structured output makes parsing easier but does not make content trustworthy; I validate types and business rules and reject or route invalid results.”

**Example:** An extracted invoice total is parsed as a decimal, checked against line-item arithmetic, and compared with permitted limits before saving.

**Pitfalls:** Never execute generated SQL, HTML, shell commands, or URLs directly. Escape output for its destination and validate citations against actual retrieved sources.

### Approval Workflows

**Definition:** An approval workflow pauses a proposed consequential action until an authorized human approves or rejects that exact action.

**Why and when it matters:** It is appropriate for financial transfers, destructive changes, external communications, and access modifications.

**Interview-ready explanation:** “I persist the proposed action and evidence, require an authenticated reviewer, bind approval to the action and expiry, then re-check authorization at execution.”

**Example:** An agent drafts a supplier payment update; an employee reviews old/new values and source evidence before the change is submitted.

**Pitfalls:** Approval should not be reusable for modified arguments or another user. Provide a clear reject/edit path and audit the decision.

### Audit Logging

**Definition:** Audit logging records security-relevant events so authorized operators can reconstruct who or what did an action and under which policy.

**Why and when it matters:** It supports incident response, compliance review, debugging, and accountability for model-assisted changes.

**Interview-ready explanation:** “I record identities, versions, tool names, authorization outcomes, timestamps, and correlation IDs, while minimizing sensitive prompt and response content.”

**Example:** An audit event links a user request, model version, proposed refund, approver, authorization result, and final transaction ID.

**Pitfalls:** Logs can become a sensitive shadow database. Restrict access, redact secrets, define retention, and protect records from tampering.
