import { STAGE_LABELS } from "@/lib/labels";
import { STAGE_ORDER } from "@/lib/stage-rules";

// The five stages in a row. `step` is how far the order has come.
export function StageProgress({ step, paused }: { step: number; paused: boolean }) {
  return (
    <ol className={paused ? "progress paused" : "progress"}>
      {STAGE_ORDER.map((stage, index) => (
        <li
          key={stage}
          className={index <= step ? "reached" : undefined}
          aria-current={index === step ? "step" : undefined}
        >
          {STAGE_LABELS[stage]}
          {paused && index === step && " (paused)"}
        </li>
      ))}
    </ol>
  );
}
