import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api, { socket } from "../api";
import Tasks from "./Tasks";

const Workspaces = () => {
  const { workspaceId } = useParams();
  const [workspaces, setWorkspaces] = useState([]);
  const [members, setMembers] = useState([]);
  const [membersLoadedFor, setMembersLoadedFor] = useState(null);
  const [name, setName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/workspaces")
      .then(({ data }) => setWorkspaces(data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
      })
      .then(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!workspaceId) return undefined;
    let active = true;
    api.get(`/api/workspaces/${workspaceId}/members`)
      .then(({ data }) => {
        if (active) setMembers(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message ?? "Unable to load workspace members.");
        }
      })
      .then(() => {
        if (active) setMembersLoadedFor(workspaceId);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return undefined;
    const handleMemberAdded = (member) => {
      setMembers((current) => current.some((item) => item._id === member._id)
        ? current
        : [...current, member]);
    };
    socket.on("workspace:member-added", handleMemberAdded);
    return () => socket.off("workspace:member-added", handleMemberAdded);
  }, [workspaceId]);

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

  const handleAddMember = async (event) => {
    event.preventDefault();
    const email = memberEmail.trim();
    if (!email || !workspaceId) return;

    setAddingMember(true);
    setError("");
    try {
      const { data } = await api.post(`/api/workspaces/${workspaceId}/members`, { email });
      setMembers((current) => current.some((member) => member._id === data._id)
        ? current
        : [...current, data]);
      setMemberEmail("");
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to add workspace member.");
    } finally {
      setAddingMember(false);
    }
  };

  if (workspaceId) {
    const workspace = workspaces.find((item) => item._id === workspaceId);

    return (
      <div>
        <section className="mx-auto max-w-6xl px-8 pt-8 max-sm:px-4">
          <Link to="/workspaces" className="text-sm font-semibold text-[#315477] hover:underline">
            ← All workspaces
          </Link>
          <h1 className="mt-4 text-2xl font-semibold text-[#203b5e]">
            {workspace?.name ?? (loading ? "Loading workspace..." : "Workspace")}
          </h1>

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <section className="mt-6 rounded-xl border-2 border-[#929db0] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#203b5e]">Members</h2>
                <p className="mt-1 text-sm text-[#65758b]">
                  Add an existing PulseWorks user by email to collaborate on workspace tasks.
                </p>
              </div>
              {workspace?.role === "Admin" && (
                <form onSubmit={handleAddMember} className="flex gap-2 max-sm:w-full max-sm:flex-col">
                  <label className="sr-only" htmlFor="workspace-member-email">Member email</label>
                  <input
                    id="workspace-member-email"
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(event) => setMemberEmail(event.target.value)}
                    placeholder="user@example.com"
                    className="min-h-11 min-w-56 rounded-md border-2 border-[#929db0] px-3 text-sm max-sm:w-full"
                  />
                  <button
                    type="submit"
                    disabled={addingMember || !memberEmail.trim()}
                    className="rounded-lg bg-[#203b5e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {addingMember ? "Adding..." : "Add member"}
                  </button>
                </form>
              )}
            </div>

            {membersLoadedFor !== workspaceId ? (
              <p className="mt-4 text-sm text-zinc-600">Loading members...</p>
            ) : members.length ? (
              <ul className="mt-4 divide-y divide-[#e1e6ed]">
                {members.map((member) => (
                  <li key={member._id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <span className="font-medium text-[#203b5e]">
                      {member.name || member.username || member.email}
                      <span className="ml-2 font-normal text-[#65758b]">{member.email}</span>
                    </span>
                    <span className="text-[#65758b]">{member.role}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-zinc-600">No members found.</p>
            )}
          </section>
        </section>

        <Tasks workspaceId={workspaceId} />
      </div>
    );
  }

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
                to={`/workspaces/${workspace._id}`}
                className="mt-5 inline-flex rounded-lg bg-[#203b5e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#182f4d]"
              >
                Open workspace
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
