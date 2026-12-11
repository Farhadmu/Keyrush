# KEYRUSH TOURNAMENT BRACKET & ROUND PROGRESSION REPORT

**Component:** Multi-Stage Tournament Elimination Engine  
**Release:** KEYRUSH 3.0 Production Architecture  

---

## 1. Multi-Stage Elimination Mechanics

A 100-student university tournament executes across three primary stages:
1. **Round 1 (Qualifying Heats):** 100 racers divided into 15 heats (6–7 racers per heat). Top 1 racer from each heat advances ($Q_1 = 15$).
2. **Round 2 (Semifinals):** 15 qualifiers partitioned into 3 heats (5 racers per heat). Top 2 racers from each heat advance ($Q_2 = 6$).
3. **Round 3 (The Grand Final):** Since $Q_2 = 6 \le 7$, all 6 racers fit in a single room! A single Grand Final heat is created.
4. **Podium Crowning:** 1st, 2nd, and 3rd place finishes determine the Champion, Runner-Up, and Third Place.

```mermaid
flowchart TD
    subgraph Round1["Round 1: Qualifying Heats (100 Racers)"]
        H1["Heat 1 (7 Racers)"] --> Q1["Winner 1"]
        H2["Heat 2 (7 Racers)"] --> Q2["Winner 2"]
        H3["Heat 3 (7 Racers)"] --> Q3["Winner 3"]
        Hdots["... Heats 4-14 ..."] --> Qdots["Winners 4-14"]
        H15["Heat 15 (6 Racers)"] --> Q15["Winner 15"]
    end

    subgraph Round2["Round 2: Semifinals (15 Qualifiers)"]
        Q1 & Q2 & Q3 & Q4 & Q5 --> SF1["Semi Heat 1 (5 Racers)"]
        Qdots --> SF2["Semi Heat 2 (5 Racers)"]
        Q15 --> SF3["Semi Heat 3 (5 Racers)"]
        SF1 --> F1["Top 2 Racers"]
        SF2 --> F2["Top 2 Racers"]
        SF3 --> F3["Top 2 Racers"]
    end

    subgraph GrandFinal["Round 3: Grand Final (6 Racers)"]
        F1 & F2 & F3 --> GF["Grand Final Heat (6 Racers)"]
        GF --> P1["🥇 1st Place: Champion"]
        GF --> P2["🥈 2nd Place: Runner-Up"]
        GF --> P3["🥉 3rd Place: Third Place"]
    end
```

---

## 2. Server-Side Progression Guardrails

The endpoint `POST /events/:id/advance-round` enforces the following invariants:
1. **Completion Check:** Every heat in the current round must have status `COMPLETED`. If any heat is `PENDING`, `RACING`, or `DISPUTED`, advancement is rejected.
2. **Automatic Qualifier Selection:** Qualifiers are extracted based on `finishPosition` asc (or `netWpm` desc for ties).
3. **Dynamic Final Detection:** When remaining qualifiers $Q \le 7$, the system automatically declares the next round as the Grand Final.
4. **Room Provisioning:** Dedicated rooms (`ROOM-EVENT-<slug>-R<round>-H<heat>` or `-FINAL`) are provisioned immediately in `RoomManager`.

---

## 3. Cryptographic Certificate Issuance

Upon completion of the Grand Final:
- The system generates an official cryptographic Certificate for each qualifying finisher.
- The certificate document stores:
  - `certificateId`: Unique verification code (e.g. `CERT-2026-F89A`).
  - `digitalSignature`: Authoritative SHA-256 HMAC hash verifying the recipient, rank position, WPM, and event timestamp.
  - Verifiable on public URL: `/certificates/[certificateId]`.

