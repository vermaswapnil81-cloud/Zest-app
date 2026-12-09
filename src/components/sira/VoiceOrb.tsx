/** Asset intentionally not substituted: place the original Figma 140x140 orb SVG in public/assets first. */
export function VoiceOrb({ assetSrc }: { assetSrc?: string }) {
  return assetSrc ? <div className="z-orb"><img src={assetSrc} alt="" width={140} height={140} /></div> : <div className="z-orb z-orb--pending" aria-label="Original Sira orb asset pending">Sira orb<br/>Asset pending</div>;
}
