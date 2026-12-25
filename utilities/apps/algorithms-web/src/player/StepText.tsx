/** Says what the current step does. Screen readers hear it, except while steps play by themselves. */
export function StepText({ text, playing }: { text: string; playing: boolean }) {
  return (
    <p className="step-text" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
      {text}
    </p>
  );
}
