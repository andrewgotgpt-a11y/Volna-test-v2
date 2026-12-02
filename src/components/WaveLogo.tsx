interface WaveLogoProps {
  className?: string;
}

export function WaveLogo({ className = 'h-11 w-11' }: WaveLogoProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_30%,#213554_0%,#151b26_65%,#101319_100%)] shadow-md shadow-black/40 ${className}`}
    >
      <img
        src="./logo-volna.png"
        alt="Логотип Волна Лаундж"
        width={96}
        height={96}
        decoding="async"
        className="h-full w-full object-contain p-0.5"
      />
    </div>
  );
}
