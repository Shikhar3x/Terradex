import { SignIn, SignUp, SignOutButton } from '@clerk/nextjs'
import { Brand } from './brand'
import { Button } from './ui/button'
import { configured } from '@/lib/access'
export function Login({
  register = false,
  deniedUserId,
}: {
  register?: boolean
  deniedUserId?: string
}) {
  return (
    <main className="login">
      <div className="login-frame">
        <section className="welcome">
          <Brand />
          <h1>
            The world is yours to <span>discover!</span>
          </h1>
          <div className="mascot" aria-hidden />
        </section>
        <div className="login-form">
          {!configured() ? (
            <p>Set both Clerk keys in .env.local and restart to enable sign-in.</p>
          ) : deniedUserId ? (
            <div className="panel stack w-full max-w-md">
              <h2>Account approval needed</h2>
              <p>
                You’re signed in. Share your Clerk user ID with the owner of this private guide to
                request access.
              </p>
              <label className="text-left">
                Your Clerk user ID
                <input className="mt-2 font-mono" value={deniedUserId} readOnly />
              </label>
              {process.env.NODE_ENV === 'development' && (
                <p className="text-left text-sm">
                  Running TerraDex locally? Add your ID to <code>TERRADEX_ALLOWED_USER_IDS</code> in{' '}
                  <code>.env.local</code>. Separate IDs with commas. Restart the dev server and check
                  access again.
                </p>
              )}
              <div className="actions wrapline justify-center">
                <form action="/" method="get">
                  <Button type="submit">Check access again</Button>
                </form>
                <SignOutButton>
                  <Button variant="outline">Sign out</Button>
                </SignOutButton>
              </div>
            </div>
          ) : register ? (
            <SignUp
              routing="path"
              path="/sign-up"
              signInUrl="/sign-in"
              fallback={<div className="loading">Opening sign-up…</div>}
            />
          ) : (
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              fallback={<div className="loading">Opening sign-in…</div>}
            />
          )}
        </div>
      </div>
    </main>
  )
}
