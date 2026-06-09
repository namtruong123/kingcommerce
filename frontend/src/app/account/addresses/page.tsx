"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { AddressCard } from "@/components/address/AddressCard";
import { AddAddressModal } from "@/components/address/AddAddressModal";
import { addressService } from "@/services/address.service";
import type { Address, CreateAddressDto } from "@/types/address";

export default function AccountAddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [editing, setEditing] = useState<Address | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAddresses = async () => {
    try {
      setLoading(true);
      setError("");
      setAddresses(await addressService.getUserAddresses());
    } catch (err) {
      console.error("Failed to load addresses", err);
      setError("Không thể tải địa chỉ giao hàng.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAddresses();
  }, []);

  const saveAddress = async (data: CreateAddressDto) => {
    try {
      setSaving(true);
      setError("");
      if (editing) {
        await addressService.updateAddress(editing.id, data);
      } else {
        await addressService.createAddress(data);
      }
      setModalOpen(false);
      setEditing(null);
      await loadAddresses();
    } catch (err) {
      console.error("Failed to save address", err);
      setError("Không thể lưu địa chỉ. Vui lòng kiểm tra thông tin và thử lại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountShell title="Địa chỉ giao hàng">
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#4169e1] px-4 text-sm font-extrabold text-white"
        >
          <Plus className="h-4 w-4" />
          Thêm địa chỉ
        </button>
      </div>

      {loading ? (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Đang tải địa chỉ...</div>
      ) : error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">{error}</div>
      ) : addresses.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={(item) => {
                setEditing(item);
                setModalOpen(true);
              }}
              onDelete={async (id) => {
                await addressService.deleteAddress(id);
                await loadAddresses();
              }}
              onSetDefault={async (id) => {
                await addressService.setDefaultAddress(id);
                await loadAddresses();
              }}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-bold text-slate-500">Bạn chưa có địa chỉ giao hàng.</div>
      )}

      <AddAddressModal address={editing} isOpen={modalOpen} isSaving={saving} onClose={() => setModalOpen(false)} onSubmit={saveAddress} />
    </AccountShell>
  );
}
