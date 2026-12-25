# Algorithms Library: v1 Test Cases

Status: approved on 25 December 2026. See [implementation-plan.md](implementation-plan.md) for the plan.

These become JSON files in `utilities/test-cases/algorithms/`, one per algorithm, so TypeScript and Java run the same cases. Cases that cannot be written as JSON, such as a function that throws, stay in each language's own unit tests.

## Every algorithm

| Case | Expected |
|---|---|
| Run twice with the same input | Identical results |
| Check the input afterwards | Unchanged |
| Caller's own function throws | The same exception reaches the caller |
| Input is an array of the caller's objects | The same objects come back, not copies |
| Run with and without `onStep` and stats | The same answer |
| Random small inputs | Matches a brute-force answer. Bin packing is checked for valid bins and its known limit instead. |

## Sorting

### All four sorts

| Case | Input | Expected |
|---|---|---|
| Empty | `[]` | `[]` |
| One item | `[7]` | `[7]` |
| Mixed order | `[5, 2, 9, 1]` | `[1, 2, 5, 9]` |
| Already sorted | `[1, 2, 3, 4, 5]` | Same order |
| Reversed | `[5, 4, 3, 2, 1]` | `[1, 2, 3, 4, 5]` |
| Duplicates | `[3, 1, 3, 2, 1]` | `[1, 1, 2, 3, 3]` |
| Negative numbers | `[0, -5, 3, -1]` | `[-5, -1, 0, 3]` |
| Custom order | `[5, 2, 9, 1]`, descending | `[9, 5, 2, 1]` |
| A set | `Set(3, 1, 2)` | `[1, 2, 3]` |
| Comparison returns `NaN` | Any two items | `INVALID_INPUT` |
| Objects without a comparison | Any two objects | `INVALID_INPUT`, not an unsorted list |
| 1,000 random numbers | – | Matches the built-in sort |

### Specific to each sort

| Algorithm | Case | Expected |
|---|---|---|
| Insertion | `[1, 2, 3, 4, 5]` | 4 comparisons |
| Insertion | `[5, 4, 3, 2, 1]` | 10 comparisons |
| Insertion, merge | Sort `B2, A1, C2, D1` by number | `A1, D1, B2, C2`: equal items keep their order |
| Merge | An odd number of items: `[3, 1, 2]` | `[1, 2, 3]` |
| Merge | Any 8 items | At most 17 comparisons |
| Quick | 10,000 items already sorted | No stack overflow, and under 400,000 comparisons |
| Quick | 10,000 equal items | No stack overflow, and under 400,000 comparisons |
| Heap | A parent with one child: `[4, 10, 3, 5, 1, 2]` | `[1, 2, 3, 4, 5, 10]` |
| Heap | 10,000 reversed items | Sorted, and under 400,000 comparisons |

## Searching

### Linear search

| Case | Input | Expected |
|---|---|---|
| First match wins | `[4, 8, 15, 8]`, find 8 | Found at 1 |
| First item | `[4, 8, 15]`, find 4 | Found at 0 after 1 comparison |
| Not found | `[4, 8, 15, 8]`, find 99 | `found: false` after 4 comparisons |
| Empty | `[]`, find 1 | `found: false` |
| Match by function | People, find name "Asha" | That person's object |
| A set | `Set(4, 8)`, find 8 | Found at 1 |

### Binary search

Uses `[2, 5, 8, 12, 16, 23]` unless shown.

| Case | Input | Expected |
|---|---|---|
| First item | Find 2 | Found at 0 |
| Last item | Find 23 | Found at 5 |
| Missing, in the middle | Find 7 | `found: false`, would go at 2 |
| Missing, before the start | Find 1 | `found: false`, would go at 0 |
| Missing, after the end | Find 30 | `found: false`, would go at 6 |
| Duplicates | `[1, 3, 3, 3, 5]`, find 3 | Found at 1, the first match |
| Empty | `[]`, find 1 | `found: false`, would go at 0 |
| Unsorted, check on | `[5, 1, 3]`, `verifySorted: true` | `INVALID_INPUT` |
| 1,000,000 items | Find any item | At most 21 comparisons |

## Scheduling and packing

### 0/1 knapsack

Items are written as `name(weight, value)`.

| Case | Input | Expected |
|---|---|---|
| Lectures | `A(60, 10) B(90, 14) C(120, 21)`, capacity 180 | A and C, value 31 |
| Best ratio first is wrong | `A(10, 60) B(20, 100) C(30, 120)`, capacity 50 | B and C, value 220 |
| Tie | `A(5, 10) B(5, 10)`, capacity 5 | A, the earlier item |
| Everything fits | `A(1, 1) B(2, 2)`, capacity 10 | A and B, value 3 |
| Nothing fits | `A(20, 5)`, capacity 10 | No items, value 0 |
| Zero capacity | `A(0, 5) B(1, 9)`, capacity 0 | A, value 5 |
| Empty | No items, capacity 10 | No items, value 0 |
| Fractional weight | `A(1.5, 10)`, capacity 5 | `INVALID_INPUT` |
| Negative weight or capacity | `A(-1, 10)`, capacity 5 | `INVALID_INPUT` |
| Too large | Items × capacity is over the limit | `LIMIT_EXCEEDED`, before memory is reserved |

### Interval scheduling

Items are written as `name(start–end)`. One may start exactly when another ends.

| Case | Input | Expected |
|---|---|---|
| Lectures | `A(9–10) B(9.5–11) C(10–11) D(11–12)` | A, C, D |
| Shortest first is wrong | `A(0–5) B(4–7) C(6–10)` | A, C |
| Earliest start first is wrong | `A(0–10) B(1–2) C(3–4)` | B, C |
| Input out of order | `D(11–12) A(9–10) C(10–11)` | A, C, D |
| Identical times | `A(1–2) B(1–2)` | A, the earlier item |
| Empty | No items | No items |
| End is not after start | `A(5–5)` or `A(5–3)` | `INVALID_INPUT` |

### Weighted interval scheduling

Items are written as `name(start–end, value)`.

| Case | Input | Expected |
|---|---|---|
| One valuable lecture beats two | `A(0–3, 5) B(2–5, 20) C(4–7, 5)` | B, value 20 |
| Six overlapping lectures | `A(1–3, 5) B(2–5, 6) C(4–6, 5) D(6–7, 4) E(5–8, 11) F(7–9, 2)` | B and E, value 17 |
| Equal values | Any input where every value is 1 | Same number of items as interval scheduling |
| Identical times | `A(1–2, 5) B(1–2, 9)` | B, value 9 |
| Empty | No items | No items, value 0 |
| Negative value | `A(1–2, -5)` | `INVALID_INPUT` |
| End is not after start | `A(5–3, 1)` | `INVALID_INPUT` |

### Bin packing

| Case | Input | Expected |
|---|---|---|
| Typical | `[5, 7, 5, 2, 4, 2, 5]`, capacity 10 | 4 bins |
| Known weakness | `[4, 4, 3, 3, 3, 3]`, capacity 10 | 3 bins, marked approximate. The best answer is 2. |
| Exact fit | `[10, 10]`, capacity 10 | 2 bins |
| Empty | `[]`, capacity 10 | 0 bins |
| Item too big | `[11]`, capacity 10 | `NO_SOLUTION` |
| Zero capacity | `[1]`, capacity 0 | `INVALID_INPUT` |
| Negative size | `[-1]`, capacity 10 | `INVALID_INPUT` |

The "known weakness" case stops anyone from presenting this result as optimal.

## Graphs

### Breadth-first shortest path

Uses two-way links `A–B, A–C, B–D, C–D, D–E` unless shown.

| Case | Input | Expected |
|---|---|---|
| Fewest steps | A to E | `A, B, D, E`, 3 steps |
| Start is the target | A to A | `A`, 0 steps |
| One-way link | `A→B`, B to A | `NO_SOLUTION` |
| Separate parts | `A–B, C–D`, A to D | `NO_SOLUTION` |
| Loop | `A–B, B–C, C–A`, A to C | `A, C`, and it finishes |
| Unknown node | A to Z | `INVALID_INPUT` |

### Dijkstra

| Case | Input | Expected |
|---|---|---|
| Cheapest route | `A→B 4, A→C 1, C→B 2, B→D 5`, A to D | `A, C, B, D`, distance 8 |
| More steps but cheaper | `A→D 10, A→B 1, B→D 1`, A to D | `A, B, D`, distance 2. Breadth-first gives `A, D`. |
| Tie | `A→B 1, A→C 1, B→D 1, C→D 1`, A to D | `A, B, D`, the first link listed |
| Two links between the same nodes | `A→B 5, A→B 2`, A to B | Distance 2 |
| Zero distance | `A→B 0, B→C 3`, A to C | Distance 3 |
| Start is the target | A to A | Distance 0 |
| No route | `A→B 1, C→D 1`, A to D | `NO_SOLUTION` |
| Negative distance | `A→B -1`, A to B | `INVALID_INPUT` |
| Unknown node | A to Z | `INVALID_INPUT` |
