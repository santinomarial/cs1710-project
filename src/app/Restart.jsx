/** Quiet top-right control: forget opened passports and replay the opening. */
export default function Restart({ onRestart }) {
  return (
    <button type="button" className="restart label" onClick={onRestart} title="Restart from the beginning" aria-label="Restart the story from the beginning">
      <span aria-hidden="true">↺</span> Restart
    </button>
  );
}
