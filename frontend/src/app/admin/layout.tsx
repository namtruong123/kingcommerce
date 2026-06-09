import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản trị - Huy Phát Electronics",
  description: "Trang quản trị dữ liệu bán hàng Huy Phát Electronics",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
