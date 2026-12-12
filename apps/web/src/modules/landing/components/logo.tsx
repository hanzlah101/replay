// The app icon: a cobalt squircle with five waveform bars.
export const LogoMark = ({ className }: { className?: string }) => (
  <img
    alt=""
    aria-hidden
    className={className}
    height={100}
    src="/logo.svg"
    width={100}
  />
);

export const Logo = () => (
  <span className="flex items-center gap-2.5">
    <LogoMark className="size-7" />
    <span className="font-display-tight text-fg text-xl font-semibold">
      Replay
    </span>
  </span>
);
