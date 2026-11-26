import { C } from '../content';
import { Novel } from '../Novel';

// 本部長からの指令（ノベル形式）
export function Prologue({ onNext }: { onNext: () => void }) {
  const p = C.story.prologue;
  return <Novel lines={p.lines} speaker={p.speaker} finishLabel={p.button} onDone={onNext} caseLabel={p.caseLabel} caseTitle={p.caseTitle} cuts={p.cuts} />;
}
