const EmptyState = ({ icon: Icon, title, text, action }) => {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      {Icon && <Icon size={36} className="mb-3 text-muted" />}
      <p className="font-display text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

export default EmptyState;
