# Turning on Google sign-in

Sign-in stays off until these values exist. Nobody but Ben can create them.

1. Secure the Cloudflare account first: turn on two-factor sign-in and delete
   any API token you do not recognise.
2. In the Google Cloud console, create an OAuth client of type *Web application*
   with this redirect address:
   `https://blockatlas-k5t.pages.dev/api/auth/callback`
   (and later the same path on your own domain). The only scopes used are
   `openid` and `email`, which need no Google review.
3. In Cloudflare: Workers & Pages → blockatlas → Settings → Variables and
   Secrets, for **Production**:
   - `GOOGLE_CLIENT_ID` as text
   - `GOOGLE_CLIENT_SECRET` as a secret
   - `OWNER_EMAILS` as a secret, with the Google address that should be the owner
   Nothing else has to change: all words about uploads and accounts switch from
   "soon" to open by themselves.
4. Deploy again, open `/join`, and sign in. Your account becomes the owner.

Previews of pull requests have no sign-in, because their address changes.
