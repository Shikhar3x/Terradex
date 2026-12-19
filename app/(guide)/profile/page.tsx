'use client'
import { useState } from 'react'
import Link from 'next/link'
import { SignOutButton, useClerk } from '@clerk/nextjs'
import { Download, UserRound, LogOut, Columns2 } from 'lucide-react'
import { useGuide } from '@/components/shell'
import { Sticker } from '@/components/stickers'
import { Player, useVoices } from '@/components/voice'
import { narrators, narrator } from '@/lib/narrator'
import { Failure, Loading } from '@/components/common'
import { Button } from '@/components/ui/button'
import { api, message, useData } from '@/lib/client'
import { languages, modes, limits, type Settings, type Stats } from '@/lib/schema'
function Account() {
  const clerk = useClerk()
  return (
    <div className="actions wrapline">
      <Button variant="outline" onClick={() => clerk.openUserProfile()}>
        <UserRound />
        Manage account
      </Button>
      <SignOutButton>
        <Button variant="outline">
          <LogOut />
          Sign out
        </Button>
      </SignOutButton>
    </div>
  )
}
function SettingsForm({ initial }: { initial: Settings }) {
  const { updateSettings } = useGuide()
  const [s, set] = useState(initial),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [status, report] = useState('')
  const v = s.voicePreferences,
    voices = useVoices(s.language)
  function patch(p: Partial<Settings>) {
    report('')
    set({ ...s, ...p })
  }
  function voice(p: Partial<typeof v>) {
    patch({ voicePreferences: { ...v, ...p } })
  }
  async function save() {
    wait(true)
    fail('')
    try {
      updateSettings(await api<Settings>('settings', 'PATCH', s))
      report('Preferences saved')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <section className="stack">
      <h2>Guide preferences</h2>
      <fieldset disabled={busy} className="prefs">
        <label>
          AI language
          <select
            value={s.language}
            onChange={(e) =>
              patch({
                language: e.target.value as Settings['language'],
                voicePreferences: { ...v, voice: '' },
              })
            }
          >
            {languages.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Explanation mode
          <select
            value={s.explanationMode}
            onChange={(e) => patch({ explanationMode: e.target.value as Settings['explanationMode'] })}
          >
            {modes.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Voice
          <select
            value={narrator(v.voice, s.language)?.value || v.voice || 'device'}
            onChange={(e) => voice({ voice: e.target.value })}
          >
            {s.language === 'English' &&
              narrators.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.name}
                </option>
              ))}
            <option value="device">Best device voice</option>
            {voices.map((w) => (
              <option key={w.voiceURI} value={w.voiceURI}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Speaking speed · {v.speed}×
          <input
            type="range"
            min=".6"
            max="1.6"
            step=".1"
            value={v.speed}
            onChange={(e) => voice({ speed: +e.target.value })}
          />
        </label>
        <label>
          Theme
          <select
            value={s.theme}
            onChange={(e) => patch({ theme: e.target.value as Settings['theme'] })}
          >
            {['Light', 'Dark', 'System'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={v.automatic}
            onChange={(e) => voice({ automatic: e.target.checked })}
          />{' '}
          Narrate new discoveries
        </label>
      </fieldset>
      <Player
        key={s.language + v.voice + v.speed}
        preview={v}
        language={s.language}
        text={
          s.language === 'Hindi'
            ? 'नमस्ते! आज हम क्या खोजेंगे? चलो, अपने आसपास की दुनिया को जानें।'
            : 'Hello, explorer! What will you discover today? Let’s take a closer look.'
        }
      />
      <p>
        {narrator(v.voice, s.language)
          ? 'Piper creates speech on this device. The first play downloads about 92 MB, including a 63 MB voice. Choose a device voice for a smaller download.'
          : 'Available voices depend on this device.'}{' '}
        Saved narrations keep their original language.
      </p>
      {error && <Failure error={error} />}
      <div className="actions">
        <Button disabled={busy} onClick={save}>
          Save preferences
        </Button>
        <span role="status">{status}</span>
      </div>
    </section>
  )
}
export default function Profile() {
  const { signed, missing, name, settings, ready, problem, refresh } = useGuide()
  const { data, error, reload } = useData<Stats>(signed ? 'stats' : null)
  return (
    <div className="reading stack">
      <h1 className="page-title">
        <Sticker subject="Other" />
        {name ? name + '’s profile' : 'Profile & settings'}
      </h1>
      {missing.length > 0 && (
        <div className="panel stack">
          <h2>Set up private access</h2>
          <p>
            Copy .env.example to .env.local, add the missing values below and restart TerraDex. Follow
            the README for Clerk, Atlas and OpenAI setup.
          </p>
          {missing.map((k) => (
            <code key={k}>{k}</code>
          ))}
          <p>Camera previews stay on this device. Identification requires a configured account.</p>
        </div>
      )}
      {signed && (
        <>
          <Account />
          {problem ? (
            <Failure error={problem} retry={refresh} />
          ) : ready ? (
            <SettingsForm initial={settings} />
          ) : (
            <Loading variant="compact" label="Loading preferences" />
          )}
          {error ? (
            <Failure error={error} retry={reload} />
          ) : (
            data && (
              <section className="stack">
                <h2>Today’s usage</h2>
                {(Object.keys(limits) as (keyof typeof limits)[]).map((k, i) => (
                  <div className="actions justify-between" key={k}>
                    {['Image analyses', 'Questions & comparisons', 'Voice transcriptions'][i]}
                    <b>
                      {data.usage[k]} / {limits[k]}
                    </b>
                  </div>
                ))}
                <p>
                  Resets at midnight UTC. Each submitted AI attempt counts, including object selection.
                </p>
              </section>
            )
          )}
          <section className="stack">
            <h2>Your data</h2>
            <p>
              Export your settings, discoveries, notes and conversations as JSON. Photos are excluded.
              Delete a discovery from its page to remove all associated data.
            </p>
            <a href="/api/export" download className="more">
              <Download />
              Export data
            </a>
          </section>
        </>
      )}
      <section className="stack">
        <h2>Privacy</h2>
        <p>
          Submitted photos, questions and recordings are sent to OpenAI. For context, the guide sends
          the saved analysis and up to ten recent messages. Audio isn’t stored in your collection. Piper
          processes narration locally and downloads public English voice models from Hugging Face.
          Device speech services may process spoken text. Notes and optional location stay in your
          private account.
        </p>
        <Link className="more" href="/compare">
          <Columns2 />
          Compare discoveries
        </Link>
      </section>
    </div>
  )
}
