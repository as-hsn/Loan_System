'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, LogOut, Save } from 'lucide-react'
import { authClient } from '../lib/auth-client'

export function ProfileForm({ name, email, role, storageMode }: { name: string; email: string; role: string; storageMode: 'mongo' | 'local' }) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    const data = new FormData(event.currentTarget)
    try {
      const result = await authClient.updateUser({ name: String(data.get('name')).trim() })
      setMessage(result.error ? 'Unable to update your profile.' : 'Profile updated.')
      if (!result.error) router.refresh()
    } catch {
      setMessage('The profile service is unavailable. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setPasswordMessage('')
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      const result = await authClient.changePassword({ currentPassword: String(data.get('currentPassword')), newPassword: String(data.get('newPassword')), revokeOtherSessions: true })
      if (result.error) { setPasswordMessage('Unable to change password. Check the current password and requirements.'); return }
      form.reset()
      setPasswordMessage('Password changed. Other sessions have been signed out.')
    } catch {
      setPasswordMessage('The password service is unavailable. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return <section className="profile-card"><Link className="text-link" href="/"><ArrowLeft size={15}/> Back to workspace</Link><span className="eyebrow">ACCOUNT</span><h1>Your profile</h1><p className="storage-profile">Storage: <strong>{storageMode === 'mongo' ? 'MongoDB Atlas' : 'Local Preview Mode'}</strong></p><p>Manage your account details and see your current workspace role.</p><form onSubmit={save} className="auth-fields"><label className="field">Full name<input name="name" required maxLength={100} defaultValue={name}/></label><label className="field">Email<input value={email} readOnly/></label><div className="role-context"><span className="eyebrow">WORKSPACE ROLE</span><strong>{role}</strong><p>Role assignments are managed by a trusted administrator.</p></div>{message && <p role="status" className="profile-feedback">{message}</p>}<button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save profile'} <Save size={16}/></button></form><form onSubmit={changePassword} className="auth-fields profile-password-form"><span className="eyebrow">SECURITY</span><h2>Change password</h2><label className="field">Current password<input name="currentPassword" type="password" required autoComplete="current-password"/></label><label className="field">New password<input name="newPassword" type="password" required minLength={10} autoComplete="new-password"/></label>{passwordMessage && <p role="status" className="profile-feedback">{passwordMessage}</p>}<button className="outline-button" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></form><button className="outline-button profile-signout" onClick={async () => { await authClient.signOut(); router.replace('/login'); router.refresh() }}><LogOut size={15}/> Sign out</button></section>
}
