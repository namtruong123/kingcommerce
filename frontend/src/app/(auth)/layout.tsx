import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị - Huy Phát Electronics",
  description: "Đăng nhập trang quản trị Huy Phát Electronics",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
