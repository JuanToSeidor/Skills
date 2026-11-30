import { RoleGuard } from "@/components/RoleGuard";
import { AdminPlaceholder } from "@/components/admin/AdminPlaceholder";
import { ROLES } from "@/lib/roles";

export default function AdminPersonalizacionPage() {
  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <AdminPlaceholder
        title="Personalización"
        description="Ajusta la apariencia del campus para tu workspace."
        upcoming={["Cambiar los colores de la cabecera"]}
      />
    </RoleGuard>
  );
}
