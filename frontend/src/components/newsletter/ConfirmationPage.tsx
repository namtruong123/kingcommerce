import Link from "next/link";
import { CheckCircle2, MailCheck, RefreshCw, Settings } from "lucide-react";

export function NewsletterConfirmationPage() {
  return (
    <div className="mx-auto max-w-3xl rounded-[32px] border border-slate-200 bg-white p-6 text-center shadow-[0_28px_80px_rgba(15,23,42,0.10)] md:p-10">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-[28px] bg-emerald-50 text-emerald-600">
        <MailCheck className="h-10 w-10" />
      </div>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#4169e1]">Newsletter confirmed</p>
      <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Đăng ký đã được ghi nhận</h1>
      <p className="mx-auto mt-3 max-w-xl text-sm font-medium leading-7 text-slate-500">
        Huy Phát sẽ gửi thông tin báo giá, sản phẩm mới và ưu đãi phù hợp. Anh/chị có thể cập nhật tùy chọn nhận email bất cứ lúc nào.
      </p>

      <div className="mt-7 grid gap-3 rounded-2xl bg-slate-50 p-4 text-left">
        {[
          "Thông tin đăng ký đã được lưu vào hệ thống subscriber.",
          "Nếu chưa thấy email xác nhận, vui lòng kiểm tra hộp thư rác hoặc thử gửi lại.",
          "Mỗi email đều có liên kết hủy đăng ký để anh/chị chủ động quản lý.",
        ].map((item) => (
          <div key={item} className="flex gap-2 text-sm font-semibold leading-6 text-slate-600">
            <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
            {item}
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/newsletter/preferences" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#4169e1] px-5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">
          <Settings className="h-4 w-4" />
          Quản lý tùy chọn
        </Link>
        <Link href="/newsletter/confirmation" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 text-sm font-bold text-slate-700 transition hover:border-[#ff9418]/40 hover:text-[#ff9418]">
          <RefreshCw className="h-4 w-4" />
          Gửi lại xác nhận
        </Link>
      </div>
    </div>
  );
}
