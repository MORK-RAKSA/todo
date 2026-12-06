let player: HTMLAudioElement | undefined;
let attempt = 0;

async function play(preview: boolean) {
  const id = ++attempt;
  try {
    const session = (
      navigator as Navigator & {
        audioSession?: { type: string };
      }
    ).audioSession;
    if (session) session.type = "playback";
    const manifest = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]',
    );
    player ??= new Audio(
      new URL("reminder-chime.wav", manifest?.href ?? location.href).href,
    );
    player.currentTime = 0;
    await player.play();
    if (!preview && id === attempt) player.pause();
    return true;
  } catch {
    return false;
  }
}

export const prepareReminderSound = () => play(false);
export const playReminderSound = () => play(true);
