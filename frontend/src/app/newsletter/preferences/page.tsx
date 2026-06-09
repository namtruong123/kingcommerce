import { Footer, Navbar } from "@/components/layout";
import { NewsletterPreferenceCenter, NewsletterSubscribeForm } from "@/components/newsletter";

export default function NewsletterPreferencesPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-950">
      <Navbar />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:grid-cols-[minmax(0,1fr)_380px] md:px-6 md:py-12">
        <NewsletterPreferenceCenter />
        <aside className="space-y-4">
          <NewsletterSubscribeForm />
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-950">Cam kết dữ liệu</p>
            <p className="mt-2 text-sm font-medium leading-7 text-slate-500">
              Huy Phát chỉ dùng thông tin để tư vấn, báo giá, gửi ưu đãi và hỗ trợ đơn hàng. Anh/chị có thể cập nhật hoặc hủy đăng ký bất cứ lúc nào.
            </p>
          </div>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
