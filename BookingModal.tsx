import { useEffect, useState } from "react";

export default function BookingModal({ car, onClose }: { car: string; onClose: () => void }) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const input = "w-full rounded-xl bg-white/5 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-[#2997ff]";
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-md" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Заявка" className="sheet relative w-full max-w-md rounded-t-[32px] md:rounded-[32px] bg-[#1c1c1e] p-7" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Закрыть" className="absolute right-5 top-5 h-8 w-8 cursor-pointer rounded-full bg-white/10 text-zinc-300">✕</button>
        {sent ? (
          <div className="py-8 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-3xl">✓</div>
            <h3 className="mt-5 text-2xl font-semibold">Готово!</h3>
            <p className="mt-2 text-zinc-400">Это демо-версия: данные никуда не отправляются. Подключите приём заявок перед запуском.</p>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="space-y-3">
            <h3 className="text-2xl font-semibold tracking-tight">Оставить заявку</h3>
            <p className="pb-2 text-sm text-zinc-400">{car}</p>
            <input required autoFocus placeholder="Ваше имя" className={input} />
            <input required type="tel" placeholder="+7 (___) ___-__-__" pattern="[\d\s\+\(\)\-]{10,}" className={input} />
            <button className="btn-blue w-full !py-3 !text-base">Отправить</button>
          </form>
        )}
      </div>
    </div>
  );
}
