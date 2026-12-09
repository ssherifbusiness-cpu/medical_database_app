import PortalSidebar from "@/app/components/PortalSidebar";

export default function Sidebar() {
    return (
        <PortalSidebar
            title="Receptionist Portal"
            links={[
                {
                    label: "Dashboard",
                    href: "/employee_portal/receptionist_portal",
                },
                {
                    label: "Patient Check-In",
                    href: "/employee_portal/receptionist_portal/patient_check_in",
                },
                {
                    label: "Appointments",
                    href: "/employee_portal/receptionist_portal/appointments",
                },
                {
                    label: "Patient Search",
                    href: "/employee_portal/receptionist_portal/patient_search",
                },
                {
                    label: "Patient Registration",
                    href: "/employee_portal/receptionist_portal/patient_registration",
                },
            ]}
        />
    );
}