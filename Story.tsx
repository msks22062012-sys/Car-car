import { useEffect, useRef, useState, type ReactNode } from "react";
import { CHAPTERS, Experience } from "../three/Experience";
import { BASE_PRICE, PAINTS, RIMS, rub } from "../data";

const NAV = ["Обзор", "Дизайн", "Аэродинамика", "Свет", "Мощность", "Внутри", "Ваш цвет"];

function Stat({ value, unit, label }: { value: ReactNode; unit?: string; label: string }) {
  return (
    <div>
      <div className="whitespace-nowrap text-2xl md:text-5xl font-semibold tracking-tight tabular-nums">
        {value}
        {unit && <span className="ml-1 text-base md:text-xl text-zinc-400">{unit}</span>}
      </div>
      <div className="mt-1 text-xs md:text-sm text-zinc-500">{label}</div>
    </div>
  );
}

function Copy({ side, kicker, title, text, children }: { side: "left" | "right"; kicker: string; title: ReactNode; text: string; children?: ReactNode }) {
  return (
    <div className={`absolute bottom-20 left-5 right-5 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:w-[min(34vw,460px)] ${side === "left" ? "md:left-[7vw] md:right-auto" : "md:right-[7vw] md:left-auto"}`}>
      <p className="kicker text-sm md:text-lg font-semibold">{kicker}</p>
      <h2 className="mt-2 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.02]">{title}</h2>
      <p className="mt-3 md:mt-5 text-sm md:text-lg text-zinc-400 leading-relaxed">{text}</p>
      {children && <div className="mt-5 md:mt-10 flex gap-7 md:gap-10">{children}</div>}
    </div>
  );
}

export default function Story({ onBuy }: { onBuy: (car: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const speedRef = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const bigTitle = useRef<HTMLDivElement>(null);
  const exp = useRef<Experience | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paint, setPaint] = useState(0);
  const [rim, setRim] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let last = -1;
    const onFrame = (p: number) => {
      panels.current.forEach((el, i) => {
        if (!el) return;
        const d = p - i;
        const o = Math.max(0, Math.min(1, 1 - (Math.abs(d) - 0.18) / 0.24));
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0, ${-d * 90}px, 0)`;
        el.style.visibility = o > 0.01 ? "visible" : "hidden";
      });
      if (bigTitle.current) {
        bigTitle.current.style.opacity = String(Math.max(0, 1 - p * 2.2));
        bigTitle.current.style.transform = `translate3d(0, ${-p * 160}px, 0) scale(${1 + p * 0.35})`;
      }
      const sp = Math.max(0, Math.min(1, (p - 3.3) / 0.7));
      if (speedRef.current) speedRef.current.textContent = String(Math.round(sp * sp * (3 - 2 * sp) * 320));
      if (bar.current) bar.current.style.transform = `scaleX(${sp})`;
      const a = Math.round(p);
      if (a !== last) setActive((last = a));
    };

    try {
      exp.current = new Experience(stage.current!, onFrame, () => setReady(true));
    } catch {
      setFailed(true);
      setReady(true);
    }

    const onScroll = () => {
      const r = wrap.current!.getBoundingClientRect();
      const total = r.height - stage.current!.clientHeight;
      if (exp.current) exp.current.progress = Math.max(0, Math.min(1, -r.top / total)) * (CHAPTERS - 1);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      exp.current?.dispose();
      exp.current = null;
    };
  }, []);

  useEffect(() => exp.current?.setPaint(PAINTS[paint].color), [paint]);
  useEffect(() => exp.current?.setRims(RIMS[rim].color), [rim]);

  const goto = (i: number) => {
    const el = wrap.current!;
    const total = el.offsetHeight - stage.current!.clientHeight;
    window.scrollTo({ top: el.offsetTop + (total * i) / (CHAPTERS - 1), behavior: "smooth" });
  };

  const price = BASE_PRICE + PAINTS[paint].price + RIMS[rim].price;
  const panel = (i: number) => (el: HTMLDivElement | null) => { panels.current[i] = el; };

  return (
    <div ref={wrap} id="top" className="relative" style={{ height: `${CHAPTERS * 120}vh` }}>
      <div className="sticky top-0 h-screen h-[100svh] overflow-hidden">
        {/* гигантская надпись за машиной */}
        <div ref={bigTitle} className="absolute inset-0 pointer-events-none">
          <div className={`absolute inset-x-0 top-[9vh] text-center transition-all duration-[1600ms] ${ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}>
            <p className="text-sm md:text-xl font-semibold text-zinc-300">Ferrari 458 Spider</p>
            <h1 className="hero-num font-bold leading-[0.85] tracking-[-0.06em]">458</h1>
          </div>
        </div>

        <div
          ref={stage}
          className={`absolute inset-0 touch-pan-y ${active === CHAPTERS - 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
        />
        {failed && <p className="absolute inset-x-0 top-1/2 text-center text-zinc-400">Ваш браузер не поддерживает WebGL, поэтому 3D недоступно.</p>}

        {/* hero */}
        <div ref={panel(0)} className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-x-0 bottom-16 px-5 text-center">
            <p className="text-2xl md:text-4xl font-semibold tracking-tight">Титан. <span className="text-zinc-500">Так ярок.</span> Так быстр.</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <button onClick={() => onBuy("Ferrari 458 Spider")} className="btn-blue pointer-events-auto">Купить</button>
              <span className="text-sm md:text-base text-zinc-400">От {rub(BASE_PRICE)}</span>
            </div>
          </div>
        </div>

        <div ref={panel(1)} className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-x-5 top-[11vh] text-center">
            <p className="kicker text-sm md:text-lg font-semibold">Дизайн</p>
            <h2 className="mt-2 text-4xl md:text-7xl font-semibold tracking-tight">Высечен ветром.</h2>
          </div>
          <div className="absolute inset-x-5 bottom-20 flex justify-center gap-10 md:gap-28 text-center">
            <Stat value="4 527" unit="мм" label="длина" />
            <Stat value="1 211" unit="мм" label="высота" />
            <Stat value="1 430" unit="кг" label="сухая масса" />
          </div>
        </div>

        <div ref={panel(2)} className="absolute inset-0 pointer-events-none">
          <Copy side="left" kicker="Аэродинамика" title={<>Воздух<br />на вашей стороне.</>} text="Деформируемые крылышки в носу и плоское днище прижимают машину к асфальту тем сильнее, чем быстрее вы едете.">
            <Stat value="140" unit="кг" label="прижимной силы на 200 км/ч" />
            <Stat value="0,33" label="Cx" />
          </Copy>
        </div>

        <div ref={panel(3)} className="absolute inset-0 pointer-events-none">
          <Copy side="left" kicker="Свет" title={<>Ночь —<br />ваше время.</>} text="Вертикальные LED-фары прорезают темноту. Один взгляд в зеркало — и левая полоса свободна." />
        </div>

        <div ref={panel(4)} className="absolute inset-0 pointer-events-none">
          <Copy side="right" kicker="Мощность" title={<><span ref={speedRef} className="tabular-nums">0</span> <span className="text-2xl md:text-3xl text-zinc-500">км/ч</span></>} text="Атмосферный V8 4.5 раскручивается до 9 000 об/мин. Семиступенчатая коробка переключает быстрее, чем вы моргаете.">
            <Stat value="3,4" unit="с" label="0–100 км/ч" />
            <Stat value="570" unit="л.с." label="мощность" />
            <Stat value="540" unit="Нм" label="момент" />
          </Copy>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
            <div ref={bar} className="h-full origin-left bg-gradient-to-r from-sky-500 via-violet-500 to-rose-500" />
          </div>
        </div>

        <div ref={panel(5)} className="absolute inset-0 pointer-events-none">
          <Copy side="left" kicker="Внутри" title={<>Видно<br />насквозь.</>} text="Двигатель за спиной, баланс масс 42/58. Каждую машину мы проверяем по 214 пунктам и показываем полный отчёт до сделки.">
            <Stat value="214" label="точек проверки" />
            <Stat value="42/58" label="развесовка" />
          </Copy>
        </div>

        <div ref={panel(6)} className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-x-0 top-[9vh] text-center px-5">
            <h2 className="text-3xl md:text-6xl font-semibold tracking-tight">Выберите свой.</h2>
            <p className="mt-2 text-xs md:text-base text-zinc-500">Потяните машину, чтобы повернуть на 360°</p>
          </div>
          <div className="glass pointer-events-auto absolute bottom-4 md:bottom-8 left-1/2 w-[min(94vw,780px)] -translate-x-1/2 rounded-[28px] p-4 md:px-7 md:py-5">
            <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
              <div className="flex-1">
                <p className="text-xs text-zinc-400 mb-2">Кузов — <span className="text-white">{PAINTS[paint].name}</span></p>
                <div className="flex gap-2.5">
                  {PAINTS.map((c, i) => (
                    <button key={c.name} onClick={() => setPaint(i)} aria-label={c.name} aria-pressed={paint === i} className={`swatch ${paint === i ? "swatch-on" : ""}`} style={{ background: c.color }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-zinc-400 mb-2">Диски — <span className="text-white">{RIMS[rim].name}</span></p>
                <div className="flex gap-2.5">
                  {RIMS.map((c, i) => (
                    <button key={c.name} onClick={() => setRim(i)} aria-label={c.name} aria-pressed={rim === i} className={`swatch ${rim === i ? "swatch-on" : ""}`} style={{ background: c.color }} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between md:flex-col md:items-end gap-2">
                <p className="text-lg md:text-xl font-semibold tabular-nums">{rub(price)}</p>
                <button onClick={() => onBuy(`Ferrari 458 Spider, ${PAINTS[paint].name}, диски «${RIMS[rim].name}», ${rub(price)}`)} className="btn-blue">Купить</button>
              </div>
            </div>
          </div>
        </div>

        {/* навигация по главам */}
        <div className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 flex flex-col items-end gap-3">
          {NAV.map((n, i) => (
            <button key={n} onClick={() => goto(i)} aria-label={n} className="group flex items-center gap-2 cursor-pointer">
              <span className="hidden md:block text-xs text-zinc-300 opacity-0 group-hover:opacity-100 transition">{n}</span>
              <span className={`block w-1.5 rounded-full transition-all duration-300 ${active === i ? "h-6 bg-white" : "h-1.5 bg-white/30"}`} />
            </button>
          ))}
        </div>

        <div className={`absolute inset-0 grid place-items-center bg-black transition-opacity duration-700 ${ready ? "opacity-0 pointer-events-none" : ""}`}>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white" />
        </div>
      </div>
    </div>
  );
}
