import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type Guest = {
  id: string
  first_name: string
  last_name: string | null
  phone: string | null
  guest_group: string | null
  invited_count: number | null
  status: string
  actual_attendance_count: number | null
  whatsapp_send_status: string | null
  table_number: number | null
  created_at: string
}

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    to_send: 'To send',
    coming: 'Coming',
    not_coming: 'Not coming',
    maybe: 'Maybe',
  }
  return labels[status] ?? status
}

function formatWhatsAppStatus(status: string | null) {
  if (!status) return '—'
  const labels: Record<string, string> = {
    pending: 'Pending',
    sent: 'Sent',
    failed: 'Failed',
    not_sent: 'Not sent',
  }
  return labels[status] ?? status
}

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

  const { data: guests, error: guestsError } = await supabase
    .from('guests')
    .select(
      'id, first_name, last_name, phone, guest_group, invited_count, status, actual_attendance_count, whatsapp_send_status, table_number, created_at'
    )
    .eq('workspace_id', workspace.id)
    .order('created_at', { ascending: false })

  const guestList = (guests ?? []) as Guest[]
  const totalGuests = guestList.length
  const toSend = guestList.filter((g) => g.status === 'to_send').length
  const coming = guestList.filter((g) => g.status === 'coming').length
  const notComing = guestList.filter((g) => g.status === 'not_coming').length
  const maybe = guestList.filter((g) => g.status === 'maybe').length

  const summaryCards = [
    { label: 'Total guests', value: totalGuests },
    { label: 'To send', value: toSend },
    { label: 'Coming', value: coming },
    { label: 'Not coming', value: notComing },
    { label: 'Maybe', value: maybe },
  ]

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-2xl bg-white p-8 shadow">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Workspace</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900">
                {workspace.name}
              </h1>
              <p className="mt-2 text-gray-600">
                Wedding guest list and RSVP overview.
              </p>
            </div>

            <Link
              href="/guests/new"
              className="shrink-0 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              Add guest
            </Link>
          </div>

          <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {summaryCards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-5"
              >
                <p className="text-sm font-medium text-gray-500">{card.label}</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {card.value}
                </p>
              </div>
            ))}
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900">Guests</h2>

            {guestsError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {guestsError.message}
              </p>
            )}

            {!guestsError && guestList.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed border-gray-300 p-8 text-center">
                <p className="text-gray-600">No guests yet.</p>
              </div>
            )}

            {!guestsError && guestList.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-gray-100 text-gray-700">
                    <tr>
                      <th className="px-4 py-3">Full name</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Group</th>
                      <th className="px-4 py-3">Invited count</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actual attendance count</th>
                      <th className="px-4 py-3">WhatsApp send status</th>
                      <th className="px-4 py-3">Table number</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {guestList.map((guest) => (
                      <tr key={guest.id}>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {`${guest.first_name} ${guest.last_name ?? ''}`.trim()}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {guest.phone ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {guest.guest_group ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {guest.invited_count ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {formatStatus(guest.status)}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {guest.actual_attendance_count ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {formatWhatsAppStatus(guest.whatsapp_send_status)}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {guest.table_number ?? '—'}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/guests/${guest.id}/edit`}
                            className="font-medium text-gray-900 underline decoration-gray-400 underline-offset-2 hover:text-gray-600"
                          >
                            Edit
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
