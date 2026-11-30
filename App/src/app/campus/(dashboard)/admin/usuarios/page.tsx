import { RoleGuard } from "@/components/RoleGuard";
import { AdminPlaceholder } from "@/components/admin/AdminPlaceholder";
import { ROLES } from "@/lib/roles";

export default function AdminUsuariosPage() {
  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <AdminPlaceholder
        title="Usuarios"
        description="Gestiona los usuarios de tu workspace."
        upcoming={[
          "Agregar usuarios al workspace",
          "Ver y editar los usuarios existentes",
        ]}
      />
    </RoleGuard>
  );
}
