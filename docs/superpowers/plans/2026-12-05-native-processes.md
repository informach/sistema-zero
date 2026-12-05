# First-check browser isolation implementation plan

> Execute inline using the existing performance investigation. No delegated agents.

**Goal:** reduce first native verification latency while preserving every observation and verdict.
**Architecture:** compare the published sequential Chromium with three shared contexts and with
three/five independent Chromium processes. Each objective retains a fresh browser context,
identical document, clocks, input, viewport, density, observation codec and ordering of results.
**Tech stack:** Node/Playwright inside the exact qualified Linux image, GitHub Actions, Docker.
**Spec:** this document extends `2026-12-05-aulas-desempenho.md`; saving remains deferred.

## Context and design

The published iteration fixed repeated checks (Gamerzinho 50,242→185 ms; Jeffrey 328 ms),
but first checks still cost 50,705 ms (3D) and 29,214 ms (2D). Existing profiling found roughly
3.3 seconds to prepare each world plus input/navigation time. The current 3D path uses one
Chromium and one context at a time. Prior concurrent contexts changed verdicts and were rejected.

Hypothesis, not established cause: sharing the browser/GPU process contributes to contention
or input/frame scheduling across simultaneous worlds. Separate processes preserve context
isolation while potentially using the available four cores. A second possible approach is to
reduce preparation cost while keeping sequential execution; that has lower peak memory but a
smaller theoretical gain. First test process isolation; do not alter waits or judge predicates.
Opportunity score: impact 5 × confidence 3 / effort 3 = 5.0. Reject if golden outputs differ.

## Global constraints

- Heavy operations only on GitHub or remote services. Local work is editing, Git and syntax/lint.
- Synthetic official projects only on GitHub; no child data or provider credentials.
- Exact baseline: image qualified by run 47565222167, source a7c1e20a4049f88c7b7f0e81f9d181afb0dca104.
- Four CPUs, 3 GiB memory. Record cgroup memory.peak, native exit, raw observations and timings.
- This diagnostic mounts an alternate script into that image; it is NOT a qualified release image.
- No clock/input/geometry/density changes; independent fresh contexts and original observation order.
- Keep production on c2daf84abfe12b1d2a76958e01c0cf344b55c596 during experiments.

## Task 1: controlled diagnostic

Files: `tests/native-processes-performance.mjs` and
`.github/workflows/native-processes-performance.yml`.

- [ ] Verify the baseline source SHA256 against the script embedded in the qualified image.
- [ ] Prepare `jardim-browser.ts 3d <scenario> --prepare-only` in the GitHub workspace.
- [ ] Compare `baseline`, `shared3`, `isolated3`, `isolated5`, rotating order across two samples.
- [ ] Exercise `correto`, `renomeada`, `sem-memoria`, `sem-decisao`, `sem-movimento`.
- [ ] Require baseline verdicts to match the existing golden table. Record candidate mismatches;
  diagnostic success never means release eligibility. Generic errors must not masquerade as negatives.
- [ ] Save all raw observations and memory/timings, including failing variants. No local execution.

Run: `gh workflow run native-processes-performance.yml --ref perf/native-processes-20261205`.
Accept exploration only when baseline matches and each eligible candidate has no generic errors,
all expected verdicts, repeated speed improvement and memory below the bound across all scenarios.

## Task 2: decide from evidence

- [ ] Inspect raw outcomes, memory and paired duration; compare shared versus isolated to separate
  the effects of concurrency and browser process isolation. No performance claim before measurement.
- [ ] If isolation is worse or unstable, record the rejection and continue profiling preparation.
- [ ] If viable, choose the smallest useful process count and document the lifecycle proof:
  browser launch failure closes owned browsers, each context closes, results retain original indices,
  observers keep their private scope, errors remain unavailable rather than false approval.

## Task 3: qualify and publish only if viable

- [ ] Make one production lever commit; refresh the validation fingerprint without local builds.
- [ ] Build a fresh exact image on GitHub and run 20 correct cases plus renamed/negative controls.
  Interleave paired baselines in both orders; include resource stress before choosing a larger pool.
- [ ] Pass full CI/plan/review, integrate both stagings preserving other fronts, then merge main.
- [ ] Publish the exact image staging→production with binding/catalog/rollout checks and real
  privileged nonpersistent checks. Remove the ephemeral credential after the operation.
- [ ] Update the main performance plan with actual first/repeated latency and remaining limits.

## Diagnostic round 1 — rejected

Run 47574841407: published baseline matched in the completed correct, renamed and no-memory
scenarios. Three isolated processes were fast on the first program (24–25 s, ~710 MB), but failed
navigation on valid renamed programs and on the no-memory control. Five processes also failed.
Shared contexts changed the movement verdict. No three/five-process candidate is eligible. All five diagnostic jobs ultimately completed;
the extra negatives do not rescue the failed valid renamed program.

## Diagnostic round 2 — two workers

The current driver compares `baseline`, `shared2`, `isolated2`, in opposite orders across two
samples, across the same five scenarios. All clocks, rules and density remain unchanged. Host
CPU/available-parallelism/model metadata is recorded to distinguish a CPU quota from actual
runner capacity. Product source and the published image remain unchanged. Qualification still
requires all baseline/candidate verdicts, no generic errors, resource headroom and 20 valid runs.

## Round 2 completed — candidate with two isolated processes

Run 47576216452, source 0359b2637b1f98f96cc1ea904a183c805e2e6b7e: all five scenarios, two samples
per policy, matched the golden table with no generic errors for baseline/shared2/isolated2.
Four actual host CPUs were recorded. Correct-program timings: baseline 44.670/44.577 ms;
shared2 31.278/31.539 ms; isolated2 29.685/29.598 ms. Isolated peak memory across cases was
at most 547,962,880 bytes under a 3-GiB limit. This is exploratory evidence, not release acceptance.

Production candidate: two owned Chromium processes only for classic 3D with navigation steps
and without captures. The Worker selects the four-core sandbox by those steps. Key-only 3D
uses the smaller sandbox and retains sequential execution; renderer detection alone cannot
opt it into two processes. Fresh
context per goal, original-index results, original clocks/steps/density/security. Other modes keep
one process and their previous context concurrency. Launches are serial so a later failure closes
all completed launches; contexts close per goal and every owned browser closes in finally.
The existing overall deadline and sandbox destruction remain authoritative on timeout. No memory
or progress is shared between worlds. Qualification now compares with published c2daf84abf (DPR .15),
not the pre-rasterization baseline, and rejects generic errors even on negative cases.

Review remediation: the reusable diagnostic reads its baseline script from the immutable
published image, rather than from the now-modified working tree, and requires a positive
bounded memory measurement. The fresh release qualification must include the navigation gate.
