import "./night.css";

interface NightStepperProps {
  stepCount: number;
  current: number;
}

export function NightStepper({ stepCount, current }: NightStepperProps) {
  return (
    <div
      className="night-dots"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={stepCount}
      aria-valuenow={current + 1}
      aria-label={`Step ${current + 1} of ${stepCount}`}
    >
      {Array.from({ length: stepCount }, (_, i) => (
        <span
          key={i}
          className={
            i === current ? "night-dot active" : i < current ? "night-dot done" : "night-dot"
          }
        />
      ))}
    </div>
  );
}
