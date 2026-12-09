"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import UniversalDoubleClickGuard from "../UniversalDoubleClickGuard";
import { emptySummary, type SummaryFields } from "./summaryTemplate";       // patient version of SummaryPreview

const SummaryPreview = dynamic(() => import("./SummaryPreview"), { ssr: false });

type ReleasedSummary = {
  appointment_id: number;
  fields: SummaryFields;
};

export default function PatientSummary() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visits, setVisits] = useState<ReleasedSummary[]>([]);
  const [selected, setSelected] = useState<ReleasedSummary | null>(null);

  async function openSummaries() {
    const { data, error } = await createClient().rpc("get_my_after_visit_summaries");

    if (error) {
      alert("Could not load your summaries.");
      return;
    }

    setVisits(data ?? []);
    setSelected(data?.[0] ?? null);
    dialog.current?.showModal();
  }

  return (
    <>
      <UniversalDoubleClickGuard className="checkin-clear-button" action={openSummaries} loadingText="Loading summaries...">
        View After Visit Summaries
      </UniversalDoubleClickGuard>

      <dialog
        ref={dialog}
        aria-label="After Visit Summaries"
        className="m-auto max-h-[90vh] w-[90vw] max-w-3xl rounded border p-4"
      >
        <div className="mb-3 flex flex-wrap gap-3">
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
          {visits.map((visit) => (
            <button
              type="button"
              key={visit.appointment_id}
              onClick={() => setSelected(visit)}
            >
              {visit.fields.visitDate || `Visit #${visit.appointment_id}`}
            </button>
          ))}
        </div>

        {selected ? (
          <SummaryPreview summary={{ ...emptySummary, ...selected.fields }} />
        ) : (
          <p>No summaries have been shared with you yet.</p>
        )}
      </dialog>
    </>
  );
}