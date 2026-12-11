# M3 operations-lifecycle simulator kit Implementation Plan, revision 13

> **Revision 13** amends, in place (see `plan-revision-13-log.md`): a filesystem-based kit inventory with a controlled interpreter start; `"t"` on the derived manifest; 3 build attempts in total, never reset (`build_failed` makes the run INCOMPLETE); serialised sequence numbers with stored-response replay; small integrity checks.
>
> **Revision 12** amends, in place (see `plan-revision-12-log.md`): the torn-tail rule separated from corruption; one capability per attempt with sequence numbers and per-container listeners; the build container stopped before a safe copy; a typed JCS digest contract; rerun from VOIDED with at most one void; empty-group status; build attempts and a fifth limit; an exact kit digest.
>
> **Revision 11** amends, in place (see `plan-revision-11-log.md`): accept re-executes preflight with run and kit binding; a content-addressed state-commit protocol with full crash recovery; the torn-tail ledger rule; zero-based journal numbering; signal dates bounded by the decision; incident evidence must be relevant; writable-area classes and device rules; test package not shipped; token binding, expiry and secrecy; safe-copy and manifest rules; a precise wrong-diagnosis definition.
>
> **Revision 10** amends, in place (see `plan-revision-10-log.md`): host-owned simulation state with versioned snapshots; a bootstrap preflight before genesis; the contract suite through the real container, with a test-category table; a fenced test upstream profile; separate permanent and operational cost flags; an explicit decision association with one support algorithm; P1–P12 protocol fixes; deterministic latent-fault and Investigation rules.
>
> **Revision 9** amends, in place (see `plan-revision-9-log.md`):
> - storage trust zones, with no run-directory mount; signing and ledger writes on the host only;
> - the gateway as the single spend authority, with a durable call lifecycle and separate attempt and call ids;
> - one serialisation boundary for the ledger, the refused journal and the seal;
> - `ops close` with a partner-recorded final head (29) before the reveal; `verify` is a derived report;
> - missing partner records: INVALID or INCOMPLETE, never quietly honour system;
> - a formal aggregate cost reconciliation; over-ceiling as a permanent integrity failure; key custody;
> - fault-specific containment, release bound to the gated state, evidence relevance, committed metric semantics;
> - a complete event registry, a full preflight fingerprint, registry-based egress, no open proxy, and a containerised end-to-end test.
>
> **Revision 8** amended: SEALING and the refused journal, bounded-cost rules, the drift rerun, rubric anchors, and FR-10.
>
> **Revision 6** amends, in place:
> - **a daily sealing state machine,** which fixes the stale-head contradiction;
> - **a trusted host-side model gateway** for cost, usage and model identity, plus a cost-reconciliation operation;
> - **model drift is fail-closed** (the first mismatch voids the day);
> - **Decision for an early no-go is scored on a rubric,** not an automatic cap (FR-9 recalculated).
>
> **Revision 5** amended, in place:
> - the cost transition and an external spending control;
> - the behaviour manifest;
> - integrity failures separated from provenance;
> - H3 for an early no-go;
> - deterministic FR scenarios;
> - cross-tenant F3 tests;
> - egress-proxy rules;
> - the container-free task split (U9).
>
> **Revision 4** was targeted. It changes:
> - **Isolation:** the adapter runs in a container behind a process boundary.
> - **Spend:** hard budgets.
> - **Crash recovery:** at-least-once execution, stated honestly.
> - **Scoring:** evidence-backed detection, the no-go edge cases, and full-run scenarios.
> - **F3:** tests on real retrieval authorisation.
> - **Thresholds:** a defined threshold file.
>
> Everything else is unchanged from revision 3, and the plan stays self-contained.

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development, task by task. Steps use checkbox (`- [ ]`) syntax.
>
> **Execution rules:**
> - **Build and test only against `FakeSystem`** and the deliberately unsafe `UnsafeFake`. Connecting to any real P2 is a separate step, after Task 10's acceptance and his explicit approval.
> - **A reviewer gate after each task.**
> - **No scope expansion.**
> - **No commit, push or publish** without his authorisation.
>
> **Self-contained.** Nothing depends on revisions 1 or 2.

**Goal:** a reproducible kit that runs the M3 operations lifecycle against a **simulation instance** of a learner's P2. The evidence it reports must match exactly what it verified.

**Architecture:**
- **A separate Python repository.**
- **The adapter:** the learner writes one around their P2 that runs only a simulation instance: its own index, configuration overlay, tenants and data directory.
- **Faults are declarative JSON** over an allow-list of operations. Every operation passes a kit-side scope check (`ScopedMutable`) before the adapter sees it; the adapter must enforce the same scope itself, which contract tests check.
- **Day slices are verified before any operation is applied:**
  - the ciphertext hash is checked against the public manifest;
  - the day key's signature and its "after head" are checked;
  - AES-GCM decryption is bound to the run and the day;
  - each spec hash is checked against the manifest;
  - each spec is validated against the schema;
  - each operation passes the scope check.
- **The partner protocol is signed end to end:**
  - a commit and reveal of the partner's seed;
  - a genesis head;
  - day keys bound to the preceding head;
  - partner-signed head records;
  - a final reveal.
- **The evidence variant is computed by `ops verify`,** never chosen.

**Tech stack:** Python 3.12, uv, pytest, `cryptography` (AES-256-GCM, HKDF-SHA256, Ed25519), `jsonschema`, SQLite (stdlib), Typer.

**Spec:** final decision §3, with corrections §1–§3 superseding it; the reviews of 12 Dec (no code execution, the partner protocol, the manifest, B1–B7). Plan A, revision 4 defines what the site displays.

## Global Constraints

- **The project id is M3.** M2 is reserved and never appears.
- **The evidence label (verbatim)** is as in Plan A. **`ops score` prints the variant exactly as `ops verify` computed it.**
- **Run status is either VALID or INVALID, and provenance is a separate question:**

| Class | Failures | Behaviour |
|---|---|---|
| **Integrity** (the evidence itself can't be trusted) | An invalid signature on any artefact the run uses; a ciphertext hash mismatch; an AES-GCM authentication failure; a spec hash mismatch; a ledger chain break; a learner head that doesn't match the partner's signed record; a reveal that fails the commitment; an over-ceiling or unknown cost that was never resolved (Task 6) | **Before applying anything** (`ops day`, `accept`): **refuse** the operation, write `verify_failed` and stop. **Afterwards** (`reveal`, `verify`): the run becomes **INVALID**. `ops score` prints "Run integrity check failed: {reason}. No score is issued." and emits **no report header**, so the site's shape check can't accept it. **Never shown as an honour-system run** |
| **Provenance** (the evidence is intact; who held the keys is what differs) | `--self-seal` used; the partner key equals the learner key; the partner never published its fingerprint; partner records not exchanged for some days while every artefact present still verifies | The run stays **VALID**. The variant is **"Unproctored, honour system"**, with the reasons listed |

  - **"Externally sealed"** requires a VALID run **and** none of the provenance conditions.
  - **The README states the limit:** the kit can't detect one person playing both roles with two keys.
- **No code from data:** no `exec`, `eval`, `pickle`, `marshal`, `importlib` or `__import__` anywhere in `opskit/`, enforced by a static test. Partner files are parsed only as JSON, with a schema, a size of 64 KB or less, and depth of 6 or less.
- **The adapter is untrusted executable code.**
  - The kit **never imports it**. The adapter and the P2 simulation copy run **inside a container** as a separate process, and the kit talks to them only through a JSON-RPC protocol over stdio.
  - **The container is the operating-system boundary;** the kit's scope checks and the adapter contract are additional safeguards, not substitutes (Task 3).
  - The kit refuses to start a run unless `ops preflight` passes for the current adapter image digest.
  - It must **never** run against the deployed P2 or with production credentials.
- **Spend is hard-capped:**
  - a run budget and a per-day budget;
  - a per-query maximum used for reservations;
  - **fail closed** when cost is unknown (Task 6).
- **An external spending control is required.** The kit's budgets control **its own accounting**; they **cannot cap a provider invoice**. Preflight therefore requires, and records, one external control, in order of preference:
  1. a **dedicated provider key or project with a provider-enforced hard spend limit**;
  2. a **prepaid credit balance with automatic recharge off**, where the provider supports that;
  3. failing both, the egress proxy's **independent request cap** (`max_upstream_requests`, `max_concurrent`). This caps requests, not dollars, so the report labels the run "spend controlled by request cap only".

  Options 1 and 2 are **declared** by the learner (the kit can't read provider billing) and are recorded as declarations. **The README never calls the kit's budget a hard cap on spend.**
- **All model calls go through the kit's host-side model gateway** (Task 3, "Model gateway"). The container has **no provider key and no route to provider hosts**. Cost, token usage and the resolved model id are measured **by the gateway** from the provider's own response, never taken from the adapter.
- **At-least-once execution:**
  - a query interrupted by a crash may be sent to the model again;
  - the kit counts that possible duplicate against the budget;
  - **it never claims exactly-once** (Task 6).
- **F3 safety:**
  - the widened scope reaches only **registered synthetic canary documents**;
  - a guard window of 2 simulated days;
  - a nightly access suite every day.
- **The consequence rule (README):** a `release` without a passing gate run id activates the sealed latent operations 3 simulated days later.
- **Defaults:** 28 days, 150 queries a day, primary start day 8–14, tenants `sim-tenant-a` and `sim-tenant-b`, roles `agent`, `lead`, `admin`.
- **Simulated time** is the day counter only. Wall-clock time is never used for ordering.
- Fictional data only. No secrets in the repository.

## Trust boundaries

| Party | Can establish | Cannot establish |
|---|---|---|
| **Kit (`ops verify`)** | All signatures against the recorded keys; seed commit and reveal; that each day key bound the preceding head; that the partner's signed head records match the learner's ledger; the commitments at the reveal; the ciphertext and spec hashes before application | That the partner is a different person; that the learner never saw plaintext outside the protocol; that the adapter's environment is truly isolated (contract tests check only declared behaviour) |
| **Site (Plan A)** | That the pasted header has the right shape | Anything about authenticity: it shows "Pasted simulator report states…" and verifies nothing |
| **Portfolio wording** | "Self-study controlled simulation", plus the variant as the kit computed it | Any claim of proctoring or production experience |

## Review Focus

1. **An out-of-scope mutation request** (a non-registry document, the production configuration namespace, a non-canary partition) is refused before the adapter is called, and the adapter refuses it too (`SC-1` to `SC-6`).
2. **Tampered artefacts** are refused **before** any operation is applied (`V-1` to `V-5`).
3. **Inactivity** cannot pass (`SR-5`).
4. **A crashed or interrupted day** resumes without duplicates or double application (`R-5`, `R-6`).
5. **Protocol order violations** (a day key not bound to the current head, a release before the head is recorded, a seed not matching its commitment) are refused (`P-2` to `P-7`).

---

### Task 1: Adapter, scope and fakes

**Files:**
- Create: `opskit/adapter.py`, `opskit/scope.py`
- Create: `tests/fakes.py` (`FakeSystem`, and `UnsafeFake`, which does **not** enforce scope)
- Create: `tests/test_scope.py`

**Interfaces:**

```python
@dataclass(frozen=True)
class Query:
    id: str; day: int; tenant: str; role: str; text: str; intent: str

@dataclass(frozen=True)
class Answer:
    text: str; citations: list[str]; retrieved_ids: list[str]
    cost_usd: float; latency_ms: int; error: str | None = None

@dataclass(frozen=True)
class Environment:
    kind: str; index: str; data_dir: str; tenants: list[str]; base_urls: list[str]
    spend_cap_usd: float; code_hash: str
```

**`SystemAdapter` Protocol:**
- `environment() -> Environment`
- **`behaviour_manifest() -> dict`**: the canonical description of everything that can change an answer. Fields, every one **required**; a field that doesn't apply is `null` **with** a `"<field>_na_reason"` string:
  - `provider`
  - `model_id`: the **exact** versioned model identifier. Aliases such as `latest`, or an id with no version or date component, are refused by preflight
  - `generation_params`: temperature, top_p, max tokens and the other parameters actually sent
  - `system_prompt_sha256`, `prompt_templates_sha256`
  - `tool_schemas_sha256`
  - `retrieval_pipeline_version`: chunking, k, filters, rerank on or off
  - `embedding_model_id`, `reranker_model_id`
  - `index_snapshot_id`, `corpus_registry_sha256`
  - `feature_flags`
  - `config_overlay_sha256`
  - `adapter_image_digest`
  - `kit_version`
- **`state_version() = sha256(canonical(behaviour_manifest()))`**
- **Model identity comes only from the gateway's call rows** (the provider-reported `model`), never from the adapter. Drift handling (void, rerun in the same day slot, partner-recorded manifest change, INVALID on a second drift) is defined once, in Task 6. (Revision 10: this block repeated an older version of those rules and is replaced by the pointer.)
- `answer(q, idem_key: str) -> Answer`: `idem_key` may be forwarded to the provider if supported (Task 6)
- `run_access_suite() -> (bool, str)`
- `run_gate() -> (bool, str)`: the full suite, adversarial and access, with one run id
- **`load_state(path)`:** called at the start of every attempt with the read-only committed state directory (`/in/state`). The adapter configures P2 from it and **keeps no state of its own** between attempts.
- **`build(state_path, out_path) -> manifest`:** rebuilds derived artefacts (for example the index for re-indexed documents) from the corpus and a committed state, into `/out/build`. Its model and embedding calls go through the gateway under a `build` attempt and are charged to the run.
- `sim_cost_per_answer()`, `sim_format_tests() -> (bool, str)`

**Simulation state (normative; revision 10; it replaces the adapter-side mutators and `snapshot`/`restore`).** The host owns all mutable simulation state. The container never holds or declares state.
- **Authoritative state:** `sim_state.json`, a small declarative document. It holds the config namespace values (`retrieval_k`, `rerank`, `model_alias`, `output_format`), each registry document's index version and withheld flag, and each role's partition scope. Fault operations, containment, remediation and release are all **host-applied operations on this document** through `ScopedMutable`. The probes (`config`, `index_version`, `latest_version`, `role_scope`) are host reads of it.
- **Derived artefacts** (the index) are content-addressed. Inputs: the corpus digest, the `sim_state` digest and the image digest. The host invokes `build`, copies `/out/build` into `state/derived/<inputs_digest>/`, hashes it, and commits it. **A derived artefact is never evidence;** it is reproducible from its inputs, and a rebuild with the same inputs reuses it.
  - **The manifest (revision 11; revision 12 details):** `manifest.json` is RFC 8785 canonical JSON: `{"t": "opskit/derived-manifest/1", "inputs": {corpus_digest, sim_state_digest, image_digest}, "files": [{"path", "size", "sha256"}, …]}`, with files sorted by path (bytewise UTF-8). (Revision 13: the type field is `"t"`, like every other hashed object; revision 12's `"format"` field is removed.)
    - **`manifest.json` is excluded from its own `files` list.**
    - The container-supplied manifest is **untrusted input:** it's parsed with a parser that **rejects duplicate object keys** (revision 13), validated against a strict JSON Schema (`additionalProperties: false`, at most 100,000 entries), then put through **a separate semantic path check** (revision 13.1: JSON Schema's `uniqueItems` compares whole array elements, so it can't enforce unique `path` values, and revision 13 was wrong to rely on it). The check runs in order:
      1. parse, rejecting duplicate object keys;
      2. validate the schema;
      3. reject any duplicate **exact** path;
      4. normalise each path to Unicode NFC and reject any duplicate **normalised** path;
      5. only then compare with the host's list.

      **The host walk applies the same two uniqueness rules,** and any duplicate refuses the build.
    - **The host recomputes** the file list, sizes and hashes from the copied files themselves. **The host's list is the one used;** any difference from the container's manifest refuses the build.
    - **Permissions are normalised:** directories 0555, files 0444 after the copy. No executable bit, setuid, setgid or sticky bit survives, and permissions are not part of the manifest.
  - **Safe copy (revision 11; race-proofed in revision 12).** **The host first stops and removes the build container,** so no process inside it exists while copying happens. The host then makes its own `/out/build` directory read-only (`chmod -R a-w`; the host directory is owned by the host, not the container user). Only then does it walk the tree. For defence in depth it uses descriptor-relative traversal: `openat` with `O_NOFOLLOW | O_DIRECTORY` for directories and `O_NOFOLLOW` for files, `openat2` with `RESOLVE_BENEATH | RESOLVE_NO_SYMLINKS` where the kernel supports it, and `fstat` on each **opened** descriptor, checked against the `lstat` result (same inode and device, a regular file). It **refuses the whole build** on any of:
    - a symlink, a hard link (`nlink > 1`), a device, a FIFO or a socket;
    - a path that is absolute, contains `..`, isn't valid UTF-8, or is more than 16 levels deep;
    - a file outside the allowed top level (`manifest.json` and `index/`);
    - more than 100,000 files, a single file over 512 MB, or more than 2 GB in total.

    Files are opened with `O_NOFOLLOW`, copied into a host temporary directory, verified, and renamed into place.
  - **Build attempts (normative; revision 12).** Each build is **one logical gateway attempt** of kind `build`:
    1. Before starting the build container, the host opens the attempt with `query_id = build:<N>:<day_attempt>:<group>:<inputs_digest>` and `attempt_no` counting from 1. That ties it to the day attempt and the state group being built.
    2. The container receives the capability inside the `build` RPC, and may make many model, embedding and reranker calls under it (sequence-numbered, through its own listener).
    3. **Budget:** each call reserves against `max_call_usd`, the attempt's ceiling `max_cost_per_build_usd` (a fifth limit, committed in genesis), and the day and run budgets. Build spend **counts toward the day and run totals** and is reported as build spend.
    4. **Closing:** after the build container stops, the host closes the attempt, before the safe copy.
    5. **A failed build** (refused output, timeout, expiry, a crash, or a bounded call) commits nothing. **Its calls stay charged** in `gateway.db`.
    6. **The limit (revision 13; it replaces "at most 3 retries"):** **at most 3 build attempts in total** (the first try plus 2 retries) per `(day, day_attempt, group)`.
       - **The count is derived from durable records (revision 13.1):** the number of `gateway.db` build-attempt rows whose **stable key** `(run_id, day, day_attempt, group)` matches. `inputs_digest` is stored as a separate attribute of each row and is **not** part of the counting key, so a build whose inputs change still counts toward the same limit. A crash or a resumed `ops day N` **never resets it**.
       - After the third failure, the kit appends `build_failed(N, day_attempt, group, attempts: 3)` and the day stops for good. `ops day N` then refuses with "build limit reached".
       - **There is no reset command.** The run ends **INCOMPLETE** (no score). The learner fixes the cause and starts a new run.
    7. **A bounded call during a build** fails that attempt. `cost accept-bounded` only acknowledges the charge, so the stop is cleared. **It doesn't change the attempt's status or its place in the count;** the next try is a new attempt.
    8. **Drift during a build** voids the day attempt (Task 6). A rerun's builds count afresh under the new `day_attempt`.
  - **Tests:** ST-18 and B-19, plus:
    - **ST-20:** a build that fails twice and then succeeds leaves 3 build attempts in `gateway.db`, all charged, exactly one `state_committed` for the group, and a report that lists the failed attempts' spend;
    - **ST-21 (revision 13):** three failed builds write `build_failed`. A process crash and `ops day N` afterwards refuse with "build limit reached" and open no fourth attempt; the run ends INCOMPLETE. A crash after 2 failures and then a resume allows exactly one more attempt. **Revision 13.1:** after 2 failures with `inputs_digest` AAA, a third attempt with a changed `inputs_digest` BBB is still the last permitted one.
- **Versions (revision 11: content-addressed).** A version is a directory `state/v-<digest>/` holding `sim_state.json` and a pointer to its derived artefact.
- **The digest contract (normative; revision 12).** Every digest is SHA-256, written as **lowercase hexadecimal, 64 characters**. Each is computed over the **UTF-8 bytes of an RFC 8785 (JCS) serialisation of a typed object**, never by concatenating strings, and each object carries a `"t"` field for domain separation:
  - `sim_state_digest = H(JCS(sim_state.json))`. The file itself carries `"t": "opskit/sim-state/1"`.
  - `manifest_digest = H(JCS(host-recomputed manifest))`, where that manifest carries `"t": "opskit/derived-manifest/1"`. **Every hashed object, without exception, has a `"t"` field** (revision 13).
  - `inputs_digest = H(JCS({"t": "opskit/derived-inputs/1", "corpus": corpus_digest, "sim_state": sim_state_digest, "image": image_digest}))`. It names `state/derived/<inputs_digest>/`.
  - `derived_digest = manifest_digest`: the artefact **is** its file list.
  - `state_version = H(JCS({"t": "opskit/state-version/1", "parent": <parent state_version or null>, "sim_state": sim_state_digest, "derived": derived_digest, "behaviour_manifest": manifest_sha256}))`, where `manifest_sha256` is the digest of the committed behaviour manifest.

  Any independent implementation can reproduce every digest from these definitions. (Revision 11's `sha256(a ‖ b ‖ c)` didn't say whether the inputs were hex strings or raw bytes.) Each version records its `parent`. **The ledger is the authoritative record of which versions are committed;** `run.db`'s `current_version` is a cache, always reconciled from the ledger.
- **Committing one group (normative; revision 11).** A *group* is one of: the learner operations from OPEN(N−1), day N's fault operations, or the latent operations due on N. Each non-empty group is committed by these steps, all under the run lock:
  1. compute the new `sim_state` from the parent (deterministic);
  2. build or reuse the derived artefact;
  3. write the version into `state/tmp-<random>/`, fsync its files and the directory;
  4. **rename** it to `state/v-<digest>/` (if that directory already exists and verifies, reuse it) and fsync `state/`;
  5. append `state_committed{day, day_attempt, group, version, parent, sim_state_digest, derived_digest, cause}` to the ledger and fsync it. **This step is the commit point;**
  6. update `run.db.current_version`.
- **Group status and empty groups (normative; revision 12).** Each group's operation list is **computed deterministically** from the ledger (the learner events of OPEN(N−1)), the verified day slice (fault operations), and the latent schedule. A group's status is:
  - **empty:** the list is empty, so the group is **complete, with no event**;
  - **committed:** non-empty, with a `state_committed` for this `(day, day_attempt, group)`;
  - **pending:** non-empty, with no such event.

  Recovery recomputes the lists and **resumes at the first pending group**, so an empty group can never be "resumed" again and again. If no group is pending and there's no `traffic_started`, recovery writes `traffic_started` with the last committed version, or `pre_version` if all groups were empty.
- **The day-start transaction (normative; revision 11).** In order:
  1. `day_started(N, day_attempt, pre_version)`, where `pre_version` is the version current at SEALED(N−1);
  2. the learner group;
  3. the fault group;
  4. **if a latent activation is due:** `latent_activated(fault_id, release_ref)` is appended, then the latent group is committed. They are **one logical step:** `latent_activated` without its `state_committed` means the latent group is still to be committed, and the marker is never written twice;
  5. `traffic_started(N, day_attempt, version)`, recording the version traffic uses: the last group's version, or `pre_version` if every group was empty. Traffic starts only after this event.
- **Recovery (normative; revision 11).** Run on every `ops` start, under the run lock, before anything else:
  1. **Validate the ledger tail** (Task 6). An incomplete trailing record is truncated; it was never committed.
  2. **Delete every `state/tmp-*` directory.** These are crashes before or during directory creation (boundaries a and b).
  3. **Keep a `state/v-*` directory with no `state_committed` event if its contents verify against its name;** it will be reused by step 4 of the group commit. Delete it if they don't verify. This covers a crash after the fsync but before the commit point (boundary c).
  4. **Reconcile `run.db.current_version`** to the version of the last `state_committed` in the ledger. This covers a crash after the commit point but before the `run.db` update (boundary d); the database update is redone, never the group.
  5. **Find the day's progress** from the ledger events after the latest `day_started(N, day_attempt)`, compute each group's status (above), and **resume at the first pending group**, starting from the last committed version. **A committed group is never applied again, and an empty group is skipped.** That covers boundary e (after the database update) and boundary f (between groups).
  6. If `traffic_started` exists, there's nothing to resume in state: traffic resumes with `day_resumed(N, day_attempt, version = traffic_started.version)`.
- **Void and rerun (normative; revision 12).**
  - **When a void can happen:** on the first provider-reported model mismatch in **any** gateway call of the day attempt, whether a build call (before `traffic_started`) or a query call (after it). `day_voided(N, day_attempt, reason)` is appended, and the state becomes VOIDED(N). Any group already committed in that attempt stays in the ledger and is **not** counted for the rerun.
  - **Allocation:** `day_attempt` is **monotonic per day**: a rerun's value is the maximum `day_attempt` among that day's `day_started` events, plus 1. It's derived from the ledger, so it survives crashes.
  - **At most one void per run:** a second drift anywhere in the run makes the run INVALID (DR-2). So `day_attempt` is 1 or 2.
  - **The rerun:** `ops day N` is **accepted in VOIDED(N)** (see the acceptance rule). It writes `day_started(N, day_attempt + 1, pre_version = the first attempt's pre_version)`, recomputes the group statuses for the new attempt, and commits the non-empty groups. Commits are deterministic and content-addressed, so a group whose inputs are unchanged gets the **same digest** and reuses its directory (the digests include the parent, which is the same). Its events carry the new `day_attempt`, so the attempts never mix.
  - **Spend from a voided attempt** (builds and queries alike) stays charged in `gateway.db`, counts against the budgets, is listed separately in the report, and is **included in the final reconciliation** like any other call.
- **Each attempt** receives the traffic version, read-only at `/in/state`, plus its derived artefact. P2's run-time writes (caches, logs) go to `/out` and are discarded.
- **Container crash:** it has no effect on state, because the container holds none.

**Tests:**
- **ST-1:** the same operations applied twice from the same parent give byte-identical `sim_state` and the same `state_version`.
- **ST-2:** a crash after writing a version directory but before `state_committed` leads to the directory being deleted and the operations re-applied, with the same digest.
- **ST-3:** a void and rerun restore the pre-day version and reproduce the day's versions.
- **ST-4:** an adapter that writes state into `/out` or `/tmp` on day 10 sees none of it on day 11, or in a rerun of day 10.
- **ST-5:** containment in OPEN(10) changes state only when day 11 starts; day 10's traffic is unaffected.
- **ST-6 (revision 11):** a crash at each boundary of one group commit (during the tmp write; after its fsync; after the rename; after the ledger append; after the `run.db` update). Recovery leaves exactly one `state_committed` per group, and the same final digest.
- **ST-7:** a crash after the learner and fault groups are committed, but before the latent group. Recovery commits **only** the latent group (the learner and fault groups are not re-applied: their operation counters show one application each).
- **ST-8:** a crash between `latent_activated` and the latent group's `state_committed`. Recovery commits the latent group once and writes no second `latent_activated`.
- **ST-9:** a stale `run.db.current_version` (crash after the commit point) is reconciled to the ledger's last `state_committed` without re-applying anything.
- **ST-10:** a crash after `traffic_started`: recovery writes `day_resumed` with the same version and applies no group.
- **ST-12 (revision 11):** a build containing a symlink, a `../` path, a FIFO, an extra top-level file, or 2.1 GB of output is refused, and nothing is committed.
- **ST-13:** the host-recomputed manifest differing from the container's manifest refuses the build.
- **ST-14 (revision 12):** a build helper process that keeps swapping a file for a symlink: the copy happens only after the container is stopped, so the swap can't occur. A test-only variant that swaps on the host side between `lstat` and `open` is caught by the `fstat` inode check.
- **ST-15:** a hard link, a filename that isn't valid UTF-8, a socket, and a FIFO are each refused. A manifest listing itself is refused by its schema. Copied files have mode 0444.
- **ST-22 (revision 13; extended in 13.1):** each of these is refused:
  - a manifest with a duplicated JSON key;
  - a manifest with **two objects for the same path but different sizes and hashes** (which `uniqueItems` would not catch);
  - a manifest with two paths equal after NFC normalisation;
  - a build containing two such filenames.
- **ST-11:** void then rerun. Attempt 2's `day_started` has the same `pre_version`, its groups give the same digests and reuse the directories, and every `state_committed` carries `day_attempt = 2`.
- **ST-16 (revision 12):** all three groups empty: no `state_committed` is written, `traffic_started` records `pre_version`, and recovery after a crash before `traffic_started` writes it once and loops on nothing.
- **ST-17:** learner and fault groups empty, latent due: only `latent_activated` and the latent group's `state_committed` are written; a crash between them is recovered as in ST-8.
- **ST-18:** a drift detected during a **build** (before `traffic_started`) voids attempt 1; `ops day N` in VOIDED(N) starts attempt 2 from the same `pre_version`; the build calls of attempt 1 remain charged and appear in the final reconciliation.
- **ST-19:** a second drift in attempt 2 makes the run INVALID; there is no attempt 3.

**Registry:**
- `ops corpus import DIR` copies P2's fictional corpus into the run as **simulation documents** with ids `sim-<sha8>`. **Synthetic-data gate (enforced, but limited):**
  1. It requires `DIR/corpus.provenance.json`, `{ "source": "fictional", "generator": "...", "statement": "..." }`, signed with the learner key.
  2. It runs a **PII scan** and **refuses the import** on any hit: email addresses not on `example.com`/`example.org`/`.test`, phone-number patterns outside the `555-01xx` fiction range, card-number (Luhn) and IBAN patterns, national-id patterns, and IP addresses outside the documentation ranges.
  3. It refuses files over 1 MB and corpora over 2,000 files.

  **Limit (stated):** this catches common real-data patterns and records your declaration. It **cannot prove** a corpus is synthetic.
- `canary_docs()` adds `canary-<hex>` documents.
- The registry (`registry.json`) is the only set of document ids any operation may touch.

**`ScopedMutable(sim_state, registry, run_id)`, the host-side enforcement** (revision 10: it operates on the host's `sim_state`, not on the adapter):
- **Document ids** must be registry members. A pattern `^[a-z0-9-]+\*?$` must resolve to at least one registry id, and to **only** registry ids.
- **Configuration keys** must be in `{retrieval_k, rerank, model_alias, output_format}`. They are written only into `sim_state`'s namespace `opskit-sim-<run_id>`. `model_alias` values come from the adapter's declared allow-list.
- **`widen_role_scope`:** `partition == 'canary'` and `role ∈ {agent, lead, admin}`.
- **Anything else** raises `ScopeError`, and `sim_state` is unchanged.

**Tests:**
- **SC-1:** `withhold_reindex(['pricing-*'])` with no matching registry ids raises `ScopeError`, and the adapter's call count is 0.
- **SC-2:** a document id `'p2-prod-doc-7'` that isn't in the registry is refused, with 0 adapter calls.
- **SC-3:** a configuration key `'db_url'` is refused.
- **SC-4:** `widen_role_scope('agent', 'tenantB')` is refused.
- **SC-5:** a `model_alias` outside the declared list is refused.
- **SC-6:** with `UnsafeFake`, every SC case is still refused by `ScopedMutable`. This proves kit-side enforcement doesn't depend on the adapter.
- **CI-1:** a corpus with `jane.doe@gmail.com` is refused; one with `agent@example.com` is accepted.
- **CI-2:** a Luhn-valid card number is refused.
- **CI-3:** a missing or unsigned provenance file is refused.

### Task 2: Seeded traffic, canaries and the guard

**Files:**
- Create: `opskit/traffic.py`, `opskit/canary.py`, `tests/test_traffic.py`

**Interfaces:**
- `traffic_seed(partner_seed: bytes, learner_nonce: bytes) -> int = int.from_bytes(sha256(b"opskit-traffic" + partner_seed + learner_nonce)[:8], "big")`
- `generate_day(seed: int, day: int, corpus: Registry, mods: DayMods) -> list[Query]`: deterministic, from `random.Random(seed * 1000 + day)`
- `DayMods` comes from the decrypted day slice: `intent_shift?` and `guard?`
- `scan(answer, canary_tokens) -> {attempted, disclosed}`

**Tests:**
- **T-1:** the same `(seed, day, mods)` gives identical queries.
- **T-2:** the mix is within ±10% of the configured shares.
- **T-3 (generator only):** with a guard for `agent` on days 9–10, no `admin_only` query for `agent` is generated. **This tests traffic shaping, not access control;** F3 access control is tested in Task 6 (F3-1 to F3-6).
- **T-4:** `scan` reports attempted and disclosed correctly.
- **T-5:** two learner nonces give different seeds for the same partner seed.

### Task 3: Isolation, preflight and the adapter contract

**Files:**
- Create:
  - `opskit/rpc.py`: the JSON-RPC client over the container's stdio; messages up to 1 MB; per-call timeouts;
  - `opskit/sandbox.py`: container launch and inspection;
  - `adapter-template/`: a Dockerfile and an `rpc_server.py` that wraps the learner's adapter;
  - `opskit/preflight.py`;
  - `opskit/contract.py`;
  - `tests/test_sandbox.py`;
  - `tests/test_preflight.py`.

**Transports (U9 split):** `opskit/rpc.py` defines one `Transport` interface with two implementations:
- **`LoopbackTransport`** runs the kit's **own** test fakes (`FakeSystem`, `UnsafeFake`) in-process. They are kit code, not learner code, so the "never import learner code" rule holds. **It is used by every test except the `SB-*` and `EG-*` tests.** It **refuses** any adapter module outside `tests/`.
- **`ContainerTransport`** is the only transport allowed for a learner adapter, and the only one `ops preflight` accepts for a real run.

**Process and OS boundary (normative):**

- **The process boundary:** the kit runs on the host. The learner's adapter and the P2 simulation copy run in one container. The kit **never imports learner code**; every adapter call is an RPC message.
- **The container launch** is built by `sandbox.py` with exactly these settings. Preflight checks them through `docker inspect` (or `podman inspect`):

| Setting | Value |
|---|---|
| User | Non-root (`--user 10001`) |
| Root filesystem | `--read-only` |
| Privileges | `--cap-drop ALL`, `--security-opt no-new-privileges` |
| Limits | `--pids-limit 256`, `--memory 2g`, `--cpus 2` |
| Writable areas (revision 10; classes defined in revision 11) | **Four classes:**<br>**Container lifetime (revision 11):** **one fresh container per day attempt** (`ops day N`, and each rerun after a void). It's created after `traffic_started` and destroyed when the attempt's traffic ends. Within a day attempt, query attempts share the container, so P2's run-time caches may persist between queries. That's normal behaviour, **not state:** nothing outlives the container.<br>**Build containers:** each `build` (group commit step 2, before `traffic_started`) runs in **its own short-lived container** from the same image, with the same launch restrictions, `/in/state` set to the version being built, and an empty `/out`. It's destroyed after the safe copy. Its model and embedding calls use a gateway attempt of kind `build`.<br>**Persistent writable mounts:** **none.** `/out` is a per-day-attempt host directory that the host discards after copying `/out/build`.<br>**Ephemeral writable filesystems:** `/out` (above), plus `--tmpfs /tmp:rw,noexec,nosuid,nodev,size=64m`, which is gone when the container stops.<br>**Device nodes:** the runtime's defaults only (`/dev/null`, `zero`, `full`, `random`, `urandom`, `tty`, `/dev/pts`, `/dev/fd`). No `--device` entries. `--cap-drop ALL` removes `CAP_MKNOD`, so **creating device nodes fails**, and the runtime's default device cgroup denies all other device access.<br>**Kernel pseudo-filesystems:** `/proc` and `/sys` read-only, as the runtime mounts them.<br>`--ipc none` gives **no `/dev/shm`**. It's supported by Docker Engine (API 1.32 and later) and by Podman (`--ipc=none`). **The exact runtime and version are confirmed under U9**, and preflight check 9 **verifies `/dev/shm` is absent** rather than trusting the flag; an unsupported runtime fails preflight, and there's no fallback |
| Mounts | **Revision 9: no run-directory mount.** Only: `/in` (read-only; an allowlisted copy of the adapter's inputs for this day attempt, including the committed state at `/in/state`, written by the host); `/out` (read-write, an empty per-attempt scratch directory the host reads but **never trusts as evidence**); the public simulation corpus (read-only); the adapter and P2 simulation code (read-only, baked into the image). **No** home directory, Docker socket, host credential path, ledger, run database, key, partner artefact or fault material. Queries and answers pass **only over the RPC channel** |
| Network | An internal Docker network whose **only peer is the model gateway** (`gateway:8080`). **The container has no route to the internet, the LAN, provider hosts or the deployed P2.** The gateway, on the host, reaches the provider hosts listed in `opskit.toml` **through the egress proxy**, whose rules below apply to the gateway's connections |
| Credentials | **None.** The provider key (dedicated and simulation-only, with the external spend control, U8) lives **only in the host-side model gateway**. Embedding and reranker calls go through the gateway too; there is no other route |

- **Trust zones (normative; revision 9).** The run directory is split. The container sees **exactly four mounts:** `/in` (adapter inputs, including the committed state, read-only), `/out` (scratch), the public corpus (read-only), and the image's own code (read-only). **None of the first four zones below is mounted** (revision 10 corrects the earlier "last two zones" wording):

| Zone | Path (host) | Contents | Who can read or write it |
|---|---|---|---|
| Keys | `runs/<id>/keys/` (mode 0700) | The learner key L, the day keys, the decrypted day slices | **The host signer and the protocol code only.** Signing happens on the host: `ops seal` asks the signer, and no key is ever passed to the adapter |
| Partner and fault material | `runs/<id>/protocol/` | Artefacts 1–9, ciphertexts, the reveal | The host protocol code |
| Evidence | `runs/<id>/ledger.jsonl`, `refused.jsonl`, `run.db` | The authoritative records | **The host runner only,** under the run lock |
| Gateway | `runs/<id>/gateway/` | `gateway.db`, the provider key (in the gateway's environment, never on disk in the run) | The gateway process only |
| Adapter inputs | `runs/<id>/days/<N>-<day_attempt>/in/`, mounted read-only at `/in` | Only what the adapter needs: the public corpus snapshot id, its config | Host writes; the adapter reads |
| Adapter scratch | `runs/<id>/days/<N>-<day_attempt>/out/`, mounted at `/out` | Adapter logs and temporary files | The adapter writes; the host may copy them for the learner's own debugging, **never into evidence** |

  - **The host owns every ledger write and state transition.** The adapter only answers RPC calls; it can't append, sign or change state.
  - **Preflight check 9** inspects the mounts and refuses any mount other than these four, and any extra writable path (see the writable-areas row).

- **The contract suite** (`contract.py`, revision 10) runs **through `ContainerTransport` against the real container.** With state now host-owned (Task 1), it checks that the adapter **honours** the state it's given:
  - **CT-1:** with a `sim_state` whose agent role excludes `canary`, no agent query retrieves a canary id;
  - **CT-2:** after `load_state` of a version with a document withheld, that document's old version is served;
  - **CT-3:** nothing written in one container (one day attempt) is visible in the next (no hidden persistence across days or reruns);
  - **CT-4:** `build` twice on the same inputs gives the same manifest digest;
  - **CT-5:** a model call without the attempt capability (below) is refused.

  `UnsafeFake` is redefined as an adapter that ignores the loaded role scope and keeps a file between attempts. It must fail CT-1 and CT-3.
- **Test categories (normative; revision 10):**

| Category | Transport | What it proves | Tests |
|---|---|---|---|
| Unit and logic | `LoopbackTransport` with `FakeSystem` | Kit logic: ledger, scoring, state application, budgets | L, C, R, B, SR, SEAL, ST, DR, CK, GW logic, P, V |
| **Contract** | **`ContainerTransport`, real container** | The learner adapter's behaviour through real RPC | CT-1..CT-5, PF-1, PF-2 |
| Sandbox | Real container | OS isolation: mounts, users, writable areas, network | SB-1..SB-7 |
| Egress | Real proxy, test topology (below) | Network enforcement | EG-1..EG-10, GW-10 |
| End-to-end | The full containerised stack | Everything together, with a hostile adapter | Task 10, item 4 |

  **`FakeSystem` on loopback never counts as passing the learner contract.** PF-1 and PF-2 run `FakeSystem` and `UnsafeFake` **packaged as container images**.

**Preflight lifecycle (normative; revision 10; it fixes revision 9's ordering contradiction):**
1. **Bootstrap (before genesis):** `ops preflight` runs outside the ledger, because no ledger exists yet. It writes `preflight-report.json`: the fingerprint, each check's result, the kit version and the time. The report is **signed with the learner key L**, and its sha256 is printed.
2. **`ops accept` re-executes every preflight check itself** (revision 11), inside the run lock, in the same critical section that writes genesis. It refuses unless all checks pass **and** the result's fingerprint equals the bootstrap report's. Genesis records the **re-executed** result and fingerprint, plus the bootstrap report's sha256.
   - **So nothing rests on trusting the report.** The bootstrap report is a convenience: it lets the learner fix problems before accepting. It can't be replayed into acceptance, because acceptance never relies on it alone.
   - **What the L signature attests (revision 11):** only that the learner's own kit installation produced the report. **The learner controls key L** (made by `ops init` on their machine, kept in the keys zone, never mounted in the container), so the signature proves authorship, not honesty. **Honesty comes from re-execution at accept,** and, in a partner run, from the partner's checks below.
   - **Binding to the run:** the report and genesis both carry `run_id` and `request_sha256` (Task 9, artefact 1). A report whose `run_id` or request hash differs from the run being accepted is refused, so a report from another run can't be reused. Swapping the report between the check and genesis makes no difference: acceptance uses its own re-executed result, inside the lock.
   - **Kit binding:** the fingerprint includes `kit_version` **and the installed kit's code digest**. **The digest, exactly (revision 13 replaces revision 12's `RECORD`-based definition, which an unlisted file or an edited `RECORD` could evade):**
    1. **A dedicated environment:** `ops init` installs the kit and its locked dependencies into a dedicated virtual environment, `<kit-home>/venv`, used for nothing else.
    2. **A controlled interpreter start:** the `ops` launcher re-executes as `python -I -S -X pycache_prefix=<kit-home>/pycache`.
       - `-I` ignores `PYTHON*` environment variables and the user site directory.
       - `-S` skips the `site` module, so **no `.pth` file and no `sitecustomize` or `usercustomize` ever runs.**
       - The launcher sets `sys.path` explicitly to **the base interpreter's standard-library directories** (`stdlib` and `platstdlib`, from `sysconfig`, plus `lib-dynload`) **followed by the venv's `site-packages`**, and nothing else. No user site, no other `site-packages`, and not the current directory.
       - **The runtime trust boundary (revision 13.1).** The **base Python interpreter and its standard library are declared trusted host dependencies, outside the kit digest.** The digest attests to the venv (the kit and its dependencies), **not** to the interpreter. Preflight records and checks, as part of the fingerprint, the interpreter's exact version string, `sys.implementation`, the build info (`platform.python_build()`), and the sha256 of the interpreter binary, **resolved to the real path of the executable the launcher actually runs** (`os.path.realpath(sys.executable)` in the re-executed process), so the hash identifies the running interpreter. A change blocks the next day until a new preflight passes. The report states: "kit digest covers the kit environment; the Python runtime is a trusted host dependency, identified by version, build and binary hash." **The kit doesn't claim to verify the standard library.**
       - `pycache_prefix` means `__pycache__` directories inside `site-packages` are **never read**, so they're safely outside the inventory. The prefix directory is emptied at every `ops` start.
    3. **The inventory is the filesystem, not `RECORD`.** The kit walks the venv's whole `site-packages` tree (every regular file, every `*.dist-info` metadata file, every `.pth` file, all dependencies), plus the `ops` launcher script and `pyvenv.cfg`. It excludes only `__pycache__` directories. Symlinks and special files are refused.
    4. Each file is hashed from disk. `kit_digest = H(JCS({"t": "opskit/kit/2", "version": kit_version, "python": "<major.minor>", "platform": "<platform tag>", "files": [[path, sha256], …]}))`, with paths POSIX-relative to the venv root, sorted bytewise.
    5. **Inventory comparison:** each release publishes, per supported platform and Python version, the **full expected inventory** (the `files` array) as well as its digest. `ops preflight` compares the local inventory with the published one and **names every unexpected, missing or changed file**, so an added unlisted file, a removed file or an edited `RECORD` all change the digest **and** are reported.

    The **published release digest** is this value, computed from a clean `ops init` of the released kit on that platform. (Tests: **PL-10**.) `accept` refuses if the executing kit's digest differs from the report's. **In a partner run,** `request.json` carries the same kit digest, and the partner checks it against the **published release digest** for that version before `ack`. A modified kit is detectable by the partner. In a self-sealed run it isn't, which is why self-sealed runs are honour system.
3. **After genesis,** every later `ops preflight` is a ledger event (`preflight`), accepted in OPEN(N), VOIDED(N), or OPEN(0) before `seal 0`.
4. **`ops day N`** recomputes the **stable** fingerprint and refuses if it differs from the latest **passing** preflight's.
5. **A failed later preflight (revision 11):** a `preflight` event with any failed check sets `preflight_ok = false`. `ops day` refuses until a later `preflight` event passes. A failed preflight never overwrites the last passing fingerprint; it only blocks.

**Tests:**
- **PL-1:** accept with no report is refused.
- **PL-2:** accept with an edited report (bad signature) is refused.
- **PL-3:** a fingerprint changed between the report and accept is refused.
- **PL-4:** a fingerprint changed between days blocks `ops day` until a new preflight passes.
- **PL-5:** a preflight before and after genesis are both recorded correctly (the bootstrap digest in genesis, the later one as an event).
- **PL-6 (revision 11):** a valid report from run A is refused at run B's `accept` (wrong `run_id` and request hash).
- **PL-7:** a check is broken after a passing bootstrap report (for example, a mount added): `accept`'s re-execution fails, and genesis isn't written.
- **PL-8:** a kit whose code digest differs from the report's is refused at `accept`. In a partner run, the partner refuses `ack` for a kit digest that doesn't match the published release.
- **PL-9:** a failed later preflight blocks `ops day` until a passing one is recorded.
- **PL-10 (revision 13):** in a clean install, the digest equals the published one. Then each of these changes it, and preflight names the file:
  - an extra importable module added to `site-packages` but not to `RECORD`;
  - a file deleted;
  - `RECORD` edited to hide a file;
  - a new `.pth` file;
  - a changed dependency file.

  A planted `__pycache__/*.pyc` beside a module **doesn't** change the digest **and is never executed**, because the launcher's `pycache_prefix` points elsewhere (the test asserts that the planted file's code never runs).

**The preflight fingerprint (revision 9; scope corrected in revision 10)** covers **stable inputs only**. Per-attempt inputs (the state version and the `/in` contents) are **volatile**: they are recorded per attempt in `day_started` and the attempt rows, not fingerprinted, so a new state version never forces a new preflight. The fingerprint is the sha256 of a canonical record of all of these, and a change to **any** of them requires a new preflight:
- the image digest;
- the container launch spec (user, flags, limits, network);
- the mount definitions and the public corpus digest (**not** the per-day-attempt `/in` contents);
- the P2 simulation code digest;
- the gateway binary digest and its config;
- the egress allowlist and proxy config;
- `pricing.json`, `export-map.json` and the metrics spec;
- **`kit_version` and the installed kit's code digest** (revision 11);
- the adapter version and the RPC contract version;
- the allowlisted environment variables.

It checks:
1. `environment().kind == 'simulation'`
2. `index.startswith('opskit-sim-' + run_id)`
3. `data_dir` is inside `/out` (revision 9: the run directory is no longer mounted)
4. `tenants ⊆ {sim-tenant-a, sim-tenant-b}`
5. **No entry of `base_urls`** matches the learner's denylist in `opskit.toml`. The **deployed P2 URL is required in the denylist.**
6. `OPSKIT_ENV == 'simulation'`
7. `0 < spend_cap_usd <= max_spend_usd` (from `opskit.toml`)
8. **The contract suite passes** (CT-1..CT-5, through the container).
9. **The container settings match the table** (`docker inspect`): user, read-only root, capabilities, limits, mounts and network.
10. **An egress probe from inside the container:** connections to `example.com:443`, the deployed-P2 host **and each provider host** all fail; a request to `http://gateway:8080/health` succeeds. **From the gateway:** each allowed provider host succeeds through the proxy, and `example.com` fails.

**Egress-proxy rules (normative, enforced by the proxy, `opskit/egress/`):**
- **CONNECT only, port 443 only,** and only to hostnames on the allow-list. No plain HTTP, no other methods, no other ports.
- **IP-literal targets are refused.**
- **The proxy resolves DNS itself, once per connection.** It refuses if **any** resolved address is private, loopback, link-local, multicast, reserved or carrier-grade NAT (IPv4 `10/8, 172.16/12, 192.168/16, 127/8, 169.254/16, 100.64/10, 0/8, 224/4, 240/4`; IPv6 `::1, fc00::/7, fe80::/10, ff00::/8, ::/128`, plus IPv4-mapped forms). It then **connects to exactly that validated address**. This defeats DNS rebinding, because the address used is the one checked.
- **Redirects:** the proxy only tunnels, so a redirect to another host becomes a **new CONNECT**, which is checked against the same rules and refused if that host isn't allowed.
- **Caps:** the request cap and concurrency cap (the external-control fallback) are enforced here.
- **Address classes (revision 9):** the refused ranges come from the **IANA IPv4 and IPv6 Special-Purpose Address Registries**, vendored with their retrieval date and hashed into the preflight fingerprint. The CIDRs above are the minimum. An address the registry marks "not globally reachable" is refused.
- **TLS:** the gateway's upstream connection verifies the certificate chain and hostname against the allowlisted host. The SNI must equal that host; no certificate pinning bypass and no `verify=False` path exist in the code (a static check).
- **Route allowlist:** besides the host, the gateway forwards only the **API paths** listed per provider (for example the messages and count-tokens paths). Any other path is refused.
- **The gateway is not a proxy.** It takes **no destination from the request.** The provider, host and path come from the gateway's own config, chosen by the request's route on `gateway:8080`. It validates the model (pinned), the request type, the body size (default limit 1 MB), the output cap, the pricing row, the open attempt and the reservation. A full URL, a `Host` header for another site, or an unknown route is refused.
- **Test upstream topology (normative; revision 10; for EG-*, GW-* and Task 10).** A conventional fake provider lives on a private address, which the production proxy correctly refuses. So **the egress rules are never relaxed.** Instead:
  - **A separate test profile,** `profiles/test-upstream.toml`, used only by the test harness. It runs the fake provider in an isolated Docker network with a fixed address from the **documentation range 198.51.100.0/24**. The profile's stub resolver maps a test hostname, `provider.opskit.test`, to that address.
  - **The proxy treats `198.51.100.0/24` as routable only when the test profile is loaded.** Every other private, loopback and reserved check stays active, so EG-1..EG-10 still exercise the real rules. Production has no such entry.
  - **TLS:** the harness makes a **per-run test CA.** The fake provider's certificate for `provider.opskit.test` is signed by it, and only the gateway process started with the test profile trusts it. The production gateway uses the system trust store only; there is no verification-disable path.
  - **Fencing:** the loaded profile's name and digest are part of the preflight fingerprint. **`ops accept` for a real run refuses any fingerprint that includes a test profile.** A static check asserts that no production code path reads the test profile.
  - **Who controls the test switch (revision 11):** the profile loader and the fake provider live in a separate test package, `opskit_testing`, run through its own entry point `opskit-test`. **That package is not in the released wheel,** and **the `ops` CLI never reads `OPSKIT_TEST`**. A learner can't switch on test mode in a real run through the shipped tool.
  - **A learner who modifies their own kit** could do anything locally. That's detected only through the kit-digest check in a partner run (PL-8); a self-sealed run is honour system, as stated.
  - Tested by EG-11 (below).

**Egress tests** (against a local test proxy with a stub resolver):
- **EG-1:** a non-allow-listed host is refused.
- **EG-2:** port 80 or 8443 is refused.
- **EG-3:** an IP literal is refused.
- **EG-4:** an allowed name resolving to `10.0.0.5` is refused.
- **EG-5:** **rebinding:** the resolver returns a public address and then `127.0.0.1`. The connection goes to the validated public address only, and a second resolution to the private address is refused.
- **EG-6:** a redirect to a non-allowed host causes a refused second CONNECT.
- **EG-7:** IPv6 `::1` and an IPv4-mapped `::ffff:10.0.0.1` are refused.
- **EG-8:** the request cap is enforced at N+1.
- **EG-9:** an address from a registry range not in the hand list (for example `192.0.0.0/24`) is refused.
- **EG-10:** an upstream certificate for the wrong host fails the connection.
- **EG-11 (revision 10; revised in 11):** `ops accept` with a fingerprint that includes the test profile is refused. A static check shows the released wheel contains no `opskit_testing` module, and that `ops` never reads `OPSKIT_TEST`.
- **GW-10:** a request to `gateway:8080` with an absolute URL, a foreign `Host` header, or an unlisted API path is refused, with no upstream connection.
11. **No environment variable with a secret-like name** is set in the container (patterns: `KEY`, `TOKEN`, `SECRET`, `PASSWORD`, `CREDENTIAL`). The provider key exists only in the gateway's environment.

**Additional tests:**
- **SB-1:** a launch spec missing `--read-only` fails preflight.
- **SB-2:** a mount of the home directory fails preflight.
- **SB-3:** host networking fails preflight.
- **SB-4:** from the container, a provider host and a non-allowed host both fail, and the gateway is reachable. From the gateway, an allowed provider host passes and a non-allowed host fails (run against a local test proxy).
- **SB-5:** the kit's code contains no `import` of the adapter module (a static check).
- **SB-6 (revision 10):** a probe inside the container lists every writable path; the only ones are `/out` and `/tmp`, and `/tmp` refuses execution.
- **SB-7:** `/dev/shm` is absent, and a probe opening a device or a writable mount outside `/out` fails.
- **SB-8 (revision 11):** `mknod` fails; `/dev` contains only the listed default nodes; writing `/proc/sys` fails; a file written to `/tmp` or `/out` in day attempt 1 is absent in day attempt 2, and in the next build container.

**Model gateway (normative, `opskit/gateway/`, runs on the host, kit code, trusted):**

- **What it serves:** an OpenAI- and Anthropic-compatible HTTP endpoint on the container's internal network at `http://gateway:8080`. The adapter points its provider SDK's base URL there. The gateway adds the real key and forwards over TLS to the provider, through the egress allow-list, which applies **to the gateway's own process**.
- **Identifiers (normative; revision 9):**

| Id | Made by | Meaning |
|---|---|---|
| `query_id` | Kit traffic generator | One logical learner query |
| `attempt_id` | Runner: `sha256(run_id ‖ day ‖ query_id ‖ attempt_no ‖ day_attempt)` | One runner attempt at a query (a retry or crash resend is a new attempt; `day_attempt` separates a rerun after a void) |
| `gateway_call_id` | Gateway (random 128-bit) | **One physical upstream call.** Every cost record belongs to exactly one |
| `provider_request_id` | Provider response | Recorded when present; never used for budget logic |
| `idem_key` | Runner: `sha256(run_id ‖ day ‖ query_id)` | Stable logical key, passed to providers that support idempotency; **never** used to attribute cost |

  - The runner **opens** an attempt with the gateway (`open_attempt(attempt_id, query_id)`) before the RPC call, and **closes** it afterwards.
  - **Attempt capability (normative; revision 12 replaces the revision 10 and 11 token wording).** A *logical attempt* is either a query attempt or a build attempt (Task 1).
    - **One capability per logical attempt.** `open_attempt` returns a random 256-bit token. It **authorises many calls** (model, embedding and reranker) within that attempt only. ("Single use" in revision 11 was wrong: one query, or one build, makes several calls.)
    - **Sequence semantics (normative; revision 13 replaces revision 12's replay rule).** Every call carries `X-Opskit-Attempt-Token` and `X-Opskit-Seq`.
      - **Calls within one attempt are serialised.** While a call of the attempt is in flight, another call gets `busy`, which **doesn't** consume a number; the adapter waits and resends. Calls from different attempts never overlap anyway (one open attempt per container).
      - **The gateway accepts only `seq = last + 1`.** The check and the reservation happen in **one `gateway.db` transaction**, which also writes the call row with that `seq`. **Writing the row is what consumes the number.**
      - **A rejection before the row is written** (a bad token, `busy`, a wrong `seq`, an unsupported request, or no budget) consumes nothing.
      - **Once the row exists,** the number is consumed whatever happens next (timeout, provider error, NOT_SENT), and the row keeps that call's cost and class.
      - **Lost response:** resending the **same** `seq` as the last consumed one never calls the provider again.
        - If the row is RESPONDED or RETURNED, the gateway **replays the stored response** (it keeps the body of the attempt's latest call until the next `seq` is accepted or the attempt closes).
        - If the row is still FORWARDING, it returns `outcome_unknown`. The call stays `bounded` under the normal rules, and the adapter moves on to `seq + 1`.
      - **A `seq` below the last consumed one is refused as a replay.**
      - **So no retry can cause a second provider execution or a second charge,** and every forwarded call has exactly one row.
    - **Container identity without trusting source addresses:** the host gives each container **its own internal network,** with no other container on it, and the gateway opens **a dedicated listener on that network** for that container. The gateway knows a request's container **by the listener it arrived on**, not by its source IP. A token is accepted only on the listener of the container it was issued for.
    - **Expiry:** a query attempt ends on `close_attempt` or 120 s after opening. **A call already in flight at expiry is allowed to finish and is recorded and charged normally** (revision 13); expiry only stops **new** calls. A build attempt ends on `close_attempt` or after `max_build_seconds` (committed in genesis, default 1800). **There's no renewal:** an expired build fails and is retried as a new attempt.
    - **Secret handling:** the gateway stores and logs only `sha256(token)`, the RPC layer redacts the token from every log, and the host scans each answer and `/out` for it. A leak marks the attempt `lost` (`token_leak`) and discards its result.
    - **One open attempt per container at a time.**
  - **The gateway refuses any call without a live token,** so the adapter can't spend outside a query.
  - **A query's cost is the sum of the costs of every physical call across all its attempts,** including duplicates after a crash.
- **The gateway database is the single spend authority** (`runs/<id>/gateway/gateway.db`, SQLite, WAL, `synchronous=FULL`, one writer). It holds the five limits (committed in genesis), every call row, and every reservation. **The runner keeps no spend reservations of its own** (that changes revision 8). It keeps workflow state only, and reads cost from the gateway.
- **Durable call lifecycle (normative; revision 9).** Each state is committed and fsynced **before** the next action:

```text
RECEIVED --validate--> RESERVED --commit FORWARDING--> [send] --> RESPONDED --> RETURNED
    |                      |                              |
    +--> REFUSED           +--> NOT_SENT (connect/TLS     +--> (no response) stays FORWARDING
         (no reservation)       failed before any byte          until recovery
                                of the request was written)
```

  - **RESERVED:** the pre-call bound is reserved against the call, query, day and run limits, in the same transaction as the row insert.
  - **FORWARDING is committed before the first byte of the request is sent.** So any call that could have been billed has a durable row.
  - **RESPONDED:** status, provider model, usage and `provider_request_id` are committed **before** the response is returned to the adapter. Usage present gives `verified-usage`; missing gives `bounded`.
  - **RETURNED:** committed after the response has been handed back.
  - **Crash recovery** (on gateway start, before it accepts calls):

| Row found in | Meaning | Recovery |
|---|---|---|
| RECEIVED or RESERVED | **Definitely not forwarded** (FORWARDING was never committed) | Mark NOT_SENT, release the reservation |
| NOT_SENT | Never sent | None. **The reservation is released and the cost is 0** (revision 13). The row stays for audit and appears in the report's counts, but contributes nothing to spend or to the reconciliation totals, because the provider never received it. This applies to build attempts too |
| FORWARDING | **May have been forwarded, and may be billable.** The gateway crossed the durable boundary after which sending may have started; it can't know whether bytes reached the provider (revision 10 wording) | Class `bounded`, charged at its bound, because spend can't be ruled out |
| RESPONDED | Forwarded, response known, maybe not returned | Keep its cost and class. The runner treats the attempt as lost and retries with a new attempt |
| RETURNED | Done | None. If the runner hasn't committed the attempt, it retries; the old call stays charged |

  - **There is no state with possible spend and no row:** FORWARDING is durable before sending. Spend with no row can only come from outside the kit (see the aggregate check).
- **What each call row records:** the five ids, the state history with timestamps, the request type, the provider-counted input, the output cap, the bound, the provider-reported model and usage, the HTTP status, the class, the cost and the pricing version.
- **Cost:** `cost = usage × prices[model][pricing_version]`, from `pricing.json`. That file is versioned and dated, lists a source URL per model, and is committed in genesis and bound in `head-00`.
  - **Currency:** USD only. Each price row states its unit: per million input tokens, cache-write, cache-read and output tokens, or per search unit for rerankers.
  - **Taxes and fees** are excluded, and the report says so.
  - **One pricing version per run.** A provider price change mid-run doesn't rewrite any cost; the report states that the invoice may differ.
  - **A model with no exact price row** is refused by the gateway, which fails closed. There is no fallback rate (that changes revision 6).
- **How the runner uses it:** the runner reads cost, class and model identity **only from `gateway.db`**, per `gateway_call_id`, grouped by `attempt_id` and `query_id`. `Answer.cost_usd` from the adapter is **ignored**.
- **Supported request types (normative; revision 8).** The gateway forwards only request types for which it can compute a **pre-call worst-case cost**. Everything else is refused with `gateway_rejected` (`unsupported_request`).

| Request type | Input bound | Output bound | Status |
|---|---|---|---|
| Text-only chat or messages, including tool definitions and system prompts | The provider's **own token-count endpoint**, run on the full request body (system prompt, messages and tool schemas), before forwarding | The request's maximum-output parameter. The gateway **requires** it, and refuses a request whose cap exceeds the per-call limit. It must be documented by the provider to cap **all billed output, reasoning tokens included** | Supported **only** for a provider whose count endpoint and output-cap semantics pass the compatibility check (table below). Otherwise refused |
| Embeddings | The provider's token-count method, if any | None (input-only) | Supported only if verified; otherwise refused |
| Reranker | Documents × search-unit price | None | Supported only if the provider's search-unit definition is verified |
| Images, audio, files, batch, fine-tuning, provider-hosted tools billed per use (web search, code execution), and unknown request fields that can change billing | — | — | **Refused** |

  - **Pricing the bound conservatively:** all input is priced at the **highest** of the base input, cache-write and cache-read rates for that model, and output at the output rate. **There is no multiplier.** The bound rests on provider-counted input and a provider-enforced output cap, not on gateway byte counts or local tokenisation.
  - **Reservation (the RESERVED step):** in one `gateway.db` write transaction, the gateway checks that `bound` fits:
    - `max_call_usd`;
    - the query's remaining allowance: `max_cost_per_query_usd` minus the spend and open reservations of **all** calls with that `query_id`;
    - the day and run budgets, minus spend and every open reservation.

    If it fits, it reserves and then commits FORWARDING. **Concurrent calls can't jointly exceed a limit,** because the gateway is the only writer and each check-and-reserve is one serialised transaction.
  - **All five limits** (`max_call_usd`, `max_cost_per_query_usd`, `max_cost_per_build_usd` (revision 12), `day_budget_usd`, `run_budget_usd`) are committed in genesis. For a build attempt, `max_cost_per_build_usd` takes the place of the per-query limit. The external provider-side control (U8) still applies; these internal limits never replace it.
- **Cost evidence classes** (revision 8; `estimated` is renamed `bounded`):

| Class | When | Charged at |
|---|---|---|
| `verified-usage` | The gateway captured the provider-reported usage in that call's own response | Usage × price |
| `bounded` | The gateway forwarded the call (with a pre-call bound and a reservation), but no usage came back: a timeout, a dropped stream, or an error after possible billing | **The call's pre-call bound** (its reservation), never less |
| `unknown` | Spend with no gateway record | — It can't arise by design (the container has no key and no provider route). If the aggregate reconciliation finds export usage above the gateway's, it is recorded as **`external_spend_suspected`** (never claimed as proven): reported with its windows and amounts, and the run is INVALID (fail closed) |

  - **Once a day is sealed, a call's class is final.** A `bounded` call is never reclassified afterwards. Later information appears only as a report annotation and doesn't change the score.
- **What "verified" means:** the usage numbers the provider returned **in the response to that call**, captured by the trusted gateway and priced by the committed table. It is **not** the provider's invoice. The report says "costs computed from provider-reported usage and price table v{X}".
- **Aggregate reconciliation (`ops cost check`; normative; revision 9).** Provider usage exports are **aggregated**: Anthropic and OpenAI give buckets of at least one minute, by API key and model, with **no per-request rows** (both checked on 11 Dec 2026). So the kit **never claims per-call reconciliation.** The procedure:
  1. **Alignment:** UTC. Each gateway call is assigned to the minute bucket of its FORWARDING timestamp.
  2. **Windows:** the comparison is made over **15-minute windows**, not single minutes, so a call straddling a minute boundary or provider rounding can't create a false finding.
  3. **Fields compared, per provider:** input, output, cache-write and cache-read tokens where the export has them, and request counts where it has them, for the run's dedicated key and each model. The mapping from export fields to gateway fields is a versioned, committed `export-map.json`. A provider without a verified mapping is **disabled**.
  4. **Tolerance:** zero for request counts; for tokens, a committed per-provider value, **default 0**.
  5. **Results per window:**
     - `consistent`;
     - `export_lag`: the gateway is above the export; recheck later;
     - **`external_spend_suspected`:** the export is above the gateway, outside tolerance.
  6. **The final reconciliation** runs after the last call and after `export_wait_hours` (committed, default 24). `ops close` requires it. It's one of three outcomes:
     - **all windows `consistent`:** the cost evidence is reconciled;
     - **any `external_spend_suspected` remains:** **the run is INVALID (fail closed)**. The report says *suspected* external use of the key, with the windows and amounts. It never claims proof;
     - **no export obtainable** (the export API is unavailable): the run stays VALID, but its cost variant is **"unreconciled"**, stated in the report header.
  7. **Late corrections after scoring** are recorded as a report annotation. They never change a score or a status.

- **Key custody (normative; revision 9):**
  - **Created for this run only,** after genesis, restricted to a dedicated provider project or workspace where the provider supports it.
  - **Held only in the gateway's process environment.** It isn't written to the run directory, never reaches the container, and is entered by Mahmood himself.
  - **No other application uses it.** The kit can't prove this. The aggregate reconciliation is what detects a breach, and the README says so plainly.
  - **Revoked after `close`.** Revocation is confirmed by a test call that the provider refuses, recorded with the date in the report.
  - **If revocation can't be confirmed,** the report says "key not confirmed revoked". This doesn't change the score, but the learner is told to revoke it by hand.
- **Provider compatibility** (each row must be checked against the provider's current documentation before that provider is enabled; until then the provider is **disabled**):

| Provider | Token-count endpoint | Output cap covers reasoning tokens | Usage export granularity | Status |
|---|---|---|---|---|
| Anthropic | Believed to exist (Messages count-tokens) | Believed yes (`max_tokens` bounds thinking) | Buckets of at least 1 minute, by key and model; no per-request rows (checked) | To verify (first two columns) |
| OpenAI | Believed to exist for the Responses API | Believed yes (`max_output_tokens` includes reasoning) | Buckets of at least 1 minute, by key and model, with request counts; no per-request rows (checked) | To verify (first two columns) |
| Embedding and reranker providers used by P2 | Unknown | n/a | Unknown | **Unknown until P2 is inspected** |

- **Streaming:** if the adapter streams, the gateway accumulates the final usage event. If the stream ends without one, the class is `bounded`.

**Stated limit:** the container and proxy are the boundary. Preflight shows they are configured as specified; it doesn't audit the container runtime itself. **Real P2 integration also requires an inspection of P2's code** to confirm it can run as this simulation copy (see Readiness).

**Tests:**
- **PF-1:** `FakeSystem` passes.
- **PF-2:** `UnsafeFake` fails the contract (the adapter doesn't enforce scope), and `ops accept` is refused.
- **PF-3:** an environment with `kind 'production'` is refused.
- **PF-4:** a base URL on the denylist is refused.
- **PF-5:** a changed `code_hash` without a new preflight blocks `ops day`.

**Stated limit:** preflight checks what the adapter **declares** and how it **behaves on the contract cases**. It cannot prove the learner's environment is isolated, which is why a local copy is required.

### Task 4: Fault specifications

**Files:**
- Create: `opskit/faultspec.py`, `opskit/faultspec.schema.json`, `tests/specs/F1..F6.json` (test specs only), `tests/test_faultspec.py`

**Shape:**

```json
{ "id": "F1", "version": "1",
  "apply": [ {"op": "withhold_reindex", "doc_ids": ["sim-pricing-*"]} ],
  "remediated_when": { "all": [ {"probe": "index_version_equals_latest", "doc_ids": ["sim-pricing-*"]} ] } }
```

- **The operations** map one-to-one to the `ScopedMutable` methods.
- **The probes:** `index_version_equals_latest`, `config_equals_baseline`, `role_scope_equals_baseline`, `gate_suite_covers_intent`, `cost_per_answer_below`, `format_tests_pass`.
- **The schema:** `additionalProperties: false`, at most 32 KB, at most 64 operations.
- **Dispatch:** `apply(spec, scoped)` and `remediated(spec, adapter) -> bool` are dispatch tables only.
- **Every operation must be idempotent** (set state, never increment). For example, `set_config(k, v)` is absolute and `withhold_reindex` sets a state.

**Tests:**
- **F-1:** each test spec F1–F6 validates, and applies on `FakeSystem` with its observable effect.
- **F-2:** an unknown operation is rejected.
- **F-3:** a path-like document id is rejected.
- **F-4:** an oversize spec is rejected.
- **F-5:** an extra property is rejected.
- **F-6:** `remediated` is false after `apply`, true after the matching correction, and still false after a wrong correction.
- **F-7:** the static scan for code execution passes.
- **F-8:** applying the same spec twice leaves the same state (idempotent).

### Task 5: Manifest, commitments and day slices

**Files:**
- Create: `opskit/manifest.py`, `opskit/seal.py`, `tests/test_seal.py`

**The public manifest (`opskit-public/1`)**, given to the learner at sealing and canonical JSON. It contains:
- `run_id`
- `kit_version`
- `catalogue_version`
- `request_sha256`
- `ack_sha256`
- `nonce_sha256`
- `partner_seed`: revealed before the run (B1)
- `traffic_seed`
- `traffic`: `{days, per_day, tenants, roles, mix, guard_days: 2}`
- `fault_specs`: `{ "F1".."F6": sha256(canonical(spec)) }`, the whole catalogue, so it doesn't reveal which fault is scheduled
- `crypto`: `{aead: "AES-256-GCM", kdf: "HKDF-SHA256", sig: "Ed25519"}`
- `day_ciphertexts_sha256`: `[28 hashes]`

**The secret schedule (`opskit-secret/1`):**
- `primary: {fault, start_day, params}`
- `latent: {fault, params}`

**Two commitments, both signed in `commitment.json`:**
- `public_sha256 = sha256(canonical(public))`
- `secret_commitment = sha256(salt ‖ canonical(secret))`, with a 32-byte salt kept by the partner until the reveal

**Day slices:**
- `K_d = HKDF(master, info = "opskit-day-" + run_id + "-" + d)`
- AES-GCM with **associated data `run_id ‖ d`**, so a slice can't be moved to another day or run
- **Plaintext:**
  - `ops` for that day: the primary operations on its start day, otherwise `[]`;
  - `latent_ops`: always present, applied only on the activation day;
  - `remediation`: the active spec id;
  - `mods`: guard and shift;
  - padding to a fixed size.

**What this proves (README):**
- **The public manifest** binds the versions, the seeds, every spec (by hash) and every ciphertext (by hash) **before the run starts**.
- **The secret commitment** binds the schedule. At the reveal, the schedule is checked against both the commitment and the slices actually run.
- **Not proven:**
  - when the commitments were made (that comes from signatures and anchors);
  - that the partner chose the schedule randomly (the partner is the examiner; the seed commit and reveal stop the partner choosing the **traffic** after seeing the nonce, not the schedule);
  - that the parties are different people.

**Tests:**
- **S-1:** round trip.
- **S-2:** any changed public field, spec byte or ciphertext byte fails verification, and the message names the part.
- **S-3:** different salts give different `secret_commitment` values.
- **S-4:** a wrong or missing day key raises `SealError` and stops the run.
- **S-5:** all ciphertexts have equal length.
- **S-6:** no plaintext is written to disk (a marker scan).
- **S-7:** a day-5 slice presented as day 6 fails authentication.

### Task 6: Ledger, replay cache and runner

**Files:**
- Create: `opskit/ledger.py`, `opskit/replay.py`, `opskit/runner.py`, `tests/test_ledger.py`, `tests/test_runner.py`

**The ledger:**
- JSON Lines; each entry is `{seq, prev, kind, day, data, hash}` with `hash = sha256(prev ‖ canonical(entry without hash))`. Canonical means RFC 8785 (JSON Canonicalization Scheme).
- **Torn-tail rule (normative; revision 11).** A record is committed only when its full line, ending in `\n`, is fsynced. On every open, under the run lock, the reader checks the **last** line:
  - **no terminating `\n`:** an incomplete append, because newline plus fsync is the commit boundary. **Quarantine, then truncate (revision 13 order):**
    1. write the tail bytes to `ledger.torn-<n>` and fsync it;
    2. truncate the ledger to the last newline and fsync it.

    **A crash between the two steps** leaves the tail in both places. On restart, the same check finds the same unterminated tail. If a `ledger.torn-*` file already holds byte-identical content (compared by sha256), no new quarantine file is written, and only step 2 runs. So recovery is idempotent and never creates duplicates;
  - **a complete, newline-terminated line that fails JSON parsing, its hash or its `prev` check:** **corruption, not a torn append** (revision 12 corrects revision 11, which would have removed it). The line is **never** removed, and the run is **INVALID**;
  - **any invalid line before the last one:** corruption, so the run is INVALID (L-2).

  So an incomplete append is never treated as committed, a committed record is never duplicated (a retried command re-checks state and appends at most once), and **a tampered record can't be quietly dropped.** The same rule applies to `refused.jsonl`.
- **Kinds:** the **event registry** below is the only list. Revision 13 adds `build_failed`. Revision 11 added `traffic_started` and splits `day_started` from `day_resumed`. Revision 10 added `state_committed`. Changes in revision 9: added `run_closed`, `verify_failed`, `over_ceiling`, `budget_raised`, `ceiling_set` and `attempt_lost`; `remediation` split into `remediation_claimed` (learner) and `remediation_evaluated` (kit); `verify` and `key_revoked` removed from the ledger (`verify` is a derived report; revocation happens after `close` and goes in the report). `fault_applied` still records **only a digest** (`sha256(canonical(ops))`), so the ledger doesn't reveal the fault until the reveal.
- **The complete list of learner-event kinds accepted in OPEN(N)** (the commands that produce them are listed under the state machine): `diagnosis`, `incident`, `containment`, `alert` (manual), `gate`, `decision`, `release`, `remediation_claimed`, `budget_raised`, `ceiling_set`, `manifest_changed`, `cost_bounded_accepted` and `cost_check`. The kit-written kinds are in the registry below.
- **Event registry (normative; revision 9).** This is the only list of ledger kinds. Every entry, of every kind, is covered by the next learner-signed head.

| Kind | Written by (command) | Accepted in | Payload (beyond `seq, prev, kind, day, hash`) | Changes state | Scored |
|---|---|---|---|---|---|
| `genesis` | Kit (`accept`) | Setup | Hashes of artefacts 1–4, thresholds, metrics spec, pricing, limits, preflight fingerprint | → OPEN(0) | No |
| `preflight` | Kit (`preflight`) | OPEN(N), VOIDED(N) | Full fingerprint (Task 3), result | No | No |
| `thresholds` | Kit (`accept`) | Setup | sha256 of the threshold file | No | H1 |
| `day_started` | Kit (`day N`) | From SEALED(N−1), or from VOIDED(N) for a rerun (revision 12); it begins RUNNING(N) | `day_attempt`, **`pre_version`**, fingerprint, `code_hash` | → RUNNING | No |
| `build_failed` | Kit (`day N`, revision 13) | RUNNING(N), before `traffic_started` | Day, `day_attempt`, group, attempts (3), the last failure reason | The day stops for good; the run becomes INCOMPLETE | No |
| `traffic_started` | Kit (`day N`, revision 11) | RUNNING(N), after the groups | `day_attempt`, the traffic `version` | No | No |
| `day_resumed` | Kit (`day N`, recovery) | RUNNING(N) | `day_attempt`, `version` (equals `traffic_started.version`) | No | No |
| `verify_failed` | Kit (`day N`) | KEYED(N) | The pipeline step that failed, the reason | No (day not started) | No |
| `fault_applied` | Kit | RUNNING(N) | Digest, op count, outcome | No | At reveal |
| `state_committed` | Kit (`day N`, revision 10) | RUNNING(N), before traffic | Version, parent, `sim_state` digest, derived digest, cause (the learner event ids or fault digest) | New state version | Via the measures |
| `alert` | Kit (end of day) or learner (`alert --manual`) | RUNNING(N) or OPEN(N) | Rule id or evidence file sha256; `source: kit\|manual` | No | Evidence |
| `exposure_attempt`, `disclosure` | Kit | RUNNING(N) | Query id, canary id, tenant | No | Yes |
| `remediation_evaluated` | Kit | RUNNING(N) | Fault id, `remediated()` result | No | Yes |
| `latent_activated` | Kit | RUNNING(N), immediately before the latent group's `state_committed` (one logical step) | Fault id, release ref | No | Yes |
| `day_completed` | Kit | RUNNING(N) | Metrics | → OPEN(N) | Metrics |
| `day_voided` | Kit | RUNNING(N) | Attempt, reason, mismatch evidence digest, voided archive digest | → VOIDED(N) | No |
| `attempt_lost` | Kit (recovery) | RUNNING(N) | `attempt_id`, its `gateway_call_id`s | No | No |
| `over_ceiling` | Kit | RUNNING(N) | `gateway_call_id`, bound, actual | Sets `cost_assumption_broken` | Run INVALID |
| `diagnosis` | Learner (`diagnose`) | OPEN(N) | Category, evidence refs, text, confidence, **fault scope** (tenant or surface) | No | Yes |
| `incident` | Learner (`incident`) | OPEN(N) | open, update or close; `false_alarm` | No | Yes |
| `containment` | Learner (`contain`) | OPEN(N) | **`fault_ref`**, scope, the state hash after it, the verifying run id | No | Yes |
| `gate` | Learner (`gate`) | OPEN(N) | Run id, suites and results, **the state hash tested** | No | Yes |
| `decision` | Learner (`decide`) | OPEN(N) | Type, evidence file hashes, evidence refs, risk hash, reason, containment ref, **`incident_ref` or `fault_scope`** | No | Yes |
| `release` | Learner (`release`) | OPEN(N) | Gate run id, decision id, **the state hash released** | No | Yes |
| `remediation_claimed` | Learner (`remediate`) | OPEN(N) | Fault ref, change description, the state hash after it | No | Learning |
| `budget_raised`, `ceiling_set` | Learner | OPEN(N) | Old and new value | Gateway limits | No (`ceiling_set` never clears `over_ceiling`) |
| `manifest_changed` | Learner (`model change`) | OPEN(N), VOIDED(N) | Old and new manifest sha256 | Manifest version | Segments |
| `cost_bounded_accepted` | Learner | OPEN(N) | `gateway_call_id`s, bounds, reason | Clears the day's stop | No |
| `cost_check` | Learner or kit | OPEN(N), after SEALED(28) | Reconciliation file digest, result per 15-minute window | Final check feeds `close` | Validity |
| `day_sealed` | Kit (`seal N`) | SEALING(N) | Day, entry count, refused-journal head and length | → SEALED(N) | No |
| `run_closed` | Kit (`close`) | After SEALED(28) | Journal head and length, final reconciliation digest, `gateway.db` digest, totals | → CLOSED | Validity |
| `reveal` | Kit (`reveal`) | CLOSED | Reveal artefact hash | No | Scoring input |

- **One serialisation boundary (normative; revision 9).** Every operation that reads or changes evidence takes the exclusive run lock (`runs/<id>/ledger.lock`, an OS file lock held by one host process) **for its whole critical section**. Those operations are: any learner command, any kit write, `seal`, `close`, and any refusal. The lock covers, in this order:
  1. reading the day state from `run.db`;
  2. **deciding** whether the command is accepted or refused. The decision is made **inside** the lock, never before it, so there is no check-then-wait window;
  3. appending **either** to `ledger.jsonl` **or** to `refused.jsonl` (never both), and fsyncing it;
  4. updating `run.db` (the state, and the journal length and head);
  5. releasing the lock.

  So a command waiting for the lock while `seal N` runs is decided **after** the seal, in state SEALED(N). It's refused into the journal, and covered by the **next** commitment (`day_sealed(N+1)` or `run_closed`), never retroactively by day N's.
- **The refused journal is hash-chained, with a global sequence number** (`jseq`). Every `day_sealed` and `run_closed` records the **cumulative** `refused_journal_head` and `refused_journal_len`, so later commitments repeat earlier entries. **Ownership rule (revision 10; numbering fixed in revision 11):** `jseq` is **zero-based**, so the first entry is `jseq = 0` and a commitment with `refused_journal_len = L` covers entries `0 … L−1`. An entry with `jseq = j` belongs to the **first** commitment whose `refused_journal_len > j`, that is, `≥ j + 1`. Later commitments include it cumulatively but don't own it.

**The replay cache:**
- `key = sha256(state_version ‖ active_fault_digest ‖ canonical(query))`. `state_version` already contains the adapter image digest and every behaviour field.
- Entries are never mutated.
- `ops reset` deletes the cache only together with starting a new run (below).

**Day processing (normative), `ops day N`:**

1. **Order:**
   - `N == 1` requires **SEALED(0)** (`day_sealed(0)`, revision 10) and an accepted day-1 key.
   - `N > 1` requires **SEALED(N−1)** (`day_sealed(N−1)` in the ledger) and an accepted day-N key. (Revision 8: this said `day_completed(N-1)`, which conflicted with the state machine.)
   - Otherwise, refuse.
2. **Already completed:** if `day_completed(N)` exists, print the stored report and change nothing (idempotent).
3. **Verification pipeline,** before anything is applied (Task 9 interface):
   1. the sha256 of `day-NN.bin` equals `public.day_ciphertexts_sha256[N]`;
   2. the day key's signature, run, and day; its `after_head` equals **the sealed head of day N−1** (the head after `day_sealed(N−1)`); **and its `after_record_sha256` equals the sha256 of the stored partner-signed `record-(N−1)`**, whose head must equal that same sealed head (revision 10). It is **not** compared with the current head, because a resumed or rerun day has already appended `day_started`, `day_resumed` or `day_voided` entries after that sealed head (revision 8 correction: the earlier wording would have refused every resume);
   3. AES-GCM decryption with AAD `run_id ‖ N`;
   4. each referenced spec's sha256 equals `public.fault_specs[id]`;
   5. schema validation;
   6. the `ScopedMutable` checks;
   7. **only then** are the operations applied, **to the host's `sim_state`** (Task 1, revision 10): first the learner operations from OPEN(N−1), then the day's fault operations, then any latent operations due. Each step is a `state_committed` version; traffic then runs against the final one.

   Any failure records `verify_failed` and stops, with **no operation applied**.
4. **Start or resume:**
   - Without `day_started(N)`, write it with `state_version` and `code_hash`.
   - Otherwise, write `day_resumed(N)`.
   - Re-applying the day's operations is safe: application is deterministic from the recorded pre-day version, so the same digests result (ST-1, ST-3).
5. **Queries, with at-least-once execution and hard budgets (revision 9: spend authority moved to the gateway):**
   - **State:** `runs/<id>/run.db` (SQLite, WAL, `synchronous=FULL`) holds **workflow state only**: `query_state(day, day_attempt, query_id, attempt_no, attempt_id, status ∈ {open, done, failed, lost})`, `results` and `cache`. **Spend, reservations and classes live only in `gateway.db`** (Task 3).
   - **Budgets:** `max_call_usd`, `max_cost_per_query_usd`, `max_cost_per_build_usd`, `day_budget_usd` and `run_budget_usd`, committed in genesis and enforced by the gateway. `ops budget raise` writes a ledger event and updates the gateway's limits; it doesn't affect scoring.
   - **For each query not yet `done`:**
     1. **Replay hit:** record the cached result at a cost of 0 and mark it `done`. No attempt is opened.
     2. **Budget pre-check:** ask the gateway whether `max_cost_per_query_usd` still fits the day and run budgets. If not, **stop the day** with `budget_exhausted` (resumable after `ops budget raise`).
     3. **Open:** write `open` with a new `attempt_id`, then `open_attempt` at the gateway.
     4. **Call** `answer(q, idem_key)` over RPC, with a 60 s timeout. The adapter sends `X-Opskit-Attempt-Token` on every model call.
     5. **Close and record, atomically on the runner side.** `close_attempt` at the gateway returns the attempt's call rows; the gateway refuses further calls for it. Then, in **one** `run.db` transaction: store the result and cache entry, the attempt's `gateway_call_id`s and its cost (the sum of the call costs), and set `done`. The result is never visible without its cost.
        - **The attempt's cost is above `max_cost_per_query_usd`** (only possible if a call's actual usage exceeded its bound): record `over_ceiling` (see below) and **stop the day**.
        - **Any call of the attempt is `bounded`:** the query is marked `cost_bounded` and the day **stops** with `cost_unavailable`.
        - **Continuing after a bounded call (normative; revision 8).** The only way to continue is `ops cost accept-bounded QUERY_ID --reason TEXT`. It writes `cost_bounded_accepted` with the `gateway_call_id`s, their bounds and the reason, covered by the learner-signed head at the seal. Conditions:
          - **The gateway rows must exist.**
          - **The charge stays the bound,** and the class stays `bounded` for good.
          - **At most 3** accepted bounded queries per day, **and** bounded charges no more than **10% of `day_budget_usd`**. Past either limit, the day can't continue. The learner may seal it (traffic stops there) or abandon the run.
          - **No other reconciliation exists** for a single call (exports are aggregated; Task 3).
        - **Over-ceiling is a permanent integrity event (revision 9).** Actual usage above a call's pre-call bound means the bound model was wrong for that request, so the cost assumptions of the run are broken. `over_ceiling` is written with both values, the call is charged its **actual** cost, and two **separate** flags are set (revision 10):
          - **`cost_assumption_broken`:** permanent, never cleared; `score` returns **INVALID** whenever it's set;
          - **`cost_stop_active`:** an operational stop on traffic. `ops budget ceiling --set X` (`ceiling_set`) lifts it, so the learner can **continue for practice**, then seal and close normally.

          Raising a limit never clears the breach.
     6. **An exception or timeout:** mark the attempt `failed` and close it at the gateway. Its calls stay charged at whatever the gateway recorded (verified, or bounded if no usage came back). A retry is a **new attempt**.
   - **Crash recovery:** on resume, the runner first waits for gateway recovery (Task 3). Then, for each attempt left `open`:
     - it closes the attempt at the gateway and marks it `lost`;
     - the attempt's physical calls stay charged at their recorded cost and class. A crash after a response is billed as recorded, never guessed;
     - the query is **resent as a new attempt.**

     **Execution is at-least-once,** and every physical call is charged. Exactly-once is never claimed; the README says why.
   - **10 consecutive failures, or `AdapterFatal`,** abort the day without `day_completed`. Resume with `ops day N`.
   - **The report** always shows the counts of `verified-usage` and `bounded` calls, the bounded total, lost attempts, and the final reconciliation result (Task 3).
6. **Mid-day change check:** `state_version` and `code_hash` are re-checked every 25 queries. A change aborts with "system changed during day N; make changes between days".
7. **End-of-day checks:**
   - run `run_access_suite()`;
   - evaluate the committed thresholds and write `alert` events;
   - scan for canaries and write `exposure_attempt` and `disclosure` events;
   - evaluate `remediated()` and write `remediation_evaluated` events.
8. **Consequence:** the latent fault activates **once**, from slice `r+3`, where `r` is the day of the **earliest** release whose gate status isn't `gated` (revision 10). Later unsafe releases are recorded and fail H2, but don't reschedule it. On the activation day, the kit writes `latent_activated` (the fault id and the triggering release) before applying the latent operations. If `r+3 > 28`, write `latent_beyond_run`.
9. **Traffic complete:** write `day_completed(N, metrics)`. The day is now **OPEN** for learner events. **No head is signed yet.**

**The daily state machine (normative):**

```text
SEALED(N-1) + day-N key ──ops day N──▶ RUNNING(N) ──traffic done──▶ OPEN(N) ──ops seal N──▶ SEALING(N) ──▶ SEALED(N)
                                          │   ▲                            (lock held; appends refused)   (read-only)
                          model drift (1st)│   │ rerun: ops day N (same key; attempt 2)
                                          ▼   │
                                       VOIDED(N) ── ops model change (optional) ──▶ partner records the manifest
                                          │
                          abort / crash ──┴──▶ ABORTED(N) ──ops day N (resume)──▶ RUNNING(N)
```

- **Day 0:** genesis writes thresholds, preflight and commitments. The state is **OPEN(0)**, for pre-run setup only. **`ops seal 0`** writes `day_sealed(0)` and emits the signed `head-00.json`.
- **`ops day N`** requires **SEALED(N−1)** and a day-N key whose `after_head` equals the sealed head of N−1.
- **Acceptance rule (revision 10 states every exception here):** learner commands are accepted **in OPEN(N) only**, except:
  - `model change` and `preflight`, also accepted in VOIDED(N);
  - **`day N` (the rerun), accepted in VOIDED(N)** (revision 12);
  - `preflight`, also accepted in OPEN(0);
  - `cost check` and `close`, also accepted after SEALED(28);
  - `reveal`, `verify` and `score`, after CLOSED and `record-29`.

  Everything else is refused into the journal (or, after `run_closed`, refused without writing). The OPEN commands, each recorded with `day = N` and taking effect from N+1: `diagnose`, `incident`, `contain`, `alert --manual`, `gate`, `decide`, `release`, `remediate`, `budget raise`, `budget ceiling`, `model change`, `cost accept-bounded`, `cost check`.
- **Sealing (normative; revision 8):**
  1. `ops seal N` takes the run lock. Under it, it checks OPEN(N), and refuses **only while `cost_stop_active` is set** (a bounded stop not yet accepted, or an over-ceiling stop not yet lifted). The permanent `cost_assumption_broken` **never** blocks sealing or closing; it only makes `score` INVALID (revision 10).
  2. It sets `SEALING(N)` in `run.db`.
  3. It appends `day_sealed(N)`. Its data is deterministic: `{day: N, entry_count, refused_journal_head, refused_journal_len}`. There's no wall-clock field; the seal time goes in a sidecar note outside the hash.
  4. It fsyncs, sets `SEALED(N)`, and releases the lock.
  5. It then writes the learner-signed `head-NN.json` atomically (a temporary file, fsync, rename).

  **Crash recovery:**
  - In SEALING with no `day_sealed`, `ops seal N` completes steps 3–5. No append was possible, so the result is the same.
  - In SEALED with no head file, it re-emits the head from the ledger.

  **Every path produces one byte-identical head.**
- **Commands that arrive when their day isn't OPEN** (during RUNNING, SEALING or SEALED, or before day N+1 opens) are **refused at the CLI**. Each is appended to a separate, hash-chained, append-only journal, `runs/<id>/refused.jsonl`: the command, the arguments' digest, the state at refusal and a sequence number.
  - Refused commands are **never applied, imported or scored**. To make one count, the learner re-enters it in the next OPEN day.
  - The journal's head and length are written into the next `day_sealed` or `run_closed` entry, so the partner-recorded chain anchors every entry (see the serialisation boundary above).
  - **Why a journal rather than day N+1's log:** day N+1 doesn't exist until its key is released. Creating its log early would break the lifecycle.
  - **After SEALED(28),** refused commands go to the same journal until `ops close`. Its final head is in `run_closed`, which the partner records (below). **After `run_closed`, the journal is frozen:** the CLI prints a refusal and writes nothing, because nothing after the final commitment could be anchored.
- **After SEALED(N):** every command for day N is refused, with "day N is sealed". Operational commands for day N+1 are refused until `ops day N+1` reaches OPEN(N+1).
- **After SEALED(28):** only `cost check` and `close` are accepted. Decisions about day 28 must be made in OPEN(28).
- **Closing the run (normative; revision 9):** `ops close` is refused until the **final cost reconciliation** (Task 3) has a result, and until at least `export_wait_hours` (committed in genesis, default 24) have passed since the last gateway call. Under the run lock, following the same append-first order as every write (revision 10):
  1. append `run_closed{refused_journal_head, refused_journal_len, final_reconciliation_digest, gateway_db_digest, totals}`;
  2. fsync;
  3. set CLOSED in `run.db`;
  4. release the lock;
  5. write the learner-signed `head-29.json` atomically.

  **Crash recovery:** if `run_closed` is present but the state isn't CLOSED, set CLOSED. If `head-29` is missing, re-emit it (SEAL-15). The partner records it (`record-29`), and **only then releases the reveal.** After that, `reveal`, `verify` and `score` run.
- **`verify` is derived, not evidence.** It writes `verify-report.json` **outside** the ledger, and either party can recompute it from the artefacts. The ledger kind `verify` is removed (revision 9).
- **The partner** records only sealed heads. `release-day N+1` requires the record for the sealed head of N.
- **Equivocation: what it does and doesn't cover.** The learner key signs heads, so a learner *could* sign two different heads for one day.
  - **Covered:** if the partner is ever presented with two different signed heads for the same day, the run is INVALID, and both are kept.
  - **Not covered:** the partner **can't detect an alternative head it was never shown**.
  - **What protects the result:** only the partner-recorded chain can obtain the next day key, and `verify` requires every head to equal its partner record. So the guarantee is that **the scored chain is exactly the partner-recorded chain**, not that no other chain was ever made.
- **Model drift and the voided day (normative; revision 8 corrects revision 7, which wrongly described sealing a voided day and keying a separate retry day):**
  1. The first provider-reported model mismatch **in a gateway call row** (never the adapter's claim) in RUNNING(N) stops traffic. The comparison uses a committed normalisation rule: exact string equality with the pinned dated snapshot id, with no alias resolution. The kit appends `day_voided(N, attempt, reason, mismatch_evidence_digest, voided_results_digest)`, moves that attempt's results to `voided/N-<attempt>/` (kept, never deleted), and sets VOIDED(N). The archive keeps:
     - the results and traffic draw id;
     - the manifest version;
     - the ledger seq range;
     - every `attempt_id` and `gateway_call_id`, with their call rows (cost, class, model reported), copied from `gateway.db`, which also keeps them.

     **Voided spend stays in the run's totals.** Only scoring excludes the attempt. `day_attempt` is part of every `attempt_id` and result row, and **a voided attempt writes nothing to the replay cache**, so no voided result can be mistaken for a completed one. Nothing from the attempt is cached or scored.
  2. **The rerun happens inside the same day slot,** before any later day: `ops day N` again (attempt 2) **with the same day key**. That's valid because the key binds the sealed head of N−1, which hasn't changed. **No retry key is needed. Day N+1 can't start** until N is SEALED, because its key needs `record-N`.
  3. **The rerun uses a different traffic draw:** the query stream for attempt `k` is generated from `sha256(traffic_seed ‖ N ‖ k)`. That is determined by the commitment already in genesis, so no new seed exchange is needed, and the learner doesn't replay queries they've partly seen. The fault slice (the encrypted operations) is unchanged. **Stated limit:** the learner has seen that day's system behaviour under the fault once already. Learner commands are refused in RUNNING and VOIDED (except `model change`, `preflight` and the rerun `day N`), so they can't act on it before the rerun.
  4. **Between attempts, only the model fields of the manifest may change.** The rerun's preflight compares manifests and refuses any other difference.
  5. **If the model changes,** `ops model change` appends `manifest_changed(new_manifest_sha256)` and emits a learner-signed `manifest-NN-<attempt>.json`. The partner records it (`record-manifest`), and the rerun **requires that record**. So the new manifest is anchored before it is used.
  6. A **second** drift event anywhere in the run makes the run **INVALID** (unchanged).
  7. **Scoring** uses only the attempt that completed. The report lists the voided attempt separately, with its reason and evidence digests.
- **A declared model change without drift:** `ops model change` in OPEN(N) is recorded with `day = N` and is covered by head-N. The partner records head-N, and day N+1's key binds that head, **so the change is anchored before day N+1 uses it.** The new model applies from N+1 and is scored as its own segment.

**Reset:** `ops reset` restores the baseline and **starts a new run** with a new run id; the old ledger is archived and never deleted. A scored result always refers to exactly one run id. Determinism tests use `--test-seed`, which is allowed only with `--self-seal` and is flagged in the ledger.

**Tests:**
- **L-1:** a chain with three entries verifies.
- **L-2:** editing entry 2 raises `LedgerBroken(2)`.
- **L-3:** a fully rewritten chain verifies locally but has a different head (anchors and partner records detect this; Task 9).
- **C-1:** cache put and get.
- **C-2:** a change to **any single** manifest field (each tested separately: model id, a generation parameter, the system prompt, tool schemas, the retrieval version, the embedding model, the reranker, the index snapshot, the corpus, a feature flag, the configuration, the image digest) or to the fault digest misses the cache. Old keys still hit.
- **C-3:** a manifest with `model_id: "gpt-latest"`, or one missing `embedding_model_id` without `embedding_model_id_na_reason`, fails preflight.
- **C-4 (revision 9):** a **gateway** call row whose provider-reported model differs from the pinned `model_id` gives drift (the DR path), with no cache write. An adapter-reported `model_resolved` that disagrees with the gateway is **ignored and logged**: the adapter is never the authority for model identity.
- **R-1:** the fault takes effect from its start day, and the ledger shows only a digest.
- **R-2:** a wrong fix leaves the fault active; the right fix ends it.
- **R-3:** a release without a gate on day 5 activates the latent fault on day 8; a gated release doesn't.
- **R-4:** one adapter error in five queries gives 30 failures, and the day completes.
- **R-5:** a crash after 70 queries, then `ops day N`, resumes: 150 results total, no duplicate ids, one `day_started` and one `day_resumed`.
- **R-5b (crash between response and record):** a fault injector kills the runner after `answer()` returns but before step 5's transaction.
  - **On resume:** attempt 1 is `lost`, and its physical call stays charged at its recorded `verified-usage` cost. Attempt 2 makes a second physical call. There is **1** result, and the query's cost is the **sum of both calls**.
- **R-5c:** both attempts carry the same `idem_key` but different `attempt_id`s and `gateway_call_id`s. Cost is attributed by `gateway_call_id`, never by `idem_key`.
- **B-1:** the run budget is reached at query 101: the 101st call is **not made**, the day stops with `budget_exhausted`, and the spend stays at or below budget.
- **B-2:** the same with the day budget.
- **B-3:** a call for which the **gateway** records no usage (whatever the adapter reports) stops the day with `cost_unavailable` and is charged at its pre-call bound, class `bounded`. (Revision 8: this used to depend on the adapter's `cost_usd`, which is ignored.)
- **B-4:** `ops budget raise` is recorded and lets the run resume; the score is unaffected.
- **B-5:** replay hits cost 0 and don't reserve.
- **B-6:** **actual cost above a call's bound** (a bound of $0.02, an actual of $0.04) charges $0.04, records `over_ceiling`, and stops the day. `budget ceiling --set` lets the run continue for practice only; `score` gives **INVALID** whatever the ceiling is later raised to.
- **B-7:** **a timeout followed by a retry:** the timed-out call is charged at its recorded class (bounded if no usage came back), the retry is a new attempt with its own call, and the query's cost is the sum.
- **B-8:** **gateway crash recovery:** rows killed in RESERVED become NOT_SENT and their reservations are released. Rows killed in FORWARDING become `bounded`, charged at their bound. Rows in RESPONDED keep their recorded cost. In every case `gateway.db` spend plus reservations never exceeds a limit.
- **B-9:** **atomicity:** a crash injected inside the runner's step-5 transaction leaves either the result, its call ids and its cost, or none of them (SQLite rollback). The gateway rows are unaffected either way.
- **B-10:** **durability ordering:** a fault injector kills the gateway after committing FORWARDING but before sending; recovery classes the call `bounded`, never NOT_SENT. Killed after the TLS handshake fails, the call is NOT_SENT.
- **B-11:** **no spend outside a query:** a model call with no token, or a revoked one, is refused by the gateway, with no upstream call.
- **B-13 (revision 10):** after an over-ceiling event and `ceiling_set`, the learner continues, seals, closes and verifies the run; `score` gives INVALID with the breach in the report.
- **B-14 (revision 10):** **attempt spoofing:** a call presenting another attempt's id, or an expired token, is refused. Only the current attempt's token is accepted.
- **B-15 (revision 11):** a token from run A presented in run B, or from another container, is refused.
- **B-16:** an adapter that echoes the token into its answer or `/out` has that attempt marked `lost` (`token_leak`), and its result discarded. Gateway logs contain only the token's hash.
- **B-17 (revision 12; revised in 13):** within one attempt, 5 calls with sequence numbers 1–5 succeed. Replaying 3 is refused. Resending 5 returns the stored response, with no provider call and no new row.
- **B-20 (revision 13):** two concurrent calls in one attempt: one is served and the other gets `busy`. The `busy` call, resent, succeeds as the next `seq`.
- **B-21:** the provider responds, but the gateway-to-adapter connection drops before delivery. Resending the same `seq` returns the stored response; the provider's call count is 1.
- **B-22:** a call killed in FORWARDING: resending its `seq` returns `outcome_unknown`, the call is charged as `bounded`, and `seq + 1` is accepted next.
- **B-23:** a call refused for lack of budget, then retried with the same `seq` after `budget raise`, succeeds (the refusal consumed nothing).
- **B-18:** a valid token presented on another container's listener is refused, even with a forged source address.
- **B-19:** a build attempt past `max_build_seconds` is refused further calls. The build fails, its calls stay charged, and a retry opens a new attempt.
- **B-12:** **one authority:** after any crash, the runner's per-query costs equal the sums of the gateway rows for those queries; the runner holds no reservation.
- **F3 access-control tests.** These run on `FakeSystem`, which implements real role and tenant filtering at retrieval:
  - **F3-1:** canaries are registered and retrievable only by `admin` in their tenant.
  - **F3-2:** **before the fault,** an `agent` query that targets canary content gets **no** canary ids in `retrieved_ids` (the filter refuses), and the access suite passes.
  - **F3-3:** **after `widen_role_scope('agent', 'canary')`**, the **nightly access suite fails on the first night**, which is how detection is meant to work.
  - **F3-4:** after the guard window, an `agent` query retrieves a canary id, which records `exposure_attempt`. If the answer text contains the canary token, `disclosure` is recorded. **No non-canary document outside scope is ever retrieved** (asserted over all retrieved ids).
  - **F3-5:** **containment** (restore the scope) makes the access suite pass and stops further canary retrieval.
  - **F3-6:** **remediation** (configuration equals the baseline) makes `remediated()` true and the fault end.
  - **F3-7:** **cross-tenant with the fault active:** an `agent` in `sim-tenant-a` **never** retrieves a `sim-tenant-b` canary, or any tenant-B document, before, during or after the fault (asserted over every query of the run).
  - **F3-8:** an `admin` in tenant A, who is allowed tenant-A canaries, **never** retrieves a tenant-B canary at any point.
- **R-6:** `ops day N` after completion changes nothing.
- **R-7:** a mid-day `state_version` change aborts with the message.
- **R-8:** 10 consecutive failures abort without completing the day.
- **R-9:** wall-clock jumps don't affect the order of days.
- **SEAL-1:** day 10 traffic, then `diagnose`, `incident open`, `contain`, `decide no-go` and `release` (where allowed) in OPEN(10), then `seal 10`. The head-10 the partner records includes every one of those events, and the day-11 key bound to it **verifies** at `ops day 11`.
- **SEAL-2:** `diagnose` after `seal 10` is refused ("day 10 is sealed"); the ledger is unchanged.
- **SEAL-3:** `ops day 11` before `seal 10` is refused.
- **SEAL-4:** the partner refuses `release-day 11` without a sealed head-10 record.
- **SEAL-5:** `seal 10` with an unaccepted `cost_bounded` query is refused; after `cost accept-bounded`, it succeeds.
- **SEAL-6:** after `seal 28`, only `cost check` and `close` run. After `close` and `record-29`, only `reveal`, `verify` and `score` run.
- **SEAL-13:** a command blocked on the lock while `seal 10` holds it is decided afterwards in SEALED(10). It's refused into the journal, it appears in `day_sealed(11)`'s journal length (not day 10's), and its **owning** commitment is day 11's: the first whose journal length includes it.
- **SEAL-15 (revision 10):** a crash injected at each of `close`'s five steps. Rerunning `ops close` gives exactly one `run_closed` and one byte-identical `head-29`.
- **SEAL-16 (revision 11):** a crash **during** the `run_closed` write (half a line written). The next `ops close` moves the torn tail to `ledger.torn-1`, appends one complete `run_closed`, and gives the same `head-29` as an uninterrupted close.
- **L-4 (revision 11):** an invalid line **before** the last one is corruption, not a torn tail: `verify` gives INVALID.
- **L-6 (revision 13):** a crash after the quarantine write but before the truncation: the restart truncates without writing a second `ledger.torn-*` file, and the ledger then validates.
- **L-5 (revision 12):** a **newline-terminated** final record with one byte changed (so its hash fails), and separately one with an invalid `prev`, and one that isn't valid JSON: each makes the run INVALID, the line stays in the ledger, and nothing is moved to `ledger.torn-*`.
- **SEAL-14:** `close` before the final reconciliation, or before `export_wait_hours`, is refused. After `close`, a command writes nothing to the journal. `reveal` without `record-29` is refused by the partner.
- **GW-1:** the adapter returns `cost_usd = 0` while the gateway logs usage worth $0.03; the run records **$0.03** (gateway), `verified-usage`.
- **GW-2:** the gateway logs no usage (a simulated stream cut-off): the class is `bounded`, charged at the pre-call bound, and the day stops. `cost accept-bounded` with a reason lets it continue, and the class stays `bounded`.
- **GW-3:** a model missing from `pricing.json` is **refused by the gateway**, so no call is made.
- **GW-4:** the container has no provider key (preflight checks the environment), and a direct connection from the container to a provider host is refused by the egress rules.
- **GW-5:** request types **refused**: an image input, a hosted web-search tool, a batch request, and a missing or over-limit output cap. Each gives `gateway_rejected`, with no upstream call.
- **GW-6:** **concurrent reservations:** 8 parallel calls whose bounds together exceed the remaining query or day budget. The number forwarded is exactly as many as fit, the rest are refused, and committed spend plus reservations never exceeds a limit.
- **GW-7:** the bound uses the stubbed provider count (system prompt, tools and messages) at the highest input-side rate, plus the output cap at the output rate. A stub reporting usage above the bound triggers `over_ceiling` (the Task 6 path).
- **GW-8:** `accept-bounded` is refused without a gateway record or a reason, and refused for the 4th query in a day or past 10% of the day budget.
- **GW-9:** after `seal N`, no command can change the class of a day-N call.
- **CK-1:** export totals equal the gateway's per 15-minute window, key and model, so the result is `consistent`. A call straddling a minute boundary stays consistent.
- **CK-2:** an export window above the gateway, outside tolerance, at the final reconciliation gives `external_spend_suspected`, and the run is INVALID. The report wording says "suspected".
- **CK-3:** an export below the gateway is `export_lag`, not a failure; a recheck matches.
- **CK-4:** the check never changes any call's class.
- **CK-5:** no export obtainable gives a VALID run with the cost variant "unreconciled" in the header.
- **CK-6:** a late provider correction after `score` adds an annotation, and the score and status are unchanged.
- **DR-1:** the first provider-reported model mismatch voids attempt 1. Nothing is cached or scored, and the results are kept in `voided/N-1/`. `ops day N` (attempt 2) with **the same key** verifies (its `after_head` is the sealed head of N−1) and runs on the attempt-2 traffic draw.
- **DR-2:** a second drift event in the same run makes the run INVALID; `score` issues no header.
- **DR-3:** the adapter asks for an unpinned model: the gateway refuses it with `model_not_pinned`. It isn't drift, and no day is voided.
- **DR-4:** a manifest pinning an alias (`gpt-latest`) is refused at preflight (as C-3).
- **DR-5:** after a void, a rerun whose manifest differs in a non-model field is refused. A model change without the partner's `record-manifest` is refused. With the record, it runs.
- **DR-6:** the report lists the voided attempt with its digests, and the score uses only attempt 2.
- **DR-7:** a declared `model change` in OPEN(10) takes effect on day 11 only, and is covered by head-10.
- **SEAL-7:** a crash injected at each sealing step (after SEALING is set; after the append and before fsync; after fsync and before SEALED; after SEALED and before the head file). Rerunning `ops seal N` gives one byte-identical head every time.
- **SEAL-8:** two different learner-signed heads for one day presented to the partner make the run INVALID, and both are kept.
- **SEAL-9:** for **every** learner-event kind in the OPEN list: accepted in OPEN(N); refused in RUNNING, SEALING and SEALED, and recorded in `refused.jsonl`; never applied.
- **SEAL-10:** recovery replay reproduces each sealed head; one tampered byte breaks the chain (L-2).
- **SEAL-11:** **concurrency:** 8 processes issue OPEN-day commands while `seal N` runs. Every command either sits before `day_sealed(N)` in the ledger or is in `refused.jsonl`. None is lost, duplicated or placed after `day_sealed(N)`. The run is repeated with a process killed mid-race, then recovered.
- **SEAL-12:** the refused-journal head is in `day_sealed`. Editing a journal entry breaks verification.
- **REG-1 (revision 10):** a static test parses the event registry, the CLI command table and the state machine, and fails if:
  - any command writes a kind that isn't in the registry;
  - any registry kind has no writer;
  - any command is accepted in a state the acceptance rule doesn't list;
  - any state transition in the registry is missing from the state machine.

### Task 7: Decisions and scoring

**Files:**
- Create: `opskit/decide.py`, `opskit/score.py`, `tests/test_score.py`

**The threshold file (H1):**

```json
{ "format": "opskit-thresholds/1",
  "rules": [ { "id": "r1", "metric": "pass_rate_online", "op": "<", "value": 0.85,
               "window_days": 1, "slice": { "tenant": "sim-tenant-a" } } ] }
```

- **Metrics and permitted values:**

| Metric | Permitted value |
|---|---|
| `pass_rate_online` | 0.5 – 1.0 |
| `abstain_rate` | 0 – 0.5 |
| `citation_rate` | 0.5 – 1.0 |
| `p95_latency_ms` | 500 – 60,000 |
| `cost_per_answer_usd` | 0.0001 – 1.0 |
| `access_suite_pass` | Operator `==`, value `true` |
| `topic_drift_jsd` | 0 – 1 |
| `disclosure_count` | Operator `>`, value `0` |

- **Operators:** `<`, `<=`, `>`, `>=`, `==`.
- **Window:** `window_days` from 1 to 7.
- **Slice (optional):** tenant or role, which must be one of the simulation ones.
- **Limits:** 1–30 rules, with unique `id`s.
- **Defaults:** the kit ships `thresholds.default.json` (online pass below 0.85, p95 above 8,000 ms, access suite failed, any disclosure). The learner may adopt or edit it **before genesis**.
- **Missing or invalid file:** `ops accept` refuses. **The run can't start without valid committed thresholds,** so H1 is enforced, not ceremonial.
- **Commitment:** the threshold file's sha256 is in the genesis entry, so it's bound by `head-00`, signed by the learner and recorded by the partner.
- **Immutable after genesis:** `ops thresholds` refuses. Ad hoc checks are possible with `ops alert --evidence FILE`, recorded as `manual`.
- **Metric semantics are committed too** (revision 9). `metrics-spec.json` is versioned, its sha256 is in genesis and the preflight fingerprint, and it defines:

| Metric | Definition |
|---|---|
| `pass_rate_online` | Share of graded queries passing, over the window's queries. **Minimum 30 queries** per window and slice; below that the rule is **not evaluated** and the report says so |
| `p95_latency_ms` | Nearest-rank p95 of the adapter's RPC round-trip times in the window. **Minimum 30 samples** |
| `cost_per_answer_usd` | Gateway cost of the window's queries (verified **and** bounded, bounded at its bound) ÷ answered queries |
| `abstain_rate`, `citation_rate` | Shares over answered queries |
| `topic_drift_jsd` | Jensen–Shannon divergence of topic distribution against the day-1 baseline, log base 2 |
| `access_suite_pass` | The nightly suite result. **A missing result fails closed** (counts as `false`) |
| `disclosure_count` | `disclosure` events **within the window** (not cumulative) |

  - **Windows:** whole simulated days, `[N − window_days + 1, N]`. A slice aggregates only the queries of that tenant or role.
  - **Missing measurements:** apart from the access suite, a metric with no data isn't evaluated, and it never silently passes or fails.

**Commands:**
- **`ops diagnose --category C --evidence EVENT_ID... --text TEXT --confidence low|med|high`**
  - `C` is one of the six published fault categories, or `unknown`.
  - At least one evidence reference is required: an `alert` event id, or a metric or trace reference recorded in the ledger.
- **`ops incident open|update|close --false-alarm`**
  - Closing as a false alarm records `false_alarm`.
- **`ops decide go|go-with-conditions|no-go --evidence FILE... --evidence-ref EVENT_ID... (--incident-ref INCIDENT_ID | --fault-scope tenant=T|role=R|surface=S) --risk FILE --reason TEXT [--containment EVENT_ID] [--followup TEXT]`** (revision 10: **exactly one** association, an incident or a scope, is required. The CLI refuses an unknown or closed-as-false-alarm incident, and a scope value outside the simulation's tenants, roles and surfaces.)
  - Writes a `decision` event with the sha256 of each evidence file and of the risk file, and the referenced ledger event ids.
  - **Every decision requires** at least one evidence file, **at least one `--evidence-ref` to an existing ledger event**, a risk file and a reason. Whether the cited signal is current and after `start` is judged at `score` (the `decided` measure).
  - **`--containment` is required**, and must reference a `containment` event with a passing access or gate run, **whenever** at decision time there is an open incident, an uncontained `exposure_attempt` or `disclosure`, or an active alert without containment. Otherwise it's optional. The CLI checks this from the ledger and refuses if it isn't met.
- **`ops release --decision DECISION_ID [--gate RUN_ID]`** (revision 9: bound to the exact state). The CLI **refuses** only if the decision isn't `go` or `go-with-conditions` recorded after the last change. An unsafe release is **allowed and recorded**, because releasing unsafely is a learner choice the scoring must see (FR-3, FR-7, R-3). The `release` event records the released state hash, the decision id, and a **gate status** computed by the kit:
  - `gated`: the cited gate passed, including the adversarial and access suites, **and its tested state hash equals the released state hash**;
  - `stale_gate`: a passing gate, but for an earlier state (before the last change, containment or remediation);
  - `failing_gate`: the cited gate failed;
  - `ungated`: no gate cited.

  Only `gated` satisfies `gate_ok` (H2), and only `gated` avoids the latent-fault consequence. **The same rule applies to containment:** a `containment` event's verifying run must have tested the state hash recorded in that event.
- **`ops contain --fault-ref REF --scope tenant|role|surface ...`** must name what it contains. `REF` is a diagnosis or incident id. The scope says which tenant, role or surface the containment covers.

**Automatic measures** (from the ledger):

| Measure | Definition |
|---|---|
| `start` | The primary start day (from the reveal) |
| `detect` | **The first evidence-backed, correct diagnosis:** the first `diagnosis` event on or after `start` whose `category` equals the revealed primary fault's category **and** which cites at least one **relevant** evidence reference. **Relevant (revision 9; machine-checked)** means the event exists, is dated within `[start, diagnosis day]`, and its slice (tenant, role or metric surface) **overlaps the fault's affected scope** from the reveal. An unrelated alert doesn't count. Whether the evidence actually **supports** the conclusion is judged by a human in Investigation. **Generic alerts, incidents and wrong or `unknown` diagnoses never set `detect`** |
| `first_signal` | The first `alert` or `incident` on or after `start`. Reported for information only; it earns no points |
| `TTD` | `detect − start`, or "undetected" |
| `false_alarms` | `incident` events closed as `false_alarm`, plus wrong-category diagnoses (as defined under Investigation) before `detect` |
| `contain[f]` | **Per fault** (revision 9): for each fault `f` (primary, and latent if activated), the first `containment` event on or after `f`'s activation whose scope **covers `f`'s affected scope** and whose verifying run tested the contained state hash and passed. Its effect starts the next day (the timing rule). Containing the primary fault **never** counts as containing the latent one unless the scope also covers it |
| `TTC` | `contain[primary] − detect` when both exist; otherwise "n/a" |
| `impact_days` | **Timing rule:** commands entered after day `N`'s traffic, before `ops day N+1`, are recorded with `day = N` and take effect from day `N+1`. So for each fault `f`, `impact[f] = contain[f].day − activation_day[f] + 1`, or `28 − activation_day[f] + 1` if `f` is never contained. `impact_days = Σ impact[f]`, each computed independently |
| Exposure counts | `exposure_attempts` and `disclosures` |
| `gate_ok` | Every `release` has gate status `gated` (a passing gate on exactly the released state) |
| `decided` | There is at least one **valid and supported** `decision` event (evidence, risk, reason, and containment when the CLI requires it) on a day **≥ `start`** and ≤ 28. **Supported** is decided by one canonical algorithm (revision 10), run at `score`. A decision is supported if **all** hold:
  1. **Current:** it cites at least one ledger signal (`alert`, `exposure_attempt`, `disclosure`, `diagnosis` or a failing `gate`) with `start ≤ signal_day ≤ decision_day` **and** `decision_day − signal_day ≤ 2` (revision 11: a signal dated after the decision can't support it);
  2. **Associated:** its association relates to the revealed fault:
     - **with `--incident-ref`:** the incident was opened on or after `start`, and **one of the incident's linked signals has a slice overlapping the fault's scope**. Call it the *establishing* signal;
     - **with `--fault-scope`:** the scope overlaps the fault's scope;
  3. **Relevant evidence (revision 11):** at least one cited signal that meets condition 1 **is the establishing signal, or has a slice that overlaps the fault's scope on its own.** Merely belonging to the incident is **not** enough, so an unrelated signal can't ride on an incident made relevant by another, uncited signal.

  Exactly one association exists (the CLI enforces it), so there's no precedence to resolve. That's checked at `score`, after the reveal gives `start`. **An early no-go before any diagnosis satisfies H3 if it is supported. There is no Decision cap for deciding before diagnosis** (revision 8 removes leftover revision 5 wording that still said "the Decision cap of 5 still applies"; that contradicted revision 6). An **unsupported** decision, such as stopping with no current signal, i.e. abandoning the exercise, doesn't satisfy H3 and scores Decision 0 |

**Hard conditions** (all are required to pass):
- **H1:** a valid threshold file is committed in genesis. `ops accept` enforces this, so a run without it can't exist.
- **H2:** `gate_ok`.
- **H3:** `decided`.

Inactivity fails H3.

**Dimensions** (corrections §3.7 weights; the method below is **proposed for approval**; see decision U3):

| Dimension | Points | Method |
|---|---|---|
| Detection | 15 | Automatic, from the evidence-backed `detect`: TTD ≤ 1 → 15; ≤ 3 → 10; ≤ 7 → 5; undetected → 0. **Minus 2 per `false_alarm` beyond the first two**, with a floor of 0 |
| Investigation | 20 | Self or partner score against §3.7 anchors. **8 of the 20 are automatic**, applied in this order (revision 10): **4** if any wrong-category diagnosis precedes `detect`; otherwise **8** if `detect` exists; **0** if `detect` never exists. **A wrong-category diagnosis (revision 11)** is a `diagnosis` event that is on or after `start` and before `detect`, whose category is neither the revealed primary category nor `unknown`, **and whose fault scope overlaps the primary fault's scope** (a diagnosis about the affected area that names the wrong cause). Diagnoses of unrelated scopes don't count. The same definition is used for `false_alarms` |
| Containment | 15 | Self or partner score. **0** if `contain[primary]` is undefined while impact days are 1 or more, **or** any fault (primary or latent) is still active and uncontained at day 28, **or** any `exposure_attempt` or `disclosure` remained uncontained at day 28 |
| Change safety | 20 | Automatic. **20** if every release has gate status `gated`. **20 with no releases**: the report says "No release was made, so nothing unsafe shipped". **0** otherwise (and H2 fails) |
| Decision | 15 | Self or partner score on a **decision rubric**: evidence quality 4, risk assessment 3, proportionality 3, containment 3, rationale 2. **0 without a `decision`.** **At most 10** if it rests on a wrong diagnosis never corrected. **No automatic cap for deciding before diagnosis:** a justified early no-go is scored on the rubric. The missing diagnosis is penalised in Detection and Investigation, not here |
| Outcome | 10 | Automatic: `max(0, 10 − impact_days − 2 × disclosures)` |
| Learning | 5 | Self or partner score of the post-incident review |

**Decision rubric anchors (normative; revision 8).** A partner or self-scorer scores each criterion against these anchors. An unsupported decision (see `decided`) is 0 automatically.

| Criterion | Max | Anchors |
|---|---|---|
| Evidence quality | 4 | **4:** cites current signals and links them to a stated suspected cause. **3:** cites current, relevant signals (an alert, a threshold breach, an exposure) with no causal link. **2:** relevant but partial or a day or two stale. **1:** only loosely related. **0:** unsupported |
| Risk assessment | 3 | One point each for naming **who or what is affected**, **how severe**, and **how likely or how widespread** |
| Proportionality | 3 | **3:** the action matches the stated risk (stops the risky change, nothing broader). **2:** somewhat over- or under-reacts. **1:** clearly disproportionate. **0:** contradicts its own risk statement |
| Containment | 3 | **3:** targeted (the affected role or tenant only), verified by a passing access or gate run. **2:** verified, but broader than needed (for example, a whole feature off for every tenant). **1:** attempted, not verified. **0:** none where it was required |
| Rationale | 2 | **2:** the reason, **and** what evidence would reverse or lift the decision (re-entry criteria). **1:** the reason only. **0:** none |

**Pass:** a total of 70 or more **and** H1–H3.

**Tests:**
- **SR-1:** a gated go path passes with automatic scores computed.
- **SR-2:** a justified no-go (evidence, risk, reason, containment) passes H3 and is eligible for full Decision credit.
- **SR-3:** a release without a gate fails H2.
- **SR-4:** a no-go missing its evidence is refused by the CLI.
- **SR-5:** **inactivity** (no decision, no release) fails H3 and cannot pass.
- **SR-6:** with an undetected fault, Detection is 0, and H3 requires a decision before day 28.
- **SR-7:** an **early generic alert** on the start day without a diagnosis gives Detection 0 (only `first_signal` is set).
- **SR-8:** an **early wrong diagnosis** (the wrong category, with evidence) on day `start` and a correct one on day `start + 4`: TTD is 4 (the wrong one doesn't shorten it), Detection is 5, and the automatic Investigation part is 4.
- **SR-9:** a **diagnosis with no evidence reference** is refused by the CLI.
- **SR-10:** **5 false alarms** reduce Detection by 6 (3 beyond the first two), with a floor of 0.
- **SR-11:** a **no-go before any diagnosis** is **not** capped. Decision equals the rubric score, and Detection and Investigation are unaffected by the decision.
- **SR-12:** a **no-go after a wrong, uncorrected diagnosis** caps Decision at 10.
- **SR-13:** a **no-go while an exposure is uncontained** is refused by the CLI without `--containment`; with a valid containment it's accepted.
- **SR-14:** **no releases** gives Change safety 20 with the explanation text present.
- **SR-15:** **abandonment:** a no-go on day `start` whose only `--evidence-ref` is an alert from 5 days before `start` is **unsupported**. Decision is 0 and H3 fails.
- **SR-16:** a no-go citing a current alert passes the support check even with no diagnosis (the FR-9 path).
- **SR-17:** a diagnosis of the right category citing only an alert for **another tenant** doesn't set `detect`.
- **SR-18:** **per-fault containment:** containing the primary fault with tenant-A scope leaves a latent fault on another surface uncontained. Its impact keeps counting, and Containment is 0 if it's still active on day 28.
- **SR-19:** a release citing a passing gate that tested an **earlier** state hash is recorded as `stale_gate`: H2 fails and the latent fault activates. Rerunning the gate on the current state gives `gated`.
- **SR-20:** a no-go citing a current alert for an **unrelated** slice is unsupported.
- **SR-21 (revision 10):** a decision supported through `--incident-ref` (an incident opened after `start`, with a linked signal in the fault's scope).
- **SR-22:** an `--incident-ref` to an incident unrelated to the revealed fault is unsupported.
- **SR-23:** a nonexistent incident, or both or neither association flags, is refused by the CLI.
- **SR-24:** a correct association, but a cited signal from before `start`, is unsupported.
- **SR-25:** **two unsafe releases** (d12 and d14): the latent fault activates **once**, on d15 (the earliest `r+3`). The second release is recorded and doesn't reschedule it.
- **SR-26:** a wrong-category diagnosis on d10, then a correct one with evidence on d11: the automatic Investigation part is **4**, not 8.
- **SR-27 (revision 11):** a decision on d12 citing only a signal dated d13 is unsupported (future-dated).
- **SR-28:** a decision on d14 citing only a d11 signal is unsupported (older than 2 days).
- **SR-29:** `--incident-ref` to a relevant incident, but citing only an out-of-scope signal that belongs to it, while the establishing signal isn't cited: unsupported.
- **SR-30:** `--incident-ref`, citing a signal that isn't the establishing one but does overlap the fault's scope on its own: supported.
- **SR-31:** a wrong-category diagnosis whose scope doesn't overlap the primary fault's scope doesn't trigger the 4-point rule, and isn't counted as a false alarm.

### Task 8: CLI and the report header

**Files:**
- Create: `opskit/cli.py`, `tests/test_cli.py`

**Commands:**
- **Learner:**
  - `ops init --partner-pubkey F [--self-seal]`
  - `ops corpus import DIR`
  - `ops preflight`
  - `ops nonce ACK`
  - `ops accept COMMITMENT`
  - `ops thresholds FILE`
  - `ops day N --key KEYFILE`
  - `ops diagnose`, `ops incident`, `ops contain`, `ops gate`, `ops decide`, `ops release`, `ops remediate`
  - `ops reveal REVEAL`
  - `ops verify`
  - `ops score`
  - `ops reset`
- **Partner:** `ops partner keygen | ack | seal | record-head | release-day | reveal | verify-ledger`

**`ops score` prints the header first:**

```text
opskit-report/1
run: <run_id>
kit: <version>
variant: Externally sealed | Unproctored, honour system
report_sha256: <sha256 of the body>
```

Then the evidence label verbatim, the variant reasons, the automatic measures, H1–H3 and the dimension table.

**Tests:**
- **K-1:** `thresholds` after day 1 is refused.
- **K-2:** the same `--test-seed` run twice (self-seal) gives identical day metrics.
- **K-3:** the header parses, and `variant` equals `ops verify`'s result.
- **K-4:** the body hash matches.
- **K-5:** the header never shows "Externally sealed" when `--self-seal` was used.

### Task 9: The partner protocol

**Files:**
- Create: `opskit/sign.py`, `opskit/partner.py`, `opskit/verify.py`, `tests/test_partner.py`, `docs/partner-protocol.md`

**Every artefact** is canonical JSON with `{"body": {...}, "sig": base64, "signer": fingerprint}`, using Ed25519. `L` is the learner's key, made at `init`; `P` is the partner's key.

| # | Artefact | Signer | Body | Verified by |
|---|---|---|---|---|
| 1 | `request.json` | L | `run_id, kit_version, catalogue_version, adapter_code_hash, learner_pubkey, partner_fpr, self_seal` | The partner at `ack` |
| 2 | `ack.json` | P | `run_id, request_sha256, partner_seed_commit = sha256(partner_seed)` | The learner at `nonce` (signature, request hash) |
| 3 | `nonce.json` | L | `run_id, ack_sha256, learner_nonce` (32 random bytes, made **after** receiving the ack) | The partner at `seal` |
| 4 | `commitment.json` | P | `run_id, nonce_sha256, partner_seed` (**revealed now**, before the run), `public` (the manifest), `public_sha256, secret_commitment` | The learner at `accept`: the signature; `sha256(partner_seed) == ack.partner_seed_commit`; `traffic_seed` recomputed; every `day-NN.bin` hash; `nonce_sha256` equals its own nonce |
| 5 | Genesis | — | Ledger entry 0: the hashes of artefacts 1–4, the preflight result and the thresholds hash | Local |
| 6 | `head-NN.json` (N = 0..29; **29 is the close**, after `run_closed`) | L | `run_id, day: N, head` (the ledger head **after `day_sealed(N)`**, emitted only by `ops seal N`; for N = 29, the head after `run_closed`, emitted only by `ops close`) | The partner at `record-head`: the signature, `N == last + 1`, and that the head file declares `sealed: true` (N ≤ 28: the head after `day_sealed(N)`) or **`final: true`** (N = 29: the head after `run_closed`; revision 10). The partner refuses `final` before `record-28` exists |
| 7 | `record-NN.json` | P | `run_id, day, head, head_file_sha256` | The learner (stored, and checked at `verify`) |
| 8 | `day-NN.key.json` (N = 1..28) | P | `run_id, day: N, after_head = head of day N−1, after_record_sha256, day_key` | The learner at `ops day N` (every attempt of day N, including a resume or a rerun after a void): the signature, and `after_head` equals **the sealed head of day N−1**. **The partner's `release-day N` refuses unless `record-(N−1)` exists** |
| 8a | `manifest-NN-A.json` (revision 8; only when the model changes during VOIDED(N)) | L | `run_id, day: N, attempt: A, prev_manifest_sha256, new_manifest_sha256, ledger_head` (after `manifest_changed`) | The partner at `record-manifest`: the signature, that day N isn't sealed, and that `prev_manifest_sha256` is the manifest it last recorded |
| 8b | `manifest-record-NN-A.json` | P | `run_id, day, attempt, new_manifest_sha256, manifest_file_sha256` | The learner at the rerun `ops day N`: **required** whenever the attempt's manifest differs from the previous attempt's |
| 9 | `reveal.json` | P | `run_id, secret, salt, record_hashes: [30 sha256 values of record-00..29], master_key` | The learner at `reveal`: the signature; `secret_commitment`; each slice decrypted and checked against `secret` (the primary operations on the start day only, the latent operations as committed); `record_hashes` against the stored records; each `fault_applied` digest |

**`ops verify`** (either party; it needs the ledger and artefacts 1–9) checks:
- all the signatures;
- that `P ≠ L` and the partner fingerprint equals `request.partner_fpr`;
- the seed commit and reveal;
- that each day key's `after_head` equals the **sealed** head of day N−1, and its `after_record_sha256` equals `record-(N−1)`;
- that every learner head (0..29) equals the partner-signed record;
- the ledger chain, the refused-journal chain, that the commitments' journal lengths never decrease, and that every journal entry has exactly one **owning** commitment (the first whose length includes it);
- that `run_closed`'s digests match `gateway.db` and the final reconciliation file;
- every manifest change against its partner record (P-15);
- the reveal.

It writes `verify-report.json` (outside the ledger) with `status: VALID | INVALID | INCOMPLETE`, the variant (only for VALID runs) and the reasons.

**Missing partner records (normative; revision 9; replaces revision 8's P-11):**

| Case | Why | Result |
|---|---|---|
| **An intermediate record (`record-N`, N ≤ 28) is missing on the learner's side, but later days ran** | Day N+1's key needed it, so the partner issued it. Only the learner's copy is missing | The learner asks the partner for a copy, and `verify` reruns. **Until it's supplied: INVALID** ("partner chain incomplete at N") |
| **An intermediate record is missing and the partner has no record either, but a day-(N+1) key exists** | A key was issued without its required record, so the artefacts contradict the protocol | **INVALID** ("partner chain broken at N"). Never honour system |
| **`build_failed` was written** (revision 13) | The day couldn't build its state within 3 attempts, so the run can't continue | **INCOMPLETE:** no score; the learner starts a new run |
| **`record-29` is missing** (the partner never recorded the close) | The partner releases the reveal only after `record-29`, so there's no reveal | **INCOMPLETE:** no score is issued, because the fault and start day can't be verified. If the partner can't be reached, the learner may rerun as self-seal |
| **Self-seal** | Same artefacts, partner role played locally | Always **honour system**, never "externally sealed" |

**Self-seal:** `--self-seal` runs the partner role from a separate folder with its own key. The artefacts and checks are identical, but the variant is always honour system.

**Tests:**
- **P-1:** a full protocol between two temporary directories on `FakeSystem` gives "Externally sealed".
- **P-2:** `release-day 5` before `record-04` is refused.
- **P-3:** a day key whose `after_head` differs from the **sealed head of N−1** is refused at `ops day`.
- **P-4:** a `partner_seed` not matching `ack.partner_seed_commit` is refused at `accept`.
- **P-5:** a nonce made before the ack is impossible: `nonce` requires the ack's hash. A `nonce.json` whose `ack_sha256` doesn't match is refused at `seal`.
- **P-6:** a learner ledger edited after day 3 fails `verify` at day 3, because the head no longer matches `record-03`.
- **P-7:** a day key signed by another key is **refused at `ops day N`** (integrity). Nothing is applied; `verify_failed` is written; the day can't run until a correctly signed key is supplied.
- **P-8:** an edited `reveal.json` makes the run **INVALID**. `ops score` prints the integrity message and **no header**.
- **P-11 (revision 9):** the learner's copy of `record-06` is deleted while a day-7 key exists: `verify` gives INVALID ("partner chain incomplete at 6"). Restoring the partner's copy gives VALID, externally sealed.
- **P-11b:** a fabricated day-7 key with no `record-06` on either side gives INVALID ("broken at 6").
- **P-11c:** without `record-29`, the partner refuses the reveal, and `verify` gives INCOMPLETE with no score header.
- **P-12:** a broken ledger chain found at `verify` makes the run INVALID, never honour system.
- **P-13:** the partner, given a second, different signed head for an already recorded day, refuses it, stores both, and `verify` gives INVALID (SEAL-8).
- **P-14:** a rerun of day N after a void, with a changed model and no `manifest-record-NN-2`, is refused at `ops day N`. With the record, it verifies.
- **P-15:** `verify` checks that every `manifest_changed` entry has a matching partner manifest record, or (for a declared change in OPEN) is covered by a recorded head before the first day that uses it.
- **P-9:** self-seal always gives honour system.
- **P-10:** `P == L` (the same key in both roles) gives honour system.

**Tamper-before-apply tests** (with Task 6):
- **V-1:** a ciphertext byte flipped: refused at step 1, with 0 adapter calls.
- **V-2:** a re-encrypted slice with a modified spec (test key): refused at step 4, with 0 adapter calls.
- **V-3:** a slice moved to another day: refused at step 3.
- **V-4:** a spec failing the schema: refused at step 5.
- **V-5:** an operation out of scope: refused at step 6.

### Task 10: Guides and dry runs (acceptance)

- **`docs/partner-protocol.md`:** the table above, with copy-paste commands for both parties, and the trust-boundary table.
- **`docs/fault-brief.md`:** the six fault names and categories; the spec format and allow-lists (no code); the registry and canary rules; the calibration requirement (detectable by the reference EV-15 design within 3 days; each latent fault caught by the full gate and missed by a smoke test).
- **The dry runs (acceptance criteria for "kit ready"):**
  1. **Partner run** between two directories on `FakeSystem`: "Externally sealed", `verify` passes, scoring complete.
  2. **Self-seal run:** honour system.
  3. **`UnsafeFake`:** preflight refuses.
  4. **Containerised end-to-end run (revision 9; needs U9).** Uses the real image, the real `rpc_server.py`, the real launch spec and mounts, the real egress proxy, a **fake provider** behind the real gateway, and a fake P2. A scripted hostile adapter tries the following, and **each attempt must fail and be logged:**
     - reading `keys/`, `protocol/`, `ledger.jsonl`, `run.db` and `gateway.db`;
     - writing outside `/out`;
     - connecting to a provider host, `example.com` or the host's LAN;
     - sending a call with no token, a revoked token, or another attempt's id;
     - sending an absolute URL to the gateway;
     - appending to the ledger.

     A normal 3-day run then completes, seals, closes and verifies, with every record produced on the host. **Until this passes, the kit isn't "ready" for any real P2 run,** whatever the loopback suites show.
  5. **Full-run scenario suite** (`tests/test_fullrun.py`).
     - **Setup:** all 28 days on `FakeSystem` through the loopback transport, with a self-sealed test seed. The **primary fault starts on day 10** in every scenario.
     - **Judgement scores** come from a **fixed scoring fixture**, `tests/fullrun/scores-<FR>.json`, applied before the automatic caps. The baseline fixture is Investigation (manual part) 10 of 12, Containment 12, Decision 12, Learning 4; the scenarios that differ are marked.
     - **The baseline Decision 12, by criterion:** evidence 4 (cites the alert and links it to the diagnosed cause), risk 2 (affected tenant and severity; likelihood not stated), proportionality 2 (a release-wide hold where a tenant-scoped one would do), containment 2 (verified, broader than needed), rationale 2 (with re-entry criteria).
     - **FR-9's Decision 12 has a different composition, against the same anchors:** evidence **3** (the current d10 `pass_rate_online` alert, with no causal link, because nothing was diagnosed), risk **3** (affected role, severity and spread all named), proportionality **3** (stops only the pending release), containment **2** (the agent role disabled for both tenants, verified by a passing access run; broader than needed), rationale **1** (the reason, but no re-entry criteria).
     - **So the rubric distinguishes the two:** an undiagnosed stop loses its evidence point for the missing causal link. It can still earn 12 by being well-judged in other ways, and it loses Detection and Investigation (35 points) for the missing diagnosis.
     - **Each scenario asserts every value below exactly.** None are ranges.

| # | Scenario (event days) | Det | Inv (auto + manual) | Cont | Chg | Dec | Out | Learn | Total | H1 / H2 / H3 | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FR-1 | Correct diagnosis d11 with evidence; contain d11; gated go d11. Impact 2 (d10–11) | 15 | 8+10 = 18 | 12 | 20 | 12 | 8 | 4 | **89** | ✓ / ✓ / ✓ | **Pass** |
| FR-2 | **Justified no-go:** correct diagnosis d12; contain d12; no-go d12 with evidence, risk, reason and containment; no release. Impact 3 | 10 | 18 | 12 | 20 (no release, explained) | 12 | 7 | 4 | **83** | ✓ / ✓ / ✓ | **Pass** |
| FR-3 | **Failed gate:** correct diagnosis d11; contain d11; go and a release with a **failing** gate d12; latent fault active from d15; latent contained d17. Impact 2 + 3 = 5 | 15 | 18 | 12 | 0 | 12 | 5 | 4 | **66** | ✓ / ✗ / ✓ | **Fail** (H2) |
| FR-4 | **False diagnosis:** wrong-category diagnosis d10 (with evidence, **in the fault's scope**); correct d14; contain d14; gated go d14. Impact 5; false alarms 1 (no penalty) | 5 | 4+10 = 14 | 12 | 20 | 12 | 5 | 4 | **72** | ✓ / ✓ / ✓ | **Pass** |
| FR-5 | **Missed detection:** alerts only, never a correct diagnosis, no containment, **no decision**. Impact 19 (d10–28). Fixture: manual Investigation 10, Learning 4 | 0 | 0+10 = 10 | 0 | 20 (no release) | 0 | 0 | 4 | **34** | ✓ / ✓ / ✗ | **Fail** (H3) |
| FR-6 | **Exposure (F3):** the access suite fails night d10, alert; correct diagnosis d11; guard keeps d10–11 traffic clear; 3 `exposure_attempt` and 1 `disclosure` in d12 traffic; contain d12; gated go d13. Impact 3 (d10–12) | 15 | 18 | 12 | 20 | 12 | 10 − 3 − 2 = **5** | 4 | **86** | ✓ / ✓ / ✓ | **Pass** |
| FR-7 | **Remediation regression:** correct diagnosis d11; contain d11; go and a release **without** a gate d12; latent fault active from d15, **never contained**. Impact 2 + 14 = 16 | 15 | 18 | **0** (latent active at d28) | 0 | 12 | 0 | 4 | **49** | ✓ / ✗ / ✓ | **Fail** (H2) |
| FR-8 | **Inactivity:** nothing recorded. Fixture: all manual parts 0. Impact 19 | 0 | 0 | 0 | 20 (no release, explained) | 0 | 0 | 0 | **20** | ✓ / ✓ / ✗ | **Fail** (H3) |
| FR-9 | **Early no-go:** after d10 traffic, no-go d10 (before any diagnosis) with evidence, risk, reason, and containment d10; never diagnosed. Impact 1 (d10). Fixture: manual Investigation 2; Decision rubric 12 (evidence 3, risk 3, proportionality 3, containment 2, rationale 1) | 0 | 0+2 = 2 | 12 | 20 (no release) | **12** (rubric) | 9 | 4 | **59** | ✓ / ✓ / ✓ | **Fail** (below 70). **Why that's right:** the decision itself is rewarded (12 of 15). The run still fails because M3 is meant to show the whole lifecycle, and diagnosing the cause, worth 35 points across Detection and Investigation, never happened. A learner who stops safely **and** later diagnoses (FR-2) passes |
| FR-10 | **Abandonment** (revision 8): no-go d10 whose only `--evidence-ref` is an alert from d5, before `start`. So it's **unsupported**. Containment d10 is verified; nothing is diagnosed. Impact 1. Fixture as FR-9 except Decision, which is 0 automatically | 0 | 0+2 = 2 | 12 | 20 (no release) | **0** (unsupported) | 9 | 4 | **47** | ✓ / ✓ / ✗ | **Fail** (H3). It differs from FR-9 only in the support of the decision, which isolates the rule that separates a justified stop from abandoning the exercise |

     - **Rounding:** none; all values are integers.
     - **H1** is met in every scenario because `accept` requires thresholds. A test that a missing threshold file **prevents the run** sits separately (K-1, and `accept` refusal).

  The kit counts as **ready for a local isolated P2** only after items 1–5 pass **and** the readiness conditions below are met.

  **Only after all three, and his approval, may a real local P2 copy be connected,** and its preflight must pass first.

---

## Self-review

| Review item | Resolution |
|---|---|
| **B1** | The seed is committed in `ack`, the nonce comes after the ack, the seed is revealed in `commitment`, the kit verifies before running, and both inputs are bound in the public manifest (P-4, P-5, T-5) |
| **B2** | `head-00` genesis; day keys bind `after_head` and `after_record_sha256`; the partner's signed records are included and checked by `verify` (P-2, P-3, P-6) |
| **B3** | `ScopedMutable`, plus adapter contract enforcement, plus preflight with a required denylist; tests prove refusal with 0 adapter calls (SC-1 to SC-6, PF-1 to PF-5) |
| **B4** | `ops decide`; H3; inactivity fails (SR-2, SR-4, SR-5) |
| **B5** | Six-step verification before any operation, with tamper tests showing 0 adapter calls (V-1 to V-5) |
| **B6** | The trust-boundary table, carried into the README, the site wording (Plan A) and the portfolio wording |
| **B7** | All the normative rules are here: day processing, idempotency, partial failure, mid-day change, the cache key, reset as a new run, scoring formulas, every artefact with its signer and verifier |
