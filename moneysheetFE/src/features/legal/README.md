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
