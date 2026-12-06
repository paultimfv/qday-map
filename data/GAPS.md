# Data gaps

Open items, as of Dec 4, 2026. Anything here shows as TBD on the site or is left off it.

## Not yet assessed (shown as hollow dots)
- Tether (USDT), TRON, Dogecoin: no post-quantum statement found yet.
- Not yet added: Aptos (AIP-137 SLH-DSA accounts on devnet, second-hand only; the AIP page rendered empty), Hedera, Hyperliquid, Stellar, Litecoin, Bitcoin Cash, Chainlink, Monero.
- Phantom, Rabby: no post-quantum statement found.
- Bitfinex: holds one of the largest exposed BTC addresses (Project Eleven); no post-quantum statement found.
- BitBox, Coldcard, Keystone hardware wallets.
- Paxos and Tether plans.

## Sources not re-checked yet
- solana.com blocks automated requests (HTTP 429). Solana's March 31, 2027 date is confirmed via The Block and Anza; the solana.com post itself still needs a hand check.
- PRX Quantum (Babbush et al.) returns 403. The numbers are confirmed via Google Research's blog and The Block; the journal page itself is unchecked.
- HPCwire (Quantinuum Helios 99.9995%) returns 403. Quantinuum's qubit counts (98 physical / 48 logical; Sol ~100 logical) came from search summaries, so Quantinuum is left off the roadmap chart.
- IBM Blue Jay (2033+, 2,000 logical) and IonQ's 2026 and 2029 figures were not found on the pages checked, so they are left off the chart.
- X posts (20 sources) need a browser to re-check. Their content comes from the source notes, which quote them verbatim with timestamps.
- FIPS 204 and 205 landing pages confirm the standards; exact signature sizes are in the PDFs, which weren't parsed automatically.

## Conflicts recorded on the site
- Anchorage's strategy page carries a Dec 3, 2026 date in its metadata; news coverage dates the strategy to late July 2026. The site cites the page without a date.
- Bitcoin exposure: Project Eleven 7.22M (Dec 3, 2026) vs Glassnode 6.04M (May 2026) vs ForkLog-reported Glassnode 6.26M (Oct 2026) vs Presidio 6.5M (Jun 2025) vs Garg 25%+. All shown with dates and methods.
- Part C of the brief attributes 6.26M / 31.2% to Glassnode (Oct 2026); the source notes attribute 6.26M to Chaincode (May 2025). ForkLog's Oct 9, 2026 article attributes it to Glassnode's co-founder; the Chaincode figure is not on the site.
- Ethereum timeline: EF says December 2028 target / 2029 deadline (Nov 23); Drake says "PQAI in months" (Dec 3).
- US federal deadlines: 2030/2031 (Infosecurity Magazine, via EO 14412) vs "2035 unchanged" (Pantera). The EO text itself has not been read.
- Joint industry statement signatories: 8 or 9 depending on the version. The site says "joint industry statement" without a count.

## Not built yet (needs the RPC → indexer → Neon pipeline)
- Own exposed-BTC time series, dormant P2PK alerts, Taproot share, address reuse rate, P2MR adoption, Winternitz vault usage on Solana.

## Sourcing rule (Dec 6)
- Every source is now official (the project's or company's own site, repo, proposal or executive's account) or read directly from a chain. No news sites.
- Read onchain: Aptos feature flag 107 (SLH-DSA) per network; TRON Nile chain parameters getAllowFnDsa512 / getAllowMlDsa44.
- Removed because no official source exists: a "Google: 10% chance of Q-Day by 2032" estimate (it traces to Justin Drake via news coverage), a "3,700 dormant BTC moved" event (totals vary; needs an onchain query), Project Eleven "worst case 2029" (its report says baseline 2033, range 2030 to 2042).
- Corrected: the 6.26M exposed BTC figure is Project Eleven's (2025), cited by Chaincode Labs, not Glassnode.
- Still third-party analysis of onchain data: exposed-supply figures (Project Eleven Risq list, Glassnode, Presidio). Replace with our own node and indexer counts when that pipeline is built.
- Tether: no Tether statement on post-quantum found; cited Ardoino's own 2025 post.
- X posts (28) are official accounts but need a browser to re-check.
