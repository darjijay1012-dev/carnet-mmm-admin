interface SectionHeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-text-primary font-semibold text-[15px]">{title}</h2>
      {action && <div>{action}</div>}
    </div>
  );
}
