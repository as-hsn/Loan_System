import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '../../../lib/auth'
import { ProfileForm } from '../../../components/ProfileForm'
import { createApplicationRepository, getApplicationStorageMode } from '../../../db/application-repository'

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/login')
  await createApplicationRepository().list()
  return <main className="profile-page"><ProfileForm name={session.user.name} email={session.user.email} role={String(session.user.role ?? 'Applicant')} storageMode={getApplicationStorageMode()}/></main>
}
