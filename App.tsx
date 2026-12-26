import { useCallback, useState } from "react";
import Story from "./components/Story";
import BookingModal from "./components/BookingModal";
import { Bento, Finance, Footer, Lineup, Manifesto } from "./components/Sections";

export default function App() {
  const [car, setCar] = useState<string | null>(null);
  const close = useCallback(() => setCar(null), []);
  return (
    <div className="bg-black text-[#f5f5f7]">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <nav className="mx-auto flex h-12 max-w-6xl items-center justify-between px-5 text-xs text-zinc-300">
          <a href="#top" className="text-base font-bold tracking-[0.25em] text-white">APEX</a>
          <div className="flex gap-4 md:gap-9">
            <a href="#lineup" className="hover:text-white">Модели</a>
            <a href="#why" className="hidden sm:block hover:text-white">Почему мы</a>
            <a href="#finance" className="hover:text-white">Кредит</a>
          </div>
          <button onClick={() => setCar("Тест-драйв")} className="btn-blue !px-3 !py-1 !text-xs">Тест-драйв</button>
        </nav>
      </header>
      <main>
        <Story onBuy={setCar} />
        <Manifesto />
        <Lineup onBuy={setCar} />
        <div className="pt-32"><Bento /></div>
        <Finance onBuy={setCar} />
      </main>
      <Footer onBuy={setCar} />
      {car && <BookingModal car={car} onClose={close} />}
    </div>
  );
}
