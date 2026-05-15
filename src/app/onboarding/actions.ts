'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createWorkspace(formData: FormData) {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/login')
  }

  const name = String(formData.get('name') ?? '').trim()
  if (!name) {
    redirect('/onboarding?error=' + encodeURIComponent('Workspace name is required.'))
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({ name, created_by: user.id })
    .select('id')
    .single()

  if (workspaceError || !workspace) {
    redirect(
      '/onboarding?error=' +
        encodeURIComponent(workspaceError?.message ?? 'Could not create workspace.')
    )
  }

  const { error: memberError } = await supabase.from('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: user.id,
    role: 'owner',
  })

  if (memberError) {
    redirect(
      '/onboarding?error=' +
        encodeURIComponent(memberError.message ?? 'Could not join workspace.')
    )
  }

  redirect('/dashboard')
}
