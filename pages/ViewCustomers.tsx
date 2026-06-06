"use client";

import { useState, useEffect } from "react";
import type { Customer, CustomerType, ConcernStatus } from "@/components/types";
import { ALL_CUSTOMERS, AVATAR_STYLES } from "@/components/data";
import { CustomerDetail } from "@/components/customers/CustomerDetail";
import { CustomerTable } from "@/components/customers/CustomerTable";
import { CreateContactModal } from "@/components/customers/CustomerModals";
import { Toast } from "@/components/shared/Toast";
import { CustomerTableSkeleton, CustomerDetailSkeleton } from "@/components/shared/LoadingScreen";
import { useRouter } from "next/navigation";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ViewCustomersProps {
  onNavigateToSupport?: (customerId: number) => void;
}

type ToastType = "success" | "error";

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ViewCustomers({ onNavigateToSupport }: ViewCustomersProps) {
  const [customers,  setCustomers]  = useState<Customer[]>(ALL_CUSTOMERS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast,      setToast]      = useState<{ type: ToastType; message: string } | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);

  useEffect(() => { const t = setTimeout(() => setIsLoading(false), 800); return () => clearTimeout(t); }, []);

  const selected = customers.find((c) => c.id === selectedId) ?? null;

  function handleUpdate(updated: Customer) {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function handleConcernStatusChange(concernId: string, status: ConcernStatus) {
    setCustomers((prev) =>
      prev.map((c) => ({ ...c, concerns: (c.concerns ?? []).map((cn) => cn.id === concernId ? { ...cn, status } : cn) }))
    );
  }

  function handleDelete(ids: number[]) {
    try {
      setCustomers((prev) => prev.filter((c) => !ids.includes(c.id)));
      setSelectedId(null);
      setToast({ type: "success", message: ids.length === 1 ? "Customer deleted successfully." : `${ids.length} customers deleted successfully.` });
    } catch {
      setToast({ type: "error", message: "Failed to delete. Please try again." });
    }
  }

  function handleCreate(data: Partial<Customer>): boolean {
    try {
      const firstname = (data.firstname ?? "").trim();
      const lastname  = (data.lastname  ?? "").trim();
      const email     = (data.email     ?? "").trim();
      if (!firstname || !lastname || !email) return false;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;

      const validTypes: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];
      const type: CustomerType = validTypes.includes(data.type as CustomerType) ? (data.type as CustomerType) : "active";

      setCustomers((prev) => [{
        id:           Date.now(),
        initials:     `${firstname[0]}${lastname[0]}`.toUpperCase(),
        avatarIndex:  Math.floor(Math.random() * AVATAR_STYLES.length),
        firstname, lastname, email,
        phone:        (data.phone    ?? "").trim(),
        location:     (data.location ?? "").trim(),
        type,
        status:       "active",
        created:      new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        openTickets:  0, totalOrders: 0, totalSpend: "₱0",
        orders: [], feedback: [], interactions: [], concerns: [],
      }, ...prev]);
      return true;
    } catch { return false; }
  }

  const router = useRouter();

  function handleNavigateToMarketing(customerId: number) {
    router.push(`/campaigns?customerId=${customerId}`);
  }

  // ── Detail view ──────────────────────────────────────────────────────────────
  if (selected) {
    return (
      <>
        <div className="-mx-4 -my-4 sm:-mx-6 sm:-my-6">
          {isLoading ? <CustomerDetailSkeleton /> : (
            <CustomerDetail customer={selected} onBack={() => setSelectedId(null)}
              onUpdate={handleUpdate} onConcernStatusChange={handleConcernStatusChange}
              onDelete={(id) => handleDelete([id])} onNavigateToSupport={onNavigateToSupport} onNavigateToMarketing={handleNavigateToMarketing} />
          )}
        </div>
        {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
      </>
    );
  }

  // ── List view ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="flex flex-col gap-5">
        <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Customer Profiles</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage customer accounts and contact information.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shadow-sm">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />
              <span className="hidden xs:inline">Create a contact</span><span className="xs:hidden">Create</span>
            </button>
          </div>
        </div>

        {isLoading ? <CustomerTableSkeleton /> : (
          <CustomerTable customers={customers} onSelect={(id) => setSelectedId(id)} onDelete={handleDelete} />
        )}
      </div>

      {showCreate && <CreateContactModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
    </>
  );
}