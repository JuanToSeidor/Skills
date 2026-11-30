interface AdminPlaceholderProps {
  title: string;
  description: string;
  upcoming: string[];
}

/** Temporary content for admin pages whose features are not built yet. */
export function AdminPlaceholder({ title, description, upcoming }: AdminPlaceholderProps) {
  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-1">
        <p className="text-neutral-800 text-sm font-medium">Administrador</p>
        <h1 className="text-2xl font-semibold text-neutral-900">{title}</h1>
        <p className="text-neutral-800">{description}</p>
      </div>

      <div className="bg-container rounded-2xl p-6 flex flex-col gap-3 border border-slate-100">
        <p className="font-semibold text-neutral-900">Próximamente</p>
        <ul className="list-disc pl-5 text-neutral-800 flex flex-col gap-1">
          {upcoming.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
