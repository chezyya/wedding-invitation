import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createWorkspace } from './actions'

type OnboardingPageProps = {
  searchParams?: Promise<{ error?: string }>
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/login')
  }

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (membership?.workspace_id) {
    redirect('/dashboard')
  }

  const params = searchParams ? await searchParams : undefined
  const errorMessage = params?.error

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-md">
        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-2xl font-semibold text-gray-900">Create your workspace</h1>
          <p className="mt-2 text-sm text-gray-600">
            Choose a name for your workspace. You can invite others later.
          </p>

          {errorMessage && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </p>
          )}

          <form action={createWorkspace} className="mt-6 space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Workspace name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="organization"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="e.g. Our wedding"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white"
            >
              Continue
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            <Link href="/login" className="text-gray-900 underline">
              Sign out
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
