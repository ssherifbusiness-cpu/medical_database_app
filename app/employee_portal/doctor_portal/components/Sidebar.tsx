import PortalSidebar from "@/app/components/PortalSidebar";

export default function Sidebar() {
    return (
        <PortalSidebar
            title="Doctor Portal"
            links={[
                {
                    label: "Dashboard",
                    href: "/employee_portal/doctor_portal/Dashboard",
                },
                {
                    label: "My Patients",
                    href: "/employee_portal/doctor_portal/Patients",
                },
            ]}
        />
    );
}