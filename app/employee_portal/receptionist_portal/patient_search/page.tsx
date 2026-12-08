'use client';
import { useEffect, useState, useCallback } from 'react';
import { Trash } from 'lucide-react'

type User = {
  id: string;
  email: string | null;
  banned_until: string | null;
  created_at: string;
  confirmed_at: string | null;
  confirmation_sent_at: string | null;
  is_anonymous: boolean;
  is_sso_user: boolean;
  invited_at: string | null;
  last_sign_in_at: string | null;

  phone: string | null;
  app_metadata: {
    provider: string;
    providers: string[];
    role?: string;

  };
}
export default function PatientSearch() {
  const [users, setUsers] = useState<User[]>([]);

  const fetchUsers = useCallback(async () => {
    const response = await fetch('/api/receptionist/register_user')
    const result = await response.json()
    if (response.ok) {
      setUsers(result.users);
    } else {
      console.error(result.error)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchUsers])


  async function updateRole(userId: string, role: string) {
    const response = await fetch('/api/receptionist/register_user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId, role }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error(result.error);
      return;
    }

    setUsers((currentUsers) =>
      currentUsers.map((user) =>
        user.id === userId
          ? {
            ...user,
            app_metadata: {
              ...user.app_metadata,
              role,
            },
          }
          : user
      )
    );
  }

  async function deleteUser(userId: string) {
    const response = await fetch(`/api/receptionist/register_user/${userId}`, { method: "DELETE" })

    const result = await response.json()
    if (!response.ok) {
      console.error(result.error);
      return;
    }
    setUsers((prev) => prev.filter((user) => user.id !== userId))
  }

  return (
    <div className="flex flex-col gap-4">
      <div>User Management</div>
      <table className="w-fit">
        <thead>
          <tr className="border b-2">
            <th>Email</th>
            <th>Role</th>
            <th>Created At</th>
            <th>Deleted</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td className="">{user.email}</td>
              <td className="">
                <select
                  value={user.app_metadata?.role ?? ''}
                  onChange={(e) => updateRole(user.id, e.target.value)}>
                  <option disabled value="">Unassigned</option>
                  <option value="patient">Patient</option>
                  <option disabled value="doctor">Doctor</option>
                  <option disabled value="receptionist">Receptionist</option>
                  <option disabled value="admin">Admin</option>
                </select>
              </td>
              <td>
                {user.created_at}
              </td>
              <td className="">
                <button onClick={() => deleteUser(user.id)} className="bg-red-400 hover:bg-red-300 p-2 rounded">
                  <Trash />
                </button>
              </td>

            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

