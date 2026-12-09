import PortalSidebar from "@/app/components/PortalSidebar";

export default function Sidebar() {
    return (
        <PortalSidebar
            title="Admin Portal"
            links={[
                {
                    label: "Dashboard",
                    href: "/employee_portal/admin_portal/Dashboard",
                },
                {
                    label: "User Management",
                    href: "/employee_portal/admin_portal/ChangePerms",
                },
            ]}
        />
    );
}