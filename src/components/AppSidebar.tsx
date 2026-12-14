"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Calculator,
  ChevronRight,
  ClipboardList,
  Landmark,
  LayoutGrid,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

interface AppSidebarProps {
  recordsCount: number;
  referredCount?: number;
  role: string;
  userName: string;
  onRunDemo?: () => void;
  demoBusy?: boolean;
}

const canManageDemo = (role: string) =>
  role === "Loan Officer" || role === "Underwriter";

export function AppSidebar({
  recordsCount,
  referredCount = 0,
  role,
  userName,
  onRunDemo,
  demoBusy = false,
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const staff = canManageDemo(role);

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <span className="brand-mark">
          <Activity size={21} />
        </span>
        <div>
          <strong>
            lending<span>lab</span>
          </strong>
          <small>LOAN ORIGINATION</small>
        </div>
      </Link>
      <div className="sidebar-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <button
          type="button"
          className={pathname === "/" ? "active" : ""}
          onClick={() => router.push("/")}
        >
          <LayoutGrid size={18} /> New Application
        </button>
        <button
          type="button"
          className={pathname === "/applications" ? "active" : ""}
          onClick={() => router.push("/applications")}
        >
          <ClipboardList size={18} /> Applications{" "}
          <span className="nav-count">{recordsCount}</span>
        </button>
        <button
          type="button"
          className={pathname === "/calculator" ? "active" : ""}
          onClick={() => router.push("/calculator")}
        >
          <Calculator size={18} /> EMI Calculator
        </button>
        <button
          type="button"
          className={pathname === "/referrals" ? "active" : ""}
          onClick={() => router.push("/referrals")}
        >
          <ShieldAlert size={18} /> Referrals{" "}
          {referredCount > 0 && (
            <span className="nav-count">{referredCount}</span>
          )}
        </button>
        <button
          type="button"
          className={pathname === "/products" ? "active" : ""}
          onClick={() => router.push("/products")}
        >
          <Landmark size={18} /> Loan Products
        </button>
      </nav>
      <div className="sidebar-bottom">
        {staff && onRunDemo && (
          <div className="sandbox-card">
            <span className="sandbox-icon">
              <Sparkles size={17} />
            </span>
            <strong>Repeatable demo</strong>
            <p>Seed one approved, one referred, and one declined case.</p>
            <button type="button" onClick={onRunDemo} disabled={demoBusy}>
              Run demo cases <ArrowRight size={15} />
            </button>
          </div>
        )}
        <Link className="sidebar-foot" href="/profile">
          <span className="avatar">{userName.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{userName}</strong>
            <small>{role}</small>
          </div>
          <ChevronRight size={15} />
        </Link>
      </div>
    </aside>
  );
}