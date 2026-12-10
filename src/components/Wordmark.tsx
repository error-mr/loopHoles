interface WordmarkProps {
  size?: 'sm' | 'lg';
}

export function Wordmark({ size = 'sm' }: WordmarkProps) {
  const sizeClass = size === 'lg' ? 'text-4xl sm:text-5xl' : 'text-lg sm:text-xl';
  return (
    <span className={`font-display font-bold tracking-tight select-none whitespace-nowrap shrink-0 ${sizeClass}`}>
      <span className="text-white">loop</span>
      <span className="text-cyan-400">Hole</span>
    </span>
  );
}
