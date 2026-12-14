import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ReferralsView } from "../../components/ReferralsView";
import {
  createApplicationRepository,
  getApplicationStorageMode,
} from "../../db/application-repository";
import { auth } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const role = String(session.user.role ?? "Applicant");
  const repository = createApplicationRepository();
  const allRecords = await repository.list();
  const visibleRecords =
    role === "Applicant"
      ? allRecords.filter((record) => record.ownerId === session.user.id)
      : allRecords;

  return (
    <ReferralsView
      initialRecords={visibleRecords}
      role={role}
      userName={session.user.name}
      storageMode={getApplicationStorageMode()}
    />
  );
}