# Legal notices — #91

## Status: draft, not approved for publication

The shared terms/privacy text is a review draft. Do not merge/deploy it as finalized policy until the operator confirms age handling, policy effective date, privacy contact designation, exact logs/authentication/backup retention and external processing/international transfers. The UI explicitly labels it a draft. Existing signup API version v1 is unchanged and is not evidence of agreement to this newly written draft. Publication/re-consent/version handling requires a separate decision with the BE contract owner.

Operator: 이형욱. Contact: moneysheet.site@gmail.com.

## Sources checked

- BE User, AccountService, EmailVerificationService, remember-login implementation: profile/authentication fields, user-owned records, DB deletion and cookies.
- Private deployment production/backup/README.md: encrypted server/PC backup; retained daily/weekly/monthly and protected restore copies mean account deletion is not immediate deletion of all backup copies. Do not invent a maximum deletion deadline.
- Gmail SMTP is configured; its contractual role, data location and transfer disclosures need confirmation. Do not claim that every infrastructure provider receives account or financial data.
- Official legal reference: https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1027192225 (개인정보 보호법 제30조). This implementation is not a legal sufficiency certification.

## Frontend licenses

Run `pnpm legal:generate` after installing the locked dependencies, review the generated diff and commit `opensource.generated.json`. `pnpm legal:check` verifies it matches installed versions/texts without writing. Includes React/react-dom/scheduler runtime plus Vite's complete bundled license text and Tailwind CSS. New direct runtime dependencies fail the generator until reviewed. BE, MySQL and Caddy are server components and require their own distribution-scope review; this page does not assert a complete server software inventory.

## UI

Settings and signup use one shared document source and a native modal. Signup stays mounted; viewing never checks consent. Escape/system back (existing BackNavigation cancel path)/Close dismiss the modal. Long notices scroll inside the viewport. No backend or database changes.

## Policy decisions — 2026-12-01

- Approved: age 14+, effective date 2026-12-01. No retroactive agreement. Age assertion/server validation is not implemented by these document edits.
- Approved target: operating account/profile/finance records deleted at withdrawal; ordinary request/error logs 30 days; authentication proofs cleaned after expiry/use; remember proof validity up to 30 days; encrypted backups on server AND PC (including restore-protected copies) maximum 30 days. Administrator data-access audit records require separately assessed statutory retention. Validity and physical deletion are different.
- Correction to earlier draft: actual private backup README says 7 successful backup dates plus one protected restore copy, NOT daily/weekly/monthly copies. PC auto-copy explicitly does not delete old copies. Therefore a 30-day guarantee must NOT be published before deploying/validating retention changes.
- Actual FE external font request found at index.css line 1 (fonts.googleapis.com -> Google Fonts). Include it alongside Gmail SMTP in external-processing assessment. Do not infer exact countries or contractual entity from a generic privacy policy.
- Sources: https://policies.google.com/privacy ; https://fonts.google.com/faq ; https://tailscale.com/privacy-policy ; https://www.hostinger.com/legal/privacy-policy ; https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029334869 . Lookup date 2026-12-01.

### Follow-up boundaries

1. BE + FE signup: design age assertion and separate terms/privacy consent contract/version; enforce age 14+ server-side before account creation, preserve existing users without fabricating evidence. No need to collect full birth dates by default.
2. Private deployment: implement maximum backup age for server + PC + protected restore snapshots without destroying the last recovery option silently; include offline-PC handling and deleted-account restoration rules. Review ordinary request logs and administrator audit records separately. Actual deletion or server changes require a concrete reviewed operational change.
3. Gmail/Fonts: verify legal entity/contact, countries, timing/method, purpose/retention, transfer basis and refusal consequences. Evaluate self-hosted fonts as an alternative, but do not remove the current fonts or introduce downloads without a separate implementation scope.
4. Final publication: change draft status only after actual implementation/processing disclosures match. Effective date metadata does not backdate consent.

## Standard-terms rewrite — 2026-12-01

Reference: MSIT Digital Content Standard Terms (2022-66), https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000216089 ; MCST Content User Protection Guidelines (2024-16), https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000237546 . Search-indexed provisions and official document metadata were consulted; the law.go.kr page body sometimes renders only its navigation. This is a MoneySheet-specific adapted draft, not verbatim adoption, official certification or a conclusion that all digital-commerce rules apply to the current free app.

Rewritten into 17 articles and an effective-date appendix. Includes account/age, service and manual calculations, security, proportionate restrictions/appeals, user content rights, withdrawal, notices, fault-based liability and statutory jurisdiction. Paid purchase/delivery/points/refunds were not copied into a free service that does not implement those transactions. Proposed publication policy: normal terms changes 7 days; adverse/material changes 30 days plus email; no deemed consent; planned full termination notice 30 days. These notice commitments and separate terms acceptance require actual operational implementation before publication. Existing privacy text, age enforcement and API v1 are unchanged by this rewrite.

## Privacy-guideline rewrite — 2026-12-01

Primary references:
- PIPC, 개인정보 처리방침 작성지침, 2026.4., official PDF downloaded from the attachment at https://www.privacy.go.kr/front/bbs/bbsView.do?bbsNo=BBSMSTR_000000000049&bbscttNo=20885 . Checked original PDF contents and structure, not a third-party template.
- 표준 개인정보 보호지침, PIPC Notice 2025-4, 2025-04-11: https://www.law.go.kr/행정규칙/표준개인정보보호지침 . This is distinct from an individual ministry's internal privacy rules.
- 개인정보 보호법 articles 21, 22-2, 26, 28-8, 30 and rights provisions; actual applicability and final disclosure need review, not certification by this code change.

The privacy draft now follows purpose/items/methods, grounds and choices, children, retention/deletion, third parties, outsourcing/foreign transfers, safeguards, cookies/storage, rights, automated decisions, contact/remedies and policy history. Non-applicable guideline topics are not copied as implemented features. Terms were not changed. No phone number, legal entity, foreign country, retention period or DPA was fabricated. Account deletion and token validity are separated from backup/physical erasure. Email verification source shows a sentDate-based one-day cleanup cutoff; scheduler timing and actual running state remain to verify.

Release is still blocked by the explicitly listed facts and operational/consent gaps. Do not remove draft labeling solely because the document now has formal headings. The historical v1 field remains unchanged and does not establish new consent.

## Open-source notice policy and UI wording — 2026-12-01

The operator requested removal of the visible draft-status wording. Removed that banner and the phrase from displayed document text; internal draft status and all unresolved operational/disclosure records remain. This UI edit is not publication approval or evidence that age/retention/transfer controls have been implemented. Do not silently turn status into approved or remove the factual implementation gaps.

Added component-specific notice policy based on OSI's MIT text (https://opensource.org/license/mit) and the SIL OFL reference (https://openfontlicense.org/). Original generated license texts are unchanged. No blanket license granted for the whole proprietary application; upstream license disclaimers do not release the operator from independent legal duties. External font delivery is distinguished from bundled software; self-hosting/version-pinning fonts would require its own license-file collection. The two official reference links are only requested when explicitly opened by the user.

## Signup dual consent — 2026-12-01

Approved UX: each terms/privacy row is a link plus controlled checkbox. The checkbox can only become checked after its document is fully scrolled (or fits without scrolling) and the member explicitly chooses Confirm and agree. Ordinary close/Escape is not agreement; accepted checkboxes can be unchecked. Both are required along with existing email verification/credential validation. Settings stays read-only. The interface tracks viewing completion; it cannot prove actual comprehension.

Scope: FE gating only. Current signup API still carries privacyAgreed and privacyPolicyVersion v1. Terms acceptance is not separately persisted or server-enforced and must not be represented as such. Terms/privacy consent versions/times and backend validation remain a release follow-up. No silent backfill or new policy version was introduced.
