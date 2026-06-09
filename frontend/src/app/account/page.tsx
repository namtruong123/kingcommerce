"use client";

import { useEffect, useState } from "react";
import { AccountProfile } from "@/components/account/AccountProfile";
import { AccountShell } from "@/components/account/AccountShell";
import { authService, type User } from "@/services/auth.service";

export default function AccountPage() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(authService.getCurrentUser());
  }, []);

  return (
    <AccountShell title="Tài khoản của tôi">
      <AccountProfile user={user} />
    </AccountShell>
  );
}
