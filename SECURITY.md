# Reporting a security problem

Please write through the [contact page](https://blockatlas-k5t.pages.dev/contact)
and pick "A security problem". While private messages are still closed there, open
an issue that says only that you found something, without details.

Please do not test with other people's accounts or data, and do not flood the site.

## What protects the site

| Risk | What is in place | Tested in |
| --- | --- | --- |
| Stolen sign-ins | Google sign-in with PKCE, state and nonce. No passwords. The session cookie is `__Host-`, HttpOnly, Secure and SameSite, and only its hash is stored | `accounts.spec.ts`, `accounts.test.ts` |
| Another site acting for a visitor (CSRF) | Every change needs the site's own `Origin` | `accounts.spec.ts` |
| Script injection (XSS) | React escapes text, the content policy allows our own scripts only, files are sent as downloads in a sandbox | `trust.spec.ts`, `quality.spec.ts` |
| Harmful files | A look inside every world and schematic: type, size, unpacked size, programs, paths, links, passwords, mismatched names. Pictures are rebuilt without hidden data | `files.test.ts` |
| Unreviewed content | Uploads wait for a person, and nothing can be added once a project is sent | `uploads.spec.ts`, `trust.spec.ts` |
| Spam and rude text | One Google account per person, first uploads and first comments wait, no links, a word filter, copies are found by fingerprint, three reports hide a comment | `trust.spec.ts`, `words.test.ts`, `trust.test.ts` |
| Floods | Limits per visitor and per account, for the whole site, and a stop before storage is full | `search.test.ts`, `storage.test.ts` |
| Someone else's data | Every query names its owner; pages of the team answer 404 to others | `uploads.spec.ts` |

What is not in place: no virus scanner reads the uploads. A reviewer can look the
file's fingerprint up on VirusTotal. A full scan would send files to another
company, so that is the owner's decision.
