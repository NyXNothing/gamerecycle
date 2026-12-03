const Textarea = ({ invalid = false, className = "", rows = 4, ...props }) => {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid}
      className={`w-full rounded-lg border bg-surface px-3 py-2 text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 ${
        invalid ? "border-coral" : "border-line"
      } ${className}`}
      {...props}
    />
  );
};

export default Textarea;
