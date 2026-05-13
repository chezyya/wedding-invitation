import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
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
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single()

  if (membershipError || !membership) {
    redirect('/onboarding')
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id, name')
    .eq('id', membership.workspace_id)
    .single()

  if (workspaceError || !workspace) {
    redirect('/onboarding')
  }

  const { data: requests, error: requestsError } = await supabase
    .from('approval_requests')
    .select('id, title, status, amount, created_at')
    .eq('workspace_id', workspace.id)
    .order('created_at', { ascending: false })

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="rounded-2xl bg-white p-8 shadow">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Workspace</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900">
                {workspace.name}
              </h1>
              <p className="mt-2 text-gray-600">
                Welcome. This is your approval requests dashboard.
              </p>
            </div>

            <Link
              href="/requests/new"
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white"
            >
              Create approval request
            </Link>
          </div>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900">
              Approval requests
            </h2>

            {requestsError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {requestsError.message}
              </p>
            )}

            {!requestsError && (!requests || requests.length === 0) && (
              <div className="mt-4 rounded-xl border border-dashed border-gray-300 p-8 text-center">
                <p className="text-gray-600">No approval requests yet.</p>
              </div>
            )}

            {!requestsError && requests && requests.length > 0 && (
              <div className="mt-4 overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-100 text-gray-700">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {requests.map((request) => (
                      <tr key={request.id}>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {request.title}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {request.status}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {request.amount ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {new Date(request.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/requests/${request.id}`}
                            className="text-gray-900 underline"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}