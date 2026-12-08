export const emptySummary = {
  patientName: "",
  dateOfBirth: "",
  visitDate: "",
  clinician: "",
  clinic: "",
  visitNotes: "",
  medicineChanges: "",
  homeCare: "",
  followUp: "",
  whenToGetHelp: "",
  otherNotes: "",
};

export type SummaryFields = typeof emptySummary;

export const summarySections = [    // I know this file is in camel caps unlike the others. Might fix later
  { field: "visitNotes", label: "Why you came in and what we discussed" },
  { field: "medicineChanges", label: "What changed with your medicines" },
  { field: "homeCare", label: "What to do at home" },
  { field: "followUp", label: "Tests, referrals and follow-up" },
  { field: "whenToGetHelp", label: "When to get help" },
  { field: "otherNotes", label: "Other notes and resources" },
] as const;