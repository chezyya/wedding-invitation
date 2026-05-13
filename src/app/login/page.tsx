'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<'signin' | 'signup' | null>(null)

  async function handleSignIn() {
    setPending('signin')
    setInfo('')
    setError('')

    const supabase = createClient()
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      setError(signInError.message || String(signInError))
      setPending(null)
      return
    }

    if (data.session) {
      router.refresh()
      router.push('/onboarding')
      return
    }

    setError('Sign in did not return a session. Check your Supabase auth settings.')
    setPending(null)
  }

  async function handleSignUp() {
    setPending('signup')
    setInfo('')
    setError('')

    const supabase = createClient()
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    })

    if (signUpError) {
      setError(signUpError.message || String(signUpError))
      setPending(null)
      return
    }

    if (data.session) {
      router.refresh()
      router.push('/onboarding')
      return
    }

    setInfo(
      'Account created. If your project requires email confirmation, verify your inbox before signing in — otherwise you can sign in now.'
    )
    setPending(null)
  }

  const loading = pending !== null

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-semibold text-gray-900">Sign in</h1>
        <p className="mt-2 text-sm text-gray-600">
          Use your email and password for local development (no magic link).
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void handleSignIn()
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900 disabled:opacity-60"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900 disabled:opacity-60"
              placeholder="••••••••"
            />
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gray-900 px-4 py-2 font-medium text-white disabled:opacity-60"
            >
              {pending === 'signin' ? 'Signing in...' : 'Sign in'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleSignUp()}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-900 disabled:opacity-60"
            >
              {pending === 'signup' ? 'Creating account...' : 'Create account'}
            </button>
          </div>
        </form>

        {info && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{info}</p>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
      </div>
    </main>
  )
}
