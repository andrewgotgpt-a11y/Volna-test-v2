interface WaveLogoProps {
  className?: string;
}

export function WaveLogo({ className = 'h-11 w-11' }: WaveLogoProps) {
  return (
    <div
      className={`wave-logo-badge relative overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_30%,#213554_0%,#151b26_65%,#101319_100%)] shadow-md shadow-black/40 ${className}`}
    >
      <img
        src="./logo-volna.png"
        alt="Логотип Волна Лаундж"
        width={96}
        height={96}
        decoding="async"
        className="wave-logo-dark h-full w-full object-contain p-0.5"
      />
      <img
        src="./logo-volna-light.png"
        alt=""
        aria-hidden="true"
        width={96}
        height={96}
        decoding="async"
        className="wave-logo-light hidden h-full w-full object-contain p-0.5"
      />
    </div>
  );
}
