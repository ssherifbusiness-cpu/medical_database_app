import styles from "../PatientPortal.module.css";
import PortalSidebar from "@/app/components/PortalSidebar";

export default function Sidebar({ name }: { name: string }) {
  const initials = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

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
        <div className={styles.profile}>
          <div className={styles.avatar} aria-hidden="true">
            {initials || "?"}
          </div>
          <div>
            <div className={styles.profileName}>
              {name || "Your name"}
            </div>
            <p className={styles.profileMeta}>Patient</p>
          </div>
        </div>
      </div>
    </PortalSidebar>
  );
}