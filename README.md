# QuietRoll

**Show the budget. Let each winner check their own award. Keep the roster off the public web.**

[Open the grant desk](https://tang-vu.github.io/quietroll/) · [Watch the 48-second pitch](https://tang-vu.github.io/quietroll/quietroll.mp4) · [AnomaPay](https://anomapay.app/) · [BNB Chain support](https://anoma.net/blog/the-anomapay-public-beta-is-live-on-bnb-chain)

A hackathon organizer is about to distribute 3,000 USDC. Two winners share a destination. Another sent an EVM address instead of an AnomaPay Pay Address. A spreadsheet might silently accept all three. QuietRoll holds the batch, checks each destination with the Anoma App SDK and helps issue individual inclusion tickets before a shielded payout.

## One-minute judge path

1. Open the sample. Inspect the duplicate pair and the public wallet. Summary export is locked.
2. Choose **Fix sample data**, then **Create private tickets**. Export the public JSON. The six aliases, addresses and individual amounts are absent.
3. **Review next** → **Try wrong contact**. Even a syntactically valid Pay Address fails the independent comparison. Choose **Try correct contact** → **Test inclusion** → **Verify locally**. The first award is 1,200 USDC.
4. Edit the amount in the ticket JSON and verify again. The same root rejects it. Try changing the budget to 2999.99. The desk discards the tickets and blocks the batch.

Sample addresses are throwaway fixtures. Never pay them. No wallet is needed.

## A real roster

Import plain UTF-8 CSV with the exact header below, short unique aliases and decimal USDC amounts (up to two decimal places). The parser deliberately rejects quoted fields. Replace the placeholder with an actual Pay Address received privately. For one to four awards the desk permits individual review but suppresses public reporting.

~~~csv
ref,amount,address
Team-A,125.50,REPLACE_WITH_PAY_ADDRESS
~~~

Enter an approved budget. Collect a second confirmation through a trusted independent channel. Only a full match enables copying the selected address and opening the [official AnomaPay app](https://anomapay.app/) in separate steps. No roster, amount or address is appended to the link. Check the recipient, BNB Smart Chain, token, fees and available balance in the app. QuietRoll never signs, submits, tracks or verifies payments. Its duplicate checks apply within this file, not across sessions, multiple addresses or past transfers.

## How disclosure works

- The desk uses the pure Pay Address module from [Anoma App SDK](https://github.com/anoma/anoma-app-sdk) 2.0.1. It decodes, checks integrity and re-encodes addresses locally. The build extracts the unmodified SDK region, omitting wallet and proving dependencies. Tests use the full SDK, including 500 fresh in-memory identities. Format checks establish neither ownership nor account activity.
- Amounts are integer cents. A fixed field allowlist creates the public JSON. Create tickets before exporting for an optional SHA-256 Merkle root. Each leaf covers the version, network, token, Pay Address, canonical amount and a fresh 32-byte random salt. Nodes use a distinct tag and ordered pairs. An odd last node is duplicated. See [proof.js](proof.js) for the canonical UTF-8 JSON array format.
- Download each private ticket and share it separately with the intended winner. They can verify it with their own address and an independently obtained public root via **Verify a ticket**. The path omits other recipients. A ticket discloses its own amount. A match establishes inclusion under that root only. It cannot establish the total, authorship, fairness or settlement. Publish one authoritative summary and retain the corresponding tickets securely. Reloading or editing loses this session.
- No analytics, tracking, external scripts or browser storage. The page blocks network data requests with CSP. Hosting still sees page visits. Screens, extensions, downloaded files, clipboard history, repeated reports and outside knowledge of prize tiers can reveal data. Five is a suppression threshold, not an anonymity guarantee. Review the [AnomaPay privacy model](https://docs.anoma.net/anoma-pay-introduction) before use.

## Reproduce

Node 22+ and npm. The static build is checked in. Run from this directory.

~~~sh
npm ci --ignore-scripts
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1
~~~

Open localhost port 8080. Only index.html, style.css and desk.js are needed at runtime. See NOTICES.txt for included modules. Never commit a roster or private ticket.

## First deployment

Target a grant coordinator who already uses AnomaPay. In a shadow pilot, reconcile a dummy roster against their spreadsheet and compare time to find seeded mistakes, mistaken approvals, recipient verification success and accidental disclosures. No organizer adoption or financial savings are claimed. Built for the BNB Privacy Hackathon with AI-assisted development.
