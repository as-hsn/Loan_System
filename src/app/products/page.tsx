import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ProductsView } from "../../components/ProductsView";
import {
  createApplicationRepository,
  getApplicationStorageMode,
} from "../../db/application-repository";
import { auth } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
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
    <ProductsView
      recordsCount={visibleRecords.length}
      referredCount={
        visibleRecords.filter(
          (record) => record.result.decision === "Refer to Underwriter",
        ).length
      }
      role={role}
      userName={session.user.name}
      storageMode={getApplicationStorageMode()}
    />
  );
}