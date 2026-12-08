// this is now the preview file.

import { PDFViewer, PDFDownloadLink } from "@react-pdf/renderer";   // using semi-colons is good practice btw if you're judging me. The Java in me will have it no other way.
import SummaryPdf from "./SummaryPdf";
import type { SummaryFields } from "./summaryTemplate";

export default function SummaryPreview({ summary }: { summary: SummaryFields }) {
    const pdfDocument = <SummaryPdf summary={summary} />;

    return (
        <>
            <PDFViewer width="100%" height={500}>
                {pdfDocument}
            </PDFViewer>

            <PDFDownloadLink
                key={JSON.stringify(summary)}   // this fixes the error that the download link wouldn't refresh on update
                document={pdfDocument}
                fileName="after-visit-summary.pdf"
                className="checkin-clear-button inline-flex items-center justify-center w-full mt-3 no-underline"
            >
                {({ loading, error }) => {
                    if (error) return "Could not prepare PDF";
                    return loading
                        ? "Preparing PDF..."
                        : "Download After Visit Summary";
                }}
            </PDFDownloadLink>
        </>
    );
}