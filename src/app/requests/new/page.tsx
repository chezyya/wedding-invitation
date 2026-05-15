import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createApprovalRequest } from './actions'

type NewRequestPageProps = {
  searchParams?: Promise<{ error?: string }>
}

export default async function NewApprovalRequestPage({ searchParams }: NewRequestPageProps) {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/login')
  }

  const { data: membership, error: membershipError } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .single()

  if (membershipError || !membership) {
    redirect('/onboarding')
  }

  const params = searchParams ? await searchParams : undefined
  const errorMessage = params?.error

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-gray-600 underline decoration-gray-400 underline-offset-2 hover:text-gray-900"
          >
            ← Back to dashboard
          </Link>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-2xl font-semibold text-gray-900">New approval request</h1>
          <p className="mt-2 text-sm text-gray-600">
            Add the request details and the guest who should receive the approval message.
          </p>

          {errorMessage && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
          )}

          <form action={createApprovalRequest} className="mt-6 space-y-5">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="Short summary"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="Optional details"
              />
            </div>

            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                Amount
              </label>
              <input
                id="amount"
                name="amount"
                type="number"
                min={0}
                step="0.01"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="Leave blank if not applicable"
              />
            </div>

            <div className="border-t border-gray-200 pt-5">
              <p className="text-sm font-medium text-gray-900">Guest (recipient)</p>
              <p className="mt-1 text-xs text-gray-500">Who will receive the approval request.</p>
            </div>

            <div>
              <label htmlFor="guest_name" className="block text-sm font-medium text-gray-700">
                Guest name
              </label>
              <input
                id="guest_name"
                name="guest_name"
                type="text"
                required
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="Full name"
              />
            </div>

            <div>
              <label htmlFor="guest_phone" className="block text-sm font-medium text-gray-700">
                Guest phone
              </label>
              <input
                id="guest_phone"
                name="guest_phone"
                type="tel"
                required
                autoComplete="tel"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
                placeholder="+1 …"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
              <Link
                href="/dashboard"
                className="inline-flex justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 sm:order-1"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex justify-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white sm:order-2"
              >
                Create request
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}
