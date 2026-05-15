import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'

type GuestDetailsPageProps = {
  params: Promise<{ id: string }>
}

type Guest = {
  id: string
  first_name: string
  last_name: string | null
  phone: string
  guest_group: string | null
  invited_count: number
  expected_attendance_count: number | null
  meal_type: string | null
  meal_count: number | null
  table_number: number | null
  status: string
  actual_attendance_count: number | null
  whatsapp_send_status: string | null
  whatsapp_sent_at: string | null
  user_note: string | null
  guest_note: string | null
}

type GuestLog = {
  id: string
  action: string
  actor_type: string
  actor_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
}

const STATUS_LABELS: Record<string, string> = {
  to_send: 'לשליחה',
  coming: 'מגיע',
  not_coming: 'לא מגיע',
  maybe: 'אולי',
}

const WHATSAPP_LABELS: Record<string, string> = {
  not_sent: 'לא נשלח',
  sent: 'נשלח',
  failed: 'נכשל',
}

const ACTION_LABELS: Record<string, string> = {
  guest_created: 'אורח נוצר',
  guest_updated: 'אורח עודכן',
}

function formatStatus(status: string) {
  return STATUS_LABELS[status] ?? status
}

function formatWhatsAppStatus(status: string | null) {
  if (!status) return '—'
  return WHATSAPP_LABELS[status] ?? status
}

function formatDateTime(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleString('he-IL', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function formatAction(action: string) {
  return ACTION_LABELS[action] ?? action
}

function formatDisplayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-gray-100 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-900 sm:col-span-2">{children}</dd>
    </div>
  )
}

export default async function GuestDetailsPage({ params }: GuestDetailsPageProps) {
  const { id } = await params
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

  const { data: guest, error: guestError } = await supabase
    .from('guests')
    .select(
      'id, first_name, last_name, phone, guest_group, invited_count, expected_attendance_count, meal_type, meal_count, table_number, status, actual_attendance_count, whatsapp_send_status, whatsapp_sent_at, user_note, guest_note'
    )
    .eq('id', id)
    .eq('workspace_id', membership.workspace_id)
    .single()

  if (guestError || !guest) {
    notFound()
  }

  const guestData = guest as Guest
  const fullName = `${guestData.first_name} ${guestData.last_name ?? ''}`.trim()

  const { data: logs } = await supabase
    .from('guest_logs')
    .select('id, action, actor_type, actor_id, old_value, new_value, created_at')
    .eq('guest_id', id)
    .eq('workspace_id', membership.workspace_id)
    .order('created_at', { ascending: false })

  const guestLogs = (logs ?? []) as GuestLog[]

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10" dir="rtl">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-gray-600 underline decoration-gray-400 underline-offset-2 hover:text-gray-900"
          >
            → חזרה ללוח הבקרה
          </Link>
          <Link
            href={`/guests/${id}/edit`}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            עריכה
          </Link>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-2xl font-semibold text-gray-900">{fullName}</h1>
          <p className="mt-1 text-sm text-gray-600">פרטי אורח</p>

          <dl className="mt-6">
            <DetailRow label="שם">{guestData.first_name}</DetailRow>
            <DetailRow label="משפחה">{formatDisplayValue(guestData.last_name)}</DetailRow>
            <DetailRow label="טלפון">
              <span dir="ltr" className="inline-block">
                {guestData.phone}
              </span>
            </DetailRow>
            <DetailRow label="קבוצה">{formatDisplayValue(guestData.guest_group)}</DetailRow>
            <DetailRow label="כמה אנשים מוזמנים">{guestData.invited_count}</DetailRow>
            <DetailRow label="צפי הגעה">
              {formatDisplayValue(guestData.expected_attendance_count)}
            </DetailRow>
            <DetailRow label="סוג מנה">{formatDisplayValue(guestData.meal_type)}</DetailRow>
            <DetailRow label="כמות מנות">{formatDisplayValue(guestData.meal_count)}</DetailRow>
            <DetailRow label="מספר שולחן">{formatDisplayValue(guestData.table_number)}</DetailRow>
            <DetailRow label="סטטוס">{formatStatus(guestData.status)}</DetailRow>
            <DetailRow label="הגעה בפועל">
              {formatDisplayValue(guestData.actual_attendance_count)}
            </DetailRow>
            <DetailRow label="סטטוס וואטסאפ">
              {formatWhatsAppStatus(guestData.whatsapp_send_status)}
            </DetailRow>
            <DetailRow label="נשלח בוואטסאפ">
              {formatDateTime(guestData.whatsapp_sent_at)}
            </DetailRow>
            <DetailRow label="הערה">{formatDisplayValue(guestData.user_note)}</DetailRow>
            <DetailRow label="הערת אורח">{formatDisplayValue(guestData.guest_note)}</DetailRow>
          </dl>
        </div>

        <section className="mt-8 rounded-2xl bg-white p-8 shadow">
          <h2 className="text-xl font-semibold text-gray-900">היסטוריית פעולות</h2>
          <p className="mt-1 text-sm text-gray-600">רשימת שינויים ופעולות עבור אורח זה.</p>

          {guestLogs.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600">
              אין רשומות עדיין.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-gray-200">
              {guestLogs.map((log) => (
                <li key={log.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-gray-900">{formatAction(log.action)}</p>
                    <time className="text-sm text-gray-500" dateTime={log.created_at}>
                      {formatDateTime(log.created_at)}
                    </time>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    מבצע: {log.actor_type}
                    {log.actor_id ? ` · ${log.actor_id}` : ''}
                  </p>
                  {(log.old_value || log.new_value) && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {log.old_value && (
                        <pre className="overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                          {JSON.stringify(log.old_value, null, 2)}
                        </pre>
                      )}
                      {log.new_value && (
                        <pre className="overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                          {JSON.stringify(log.new_value, null, 2)}
                        </pre>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
