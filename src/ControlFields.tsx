import React from "react";

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  percent = false,
  className = "",
  context = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  percent?: boolean;
  className?: string;
  context?: string;
}) {
  const fill = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const precision = Math.min(4, String(step).split(".")[1]?.length ?? 0);
  return (
    <label className={`range-field ${className}`}>
      <span className="control-label">{label}</span>
      <output>
        {percent ? `${Math.round(value * 100)}%` : value.toFixed(precision)}
      </output>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={`${label}${context ? ` ${context}` : ""}`}
        style={{ "--range-fill": `${fill}%` } as React.CSSProperties}
        onChange={(event) => onChange(+event.target.value)}
      />
    </label>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  context = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  context?: string;
}) {
  return (
    <label className="color-field">
      <span className="control-label">{label}</span>
      <span className="color-field-value">
        <input
          type="color"
          value={value}
          aria-label={`${label}${context ? ` ${context}` : ""}`}
          onChange={(event) => onChange(event.target.value)}
        />
        <code aria-hidden="true">{value.toUpperCase()}</code>
      </span>
    </label>
  );
}
