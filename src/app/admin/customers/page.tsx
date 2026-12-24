'use client';

import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatDateShort } from '@/lib/utils';

interface CustomerRow {
  id: string;
  email: string;
  name: string;
  role: string;
  orderCount: number;
  totalSpentCents: number;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const { user } = useAuth();
  const { format } = useCurrency();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/customers');
    const data = await res.json();
    setCustomers(data.customers || []);
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (id: string, role: string) => {
    setError('');
    const res = await fetch(`/api/admin/customers/${id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not update role.');
      return;
    }
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="label-micro">Access Control & CRM</p>
        <h1 className="mt-1 text-3xl font-medium tracking-editorial">Customers & Roles.</h1>
        <p className="mt-1 text-xs text-noir-muted">
          Manage collector profiles and RBAC permissions. Self-demotion safeguard is enforced server-side.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-black bg-white px-4 py-3 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-black/8 bg-white p-6 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="hairline-b text-[10px] uppercase tracking-[0.12em] text-noir-muted">
              <th className="py-3 font-medium">User</th>
              <th className="py-3 font-medium">Joined</th>
              <th className="py-3 font-medium">Orders</th>
              <th className="py-3 font-medium">Lifetime Spent</th>
              <th className="py-3 font-medium text-right">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/6">
            {customers.map((c) => {
              const isSelf = c.id === user?.id;
              return (
                <tr key={c.id} className="hover:bg-noir-surfaceAlt">
                  <td className="py-3.5">
                    <p className="font-medium text-noir-ink flex items-center gap-1.5">
                      {c.name}
                      {isSelf && <span className="text-[10px] text-noir-muted">(You)</span>}
                    </p>
                    <p className="text-xs text-noir-muted">{c.email}</p>
                  </td>
                  <td className="py-3.5 text-xs text-noir-muted">{formatDateShort(c.createdAt)}</td>
                  <td className="py-3.5 text-xs">{c.orderCount}</td>
                  <td className="py-3.5 font-medium">{format(c.totalSpentCents)}</td>
                  <td className="py-3.5 text-right">
                    {user?.role === 'ADMIN' ? (
                      <select
                        disabled={isSelf}
                        value={c.role}
                        onChange={(e) => changeRole(c.id, e.target.value)}
                        className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-medium disabled:opacity-50"
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="STAFF">STAFF</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-noir-surface px-2.5 py-1 text-[11px] font-medium">
                        <Shield className="h-3 w-3" /> {c.role}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
