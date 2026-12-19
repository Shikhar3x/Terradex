import { ClerkProvider } from '@clerk/nextjs'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { configured } from '@/lib/access'
import './globals.css'
const nunito = localFont({
  src: '../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2',
  variable: '--body-font',
  weight: '200 1000',
})
const fredoka = localFont({
  src: '../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2',
  variable: '--display-font',
  weight: '300 700',
})
const mono = localFont({
  src: '../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
  variable: '--mono',
  weight: '500',
  preload: false,
})
export const metadata: Metadata = {
  title: 'TerraDex · Your pocket encyclopedia',
  description: 'The world is yours to discover.',
  icons: { icon: '/globe.svg', apple: '/icon-192.png' },
}
export const viewport: Viewport = { themeColor: '#fff9ea', viewportFit: 'cover' }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[nunito.variable, fredoka.variable, mono.variable].join(' ')}>
      <body>
        {configured() ? (
          <ClerkProvider
            dynamic
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            signInFallbackRedirectUrl="/"
            signUpFallbackRedirectUrl="/"
            afterSignOutUrl="/sign-in"
            appearance={{
              variables: {
                colorPrimary: '#3d43ca',
                colorBackground: '#fffef8',
                fontFamily: 'var(--body-font)',
                borderRadius: '12px',
              },
              elements: {
                cardBox: 'account-box',
                headerTitle: 'account-title',
                formButtonPrimary: 'account-submit',
                socialButtonsBlockButton: 'account-social',
                formFieldInput: 'account-input',
                footer: 'account-footer',
              },
            }}
            localization={{
              signIn: { start: { title: 'Welcome back!', subtitle: 'Sign in to your field guide' } },
              signUp: {
                start: { title: 'Join the adventure!', subtitle: 'Create your TerraDex account' },
              },
            }}
          >
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
      </body>
    </html>
  )
}
