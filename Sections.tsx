import { useEffect, useRef, useState, type ReactNode } from "react";
import { CARS, rub } from "../data";

/** Прогресс прохождения элемента через экран: 0..1 */
function useScrollProgress<T extends HTMLElement>(mode: "pin" | "read") {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const r = ref.current!.getBoundingClientRect();
      const vh = window.innerHeight;
      const v = mode === "pin" ? -r.top / (r.height - vh) : (vh * 0.85 - r.top) / (r.height + vh * 0.3);
      setP(Math.max(0, Math.min(1, v)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [mode]);
  return [ref, p] as const;
}

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.15 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`transition-all duration-1000 ease-out ${on ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-16 scale-[0.96]"} ${className}`}>
      {children}
    </div>
  );
}

export function Manifesto() {
  const [ref, p] = useScrollProgress<HTMLParagraphElement>("read");
  const words = "Мы не продаём просто машины. Мы продаём тот самый момент, когда вы впервые нажимаете кнопку запуска, двигатель просыпается — и весь мир вокруг на секунду замолкает.".split(" ");
  return (
    <section className="mx-auto max-w-5xl px-6 py-36 md:py-56">
      <p ref={ref} className="text-3xl md:text-6xl font-semibold tracking-tight leading-[1.15]">
        {words.map((w, i) => (
          <span key={i} style={{ opacity: p * 1.15 * words.length > i ? 1 : 0.14 }} className="transition-opacity duration-300">{w} </span>
        ))}
      </p>
    </section>
  );
}

export function Bento() {
  const card = "h-full rounded-[32px] bg-[#111113] p-8 md:p-10 overflow-hidden relative";
  return (
    <section id="why" className="mx-auto max-w-6xl px-4 pb-32">
      <Reveal><h2 className="text-4xl md:text-7xl font-semibold tracking-tight mb-12">Почему <span className="grad">APEX.</span></h2></Reveal>
      <div className="grid gap-4 md:grid-cols-6">
        <Reveal className="md:col-span-4">
          <div className={card}>
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-violet-600/30 blur-3xl" />
            <p className="text-7xl md:text-9xl font-semibold tracking-tighter grad">214</p>
            <p className="mt-4 text-xl md:text-2xl font-semibold">пункта проверки.</p>
            <p className="mt-2 max-w-md text-zinc-400">Кузов, толщиномер, компьютерная диагностика, юридическая история. Отчёт — до того, как вы заплатите.</p>
          </div>
        </Reveal>
        <Reveal className="md:col-span-2" delay={120}>
          <div className={card}>
            <p className="text-6xl font-semibold tracking-tighter">7 <span className="text-3xl text-zinc-500">дней</span></p>
            <p className="mt-4 text-xl font-semibold">На возврат.</p>
            <p className="mt-2 text-zinc-400">Не ваша машина? Вернём деньги при пробеге до 300 км.</p>
          </div>
        </Reveal>
        <Reveal className="md:col-span-2">
          <div className={card}>
            <svg viewBox="0 0 48 48" className="h-16 w-16 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 4l16 6v12c0 11-7 18-16 22C15 40 8 33 8 22V10z" />
              <path d="M16 24l6 6 11-12" />
            </svg>
            <p className="mt-6 text-xl font-semibold">Чистая сделка.</p>
            <p className="mt-2 text-zinc-400">Без залогов, арестов и «сюрпризов». Оформление за один визит.</p>
          </div>
        </Reveal>
        <Reveal className="md:col-span-4" delay={120}>
          <div className={`${card} bg-gradient-to-br from-sky-600/25 via-[#111113] to-rose-600/20`}>
            <p className="text-3xl md:text-5xl font-semibold tracking-tight">Доставим<br />к вашей двери.</p>
            <p className="mt-4 max-w-md text-zinc-300">Закрытый автовоз по всей России. Вы открываете ворота — мы выкатываем вашу новую машину.</p>
            <div className="mt-8 flex flex-wrap gap-2 text-sm">
              {["Москва", "Санкт-Петербург", "Казань", "Сочи", "Екатеринбург"].map((c) => (
                <span key={c} className="rounded-full bg-white/10 px-4 py-1.5">{c}</span>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Lineup({ onBuy }: { onBuy: (car: string) => void }) {
  const [ref, p] = useScrollProgress<HTMLElement>("pin");
  const track = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  useEffect(() => {
    const measure = () => setMax(Math.max(0, track.current!.scrollWidth - window.innerWidth));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.transform = `perspective(1000px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg)`;
  };

  return (
    <section ref={ref} id="lineup" className="relative h-[320vh]">
      <div className="sticky top-0 flex h-screen h-[100svh] flex-col justify-center overflow-hidden pt-12">
        <h2 className="px-6 md:px-[8vw] text-3xl md:text-6xl font-semibold tracking-tight">Ещё в шоуруме. <span className="text-zinc-500">Листайте дальше.</span></h2>
        <div ref={track} className="mt-6 md:mt-10 flex w-max gap-5 px-6 md:px-[8vw] will-change-transform" style={{ transform: `translate3d(${-p * max}px,0,0)` }}>
          {CARS.map((c) => (
            <article key={c.name} onPointerMove={tilt} onPointerLeave={(e) => (e.currentTarget.style.transform = "")} className="w-[82vw] md:w-[min(560px,80vh)] shrink-0 overflow-hidden rounded-[32px] bg-[#111113] transition-transform duration-200">
              <div className="h-[30vh] md:h-[40vh] overflow-hidden bg-zinc-900">
                <img src={c.img} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="p-5 md:p-7">
                <h3 className="text-xl md:text-3xl font-semibold tracking-tight">{c.name}</h3>
                <p className="mt-1 text-sm md:text-base text-zinc-400">{c.tag}</p>
                <div className="mt-4 flex gap-6 text-sm text-zinc-500">
                  <span><b className="text-white text-lg">{c.hp}</b> л.с.</span>
                  <span><b className="text-white text-lg">{c.acc}</b> с</span>
                  <span><b className="text-white text-lg">{c.top}</b> км/ч</span>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="font-semibold">{rub(c.price)}</span>
                  <button onClick={() => onBuy(`${c.name}, ${rub(c.price)}`)} className="btn-blue">Купить</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Slider({ label, value, min, max, step, onChange, show }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show: string }) {
  return (
    <label className="block">
      <span className="flex justify-between gap-3 text-sm md:text-base"><span className="text-zinc-400">{label}</span><b>{show}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="range mt-3 w-full" />
    </label>
  );
}

export function Finance({ onBuy }: { onBuy: (car: string) => void }) {
  const [price, setPrice] = useState(14_500_000);
  const [down, setDown] = useState(30);
  const [months, setMonths] = useState(36);
  const rate = 0.199 / 12;
  const loan = price * (1 - down / 100);
  const pay = (loan * rate) / (1 - Math.pow(1 + rate, -months));
  return (
    <section id="finance" className="mx-auto max-w-4xl px-4 py-32">
      <Reveal>
        <h2 className="text-center text-4xl md:text-7xl font-semibold tracking-tight">Мечта. <span className="grad">По частям.</span></h2>
        <div className="mt-12 rounded-[32px] bg-[#111113] p-7 md:p-12">
          <div className="space-y-8">
            <Slider label="Стоимость" value={price} min={5_000_000} max={40_000_000} step={100_000} onChange={setPrice} show={rub(price)} />
            <Slider label="Первый взнос" value={down} min={10} max={80} step={5} onChange={setDown} show={`${down}% · ${rub((price * down) / 100)}`} />
            <Slider label="Срок" value={months} min={12} max={84} step={12} onChange={setMonths} show={`${months} мес.`} />
          </div>
          <div className="mt-10 border-t border-white/10 pt-8 text-center">
            <p className="text-5xl md:text-7xl font-semibold tracking-tight tabular-nums">{rub(pay)}</p>
            <p className="mt-2 text-zinc-500">в месяц · примерный расчёт по ставке 19,9%, не является офертой</p>
            <button onClick={() => onBuy(`Кредит: ${rub(price)}, взнос ${down}%, ${months} мес.`)} className="btn-blue mt-6">Оставить заявку</button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer({ onBuy }: { onBuy: (car: string) => void }) {
  return (
    <footer className="border-t border-white/10">
      <Reveal className="px-5 py-32 text-center">
        <h2 className="text-5xl md:text-8xl font-semibold tracking-tight">Тест-драйв?<br /><span className="grad">Конечно.</span></h2>
        <button onClick={() => onBuy("Тест-драйв")} className="btn-blue mt-10 !px-8 !py-3 !text-lg">Записаться</button>
      </Reveal>
      <div className="mx-auto max-w-6xl space-y-2 border-t border-white/10 px-5 py-8 text-xs text-zinc-600">
        <p>APEX — демонстрационный сайт. Цены и условия вымышлены; названия марок принадлежат их правообладателям, сайт с ними не связан.</p>
        <p>3D-модель «Ferrari 458 Spider» — vicent091036 (из примеров three.js). Фото — Pexels.</p>
      </div>
    </footer>
  );
}
