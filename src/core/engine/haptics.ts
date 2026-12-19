/**
 * Safe mobile tactile vibration (Haptics) wrapper around navigator.vibrate.
 * Gracefully no-ops on desktop browsers, iOS Safari, or when sound/haptics are muted.
 */

class HapticsEngine {
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private pulse(pattern: number | number[]): void {
    if (!this.enabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Safe no-op on restricted browsers
    }
  }

  /** Short crisp confirmation tap on correct diagnosis */
  public vibrateSuccess(): void {
    this.pulse(20);
  }

  /** Double vibration on mistake (stronger on heart loss) */
  public vibrateError(lostHeart: boolean): void {
    this.pulse(lostHeart ? [45, 55, 70] : [28, 40, 28]);
  }

  /** Punchy defibrillation charge + shock pattern for VF / VT stabilization */
  public vibrateDefibShock(): void {
    this.pulse([22, 30, 85, 38, 32]);
  }

  /** Brief urgent warning pulse when an SOS arrest arrives */
  public vibrateSosAlert(): void {
    this.pulse([32, 42, 32]);
  }

  /** Light celebratory pop for positive ER events / rewards */
  public vibratePositiveEvent(): void {
    this.pulse([16, 28, 26]);
  }

  /** Subtle microscopic tactile tick when snapping between Shop Carousel cards */
  public vibrateCarouselSnap(): void {
    this.pulse(8);
  }
}

export const hapticsEngine = new HapticsEngine();
