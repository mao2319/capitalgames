export function LogoMark({ height = 36 }: { height?: number }) {
  return (
    <svg width={height * 1.6} height={height} viewBox="0 0 160 100" aria-hidden="true" focusable="false">
      <rect x="8" y="20" width="144" height="60" rx="9" fill="#F3EFE4" />
      <rect x="17" y="29" width="126" height="42" rx="5" fill="#070A1F" />
      <rect x="29" y="44" width="28" height="12" rx="2.5" fill="#F3EFE4" />
      <rect x="37" y="36" width="12" height="28" rx="2.5" fill="#F3EFE4" />
      <rect x="68" y="55" width="14" height="5" rx="2.5" fill="#F3EFE4" opacity=".55" />
      <rect x="88" y="55" width="14" height="5" rx="2.5" fill="#F3EFE4" opacity=".55" />
      <circle cx="114" cy="53" r="8" fill="#E5352B" />
      <circle cx="133" cy="53" r="8" fill="#19B5FF" />
    </svg>
  );
}
