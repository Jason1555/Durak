let context: AudioContext | undefined;
let master: GainNode | undefined;
let enabled = false;

export type SoundEvent =
  | 'select'
  | 'attack'
  | 'defend'
  | 'take'
  | 'pass'
  | 'cleared'
  | 'pickedUp'
  | 'win'
  | 'lose'
  | 'error'
  | 'deal';

const tones: Record<SoundEvent, number[]> = {
  select: [220],
  attack: [148, 204],
  defend: [262, 392],
  take: [196, 148],
  pass: [164],
  cleared: [247, 311],
  pickedUp: [190, 140],
  win: [262, 330, 392, 523],
  lose: [246, 185],
  error: [130, 118],
  deal: [294, 349],
};

export function setAudio(value: boolean): void {
  enabled = value;
  if (master) master.gain.value = Number(value);
}

export function unlockAudio(): void {
  if (!enabled) return;
  try {
    if (!context) {
      const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      context = new AudioCtx();
      master = context.createGain();
      master.gain.value = Number(enabled);
      master.connect(context.destination);
    }
    if (context.state !== 'running') {
      context.resume().catch(() => {});
    }
  } catch {
    /* Optional feedback. */
  }
}

export function sound(event: SoundEvent): void {
  if (!enabled || context?.state !== 'running' || !master || !tones[event]) return;
  const freqs = tones[event];
  freqs.forEach((frequency, index) => {
    if (!context || !master) return;
    const at = context.currentTime + index * 0.042;
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = event === 'attack' || event === 'error' ? 'triangle' : 'sine';
    tone.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, at);
    const peak = event === 'select' || event === 'pass' ? 0.045 : 0.075;
    envelope.gain.linearRampToValueAtTime(peak, at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.085);
    tone.connect(envelope).connect(master);
    tone.onended = () => {
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(at);
    tone.stop(at + 0.095);
  });
}
