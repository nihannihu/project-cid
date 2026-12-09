import { X } from 'lucide-react';
import { type AudioMix, type QualityTier, useOfficeStore } from '../store/officeStore';

const TIERS: { id: QualityTier; title: string; desc: string }[] = [
  {
    id: 'ultra',
    title: 'Cinema Ultra (Default)',
    desc: 'Default on all devices: High-DPI shadows, bloom, 35mm film grain, volumetric dust motes.',
  },
  {
    id: 'balanced',
    title: 'Balanced Noir',
    desc: 'Soft lamp shadow, rain refraction, gentle post-processing. Ideal for laptops.',
  },
  {
    id: 'efficiency',
    title: 'Mobile Efficiency',
    desc: 'Streamlined lighting, zero post-fx overhead, cool 60 FPS for phones.',
  },
];

const AUDIO_CHANNELS: { key: keyof AudioMix; label: string }[] = [
  { key: 'master', label: 'Master Bureau Mix' },
  { key: 'rain', label: 'Monsoon Window Rain' },
  { key: 'thunder', label: 'Rolling Ghat Thunder' },
  { key: 'clock', label: 'Analog Wall Clock' },
  { key: 'hum', label: 'Ceiling Fan & Tungsten Hum' },
];

export function BureauHandbookModal() {
  const handbookOpen = useOfficeStore((s) => s.handbookOpen);
  const setHandbookOpen = useOfficeStore((s) => s.setHandbookOpen);
  const qualityTier = useOfficeStore((s) => s.qualityTier);
  const setQualityTier = useOfficeStore((s) => s.setQualityTier);
  const audioMix = useOfficeStore((s) => s.audioMix);
  const setAudioMixChannel = useOfficeStore((s) => s.setAudioMixChannel);
  const showTelemetry = useOfficeStore((s) => s.showTelemetry);
  const setShowTelemetry = useOfficeStore((s) => s.setShowTelemetry);
  const telemetry = useOfficeStore((s) => s.telemetry);
  const resetCaseProgress = useOfficeStore((s) => s.resetCaseProgress);

  if (!handbookOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto bg-[#14110e] border border-amber-600/45 shadow-[0_24px_80px_rgba(0,0,0,0.9)] p-6 text-[#e8dfd0]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-amber-700/30 pb-4">
          <div>
            <p className="font-mono-noir text-[10px] tracking-[0.24em] uppercase text-amber-400/85">
              Maharashtra CID · Bureau Standing Orders
            </p>
            <h2 className="font-serif-noir text-2xl font-semibold text-[#f5ecdc] mt-0.5">
              Officer Desk & Optics Calibration
            </h2>
          </div>
          <button
            onClick={() => setHandbookOpen(false)}
            className="p-1.5 text-stone-400 hover:text-amber-200 border border-transparent hover:border-amber-600/40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Graphics Quality Tiers */}
        <div className="mt-5">
          <h3 className="font-mono-noir text-[11px] tracking-[0.2em] uppercase text-amber-300/85 mb-2.5">
            Visual Render Profile
          </h3>
          <div className="grid gap-2">
            {TIERS.map((tier) => {
              const active = qualityTier === tier.id;
              return (
                <button
                  key={tier.id}
                  onClick={() => setQualityTier(tier.id)}
                  className={`text-left p-3 border transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-400/75 text-amber-50'
                      : 'bg-[#0e0c0a] border-stone-800 hover:border-stone-600 text-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-noir text-xs font-semibold uppercase tracking-wider">
                      {tier.title}
                    </span>
                    {active && (
                      <span className="font-mono-noir text-[10px] tracking-widest text-amber-300 uppercase">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400 mt-1">{tier.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Procedural Acoustics Mix */}
        <div className="mt-6">
          <h3 className="font-mono-noir text-[11px] tracking-[0.2em] uppercase text-amber-300/85 mb-3">
            Bureau Acoustics Console
          </h3>
          <div className="space-y-3 bg-[#0d0b09] border border-stone-800/80 p-3.5">
            {AUDIO_CHANNELS.map((ch) => (
              <div key={ch.key} className="flex items-center justify-between gap-4">
                <label className="font-mono-noir text-[11px] text-stone-300 w-48 shrink-0">
                  {ch.label}
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioMix[ch.key]}
                  onChange={(e) => setAudioMixChannel(ch.key, parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <span className="font-mono-noir text-[10px] text-amber-300/80 w-9 text-right">
                  {Math.round(audioMix[ch.key] * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Telemetry Verification */}
        <div className="mt-6 flex items-center justify-between border-t border-amber-700/25 pt-4">
          <div>
            <div className="font-mono-noir text-[11px] uppercase tracking-wider text-stone-200">
              Performance Telemetry Strip
            </div>
            <div className="font-mono-noir text-[10px] text-stone-400 mt-0.5">
              Live: {telemetry.fps} FPS · {telemetry.triangles.toLocaleString()} tris · {telemetry.drawCalls} draw calls
            </div>
          </div>
          <button
            onClick={() => setShowTelemetry(!showTelemetry)}
            className={`px-3 py-1.5 font-mono-noir text-[10px] uppercase tracking-widest border cursor-pointer ${
              showTelemetry
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-stone-700 text-stone-400'
            }`}
          >
            {showTelemetry ? 'Visible' : 'Hidden'}
          </button>
        </div>

        {/* Reset Saved Case Progress */}
        <div className="mt-4 flex items-center justify-between border-t border-amber-700/25 pt-4">
          <div>
            <div className="font-mono-noir text-[11px] uppercase tracking-wider text-stone-200">
              Reset Case 0418 Investigation
            </div>
            <div className="font-mono-noir text-[10px] text-stone-400 mt-0.5">
              Clears saved clues, subpoenas, board notes &amp; trial grade from local storage.
            </div>
          </div>
          <button
            onClick={() => {
              resetCaseProgress();
              setHandbookOpen(false);
            }}
            className="px-3 py-1.5 font-mono-noir text-[10px] uppercase tracking-widest border border-red-500/50 bg-red-950/35 hover:bg-red-900/50 text-red-200 cursor-pointer"
          >
            Reset Save
          </button>
        </div>
      </div>
    </div>
  );
}
