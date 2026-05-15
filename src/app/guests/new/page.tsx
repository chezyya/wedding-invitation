import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type NewGuestPageProps = {
  searchParams?: Promise<{ error?: string }>
}

const STATUS_OPTIONS = [
  { value: 'to_send', label: 'לשליחה' },
  { value: 'coming', label: 'מגיע' },
  { value: 'not_coming', label: 'לא מגיע' },
  { value: 'maybe', label: 'אולי' },
] as const

const inputClassName =
  'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900'

function parseOptionalInt(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number.parseInt(trimmed, 10)
  return Number.isNaN(parsed) ? null : parsed
}

async function createGuest(formData: FormData) {
  'use server'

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

  const workspaceId = membership.workspace_id

  const firstName = String(formData.get('first_name') ?? '').trim()
  const lastName = String(formData.get('last_name') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const guestGroup = String(formData.get('guest_group') ?? '').trim()
  const invitedCountRaw = String(formData.get('invited_count') ?? '1').trim()
  const expectedAttendanceRaw = String(formData.get('expected_attendance_count') ?? '').trim()
  const mealType = String(formData.get('meal_type') ?? '').trim()
  const mealCountRaw = String(formData.get('meal_count') ?? '').trim()
  const tableNumberRaw = String(formData.get('table_number') ?? '').trim()
  const status = String(formData.get('status') ?? 'to_send').trim()
  const userNote = String(formData.get('user_note') ?? '').trim()

  if (!firstName) {
    redirect('/guests/new?error=' + encodeURIComponent('שם הוא שדה חובה.'))
  }
  if (!phone) {
    redirect('/guests/new?error=' + encodeURIComponent('טלפון הוא שדה חובה.'))
  }

  const invitedCount = Number.parseInt(invitedCountRaw, 10)
  if (Number.isNaN(invitedCount) || invitedCount < 1) {
    redirect(
      '/guests/new?error=' + encodeURIComponent('יש להזין מספר מוזמנים תקין (לפחות 1).')
    )
  }

  const expectedAttendanceCount = parseOptionalInt(expectedAttendanceRaw)
  if (expectedAttendanceRaw !== '' && expectedAttendanceCount === null) {
    redirect('/guests/new?error=' + encodeURIComponent('צפי הגעה אינו תקין.'))
  }

  const mealCount = parseOptionalInt(mealCountRaw)
  if (mealCountRaw !== '' && mealCount === null) {
    redirect('/guests/new?error=' + encodeURIComponent('כמות מנות אינה תקינה.'))
  }

  const tableNumber = parseOptionalInt(tableNumberRaw)
  if (tableNumberRaw !== '' && tableNumber === null) {
    redirect('/guests/new?error=' + encodeURIComponent('מספר שולחן אינו תקין.'))
  }

  const validStatuses = STATUS_OPTIONS.map((o) => o.value)
  if (!validStatuses.includes(status as (typeof validStatuses)[number])) {
    redirect('/guests/new?error=' + encodeURIComponent('סטטוס לא תקין.'))
  }

  const guestPayload = {
    workspace_id: workspaceId,
    created_by: user.id,
    first_name: firstName,
    last_name: lastName || null,
    phone,
    guest_group: guestGroup || null,
    invited_count: invitedCount,
    expected_attendance_count: expectedAttendanceCount,
    meal_type: mealType || null,
    meal_count: mealCount,
    table_number: tableNumber,
    status,
    user_note: userNote || null,
    whatsapp_send_status: 'not_sent',
  }

  const { data: guest, error: guestError } = await supabase
    .from('guests')
    .insert(guestPayload)
    .select('id')
    .single()

  if (guestError || !guest) {
    redirect(
      '/guests/new?error=' +
        encodeURIComponent(guestError?.message ?? 'לא ניתן ליצור אורח.')
    )
  }

  const { error: logError } = await supabase.from('guest_logs').insert({
    workspace_id: workspaceId,
    guest_id: guest.id,
    actor_type: 'user',
    actor_id: user.id,
    action: 'guest_created',
    new_value: {
      first_name: firstName,
      last_name: lastName || null,
      phone,
      guest_group: guestGroup || null,
      invited_count: invitedCount,
      expected_attendance_count: expectedAttendanceCount,
      meal_type: mealType || null,
      meal_count: mealCount,
      table_number: tableNumber,
      status,
      user_note: userNote || null,
      whatsapp_send_status: 'not_sent',
    },
  })

  if (logError) {
    await supabase.from('guests').delete().eq('id', guest.id)
    redirect(
      '/guests/new?error=' +
        encodeURIComponent(logError.message ?? 'לא ניתן לרשום את הפעולה.')
    )
  }

  redirect('/dashboard')
}

export default async function NewGuestPage({ searchParams }: NewGuestPageProps) {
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
    <main className="min-h-screen bg-gray-50 px-6 py-10" dir="rtl">
      <div className="mx-auto max-w-lg">
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-gray-600 underline decoration-gray-400 underline-offset-2 hover:text-gray-900"
          >
            → חזרה ללוח הבקרה
          </Link>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-2xl font-semibold text-gray-900">אורח חדש</h1>
          <p className="mt-2 text-sm text-gray-600">הוסיפו אורח חדש לרשימת האורחים.</p>

          {errorMessage && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
          )}

          <form action={createGuest} className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                  שם <span className="text-red-600">*</span>
                </label>
                <input
                  id="first_name"
                  name="first_name"
                  type="text"
                  required
                  autoComplete="given-name"
                  className={inputClassName}
                />
              </div>

              <div>
                <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                  משפחה
                </label>
                <input
                  id="last_name"
                  name="last_name"
                  type="text"
                  autoComplete="family-name"
                  className={inputClassName}
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                טלפון <span className="text-red-600">*</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                className={inputClassName}
                dir="ltr"
              />
            </div>

            <div>
              <label htmlFor="guest_group" className="block text-sm font-medium text-gray-700">
                קבוצה
              </label>
              <input id="guest_group" name="guest_group" type="text" className={inputClassName} />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="invited_count" className="block text-sm font-medium text-gray-700">
                  כמה אנשים מוזמנים <span className="text-red-600">*</span>
                </label>
                <input
                  id="invited_count"
                  name="invited_count"
                  type="number"
                  min={1}
                  defaultValue={1}
                  required
                  className={inputClassName}
                />
              </div>

              <div>
                <label
                  htmlFor="expected_attendance_count"
                  className="block text-sm font-medium text-gray-700"
                >
                  צפי הגעה
                </label>
                <input
                  id="expected_attendance_count"
                  name="expected_attendance_count"
                  type="number"
                  min={0}
                  className={inputClassName}
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="meal_type" className="block text-sm font-medium text-gray-700">
                  סוג מנה
                </label>
                <input id="meal_type" name="meal_type" type="text" className={inputClassName} />
              </div>

              <div>
                <label htmlFor="meal_count" className="block text-sm font-medium text-gray-700">
                  כמות מנות
                </label>
                <input
                  id="meal_count"
                  name="meal_count"
                  type="number"
                  min={0}
                  className={inputClassName}
                />
              </div>
            </div>

            <div>
              <label htmlFor="table_number" className="block text-sm font-medium text-gray-700">
                מספר שולחן
              </label>
              <input
                id="table_number"
                name="table_number"
                type="number"
                min={0}
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                סטטוס
              </label>
              <select
                id="status"
                name="status"
                defaultValue="to_send"
                className={inputClassName}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="user_note" className="block text-sm font-medium text-gray-700">
                הערה
              </label>
              <textarea
                id="user_note"
                name="user_note"
                rows={4}
                className={`${inputClassName} resize-y`}
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
              <Link
                href="/dashboard"
                className="inline-flex justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 sm:order-1"
              >
                ביטול
              </Link>
              <button
                type="submit"
                className="inline-flex justify-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white sm:order-2"
              >
                שמירה
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}
