import { useEffect, useState } from "react";
import api from "../api";
import { useSearchParams } from "react-router";
import UserForm from "./UserForm";


const API_URL = "http://localhost:3000/api/users";

const User = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [users, setUsers] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = () => {
    api.get(API_URL)
      .then(({ data }) => setUsers(data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load users. Check the backend."))
      .then(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const closeForm = () => {
    setEditingUser(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    setError("");
    const request = editingUser
      ? api.put(`${API_URL}/${editingUser._id}`, formData)
      : api.post(API_URL, formData);

    request.then(({ data }) => {
      if (editingUser) {
        setUsers((current) => current.map((user) => user._id === data.Updateduser._id ? data.Updateduser : user));
      } else {
        setUsers((current) => [...current, data]);
      }
      closeForm();
    }).catch((err) => setError(err.response?.data?.message || "Unable to save user."));
  };

  const handleDelete = (user) => {
    if (!window.confirm(`Delete "${user.username}"?`)) return;
    api.delete(`${API_URL}/${user._id}`)
      .then(() => setUsers((current) => current.filter((item) => item._id !== user._id)))
      .catch((err) => setError(err.response?.data?.message || "Unable to delete user."));
  };

  const filteredUsers = users.filter((user) =>
    [user.username, user.email, user.phonenumber].some((value) =>
      String(value || "").toLowerCase().includes(searchQuery)
    )
  );

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#203b5e]">Users</h1>
        {!isFormOpen && <button type="button" onClick={() => { setEditingUser(null); setIsFormOpen(true); }} className="rounded-lg bg-[#203b5e] px-8 py-4 text-sm font-bold text-white hover:bg-[#182f4d]">+ New User</button>}
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {isFormOpen && <UserForm key={editingUser?._id || "new"} user={editingUser} onSubmit={handleSave} onCancel={closeForm} />}
      {!isFormOpen && (loading ? <p>Loading users...</p> : filteredUsers.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredUsers.map((user) => (
            <article key={user._id} className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#929db0] bg-white p-4">
              <h2 className="mb-3 text-base font-semibold text-zinc-900">{user.username}</h2>
              <p className="mb-2 break-all text-sm text-[#65758b]">{user.email}</p>
              <p className="mt-auto text-sm text-[#8290a5]">{user.phonenumber}</p>
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => { setEditingUser(user); setIsFormOpen(true); }} className="rounded-md border px-3 py-1 text-xs">Edit</button>
                <button type="button" onClick={() => handleDelete(user)} className="rounded-md border border-red-200 px-3 py-1 text-xs text-red-700">Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : <p className="text-sm text-zinc-600">{users.length ? "No users match your search." : "No users yet."}</p>)}
    </main>
  );
};

export default User;
