"use client";

import { MapPin, Pencil, Star, Trash2 } from "lucide-react";
import type { Address } from "@/types/address";

export function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  onEdit: (address: Address) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}) {
  return (
    <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-black text-slate-950">{address.fullName}</h3>
            {address.isDefault ? <span className="rounded-sm bg-emerald-50 px-2 py-1 text-xs font-extrabold text-emerald-700">Mặc định</span> : null}
          </div>
          <p className="mt-1 text-sm font-bold text-slate-500">{address.phoneNumber}</p>
        </div>
        <MapPin className="h-5 w-5 text-[#4169e1]" />
      </div>

      <p className="mt-3 text-sm font-semibold leading-6 text-slate-700">
        {address.addressLine}, {address.ward}, {address.district}, {address.province}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {!address.isDefault ? (
          <button type="button" onClick={() => onSetDefault(address.id)} className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-50 px-3 text-xs font-extrabold text-[#4169e1]">
            <Star className="h-3.5 w-3.5" />
            Đặt mặc định
          </button>
        ) : null}
        <button type="button" onClick={() => onEdit(address)} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-extrabold text-slate-700">
          <Pencil className="h-3.5 w-3.5" />
          Sửa
        </button>
        <button type="button" onClick={() => onDelete(address.id)} className="inline-flex h-9 items-center gap-2 rounded-md bg-red-50 px-3 text-xs font-extrabold text-red-600">
          <Trash2 className="h-3.5 w-3.5" />
          Xóa
        </button>
      </div>
    </article>
  );
}
