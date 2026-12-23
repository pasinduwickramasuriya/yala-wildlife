"use client";

import { useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X, CreditCard, Loader2 } from "lucide-react";

interface HashResponse {
  hash: string;
  merchantId: string;
  checkoutUrl: string;
  orderId: string;
  amount: string;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
  error?: string;
}

function submitPayHereForm(checkoutUrl: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = checkoutUrl;
  form.style.display = "none";

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

export default function AdvancePaymentButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [formData, setFormData] = useState({
    price: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "",
    country: "Sri Lanka",
  });

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setErrorMsg(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const numPrice = Number(formData.price);
  const isValidPrice = !isNaN(numPrice) && numPrice > 0;
  const processingFee = isValidPrice ? numPrice * 0.033 : 0;
  const totalAmount = isValidPrice ? numPrice + processingFee : 0;

  const initiatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setErrorMsg(null);

    if (!formData.price || !isValidPrice) {
      setErrorMsg("Please enter a valid payment amount.");
      return;
    }
    if (!agreed) {
      setErrorMsg("Please agree to the Privacy and Policy.");
      return;
    }

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const city = formData.city.trim() || "Tissamaharama";
    const country = formData.country.trim() || "Sri Lanka";

    if (!firstName || !lastName || !email || !phone) {
      setErrorMsg("Please fill in all required customer details.");
      return;
    }

    setLoading(true);
    const orderId = `ADV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const amount = totalAmount.toFixed(2);
    const currency = "LKR";

    try {
      const res = await fetch("/api/payhere/hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, orderId, currency }),
      });

      const data: HashResponse = await res.json();
      if (!res.ok || !data.hash || !data.merchantId || !data.checkoutUrl) {
        throw new Error(data.error || "Unable to initialize payment. Please try again.");
      }

      // Standard HTML POST form submission works reliably across all desktop, mobile, and in-app browsers
      submitPayHereForm(data.checkoutUrl, {
        merchant_id: data.merchantId,
        return_url: data.returnUrl,
        cancel_url: data.cancelUrl,
        notify_url: data.notifyUrl,
        order_id: data.orderId,
        items: "Advance Safari Payment",
        currency: data.currency,
        amount: data.amount,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        address: city,
        city,
        country,
        hash: data.hash,
        custom_1: email,
        custom_2: `${firstName}|${lastName}|${phone}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error initiating payment. Please try again.";
      setErrorMsg(message);
      setLoading(false);
    }
  };

  // Common input class to prevent iOS zoom and keep it neat
  const inputClasses = "w-full bg-[#1a1a1a] border border-white/5 rounded-xl px-3 py-2 text-base md:text-sm focus:outline-none focus:ring-1 focus:ring-[#00ff00] transition-all placeholder:text-white";
  const labelClasses = "block text-[10px] uppercase text-white mb-1 ml-1 font-bold tracking-widest";

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button className="flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-full font-bold uppercase text-[11px] tracking-widest hover:bg-[#00ff00] transition-all active:scale-95 shadow-lg">
          <CreditCard className="w-4 h-4" />
          Advance Payment
        </button>
      </Dialog.Trigger>
      
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-md z-50 animate-in fade-in duration-300" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#0a0a0a] p-6 rounded-[2rem] w-[92%] max-w-[360px] z-50 text-white focus:outline-none animate-in zoom-in-95 duration-200">
          
          <div className="text-center mb-5">
            <Dialog.Title className="text-lg font-black tracking-tighter text-[#00ff00]">Secure Advance</Dialog.Title>
            <Dialog.Description className="text-white text-[11px] leading-tight mt-1">
              Custom safari expedition deposit. Enter the custom advance amount instructed by our team and fill out your details to securely pay via PayHere.
            </Dialog.Description>
          </div>

          <form onSubmit={initiatePayment} className="space-y-3">
            {errorMsg && (
              <div className="bg-red-500/15 border border-red-500/40 text-red-300 text-xs rounded-xl px-3 py-2">
                {errorMsg}
              </div>
            )}

            <div>
              <label className={labelClasses}>Amount (LKR)</label>
              <input
                type="number"
                name="price"
                required
                min="1"
                step="0.01"
                placeholder="0.00"
                value={formData.price}
                onChange={handleChange}
                className={`${inputClasses} text-[#00ff00] font-mono font-bold text-lg`}
              />
            </div>

            {isValidPrice && (
              <div className="bg-[#141414] border border-black/10 rounded-lg p-2.5 text-[10px] space-y-1">
                <div className="flex justify-between text-white">
                  <span>Advance Amount:</span>
                  <span className="font-mono">LKR {numPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Processing Fee (3.3%):</span>
                  <span className="font-mono">LKR {processingFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between font-bold text-[#00ff00] pt-1 border-t border-white/10 text-xs">
                  <span>Total Payable:</span>
                  <span className="font-mono">LKR {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClasses}>First Name</label>
                <input type="text" name="firstName" required value={formData.firstName} onChange={handleChange} className={inputClasses} />
              </div>
              <div>
                <label className={labelClasses}>Last Name</label>
                <input type="text" name="lastName" required value={formData.lastName} onChange={handleChange} className={inputClasses} />
              </div>
            </div>

            <div>
              <label className={labelClasses}>Email Address</label>
              <input type="email" name="email" required value={formData.email} onChange={handleChange} className={inputClasses} />
            </div>

            <div>
              <label className={labelClasses}>WhatsApp / Phone</label>
              <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} className={inputClasses} />
            </div>

            <label className="flex items-center gap-2 text-[11px] text-white cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="accent-[#00ff00] rounded"
              />
              <span>
                I agree to{" "}
                <Link href="/legal" className="underline text-white">
                  Privacy and Policy
                </Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-[#00ff00] text-black py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isValidPrice ? `Pay LKR ${totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "Pay Now"}
            </button>

            <div className="flex justify-center opacity-100 transition-all mt-2">
              <img src="https://www.payhere.lk/downloads/images/payhere_long_banner.png" alt="PayHere" className="h-6 object-contain" />
            </div>
          </form>

          <Dialog.Close asChild>
            <button className="absolute top-5 right-5 text-white hover:text-white transition-colors cursor-pointer" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
