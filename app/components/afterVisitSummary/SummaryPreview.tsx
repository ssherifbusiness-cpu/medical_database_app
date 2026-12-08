// this is now the preview file. 

import { PDFViewer, PDFDownloadLink } from "@react-pdf/renderer";   // using semi-colons is good practice btw if you're judging me. The Java in me will have it no other way. 
import SummaryPdf from "./SummaryPdf";
import type { SummaryFields } from "./summaryTemplate";
import type { ReactNode } from "react";

export default function SummaryPreview({
  summary,
  footerActions,
}: {
  summary: SummaryFields;
  footerActions?: ReactNode;
}) {
  const pdfDocument = <SummaryPdf summary={summary} />;

  return (
    <>
      <PDFViewer width="100%" height={500}>
        {pdfDocument}
      </PDFViewer>

      <div className={footerActions
  ? "mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-current/20 pt-4"
  : undefined}
>
  <PDFDownloadLink
    key={JSON.stringify(summary)}
    document={pdfDocument}
    fileName="after-visit-summary.pdf"
    className={footerActions
      ? "rounded-md border border-current/30 px-3 py-2 text-sm font-medium hover:opacity-75"
      : "underline"}
  >
    {({ loading, error }) => {
      if (error) return "Could not prepare PDF";
      return loading ? "Preparing PDF..." : "Download PDF";
    }}
  </PDFDownloadLink>

  {footerActions && (
  <div className="mt-3 flex flex-wrap items-center justify-end gap-3" /* footer w/ buttons. Widen if they dissappear again*/>
    {footerActions}
  </div>
)}
</div>
    </>
  );
}