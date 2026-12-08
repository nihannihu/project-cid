use std::alloc::{alloc, dealloc, Layout};
use std::f32::consts::TAU;
use std::slice;

#[inline(always)]
fn xorshift32(state: &mut u32) -> f32 {
    let mut x = *state;
    if x == 0 {
        x = 0x6D2B_79F5;
    }
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *state = x;
    // Map upper 24 bits to [0.0, 1.0)
    ((x >> 8) as f32) * (1.0 / 16_777_216.0)
}

#[no_mangle]
pub extern "C" fn alloc_bytes(len: usize) -> *mut u8 {
    if len == 0 {
        return core::ptr::null_mut();
    }
    match Layout::from_size_align(len, 4) {
        Ok(layout) => unsafe { alloc(layout) },
        Err(_) => core::ptr::null_mut(),
    }
}

#[no_mangle]
pub extern "C" fn free_bytes(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 4) {
        unsafe { dealloc(ptr, layout) };
    }
}

#[no_mangle]
pub extern "C" fn alloc_f32(len: usize) -> *mut f32 {
    if len == 0 {
        return core::ptr::null_mut();
    }
    let byte_len = match len.checked_mul(4) {
        Some(v) => v,
        None => return core::ptr::null_mut(),
    };
    match Layout::from_size_align(byte_len, 4) {
        Ok(layout) => unsafe { alloc(layout) as *mut f32 },
        Err(_) => core::ptr::null_mut(),
    }
}

#[no_mangle]
pub extern "C" fn free_f32(ptr: *mut f32, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Some(byte_len) = len.checked_mul(4) {
        if let Ok(layout) = Layout::from_size_align(byte_len, 4) {
            unsafe { dealloc(ptr as *mut u8, layout) };
        }
    }
}

/// Crushes an RGB frame down to an underexposed (-3.6 EV) raw negative RGBA buffer.
#[no_mangle]
pub extern "C" fn darkroom_crush_negative(
    src_ptr: *const u8,
    dst_ptr: *mut u8,
    pixel_count: usize,
) {
    if src_ptr.is_null() || dst_ptr.is_null() || pixel_count == 0 {
        return;
    }
    let byte_len = pixel_count * 4;
    let src = unsafe { slice::from_raw_parts(src_ptr, byte_len) };
    let dst = unsafe { slice::from_raw_parts_mut(dst_ptr, byte_len) };

    for i in (0..byte_len).step_by(4) {
        dst[i] = ((src[i] as f32) * 0.085).round().clamp(0.0, 255.0) as u8;
        dst[i + 1] = ((src[i + 1] as f32) * 0.072).round().clamp(0.0, 255.0) as u8;
        dst[i + 2] = ((src[i + 2] as f32) * 0.075).round().clamp(0.0, 255.0) as u8;
        dst[i + 3] = 255;
    }
}

/// High-speed 256-entry LUT enlarger kernel + deterministic film grain + 64-bin luminance histogram.
#[no_mangle]
pub extern "C" fn darkroom_process_frame(
    raw_ptr: *const u8,
    dst_ptr: *mut u8,
    hist_ptr: *mut u32,
    pixel_count: usize,
    exposure: f32,
    gamma: f32,
    contrast: f32,
    denoise: f32,
    seed: u32,
) {
    if raw_ptr.is_null() || dst_ptr.is_null() || hist_ptr.is_null() || pixel_count == 0 {
        return;
    }

    let byte_len = pixel_count * 4;
    let raw = unsafe { slice::from_raw_parts(raw_ptr, byte_len) };
    let dst = unsafe { slice::from_raw_parts_mut(dst_ptr, byte_len) };
    let hist = unsafe { slice::from_raw_parts_mut(hist_ptr, 64) };
    hist.fill(0);

    let exp_mul = 2.0_f32.powf(exposure);
    let inv_gamma = 1.0_f32 / gamma.max(0.4);
    let mut lut = [0_u8; 256];
    for (idx, out_val) in lut.iter_mut().enumerate() {
        let mut v = (idx as f32) / 255.0;
        v *= exp_mul;
        v /= 1.0 + v * 0.42;
        v = v.max(0.0).powf(inv_gamma);
        v = ((v - 0.34) * contrast + 0.34).clamp(0.0, 1.0);
        *out_val = (v * 255.0).round().clamp(0.0, 255.0) as u8;
    }

    let grain_amp = ((1.0 - denoise / 100.0).max(0.0)) * 16.0;
    let use_grain = grain_amp > 0.5;
    let mut rng = if seed == 0 { 0x9E37_79B9 } else { seed };

    for i in (0..byte_len).step_by(4) {
        let n = if use_grain {
            ((xorshift32(&mut rng) - 0.5) * grain_amp).round() as i32
        } else {
            0
        };

        let r = (lut[raw[i] as usize] as i32 + n).clamp(0, 255) as u8;
        let g = (lut[raw[i + 1] as usize] as i32 + n).clamp(0, 255) as u8;
        let b = (lut[raw[i + 2] as usize] as i32 + n).clamp(0, 255) as u8;

        dst[i] = r;
        dst[i + 1] = g;
        dst[i + 2] = b;
        dst[i + 3] = 255;

        // Fast integer-scaled Rec.601 luminance into [0..63]
        let lum_scaled = (r as u32) * 299 + (g as u32) * 587 + (b as u32) * 114;
        let bin = ((lum_scaled * 63) / 255_000).min(63) as usize;
        hist[bin] += 1;
    }
}

/// Synthesizes the 16-second stereo VoiceMemo_44 forensic PCM buffer (rain, AC hum, WAG-9 horn, vocal, bolt click).
#[no_mangle]
pub extern "C" fn audio_synth_voice_memo(
    left_ptr: *mut f32,
    right_ptr: *mut f32,
    sample_rate: u32,
    duration_sec: u32,
) {
    if left_ptr.is_null() || right_ptr.is_null() || sample_rate == 0 || duration_sec == 0 {
        return;
    }

    let total_samples = (sample_rate as usize) * (duration_sec as usize);
    let left = unsafe { slice::from_raw_parts_mut(left_ptr, total_samples) };
    let right = unsafe { slice::from_raw_parts_mut(right_ptr, total_samples) };
    let sr = sample_rate as f32;

    for (ch_idx, out) in [left, right].into_iter().enumerate() {
        let mut rng: u32 = if ch_idx == 0 { 0xA511_E9B3 } else { 0x4F29_7C1D };
        let mut b0 = 0.0_f32;
        let mut b1 = 0.0_f32;
        let mut b2 = 0.0_f32;
        let mut lp_rain = 0.0_f32;
        let mut hp_prev = 0.0_f32;
        let mut hp_in_prev = 0.0_f32;
        let stereo_spread = if ch_idx == 0 { 1.0_f32 } else { 0.96_f32 };

        for (i, sample) in out.iter_mut().enumerate() {
            let t = (i as f32) / sr;
            let white = xorshift32(&mut rng) * 2.0 - 1.0;

            b0 = 0.996 * b0 + white * 0.04;
            b1 = 0.985 * b1 + white * 0.05;
            let rumble = (b0 + b1) * 0.55 + (TAU * 62.0 * t).sin() * 0.14;
            let hum_180 =
                (TAU * 180.0 * t).sin() * 0.16 + (TAU * 360.0 * t).sin() * 0.03;

            lp_rain = lp_rain * 0.45 + white * 0.55;
            let rain_hp = lp_rain - hp_in_prev + 0.85 * hp_prev;
            hp_in_prev = lp_rain;
            hp_prev = rain_hp;
            let rain_hiss = rain_hp * 0.24;

            let mut horn = 0.0_f32;
            let in_horn1 = (4.0..=7.4).contains(&t);
            let in_horn2 = (11.0..=13.5).contains(&t);
            if in_horn1 || in_horn2 {
                let (local, dur) = if in_horn1 { (t - 4.0, 3.4) } else { (t - 11.0, 2.5) };
                let env = (local / 0.16).min(1.0)
                    * (1.0 - (local - (dur - 1.2)).max(0.0) / 1.2).max(0.0);
                let f1 =
                    (TAU * 415.0 * t).sin() * 0.55 + (TAU * 830.0 * t).sin() * 0.22;
                let f2 = (TAU * 523.25 * t).sin() * 0.48
                    + (TAU * 1046.5 * t).sin() * 0.18;
                let echo = (TAU * 415.0 * (t - 0.18)).sin() * 0.18
                    + (TAU * 523.25 * (t - 0.18)).sin() * 0.16;
                horn = (f1 + f2 + echo) * env * 0.16;
            }

            let mut voice = 0.0_f32;
            if (8.2..=10.5).contains(&t) {
                let lt = t - 8.2;
                let p1 = if lt < 0.7 {
                    ((lt / 0.7) * core::f32::consts::PI).sin()
                } else {
                    0.0
                };
                let p2 = if lt > 1.0 && lt < 2.1 {
                    (((lt - 1.0) / 1.1) * core::f32::consts::PI).sin() * 1.15
                } else {
                    0.0
                };
                b2 = 0.72 * b2 + white * 0.28;
                let formant =
                    (TAU * 780.0 * t).sin() * 0.35 + (TAU * 1240.0 * t).sin() * 0.28 + b2 * 0.32;
                voice = formant * (p1 + p2) * 0.14;
            }

            let mut bolt_click = 0.0_f32;
            if (14.1..=14.24).contains(&t) {
                let dt = t - 14.1;
                bolt_click = ((TAU * 1850.0 * dt).sin() * 0.5 + white * 0.4)
                    * (-dt * 42.0).exp()
                    * 0.28;
            }

            let mix = (rumble + hum_180 + rain_hiss + horn + voice + bolt_click) * stereo_spread;
            *sample = mix.clamp(-0.95, 0.95);
        }
    }
}

/// Real-time biometric ridge correlation score (%) for latent lift alignment.
#[no_mangle]
pub extern "C" fn fingerprint_correlation_score(
    pattern_match: u32,
    rotation_deg: f32,
    target_deg: f32,
    dust_coverage: f32,
) -> f32 {
    let base = if pattern_match != 0 { 99.4 } else { 41.2 };
    let angle_delta = (rotation_deg - target_deg).abs().min(45.0);
    let angle_penalty = (angle_delta / 45.0) * 34.0;
    let dust_factor = dust_coverage.clamp(0.25, 1.0);
    ((base - angle_penalty) * dust_factor).clamp(5.0, 99.4)
}

/// Exact 32-bit FNV-1a hash matching `computeSquadMicroSeed` across Client and Workers.
#[no_mangle]
pub extern "C" fn compute_squad_micro_seed(ptr: *const u8, len: usize) -> u32 {
    if ptr.is_null() || len == 0 {
        return 0x811c_9dc5;
    }
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    let mut hash: u32 = 0x811c_9dc5;
    for &b in bytes {
        hash ^= b as u32;
        hash = hash.wrapping_mul(0x0100_0193);
    }
    hash
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn darkroom_crush_and_process_conserves_pixel_count() {
        let px_count = 128_usize;
        let mut src = vec![0_u8; px_count * 4];
        for i in 0..px_count {
            let base = i * 4;
            src[base] = (i * 2) as u8;
            src[base + 1] = ((i * 2) % 250) as u8;
            src[base + 2] = 180;
            src[base + 3] = 200;
        }
        let mut crushed = vec![0_u8; px_count * 4];
        darkroom_crush_negative(src.as_ptr(), crushed.as_mut_ptr(), px_count);
        assert_eq!(crushed[3], 255);
        assert!(crushed[(px_count - 1) * 4] < 25);

        let mut dst = vec![0_u8; px_count * 4];
        let mut hist = [0_u32; 64];
        darkroom_process_frame(
            crushed.as_ptr(),
            dst.as_mut_ptr(),
            hist.as_mut_ptr(),
            px_count,
            2.8,
            1.6,
            1.2,
            75.0,
            42,
        );
        let hist_sum: u32 = hist.iter().sum();
        assert_eq!(hist_sum, px_count as u32);
        assert!(dst.chunks_exact(4).all(|c| c[3] == 255));
    }

    #[test]
    fn audio_synth_produces_bounded_stereo_waveform() {
        let sr = 44_100_u32;
        let dur = 16_u32;
        let total = (sr * dur) as usize;
        let mut left = vec![0.0_f32; total];
        let mut right = vec![0.0_f32; total];
        audio_synth_voice_memo(left.as_mut_ptr(), right.as_mut_ptr(), sr, dur);

        assert!(left.iter().all(|s| s.is_finite() && (-0.95..=0.95).contains(s)));
        assert!(right.iter().all(|s| s.is_finite() && (-0.95..=0.95).contains(s)));

        // Horn event energy check around t = 5.0s
        let start = (sr * 5) as usize;
        let rms: f32 =
            (left[start..start + 4410].iter().map(|v| v * v).sum::<f32>() / 4410.0).sqrt();
        assert!(rms > 0.05, "Expected measurable horn energy at 5.0s, got {rms}");
    }

    #[test]
    fn fingerprint_score_and_fnv1a_match_expected() {
        let good = fingerprint_correlation_score(1, 0.0, 0.0, 1.0);
        let bad = fingerprint_correlation_score(0, 20.0, 0.0, 1.0);
        assert!(good > 95.0);
        assert!(bad < 45.0);

        let seed_input = b"CID-MH-2026-0418::SCB-4819";
        let rust_hash = compute_squad_micro_seed(seed_input.as_ptr(), seed_input.len());
        let mut expected: u32 = 0x811c_9dc5;
        for &b in seed_input {
            expected ^= b as u32;
            expected = expected.wrapping_mul(0x0100_0193);
        }
        assert_eq!(rust_hash, expected);
    }
}
