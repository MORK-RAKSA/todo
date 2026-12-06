const audioSession = () =>
  (navigator as Navigator & { audioSession?: { type: string } }).audioSession;

let audio: AudioContext | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

export async function allowFocusSound() {
  try {
    const session = audioSession();
    if (session) session.type = "playback";
    audio ??= new AudioContext();
    if (audio.state !== "running") await audio.resume();
    return audio.state === "running";
  } catch {
    return false;
  }
}

function chime(context: AudioContext) {
  const start = context.currentTime;
  const volume = context.createGain();
  volume.connect(context.destination);

  for (const [index, pitch] of [659.25, 880, 1046.5].entries()) {
    const note = context.createOscillator();
    const time = start + index * 0.15;
    note.frequency.value = pitch;
    note.connect(volume);
    volume.gain.setValueAtTime(0.001, time);
    volume.gain.exponentialRampToValueAtTime(0.2, time + 0.025);
    volume.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    note.start(time);
    note.stop(time + 0.15);
    if (index === 2) note.onended = () => volume.disconnect();
  }
}

export async function updateFocusSound(
  deadline: number | null,
  sound: boolean,
) {
  clearTimeout(timer);
  if (!sound || deadline === null || deadline <= Date.now()) return;

  timer = setTimeout(() => {
    if (
      document.visibilityState === "visible" &&
      audio?.state === "running" &&
      Date.now() - deadline < 4000
    )
      chime(audio);
  }, deadline - Date.now());
}

export async function previewFocusSound() {
  if (!(await allowFocusSound()) || !audio) return false;
  chime(audio);
  return true;
}
