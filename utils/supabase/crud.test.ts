import { vi, expect, test, describe, beforeEach } from "vitest";

// Mock the Supabase client so tests do not modify
// records in the shared database.
const { from } = vi.hoisted(() => ({
    from: vi.fn(),
}));

vi.mock("./server", () => ({
    createClient: async () => ({
        from,
    }),
}));

import {
    createPatient,
    getPatient,
    updatePatient,
    getMostRecentPatient,
    deletePatient
} from "./crud";

describe("Supabase Patients CRUD Test Suite", () => {
    const testPatient = {
        id: 1,
        first_name: "Test-First",
        last_name: "Test-Last",
        date_of_birth: null,
        created_at: "2026-12-09T00:00:00Z",
    };

    // Reset the mock before each test so tests are independent.
    beforeEach(() => {
        from.mockReset();
    });

    test("createPatient() should insert data and return the created record", async () => {
        const single = vi.fn().mockResolvedValue({
            data: testPatient,
            error: null,
        });

        const select = vi.fn().mockReturnValue({ single });
        const insert = vi.fn().mockReturnValue({ select });

        from.mockReturnValue({ insert });

        const { data, error } = await createPatient(
            "Test-First",
            "Test-Last"
        );

        expect(from).toHaveBeenCalledWith("patients");
        expect(insert).toHaveBeenCalledWith({
            first_name: "Test-First",
            last_name: "Test-Last",
        });
        expect(select).toHaveBeenCalled();
        expect(single).toHaveBeenCalled();
        expect(error).toBeNull();
        expect(data).toEqual(testPatient);
    });

    test("getPatient() should find a single record matching the exact ID", async () => {
        const single = vi.fn().mockResolvedValue({
            data: testPatient,
            error: null,
        });

        const eq = vi.fn().mockReturnValue({ single });
        const select = vi.fn().mockReturnValue({ eq });

        from.mockReturnValue({ select });

        const { data, error } = await getPatient(testPatient.id);

        expect(from).toHaveBeenCalledWith("patients");
        expect(select).toHaveBeenCalledWith("*");
        expect(eq).toHaveBeenCalledWith("id", testPatient.id);
        expect(single).toHaveBeenCalled();
        expect(error).toBeNull();
        expect(data).toEqual(testPatient);
    });

    test("updatePatient() should modify partial field records cleanly", async () => {
        const updatedPatient = {
            ...testPatient,
            first_name: "Updated-First",
        };

        const single = vi.fn().mockResolvedValue({
            data: updatedPatient,
            error: null,
        });

        const select = vi.fn().mockReturnValue({ single });
        const eq = vi.fn().mockReturnValue({ select });
        const update = vi.fn().mockReturnValue({ eq });

        from.mockReturnValue({ update });

        const { data, error } = await updatePatient(
            testPatient.id,
            {
                first_name: "Updated-First",
            }
        );

        expect(from).toHaveBeenCalledWith("patients");
        expect(update).toHaveBeenCalledWith({
            first_name: "Updated-First",
        });
        expect(eq).toHaveBeenCalledWith("id", testPatient.id);
        expect(select).toHaveBeenCalled();
        expect(single).toHaveBeenCalled();
        expect(error).toBeNull();
        expect(data).toEqual(updatedPatient);
    });

    test("getMostRecentPatient() should request the newest record", async () => {
        const single = vi.fn().mockResolvedValue({
            data: testPatient,
            error: null,
        });

        const limit = vi.fn().mockReturnValue({ single });
        const order = vi.fn().mockReturnValue({ limit });
        const select = vi.fn().mockReturnValue({ order });

        from.mockReturnValue({ select });

        const { data, error } = await getMostRecentPatient();

        expect(from).toHaveBeenCalledWith("patients");
        expect(select).toHaveBeenCalledWith("*");
        expect(order).toHaveBeenCalledWith("created_at", {
            ascending: false,
        });
        expect(limit).toHaveBeenCalledWith(1);
        expect(single).toHaveBeenCalled();
        expect(error).toBeNull();
        expect(data).toEqual(testPatient);
    });

    test("deletePatient() should request deletion of the correct record", async () => {
        const eq = vi.fn().mockResolvedValue({
            error: null,
        });

        const deleteRecord = vi.fn().mockReturnValue({ eq });

        from.mockReturnValue({
            delete: deleteRecord,
        });

        const { error } = await deletePatient(testPatient.id);

        expect(from).toHaveBeenCalledWith("patients");
        expect(deleteRecord).toHaveBeenCalled();
        expect(eq).toHaveBeenCalledWith("id", testPatient.id);
        expect(error).toBeNull();
    });

    test("createPatient() should return database errors", async () => {
        const databaseError = {
            code: "42501",
            message: "Permission denied",
        };

        const single = vi.fn().mockResolvedValue({
            data: null,
            error: databaseError,
        });

        const select = vi.fn().mockReturnValue({ single });
        const insert = vi.fn().mockReturnValue({ select });

        from.mockReturnValue({ insert });

        const { data, error } = await createPatient(
            "Test-First",
            "Test-Last"
        );

        expect(data).toBeNull();
        expect(error).toEqual(databaseError);
    });

    test("getPatient() should return an error when no record is found", async () => {
        const databaseError = {
            code: "PGRST116",
            message: "No matching patient found",
        };

        const single = vi.fn().mockResolvedValue({
            data: null,
            error: databaseError,
        });

        const eq = vi.fn().mockReturnValue({ single });
        const select = vi.fn().mockReturnValue({ eq });

        from.mockReturnValue({ select });

        const { data, error } = await getPatient(999);

        expect(eq).toHaveBeenCalledWith("id", 999);
        expect(data).toBeNull();
        expect(error).toEqual(databaseError);
    });
});