import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import TaskForm from "./TaskForm";
import api, { socket } from "../api";

const API_URL = "/api/tasks";
const statusFilters = ["All", "To do", "In progress", "Done"];

const Tasks = ({ workspaceId: workspaceIdProp = null }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const workspaceId = workspaceIdProp || searchParams.get("workspaceId");
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [statusFilter, setStatusFilter] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState(undefined);
  const [error, setError] = useState("");
  const [workspaces, setWorkspaces] = useState([]);
  const requestConfig = workspaceId ? { params: { workspaceId } } : undefined;

  useEffect(() => {
    let isCurrentRequest = true;
    api.get(API_URL, workspaceId ? { params: { workspaceId } } : undefined)
      .then(({ data }) => {
        if (isCurrentRequest) setTasks(data);
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setError(
            requestError.response?.data?.message ??
              "Unable to load tasks. Check that the API server is running."
          );
        }
      })
      .then(() => {
        if (isCurrentRequest) setLoadedWorkspaceId(workspaceId);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    api.get("/api/workspaces")
      .then(({ data }) => setWorkspaces(data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
      });
  }, []);

  useEffect(() => {
    if (!workspaceId) return undefined;

    const handleCreated = (task) => {
      setTasks((current) => current.some((item) => item._id === task._id)
        ? current
        : [task, ...current]);
    };
    const handleUpdated = (task) => {
      setTasks((current) => current.some((item) => item._id === task._id)
        ? current.map((item) => item._id === task._id ? task : item)
        : [task, ...current]);
    };
    const handleDeleted = (task) => {
      setTasks((current) => current.filter((item) => item._id !== task._id));
    };
    const joinWorkspace = () => {
      socket.emit("workspace:join", workspaceId, (result) => {
        if (!result?.ok) {
          setError(result?.message ?? "Unable to join workspace updates.");
        }
      });
    };
    const handleConnectionError = () => {
      setError("Live workspace updates are unavailable. Task changes still save to the server.");
    };

    socket.on("connect", joinWorkspace);
    socket.on("connect_error", handleConnectionError);
    socket.on("workspace:task-created", handleCreated);
    socket.on("workspace:task-updated", handleUpdated);
    socket.on("workspace:task-deleted", handleDeleted);
    socket.connect();
    if (socket.connected) joinWorkspace();

    return () => {
      socket.off("connect", joinWorkspace);
      socket.off("connect_error", handleConnectionError);
      socket.off("workspace:task-created", handleCreated);
      socket.off("workspace:task-updated", handleUpdated);
      socket.off("workspace:task-deleted", handleDeleted);
      if (socket.connected) {
        socket.emit("workspace:leave", workspaceId);
        socket.disconnect();
      }
    };
  }, [workspaceId]);

  const closeForm = () => {
    setEditingTask(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    setError("");
    const { workspaceId: targetWorkspaceId, ...taskData } = formData;
    const request = editingTask
      ? api.put(`${API_URL}/${editingTask._id}`, taskData, requestConfig)
      : targetWorkspaceId
        ? api.post(`${API_URL}/wsTask`, { ...taskData, workspaceId: targetWorkspaceId })
        : api.post(API_URL, taskData);

    return request.then(({ data }) => {
      if (editingTask) {
        setTasks((current) => current.map((task) => task._id === data.task._id ? data.task : task));
      } else if ((targetWorkspaceId || null) !== (workspaceId || null)) {
        closeForm();
        navigate(targetWorkspaceId ? `/workspaces/${targetWorkspaceId}` : "/tasks");
      } else {
        setTasks((current) => current.some((task) => task._id === data._id)
          ? current
          : [data, ...current]);
        closeForm();
      }
    }).catch((error) => {
      setError(error.response?.data?.message || "Unable to save the task.");
    });
  };

  const handleDelete = (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    api.delete(`${API_URL}/${task._id}`, requestConfig)
      .then(() => {
        setTasks((current) => current.filter((item) => item._id !== task._id));
        if (editingTask?._id === task._id) closeForm();
      })
      .catch((error) => setError(error.response?.data?.message || "Unable to delete the task."));
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;
    const matchesSearch = [
      task.title,
      task.description,
      task.owner,
      task.status,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(searchQuery)
    );

    return matchesStatus && matchesSearch;
  });

  const statusClass = {
    "To do": "bg-[#5d6970]",
    "In progress": "bg-[#2d527c]",
    Done: "bg-[#2f865c]",
  };
  const selectedWorkspace = workspaces.find((workspace) => workspace._id === workspaceId);
  const loading = loadedWorkspaceId !== workspaceId;

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#203b5e]">
          {selectedWorkspace ? `${selectedWorkspace.name} tasks` : "Tasks"}
        </h1>

        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setIsFormOpen(true);
            }}
            className="rounded-lg bg-[#203b5e] px-8 py-4 text-sm font-bold text-white transition-colors hover:bg-[#182f4d]"
          >
            + New Task
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {isFormOpen && (
        <TaskForm
          key={editingTask?._id ?? `new-${workspaceId ?? "personal"}`}
          task={editingTask}
          workspaces={workspaces}
          defaultWorkspaceId={workspaceId}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {!isFormOpen && (
        <>
          <div className="mb-8 flex flex-wrap gap-3" aria-label="Filter tasks by status">
            {statusFilters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-w-[122px] rounded-full border border-[#929db0] px-5 py-2 text-sm transition-colors ${
                  statusFilter === status
                    ? "bg-[#dce5f0] text-[#243b59]"
                    : "bg-[#f0f3f8] text-zinc-800 hover:bg-[#e1e8f1]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-zinc-600">Loading tasks...</p>
          ) : tasks.length > 0 && filteredTasks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTasks.map((task) => (
                <article
                  key={task._id}
                  className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#929db0] bg-white p-4"
                >
                  <Link
                    to={`/tasks/${task._id}${workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : ""}`}
                    aria-label={`View details for ${task.title}`}
                    className="group flex flex-1 flex-col rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#203b5e] focus-visible:ring-offset-2"
                  >
                    <h2 className="mb-3 text-base font-semibold text-zinc-900 group-hover:underline">
                      {task.title}
                    </h2>

                    <div className="mb-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                          statusClass[task.status] ?? "bg-[#5d6970]"
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mb-3 line-clamp-2 text-sm text-[#65758b]">
                        {task.description}
                      </p>
                    )}

                    <p className="mt-auto text-sm text-[#8290a5]">
                      Owner: {task.owner || "Unassigned"}
                    </p>
                  </Link>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setIsFormOpen(true);
                      }}
                      className="rounded-md border border-[#929db0] bg-white px-2.5 py-1 text-xs font-medium text-[#315477] transition-colors hover:bg-[#edf1f7]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !error && (
              <p className="text-sm text-zinc-600">
                {tasks.length > 0 ? "No tasks match these filters." : "No tasks yet."}
              </p>
            )
          )}
        </>
      )}
    </main>
  );
};

export default Tasks;