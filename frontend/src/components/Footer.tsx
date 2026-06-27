export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-ink-900/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row">
          <div className="max-w-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-sm font-black text-white">
                S
              </span>
              <span className="font-extrabold text-white">
                Sports<span className="text-brand-400">Live</span>
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Bridging the action on the ground to fans everywhere. Live football,
              boxing, basketball and more — in crisp adaptive HD.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
            <div>
              <p className="font-semibold text-slate-300">Watch</p>
              <ul className="mt-3 space-y-2 text-slate-500">
                <li>Live now</li>
                <li>Schedule</li>
                <li>Highlights</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-300">Company</p>
              <ul className="mt-3 space-y-2 text-slate-500">
                <li>About</li>
                <li>Careers</li>
                <li>Press</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-300">Legal</p>
              <ul className="mt-3 space-y-2 text-slate-500">
                <li>Broadcasting rights</li>
                <li>Terms</li>
                <li>Privacy</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t border-white/5 pt-6 text-xs text-slate-600">
          © {new Date().getFullYear()} SportsLive. Stream only content you hold the
          rights to. Built as a reference architecture.
        </div>
      </div>
    </footer>
  );
}
