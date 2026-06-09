"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Address, CreateAddressDto } from "@/types/address";

const emptyForm: CreateAddressDto = {
  fullName: "",
  phoneNumber: "",
  province: "",
  district: "",
  ward: "",
  addressLine: "",
  isDefault: false,
};

export function AddAddressModal({
  address,
  isOpen,
  isSaving,
  onClose,
  onSubmit,
}: {
  address?: Address | null;
  isOpen: boolean;
  isSaving?: boolean;
  onClose: () => void;
  onSubmit: (data: CreateAddressDto) => Promise<void> | void;
}) {
  const [form, setForm] = useState<CreateAddressDto>(emptyForm);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      address
        ? {
            fullName: address.fullName,
            phoneNumber: address.phoneNumber,
            province: address.province,
            district: address.district,
            ward: address.ward,
            addressLine: address.addressLine,
            isDefault: address.isDefault,
          }
        : emptyForm
    );
  }, [address, isOpen]);

  if (!isOpen) return null;

  const update = (key: keyof CreateAddressDto, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-6 sm:items-center">
      <form
        className="max-h-[calc(100vh-3rem)] w-full max-w-2xl overflow-y-auto rounded-md bg-white shadow-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          await onSubmit(form);
        }}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-black text-slate-950">{address ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">Thông tin này sẽ được dùng cho thanh toán và giao hàng.</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-md border border-slate-200">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 p-5 md:grid-cols-2">
          <Field label="Họ tên" value={form.fullName} onChange={(value) => update("fullName", value)} />
          <Field label="Số điện thoại" value={form.phoneNumber} onChange={(value) => update("phoneNumber", value)} />
          <Field label="Tỉnh/Thành phố" value={form.province} onChange={(value) => update("province", value)} />
          <Field label="Quận/Huyện" value={form.district} onChange={(value) => update("district", value)} />
          <Field label="Phường/Xã" value={form.ward} onChange={(value) => update("ward", value)} />
          <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.isDefault)}
              onChange={(event) => update("isDefault", event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Đặt làm địa chỉ mặc định
          </label>
          <label className="md:col-span-2">
            <span className="text-sm font-extrabold text-slate-700">Địa chỉ cụ thể</span>
            <textarea
              required
              value={form.addressLine}
              onChange={(event) => update("addressLine", event.target.value)}
              rows={3}
              className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-[#4169e1]"
            />
          </label>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 rounded-md border border-slate-200 px-4 text-sm font-extrabold text-slate-700">
            Hủy
          </button>
          <button type="submit" disabled={isSaving} className="h-10 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white disabled:opacity-60">
            {isSaving ? "Đang lưu..." : "Lưu địa chỉ"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      <span className="text-sm font-extrabold text-slate-700">{label}</span>
      <input
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none transition focus:border-[#4169e1]"
      />
    </label>
  );
}
