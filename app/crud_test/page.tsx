// This page was originally designed to use the CRUD features found in utils/supabase/crud.ts
// to test whether or not the database connection and RLS is functioning as expected.

// Live CRUD operations have been disabled to prevent
// unintended changes to patient records.

export default function CrudTestPage() {
    return (
        <main>
            <h1>Supabase (Patient) CRUD Test</h1>

            <p>
                Live CRUD testing is disabled on this page.
                Automated CRUD tests should be run using Vitest.
            </p>
        </main>
    );
}