import { useEffect, useState } from "react";
import Icon from "./Icon";

// A decorative, animated "video call" for the login screen: tiles, a speaking indicator,
// sound bars, a running call timer and floating reminders. Nothing here is real data.
const PEOPLE = [
  { name: "Aarav Sharma", company: "Infosys", initials: "AS", tone: "from-sky-400/30 to-blue-600/30" },
  { name: "Priya Singh", company: "TCS", initials: "PS", tone: "from-violet-400/30 to-indigo-600/30" },
  { name: "Rohan Mehta", company: "Zomato", initials: "RM", tone: "from-emerald-400/30 to-teal-600/30" },
  { name: "You", company: "Musubi CRM", initials: "YO", tone: "from-amber-300/30 to-orange-500/30" },
];
const pad = (n) => String(n).padStart(2, "0");

export default function CallScene() {
  const [speaker, setSpeaker] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000);
    const turn = setInterval(() => setSpeaker((s) => (s + 1) % 3), 2600);
    return () => { clearInterval(clock); clearInterval(turn); };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      {/* floating reminders */}
      <div className="absolute -right-4 -top-5 z-10 flex animate-float items-center gap-2 rounded-lg border border-amber-200/40 bg-amber-50/95 px-3 py-2 text-xs font-medium text-amber-800 shadow-lg motion-reduce:animate-none">
        <Icon name="clock" className="h-3.5 w-3.5" /> Follow-up due today
      </div>
      <div className="absolute -bottom-5 -left-4 z-10 flex animate-float items-center gap-2 rounded-lg border border-emerald-200/40 bg-emerald-50/95 px-3 py-2 text-xs font-medium text-emerald-800 shadow-lg motion-reduce:animate-none" style={{ animationDelay: "1.5s" }}>
        <Icon name="check" className="h-3.5 w-3.5" /> Interaction note saved
      </div>

      <div className="rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between px-1 text-xs text-white/80">
          <span className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            Live · Architecture review
          </span>
          <span className="font-mono">{pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {PEOPLE.map((p, i) => {
            const speaking = i === speaker;
            return (
              <div key={p.name} className={"relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-gradient-to-br ring-1 transition " + p.tone + (speaking ? " ring-emerald-300/70" : " ring-white/10")}>
                <div className="relative">
                  {speaking && <span className="absolute inset-0 animate-ring rounded-full bg-white/40 motion-reduce:animate-none" />}
                  <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white/15 text-lg font-semibold text-white">{p.initials}</span>
                </div>
                <div className="absolute bottom-1.5 left-1.5 rounded bg-black/35 px-1.5 py-0.5 text-[10px] text-white">
                  {p.name} <span className="text-white/60">· {p.company}</span>
                </div>
                <div className="absolute bottom-1.5 right-1.5 flex h-4 items-end gap-0.5">
                  {speaking
                    ? [0, 1, 2, 3].map((b) => (
                        <span key={b} className="h-3 w-0.5 origin-bottom animate-wave rounded-full bg-emerald-300 motion-reduce:animate-none" style={{ animationDelay: b * 0.15 + "s" }} />
                      ))
                    : <Icon name="mic" className="h-3 w-3 text-white/40" />}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white"><Icon name="mic" /></span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white"><Icon name="video" /></span>
          <span className="grid h-9 w-11 place-items-center rounded-full bg-red-500 text-white"><Icon name="phone" /></span>
        </div>
      </div>
    </div>
  );
}
