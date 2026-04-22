"use client";

import {
  useState,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from "react";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { getAccessToken } from "@/shared/lib/admin-utils";

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  created_at: string;
  updated_at: string | null;
  status: string | null;
  hubspot_id: string | null;
  job_position: string | null;
  intended_use: string | null;
  team: {
    teamId: string;
    teamName: string;
    rateLimitMonth: number;
    rateLimitMinute: number;
    permissions: string;
  } | null;
}

interface UsersResponse {
  users: UserRow[];
  total: number;
  page: number;
  limit: number;
}

type SortColumn = "email" | "name" | "created_at";
type SortOrder = "asc" | "desc";

interface UsersTableProps {
  onUserClick: (user: UserRow) => void;
}

export interface UsersTableHandle {
  refresh: () => void;
}

export type { UserRow };

function SortIcon({ active, order }: { active: boolean; order: SortOrder }) {
  if (!active) return <ChevronsUpDown className="h-3 w-3 opacity-30" />;
  return order === "asc" ? (
    <ChevronUp className="h-3 w-3" />
  ) : (
    <ChevronDown className="h-3 w-3" />
  );
}

export const UsersTable = forwardRef<UsersTableHandle, UsersTableProps>(
  function UsersTable({ onUserClick }, ref) {
    const [data, setData] = useState<UsersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState<SortColumn>("created_at");
    const [order, setOrder] = useState<SortOrder>("desc");
    const limit = 25;

    useEffect(() => {
      const timer = setTimeout(() => {
        setDebouncedSearch(search);
        setPage(1);
      }, 300);
      return () => clearTimeout(timer);
    }, [search]);

    const fetchUsers = useCallback(async () => {
      setLoading(true);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Not authenticated");
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          sort,
          order,
        });
        if (debouncedSearch) params.set("search", debouncedSearch);
        const res = await fetch(`/api/admin/users?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch");
        setData(await res.json());
      } catch (err) {
        console.error("Failed to fetch users:", err);
      } finally {
        setLoading(false);
      }
    }, [page, sort, order, debouncedSearch]);

    useEffect(() => {
      fetchUsers();
    }, [fetchUsers]);

    useImperativeHandle(ref, () => ({ refresh: fetchUsers }), [fetchUsers]);

    const handleSort = (col: SortColumn) => {
      if (sort === col) setOrder(order === "asc" ? "desc" : "asc");
      else {
        setSort(col);
        setOrder("asc");
      }
      setPage(1);
    };

    const totalPages = data ? Math.ceil(data.total / limit) : 0;

    return (
      <div className="flex flex-col h-[calc(100vh-7rem)]">
        {/* Search */}
        <div className="flex justify-between items-center shrink-0 pb-4">
          <h2 className="text-2xl font-semibold">Users</h2>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <Input
              placeholder="Search by email or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 min-h-0 overflow-auto not-prose">
          <table className="table-fixed">
            <colgroup>
              <col className="w-[30%]" />
              <col className="w-[25%]" />
              <col className="w-[25%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="text-left">
                  <button
                    onClick={() => handleSort("email")}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    / Email <SortIcon active={sort === "email"} order={order} />
                  </button>
                </th>
                <th className="text-left">
                  <button
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    / Name <SortIcon active={sort === "name"} order={order} />
                  </button>
                </th>
                <th className="text-left">/ Company</th>
                <th className="text-left">
                  <button
                    onClick={() => handleSort("created_at")}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    / Created{" "}
                    <SortIcon active={sort === "created_at"} order={order} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {[1, 2, 3, 4].map((j) => (
                      <td key={j} className="text-left">
                        <div className="h-4 bg-surface animate-pulse w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data?.users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-ink-muted">
                    No users found
                  </td>
                </tr>
              ) : (
                data?.users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => onUserClick(user)}
                    className="hover:bg-hover cursor-pointer transition-colors"
                  >
                    <td className="text-left">
                      <div className="overflow-hidden text-ellipsis">
                        {user.email}
                      </div>
                    </td>
                    <td className="text-left">
                      {user.name || <span className="text-ink-muted">–</span>}
                    </td>
                    <td className="text-left">
                      {user.company || (
                        <span className="text-ink-muted">–</span>
                      )}
                    </td>
                    <td className="text-left">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between shrink-0 pt-4">
          <p className="text-sm text-ink">{data?.total ?? 0} users total</p>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-ink">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }
);
