import AddActivity from "@/components/admin/AddActivity";
import AdminLayout from "@/components/admin/AdminLayout";

export default function ActivitiesAdminPage() {
  return (
    <div className="min-h-screen bg-background">
      <AdminLayout>
        <AddActivity />
      </AdminLayout>
    </div>
  );
}
