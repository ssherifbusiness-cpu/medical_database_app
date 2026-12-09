import PortalSidebar from "@/app/components/PortalSidebar";
import styles from "../PatientPortal.module.css";

export default function Sidebar({ name }: { name: string }) {
  return (
    <PortalSidebar
      title="Patient Portal"
      links={[
        {
          label: "Dashboard",
          href: "/patient_portal",
        },
      ]}
    >
      <div className={styles.sidebarContent}>
        <div className={styles.profileName}>{name}</div>
      </div>
    </PortalSidebar>
  );
}