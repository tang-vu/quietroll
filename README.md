# QuietRoll

**Show the budget. Let each winner check their own award. Keep the roster off the public web.**

[Open the grant desk](https://tang-vu.github.io/quietroll/) · [Watch the 48-second pitch](https://tang-vu.github.io/quietroll/quietroll.mp4?v=1c3c1055b8) · [English captions](quietroll.vtt) · [AnomaPay](https://anomapay.app/) · [BNB Chain support](https://anoma.net/blog/the-anomapay-public-beta-is-live-on-bnb-chain)

A hackathon organizer is about to distribute 3,000 USDC. Two winners share a destination. Another sent an EVM address instead of an AnomaPay Pay Address. A spreadsheet might silently accept all three. QuietRoll holds the batch, checks each destination with the Anoma App SDK and helps issue individual inclusion tickets before a shielded payout.

The grant desk separates the private roster from the public summary. The violet ticket stays locked until the budget and every destination pass. On mobile, tap the compact ticket to jump to the export controls.

<details><summary>Demo frames · current interface</summary>

![Spot a shared address before handing out awards](quietroll-1.png)

![Pause when the second address differs](quietroll-2.png)

![Check the original ticket locally](quietroll-3.png)

![Reject the altered ticket](quietroll-4.png)

</details>

## One-minute judge path

1. Open the sample. Inspect the duplicate pair and the public wallet. Summary export is locked.
2. Choose **Fix sample data**, then **Create private tickets**. Export the public JSON. The six aliases, addresses and individual amounts are absent.
3. **Review next** → **Try wrong contact**. Even a syntactically valid Pay Address fails the independent comparison. Choose **Try correct contact** → **Test inclusion** → **Verify locally**. The first award is 1,200 USDC.
4. Edit the amount in the ticket JSON and verify again. The same root rejects it. Try changing the budget to 2999.99. The desk discards the tickets and blocks the batch.

Sample addresses are throwaway fixtures. Never pay them. No wallet is needed.

## Stop mid-review and come back tomorrow

After fixing the sample, create tickets and mark one address checked. Choose **Save encrypted file**, use a unique passphrase and save the private file. Open a fresh tab, choose **Restore file** and compare the root. The roster starts masked and the original recipient tickets still work. Keep one authorized, up-to-date copy. The desk cannot detect rollback to an older valid file.

| Share with | File or link | Contents |
|---|---|---|
| Public | Summary JSON | Count, total, route and optional roster root |
| Public | Verifier link | Root only in the URL fragment |
| One winner | Private ticket | That award, salt and inclusion path |
| Organizer only | .quietroll backup | Encrypted roster, budget, review marks, mode and all tickets |

The organizer can filter issues, search aliases, correct duplicate aliases and work through 20 rows per page. A match is a review aid. Always re-confirm the address before handoff. Editing the budget or roster retires the current tickets. Save before making changes.

A winner can open the verifier link, compare the root to an independently published summary, enter their own Pay Address and select the ticket file. The link alone cannot establish who published it. No wallet or organizer login is required.

### File recovery design

[The backup module](vault.js) uses browser Web Crypto with AES-256-GCM, a fresh 12-byte IV and a key derived by PBKDF2-HMAC-SHA-256 with 600,000 iterations and a fresh 16-byte salt. The format label is authenticated. Use a long, unique passphrase and store it separately. There is no recovery service. The file length can reveal approximate roster size. Encryption does not protect an unlocked tab, a compromised device or a weak passphrase.

The loader caps files at 1.6 MB and checks the format, SDK addresses, uniqueness, budget, review indices, ticket positions, amounts and every proof before replacing the open session. The test suite restores 500 generated recipients and checks equality of every ticket. It also exercises incorrect passphrases, altered files and mismatched awards.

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
- Download each private ticket and share it separately with the intended winner. They can verify it with their own address and an independently obtained public root via **Verify a ticket**. The path omits other recipients. A ticket discloses its own amount. A match establishes inclusion under that root only. It cannot establish the total, authorship, fairness or settlement. Publish one authoritative summary and retain the corresponding tickets securely. Close or reload only after saving a private backup.
- No analytics, tracking, external scripts or automatic browser storage. The page blocks network data requests with CSP. Hosting still sees page visits. Screens, extensions, downloaded files, clipboard history, repeated reports and outside knowledge of prize tiers can reveal data. Five is a suppression threshold, not an anonymity guarantee. Review the [AnomaPay privacy model](https://docs.anoma.net/anoma-pay-introduction) before use.

## Reproduce

Node 22+ and npm. The static build is checked in. Run from this directory.

~~~sh
npm ci --ignore-scripts
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1
~~~

Open localhost port 8080. Serve index.html, style.css, desk.js and manrope.woff2 from the same directory. See NOTICES.txt for included modules. Never commit a roster or private ticket.

## First deployment

Target a grant coordinator who already uses AnomaPay. In a shadow pilot, reconcile a dummy roster against their spreadsheet and compare time to find seeded mistakes, mistaken approvals, recipient verification success and accidental disclosures. No organizer adoption or financial savings are claimed. Built for the BNB Privacy Hackathon with AI-assisted development.
