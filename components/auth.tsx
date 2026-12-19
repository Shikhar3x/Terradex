import { SignIn, SignUp, SignOutButton } from '@clerk/nextjs'
import { Brand } from './brand'
import { Loading } from './loading'
import { Button } from './ui/button'
import { configured } from '@/lib/access'
export function Login({
  register = false,
  restricted = false,
}: {
  register?: boolean
  restricted?: boolean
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
          ) : restricted ? (
            <div className="panel stack w-full max-w-md">
              <h2>Private field guide</h2>
              <p>This installation is restricted. Sign in with an account that has access.</p>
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
              fallback={<Loading variant="form" label="Opening sign-up" />}
            />
          ) : (
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              fallback={<Loading variant="form" label="Opening sign-in" />}
            />
          )}
        </div>
      </div>
    </main>
  )
}
