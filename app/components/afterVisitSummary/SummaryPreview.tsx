// this is now the preview file. 

import { PDFViewer } from "@react-pdf/renderer";
import SummaryPdf, { type SummaryFields } from "./SummaryPdf";

export default function SummaryPreview({ summary }: { summary: SummaryFields }) {
  return (
    <PDFViewer width="100%" height={500}>
      <SummaryPdf summary={summary} />
    </PDFViewer>
  );
}



