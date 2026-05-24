interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function PageHeader({ action }: PageHeaderProps) {
  if (!action) return null;
  return (
    <div className="flex justify-end mb-5">
      <div className="flex items-center gap-3">{action}</div>
    </div>
  );
}
