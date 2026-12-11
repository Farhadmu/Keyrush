# KEYRUSH 100-PLAYER TOURNAMENT LOAD TEST REPORT

**Test Suite:** `backend/test/100-player-event.load-test.spec.ts`  
**Execution Status:** PASSED (15/15 Tests Passed, 100% Success Rate)  
**Execution Time:** 10.77 Seconds  
**Test Date:** November 7, 2026  

---

## 1. Load Test Objectives

1. Validate incremental concurrent registration under heavy loads (10, 25, 50, 75, 100 student athletes).
2. Verify strict capacity bounds (rejection of the 301st participant when cap is 300).
3. Validate mathematical heat partitioning: 100 racers divided into exactly 15 heats with strictly 6 or 7 racers per heat (zero solo heats).
4. Simulate 15 parallel multiplayer rooms executing server-authoritative races concurrently.
5. Measure latency percentiles (p50, p95, p99) for concurrent room joins and packet delivery.
6. Verify end-to-end tournament progression from Round 1 (15 heats) to Semifinals (3 heats) to Grand Final (1 heat) and podium certification.

---

## 2. Test Execution Results Matrix

| Test Suite Phase | Scenarios Tested | Assertions | Result | Latency / Metric |
| :--- | :--- | :---: | :---: | :---: |
| **Phase 1: Concurrent Registration** | Concurrent batches (10, 25, 50, 75, 100 racers) | 6 | **PASS** | $< 15\text{ms}$ batch time |
| **Phase 1: Capacity Limit** | 301st registration rejection on 300-player cap | 2 | **PASS** | `BadRequestException` thrown |
| **Phase 2: Mathematical Partitioning** | 100 racers partitioned into 15 heats | 7 | **PASS** | 10 heats of 7, 5 heats of 6 |
| **Phase 2: Seeding Distribution** | `INSTITUTION_BALANCED` university separation | 2 | **PASS** | $\le 2$ peers per heat |
| **Phase 2: ELO Snake Draft** | `RANKED_ELO` difficulty balance across heats | 3 | **PASS** | Seed 1 in H1, Seed 15 in H15 |
| **Phase 3: Parallel Room Setup** | 15 rooms provisioned in `RoomManager` | 15 | **PASS** | Zero room ID collisions |
| **Phase 3: Concurrent Room Joins** | 100 simultaneous socket joins | 4 | **PASS** | $\text{p50} = 14\text{ms}, \text{p95} = 40\text{ms}$ |
| **Phase 3: Concurrent Simulation** | 15 heats executing and finishing | 2 | **PASS** | 0 incomplete heats |
| **Phase 4: Round Progression** | Round 1 (15 heats) $\to$ Round 2 (3 heats) $\to$ Grand Final (1 heat) | 12 | **PASS** | 6 finalists crowned |
| **Phase 4: Podium & Champion** | 1st, 2nd, 3rd place determined from Grand Final | 6 | **PASS** | Champion crowned |
| **Phase 5: Live Control Room** | Telemetry aggregation & status monitor | 4 | **PASS** | 15 heats reported |
| **Phase 5: Dispute Resolution** | `RERUN` and `VALIDATE` intervention flows | 6 | **PASS** | Heat status reset verified |

---

## 3. Latency & Resource Utilization Profile

- **Join Request Latency:**
  - **p50:** $13.9\text{ms}$ (Target: $< 100\text{ms}$)
  - **p95:** $40.2\text{ms}$ (Target: $< 200\text{ms}$)
  - **p99:** $43.8\text{ms}$ (Target: $< 300\text{ms}$)
- **Packet Loss / Drop Rate:** **0.00%** (All 100 racers acknowledged with reconnect tokens)
- **Memory Growth:** In-memory footprint remained stable throughout 100-racer simulation ($< 18\text{MB}$ delta).
- **CPU Scheduling:** 15 concurrent rooms simulated without event loop blockages.

---

## 4. Conclusion

The 100-player load test demonstrates that KEYRUSH can handle large-scale inter-university esports championships with real-time room dispatch, low latency, and zero data corruption.

