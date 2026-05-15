'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createApprovalRequest(formData: FormData) {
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

  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const guestName = String(formData.get('guest_name') ?? '').trim()
  const guestPhone = String(formData.get('guest_phone') ?? '').trim()
  const amountRaw = String(formData.get('amount') ?? '').trim()

  if (!title) {
    redirect('/requests/new?error=' + encodeURIComponent('Title is required.'))
  }
  if (!guestName) {
    redirect('/requests/new?error=' + encodeURIComponent('Guest name is required.'))
  }
  if (!guestPhone) {
    redirect('/requests/new?error=' + encodeURIComponent('Guest phone is required.'))
  }

  let amount: number | null = null
  if (amountRaw !== '') {
    const parsed = Number.parseFloat(amountRaw)
    if (Number.isNaN(parsed) || parsed < 0) {
      redirect('/requests/new?error=' + encodeURIComponent('Enter a valid amount or leave it blank.'))
    }
    amount = parsed
  }

  const { data: requestRow, error: requestError } = await supabase
    .from('approval_requests')
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      title,
      description: description || null,
      amount,
      status: 'draft',
    })
    .select('id')
    .single()

  if (requestError || !requestRow) {
    redirect(
      '/requests/new?error=' +
        encodeURIComponent(requestError?.message ?? 'Could not create approval request.')
    )
  }

  const requestId = requestRow.id

  const { error: recipientError } = await supabase.from('approval_recipients').insert({
    workspace_id: workspaceId,
    request_id: requestId,
    name: guestName,
    phone: guestPhone,
    status: 'pending',
  })

  if (recipientError) {
    await supabase.from('approval_requests').delete().eq('id', requestId)
    redirect(
      '/requests/new?error=' +
        encodeURIComponent(recipientError.message ?? 'Could not add guest recipient.')
    )
  }

  const { error: auditError } = await supabase.from('audit_logs').insert({
    workspace_id: workspaceId,
    request_id: requestId,
    actor_type: 'user',
    actor_id: user.id,
    action: 'request_created',
    metadata: { guest_name: guestName, guest_phone: guestPhone },
  })

  if (auditError) {
    await supabase.from('approval_recipients').delete().eq('request_id', requestId)
    await supabase.from('approval_requests').delete().eq('id', requestId)
    redirect(
      '/requests/new?error=' +
        encodeURIComponent(auditError.message ?? 'Could not record audit log.')
    )
  }

  redirect('/dashboard')
}
