import styles from "../PatientPortal.module.css";
import PortalSidebar from "@/app/components/PortalSidebar";

interface Medication {
  id: number;
  name: string;
  dosage: string;
  frequency: string;
}

export default function Sidebar({
  name,
  mrn = "",
  medications = [],
}: {
  name: string;
  mrn?: string;
  medications?: Medication[];
}) {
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
            <p className={styles.profileMeta}>
              {mrn ? `MRN ${mrn}` : "Patient"}
            </p>
          </div>
        </div>

        <section className={styles.meds} aria-label="Medications">
          <h2 className={styles.medsTitle}>Medications</h2>
          {medications.length > 0 ? (
            <ul className={styles.medList}>
              {medications.map((med) => (
                <li key={med.id} className={styles.medItem}>
                  <span className={styles.medName}>
                    {med.name}
                  </span>
                  <span className={styles.profileMeta}>
                    {med.dosage} · {med.frequency}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.profileMeta}>
              No medications on file.
            </p>
          )}
        </section>
      </div>
    </PortalSidebar>
  );
}