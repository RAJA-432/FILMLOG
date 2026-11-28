/**
 * Renders a 0-10 rating as five stars (each star = 2 points), with a partial
 * fill for half/partial values. `scale` controls the numeric label: 10 shows
 * "x.x/10", 5 shows "x.x/5".
 */
export default function StarRating({
  value = 0,
  count,
  size = "md",
  showValue = true,
  scale = 10,
}) {
  const numeric = Number(value) || 0;
  const percent = Math.max(0, Math.min(100, (numeric / 10) * 100));
  const textSize = size === "sm" ? "text-sm" : size === "lg" ? "text-2xl" : "text-lg";
  const display = scale === 5 ? (numeric / 2).toFixed(1) : numeric.toFixed(1);
  const suffix = scale === 5 ? "/5" : "/10";

  return (
    <span className="inline-flex items-center gap-1" title={`${display} out of ${scale}`}>
      <span className="relative inline-block leading-none" aria-hidden="true">
        <span className={`${textSize} tracking-tight text-gray-300`}>★★★★★</span>
        <span
          className={`absolute inset-0 overflow-hidden whitespace-nowrap ${textSize} tracking-tight text-yellow-500`}
          style={{ width: `${percent}%` }}
        >
          ★★★★★
        </span>
      </span>
      {showValue ? (
        <span className="text-xs text-gray-500">
          {display}
          {suffix}
        </span>
      ) : null}
      {count != null ? <span className="text-xs text-gray-400">({count})</span> : null}
      <span className="sr-only">
        {display} out of {scale}
      </span>
    </span>
  );
}
