// import { Document, Page, Text } from "@react-pdf/renderer";

// // create functions to take in and write data to the pdf 
// // this stuff will be called when using the form

// const meetingData = {       // supposedly this is an object. This is default data like who met and when
//   make: "Toyota",
//   model: "Camry",
//   year: 2024,
//   // A function inside an object is called a "method"
//   start: function() {
//     console.log("Engine started!");
//   }
// };


// export type SummaryFields = {
//   visitNotes: string;
// };

// export default function SummaryPdf({ summary }: { summary: SummaryFields }) {
//   return (
//     <Document>
//       <Page size="LETTER" style={{ padding: 36, fontSize: 12 }}>
//         <Text style={{ fontSize: 22, marginBottom: 16 }}>
//           After Visit Summary
//         </Text>
//         <Text style={{ fontSize: 14, marginBottom: 6 }}>Visit notes</Text>
//         <Text>{summary.visitNotes}</Text>
//       </Page>
//     </Document>
//   );
// }
import { Document, Page, Text, View } from "@react-pdf/renderer";
import { summarySections, type SummaryFields } from "./summaryTemplate";

export default function SummaryPdf({ summary }: { summary: SummaryFields }) {
  return (
    <Document>
      <Page size="LETTER" style={{ padding: 36, fontSize: 11 }}>
        <Text style={{ fontSize: 22, marginBottom: 12 }}>After Visit Summary</Text>

        <View style={{ marginBottom: 16 }}>
          <Text>Patient: {summary.patientName}</Text>
          <Text>Date of birth: {summary.dateOfBirth}</Text>
          <Text>Visit date: {summary.visitDate}</Text>
          <Text>Clinician: {summary.clinician}</Text>
          <Text>Clinic: {summary.clinic}</Text>
        </View>

        {summarySections.map(({ field, label }) => (
          <View key={field} style={{ marginBottom: 12 }}>
            <Text minPresenceAhead={24} style={{ fontSize: 13, marginBottom: 4 }}>
              {label}
            </Text>
            <Text>{summary[field]}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
}