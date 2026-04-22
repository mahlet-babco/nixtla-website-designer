"use client";

import { useState, useRef, useCallback } from "react";
import {
  UserDetailModal,
  UsersTable,
  type UserRow,
  type UsersTableHandle,
} from "@/modules/admin";

export default function AdminUsersPage() {
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const tableRef = useRef<UsersTableHandle>(null);

  const handleSaved = useCallback(() => {
    tableRef.current?.refresh();
  }, []);

  return (
    <>
      <UsersTable ref={tableRef} onUserClick={setSelectedUser} />
      <UserDetailModal
        user={selectedUser}
        open={!!selectedUser}
        onOpenChange={(open: boolean) => {
          if (!open) setSelectedUser(null);
        }}
        onSaved={handleSaved}
      />
    </>
  );
}
