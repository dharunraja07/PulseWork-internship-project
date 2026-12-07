import { useEffect, useState } from "react";
import { Link } from "react-router";
import api from "../api";

const Workspaces = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/workspaces")
      .then(({ data }) => setWorkspaces(data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
      })
      .then(() => setLoading(false));
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    const workspaceName = name.trim();
    if (!workspaceName) return;

    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/api/workspaces", { name: workspaceName });
      setWorkspaces((current) => [data, ...current]);
      setName("");
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to create workspace.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <h1 className="mb-6 text-2xl font-semibold text-[#203b5e]">Workspaces</h1>

      <form
        onSubmit={handleCreate}
        className="mb-8 flex max-w-2xl gap-3 max-sm:flex-col"
      >
        <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
        <input
          id="workspace-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          placeholder="Name your workspace"
          className="min-h-12 min-w-0 flex-1 rounded-md border-2 border-[#929db0] px-4 text-sm focus-visible:outline-2 focus-visible:outline-[#203b5e]"
        />
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="rounded-lg bg-[#203b5e] px-6 py-3 text-sm font-bold text-white hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Creating..." : "Create workspace"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-zinc-600">Loading workspaces...</p>
      ) : workspaces.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {workspaces.map((workspace) => (
            <li
              key={workspace._id}
              className="rounded-xl border-2 border-[#929db0] bg-white p-5"
            >
              <h2 className="text-lg font-semibold text-[#203b5e]">{workspace.name}</h2>
              <p className="mt-1 text-sm text-[#65758b]">{workspace.role}</p>
              <Link
                to={`/tasks?workspaceId=${encodeURIComponent(workspace._id)}`}
                className="mt-5 inline-flex rounded-lg bg-[#203b5e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#182f4d]"
              >
                Open workspace tasks
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600">No workspaces yet. Create one to get started.</p>
      )}
    </main>
  );
};

export default Workspaces;
