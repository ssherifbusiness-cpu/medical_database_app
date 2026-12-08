// import { useState, useEffect, useRef } from "react"
// import { createClient } from "@/utils/supabase/client";
// import { useRouter } from "next/navigation";            // actual form to pop up stored here. This is the client component.


// <dialog id="dialog">
//   <button type="button" id="close">Close dialog</button>
// </dialog>

// <p><button id="open">Open dialog</button></p>
// <p><button id="alert">Trigger alert</button></p>

// const dialog = document.getElementById("dialog");
// const openButton = document.getElementById("open");
// const closeButton = document.getElementById("close");
// const alertButton = document.getElementById("alert");

// // Open button opens a modal dialog
// openButton.addEventListener("click", () => {
//   dialog.showModal();
// });

// // Alert button triggers an alert
// alertButton.addEventListener("click", () => {
//   alert("you clicked me!");
// });

// // Close button closes the dialog box
// closeButton.addEventListener("click", () => {
//   dialog.close();
// });

'use client'

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { emptySummary, summarySections, type SummaryFields } from "./summaryTemplate";
import { createClient } from "@/utils/supabase/client";     // need to talk with the DB
import UniversalDoubleClickGuard from "../UniversalDoubleClickGuard";

const SummaryPreview = dynamic(() => import("./SummaryPreview"), {
    ssr: false,
});

type SummaryFormProps = {
    appointmentId: number;
    visitDetails: Pick<SummaryFields, "patientName" | "dateOfBirth" | "visitDate" | "clinician">;
};

export default function SummaryForm({ appointmentId, visitDetails }: SummaryFormProps) {    // details for popup
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [summary, setSummary] = useState(emptySummary);

    function updateSection(field: keyof SummaryFields, value: string) {     // used here
        setSummary((previous) => ({ ...previous, [field]: value }));
    }

    async function openDialog() {     // opendDialog updated for supabase.
        const supabase = createClient();

        const { data, error } = await supabase
            .from("after_visit_summaries")
            .select("fields")
            .eq("appointment_id", appointmentId)
            .maybeSingle();

        if (error) {
            alert("Could not load the summary.");
            return;
        }

        setSummary({
            ...emptySummary,
            ...(data?.fields ?? {}),
            ...visitDetails
        });

        dialogRef.current?.showModal();
    }

    function closeDialog() {
        dialogRef.current?.close();
    }

    async function saveSummary(release = false) {
        const supabase = createClient();

        const { error } = await supabase
            .from("after_visit_summaries")
            .upsert(
                {
                    appointment_id: appointmentId,
                    fields: summary,
                    ...(release ? { released_fields: summary } : {}),
                    updated_at: new Date().toISOString(),
                },
                { onConflict: "appointment_id" }
            );

        if (error) {
            console.error("Summary save failed", error.code, error.message);
            alert("Could not save the summary.");
            return;
        }

        alert("Summary saved.");
    }

    return (
        <>
            <UniversalDoubleClickGuard
                loadingText="Loading summary..."
                className="checkin-button"
                action={openDialog}
            >
                Open After Visit Summary
            </UniversalDoubleClickGuard>

            <dialog
                ref={dialogRef}
                aria-label="After visit summary"
                className="m-auto rounded border p-4"
            >
                {summarySections.map(({ field, label }) => (
                    <label className="mb-3 block" key={field}>
                        {label}
                        <textarea
                            className="block w-full rounded border p-2"
                            rows={2}
                            value={summary[field]}
                            onChange={(event) => updateSection(field, event.target.value)}
                        />
                    </label>
                ))}

                <SummaryPreview summary={summary} />

                <div className="checkin-buttons mt-3 flex-wrap">
                    <button
                        type="button"
                        className="checkin-clear-button"
                        onClick={closeDialog}
                    >
                        Close
                    </button>

                    <UniversalDoubleClickGuard
                        loadingText="Saving summary..."
                        className="checkin-clear-button"
                        action={saveSummary}
                    >
                        Save Summary
                    </UniversalDoubleClickGuard>

                    <UniversalDoubleClickGuard
                        loadingText="Releasing summary..."
                        className="checkin-button"
                        action={() => saveSummary(true)}
                    >
                        Release to Patient
                    </UniversalDoubleClickGuard>
                </div>
            </dialog>
        </>
    );
}