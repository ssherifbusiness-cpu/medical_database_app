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

import { useRef, useState} from "react";
import dynamic from "next/dynamic";
import { emptySummary, summarySections, type SummaryFields } from "./summaryTemplate";

const SummaryPreview = dynamic(() => import("./SummaryPreview"), {
  ssr: false,
});

export default function SummaryForm() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [summary, setSummary] = useState(emptySummary);

function updateSection(field: keyof SummaryFields, value: string) {
  setSummary((previous) => ({ ...previous, [field]: value }));
}
  function openDialog() {
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button type="button" onClick={openDialog}>
        Open After Visit Summary
      </button>
             <dialog
               ref={dialogRef}
                aria-label="After visit summary"
              className="m-auto rounded border p-4"
              >
            <label className="block">
             Visit notes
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
              
        </label>

    <SummaryPreview summary={{ visitNotes }} />

        <button type="button" onClick={closeDialog}>
          Close dialog
        </button>
      </dialog>
    </>
  );
}
