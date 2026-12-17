# Sweep brief: SEVERE theaters, batch 2 (17 Dec 2026)

**Status: research notes for an analyst. Nothing here has been written into `src/db.json`.**

These are queue positions 12–17. Positions 6–11 (DRC, Pakistan–Afghanistan, Lebanon, Ethiopia, Colombia, Chad) went to the daily monitor's first run. Same method as `2026-12-17-critical.md`: web searches, with results read as search summaries and checked against each theater's record.

**Method finding:** for four of the six theaters, a general "December 2026" query returned only older coverage, mostly 2018–2025 for Cameroon and Jan 2026 for Venezuela. That is a gap in search coverage, not evidence that nothing happened. These theaters need source-specific searches (Reuters/AFP/RFI country pages, ACLED, local outlets) before anyone marks them `CHECKED`.

| Theater | Data as of | Verdict | Next step |
|---|---|---|---|
| `lakurawa` | 22 Oct | **Possibly new.** Commander's threat video (3 Dec) and Borgu attacks (1 Dec) | Read SaharaReporters 3 Dec, confirm attribution |
| `russia-domestic` | 17 Nov | **Possibly new.** Official growth figure of 1 Dec | Confirm the Reshetnikov quote from a primary source |
| `benin-togo` | 17 Oct | **Inconclusive** after two queries (generic, then Long War Journal / JNIM). Nothing dated after March 2026 | ACLED Togo/Benin country pages, Beninese press |
| `venezuela` | 16 Nov | **Possibly new** (targeted retry). Maduro trial reportedly set for June 2027, not in `horizon` | Confirm the trial date from court records or Reuters/AP, add to `horizon` |
| `south-china-sea` | 16 Nov | **Inconclusive.** Nothing after June 2026 returned | Philippine Coast Guard statements, AMTI |
| `cameroon` | 27 Nov | **Inconclusive.** Only 2018–2025 coverage returned | Source-specific search |

---

## `lakurawa` (esc 74, data as of 22 Oct, 56 days behind)

Borgu and Niger State are already in the record. Not in the record:

- **3 Dec 2026:** a Lakurawa commander appeared in a video threatening retaliation in Niger State, around the Borgu axis. ALLEGED: one outlet. Source: [SaharaReporters, 3 Dec](https://saharareporters.com/2026/12/03/lakurawa-terrorists-commander-seen-video-threatening-retaliation-deadly-niger-state)
- **1 Dec 2026:** coordinated attacks on Kokoji, Kajara and Kwanan Rijiya/Rafinwaya, Wawa Ward, Borgu LGA, reported by the same outlet. **Attribution to Lakurawa is not established in the snippet.** Don't attribute it without a second source.
- Background, probably already covered: the mid-August Dikera (Niger State) raid, and the June attack near the Niger border. Source: [Citizen Digital / AFP](https://citizen.digital/article/jihadists-kill-20-in-northwest-nigeria-near-niger-border-report-n384612)

## `russia-domestic` (esc 72, data as of 17 Nov)

The 0.8% figure, the WhatsApp block and the 22% VAT are already in the record. Possibly new:

- **1 Dec 2026:** Economy Minister Reshetnikov reportedly said GDP grew about 0.8% in the first nine months of 2026, and the official 2026 forecast was reportedly cut to 0.4%. Both come from a secondary source; confirm from Interfax or the ministry. Source: [National Security Journal](https://nationalsecurityjournal.org/putin-just-got-handed-the-bill-for-his-invasion-of-ukraine-russian-regions-are-cutting-health-care-and-schools-to-pay-for-the-war/)
- Ukrainian foreign intelligence (SZRU) reports that pressure on small businesses to fund the war is pushing activity into the shadow economy. This is a party to the conflict, so treat it as interested-source. Source: [SZRU](https://szru.gov.ua/en/news-media/news/the-kremlin-pressuring-small-businesses-as-the-war-needs--money)

## `benin-togo` (esc 72, data as of 17 Oct, 57 days behind)

Inconclusive. The newest result is the March 2026 attack that killed 15 soldiers in northern Benin ([Africanews](https://www.africanews.com/2026/03/06/15-soldiers-killed-in-jihadist-attack-in-northern-benin/)), which is background. This is the most out-of-date SEVERE theater after `lakurawa`, so it should be a priority for a source-specific sweep. Try [Long War Journal's Benin tag](https://www.longwarjournal.org/tags/benin).

## `venezuela` (esc 71, data as of 16 Nov)

The generic search returned only January 2026 coverage. A targeted retry (Rodríguez, Maduro, trial) found:

- **Maduro's federal trial (SDNY) reportedly set for June 2027.** US prosecutors proposed a June 2027 start in July, and amNY reports the trial "set next June". The exact date isn't confirmed. The record mentions the trial, but its `horizon` holds only two July 2027 items, so this decision point is missing. Sources: [amNY](https://www.amny.com/new-york/maduro-federal-trial-set-next-june/), [Emol, 22 Jul 2026](https://www.emol.com/noticias/Internacional/2026/07/22/1206328/fiscalia-eeuu-nicolas-maduro.html)
- Context, already broadly covered: the State Department formally recognised Delcy Rodríguez as acting head of state in a letter to the Maduro trial judge ([N+](https://www.nmas.com.mx/internacional/departamento-de-estado-de-eua-notifica-a-tribunal-de-ny-que-reconoce-a-presidenta-de-venezuela/)). Reuters reported in March 2026 that the US had threatened to indict her.
- Still not found: December developments (oil arrangements, US posture).

## `south-china-sea` (esc 71, data as of 16 Nov)

Inconclusive. The newest item is the NUS Centre for International Law's June 2026 digest: Scarborough Shoal patrols, a floating structure removed on 17 Jun, and 26 Chinese vessels counted 9–15 Jun ([CIL SCS News No.153](https://cil.nus.edu.sg/wp-content/uploads/2026/07/SCS-News-No.153.pdf)). Scarborough and Second Thomas are already in the record.

## `cameroon` (esc 71, data as of 27 Nov)

Inconclusive. Results were 2018–2025 background (2019 dialogue, Biya's 2025 re-election protests), already covered.

---

Remaining queue: `docs/SWEEP_QUEUE.md`.
