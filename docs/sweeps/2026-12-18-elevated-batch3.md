# Sweep brief: ELEVATED batch 3 (18 Dec 2026)

**Status: research notes for an analyst. Nothing here has been written into `src/db.json`.**

How this was made: standard web searches on 17–18 Dec 2026 covering the last 14 days, from search-result summaries rather than full reads of the articles. Findings were checked against each theater's current record; only what isn't already recorded is flagged. Read the cited article before entering anything.

| Theater | Data as of | Verdict | Next step |
|---|---|---|---|
| `morocco` | 3 Nov | **New material.** MINURSO withdrew its last military observers (1 Dec east of the berm; 12–13 Dec west of it); liquidation target 31 Jan 2027 | Full sweep → `SWEPT`; add 31 Jan to `horizon` |
| `belarus` | 23 Oct | **Possibly new, partisan sources.** Draft Belarus–Russia agreement on logistical and medical support for military contingents approved 11 Dec; Vietnam visit 1–3 Dec | Corroborate (BelTA, Reuters), then `SWEPT` |
| `uganda` | 23 Oct | **Nothing new found.** Results all January–May 2026 | Targeted search before `CHECKED` |
| `oman` | 21 Nov | **Nothing new found.** No December mediation item surfaced | `CHECKED` |
| `cote-divoire` | 16 Oct | **Nothing new found.** Only an 11 Dec explainer on succession (already a recorded theme) | `CHECKED` |

---

## `morocco`: Morocco (esc 62, data as of 3 Nov)

The record has MINURSO's mandate lapse and liquidation. Not recorded:

- **The last UN military observers have left Western Sahara.** About 30 observers left five team sites east of the berm (Polisario-held) on 1 Dec. The last ~40 left four team sites west of the berm over the weekend of 12–13 Dec. Checkpoints were shut. The UN put the total at ~160 observers and ~180 civilian staff, with ~13 bases and team sites closed. **Reports differ on the exact dates; reconcile before entering.** Sources: [The Defense Post, 15 Dec](https://thedefensepost.com/2026/12/15/un-military-observers-western-sahara/), [Africanews, 15 Dec](https://africanews.com/2026/12/15/un-withdraws-all-remaining-military-personnel-from-western-sahara), [APA (FR)](https://fr.apanews.net/security/sahara-la-minurso-retire-ses-derniers-observateurs/), [Morocco World News](https://www.moroccoworldnews.com/2026/12/351212/un-withdraws-last-observers-from-western-sahara-minurso-liquidation-advances/)
- **Horizon candidate: 31 Jan 2027**, the liquidation chief Alexander Ivanko's target for ending the UN presence (Ivanko is already in the record; the date is not). This is a target, not a fixed date.
- Analytic note for the analyst, not a finding: with no observers on either side of the berm, there is no longer any UN monitoring of the ceasefire line.

## `belarus`: Belarus (esc 64, data as of 23 Oct)

- **11 Dec: Lukashenko approved a draft agreement with Russia on logistical and medical support for the two countries' military contingents**, as a basis for negotiations. Source: [Charter 97, 12 Dec](https://charter97.org/en/news/2026/12/12/708660/) (opposition outlet; its framing is hostile). Corroborate with the official legal portal or BelTA.
- 1–3 Dec: Lukashenko visited Vietnam; a Belarusian machinery and food hub in Muscat was also discussed. Source: [Charter 97, 10 Dec](https://charter97.org/en/news/2026/12/10/708534/)
- State media (sb.by): Lukashenko said he is awaiting a visit by the UAE president. Low weight. Source: [SB.by](https://www.sb.by/en/tags/president/)

## `uganda`, `oman`, `cote-divoire`

Nothing dated in the window. Searched: [Uganda (Yahoo/AP aggregations)](https://www.yahoo.com/news/articles/opposition-leader-bobi-wine-flees-125341824.html), [Oman (Saudi Gazette)](https://saudigazette.com.sa/article/659436/world/oman-renews-push-for-diplomacy-to-de-escalate-iran-conflict), [Côte d'Ivoire (Rio Times, 11 Dec)](https://riotimesonline.com/ivory-coast-succession-who-follows-ouattara-2026). Uganda's record doesn't mention Bobi Wine leaving the country (March 2026). That is a backfill candidate, not new material: [Yahoo/AP](https://www.yahoo.com/news/articles/opposition-leader-bobi-wine-flees-125341824.html).

---

Next in the queue: `moldova`, `geopolitical`, `balkans`, then the remaining ELEVATED and MODERATE theaters in `docs/SWEEP_QUEUE.md`.
