
import { useEffect, useRef, useState } from "react";
import api from "../api";
import { Link, useParams, useSearchParams } from "react-router";

const API_URL = "/api/tasks";

const statusClass = {
  "To do": "bg-[#5d6970]",
  "In progress": "bg-[#2d527c]",
  Done: "bg-[#2f865c]",
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const [searchParams] = useSearchParams();
  const workspaceId = searchParams.get("workspaceId");
  const requestConfig = workspaceId ? { params: { workspaceId } } : undefined;

  const [request, setRequest] = useState({
    taskId: null,
    task: null,
    error: "",
  });

  const [uploading, setUploading] = useState(false);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState(null);
  const [attachmentError, setAttachmentError] = useState("");

  // AI summary states
  const [customPrompt, setCustomPrompt] = useState("");
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  const fileInputRef = useRef(null);

  useEffect(() => {
    let isCurrentRequest = true;
    const queryConfig = workspaceId ? { params: { workspaceId } } : undefined;

    api
      .get(`${API_URL}/${taskId}`, queryConfig)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ taskId, task: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId, workspaceId]);

  // AI Task Summary
  const handleSummarize = async () => {
    if (!task?.description?.trim()) {
      setSummaryError("A task description is required to generate a summary.");
      setSummary("");
      return;
    }

    setSummaryLoading(true);
    setSummaryError("");
    setSummary("");

    try {
      const { data } = await api.post(
        `/api/ai/analyse/${taskId}`,
        {
          customPrompt: customPrompt.trim(),
        },
        requestConfig,
      );

      setSummary(data.result || "The AI did not return a summary.");

    } catch (requestError) {
      setSummaryError(
        requestError.response?.data?.message ??
        "Unable to summarize this task. Please try again."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // Upload attachments
  const handleAttachmentChange = async (event) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) return;

    setUploading(true);
    setAttachmentError("");

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    try {
      const { data } = await api.post(
        `${API_URL}/${taskId}/attachments`,
        formData,
        requestConfig,
      );

      setRequest({ taskId, task: data.task, error: "" });

    } catch (requestError) {
      setAttachmentError(
        requestError.response?.data?.message ??
        "Unable to upload attachments."
      );
    } finally {
      setUploading(false);
    }
  };

  // Remove attachments
  const handleAttachmentRemove = async (attachmentId) => {
    setDeletingAttachmentId(attachmentId);
    setAttachmentError("");

    try {
      const { data } = await api.delete(
        `${API_URL}/${taskId}/attachments/${attachmentId}`,
        requestConfig,
      );

      setRequest({ taskId, task: data.task, error: "" });

    } catch (requestError) {
      setAttachmentError(
        requestError.response?.data?.message ??
        "Unable to remove attachment."
      );
    } finally {
      setDeletingAttachmentId(null);
    }
  };

  const isCurrentTask = request.taskId === taskId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = !isCurrentTask;

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">

      <Link
        to={workspaceId ? `/workspaces/${workspaceId}` : "/tasks"}
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#315477] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
      >
        {workspaceId ? "Back to workspace" : "Back to tasks"}
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">
          Loading task...
        </p>
      ) : error ? (
        <p
          className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      ) : task ? (

        <article className="mt-5 rounded-[10px] border-2 border-[#929db0] bg-white p-6 sm:p-8">

          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold text-[#203b5e]">
              {task.title}
            </h1>

            <span
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                statusClass[task.status] ?? "bg-[#5d6970]"
              }`}
            >
              {task.status}
            </span>
          </div>

          {/* Task Description and Owner */}
          <dl className="grid gap-6 border-t border-[#d6dce5] pt-5">

            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Description
              </dt>

              <dd className="whitespace-pre-wrap text-sm leading-6 text-[#46566d]">
                {task.description || "No description provided."}
              </dd>
            </div>

            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Owner
              </dt>

              <dd className="text-sm text-[#46566d]">
                {task.owner || "Unassigned"}
              </dd>
            </div>

          </dl>

          {/* AI Task Summary */}
          <section className="mt-7 border-t border-[#d6dce5] pt-5">

            <h2 className="text-lg font-semibold text-[#203b5e]">
              Task summary
            </h2>

            <div className="mt-4">

              <label
                htmlFor="custom-task-prompt"
                className="mb-2 block text-sm font-semibold text-[#203b5e]"
              >
                Custom prompt
              </label>

              <textarea
                id="custom-task-prompt"
                value={customPrompt}
                onChange={(event) =>
                  setCustomPrompt(event.target.value)
                }
                placeholder="Leave blank to use the default prompt."
                rows={3}
                maxLength={2000}
                className="w-full rounded-lg border border-[#cbd5e1] p-3 text-sm text-[#46566d] placeholder:text-[#8492a6] focus:outline-2 focus:outline-[#203b5e]"
              />

              <p className="mt-1 text-xs text-[#718096]">
                Optional. Tell the AI how you want the task description summarized.
              </p>

            </div>

            <button
              type="button"
              onClick={handleSummarize}
              disabled={
                summaryLoading ||
                !task.description?.trim()
              }
              className="mt-4 rounded-lg bg-[#203b5e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {summaryLoading
                ? "Summarizing..."
                : "Summarize Task"}
            </button>

            {summaryLoading && (
              <p className="mt-3 text-sm text-[#46566d]" role="status">
                Generating your task summary. Please wait...
              </p>
            )}

            {summaryError && (
              <p
                className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700"
                role="alert"
              >
                {summaryError}
              </p>
            )}

            {summary && (
              <div className="mt-5 rounded-lg border border-[#d6dce5] bg-[#f8fafc] p-4">

                <h3 className="mb-3 font-semibold text-[#203b5e]">
                  AI Generated Summary
                </h3>

                <p className="whitespace-pre-wrap text-sm leading-7 text-[#46566d]">
                  {summary}
                </p>

              </div>
            )}

          </section>

          {/* Existing Attachments Section */}
          <section className="mt-7 border-t border-[#d6dce5] pt-5">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h2 className="text-sm font-semibold text-[#203b5e]">
                Attachments
              </h2>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={handleAttachmentChange}
                aria-label="Choose images or videos to attach"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || deletingAttachmentId !== null}
                className="rounded-md bg-[#315477] px-4 py-2 text-sm font-medium text-white hover:bg-[#203b5e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? "Uploading..." : "Attach files"}
              </button>

            </div>

            {attachmentError && (
              <p className="mt-3 text-sm text-red-700" role="alert">
                {attachmentError}
              </p>
            )}

            {task.attachments?.length ? (

              <ul className="mt-4 grid gap-4 sm:grid-cols-2">

                {task.attachments.map((attachment) => (

                  <li
                    key={attachment._id ?? attachment.publicId ?? attachment.url}
                    className="overflow-hidden rounded-lg border border-[#d6dce5]"
                  >

                    {attachment.resourceType === "video" ? (

                      <video
                        src={attachment.url}
                        controls
                        className="max-h-72 w-full bg-black"
                      >
                        Your browser does not support video playback.
                      </video>

                    ) : (

                      <img
                        src={attachment.url}
                        alt={attachment.name}
                        className="max-h-72 w-full object-contain"
                      />

                    )}

                    <div className="flex items-center justify-between gap-3 px-3 py-2">

                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 truncate text-sm text-[#315477] hover:underline"
                      >
                        {attachment.name}
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          handleAttachmentRemove(attachment._id)
                        }
                        disabled={
                          uploading ||
                          deletingAttachmentId !== null
                        }
                        aria-label={`Remove ${attachment.name}`}
                        className="shrink-0 rounded px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingAttachmentId === attachment._id
                          ? "Removing..."
                          : "Remove"}
                      </button>

                    </div>

                  </li>

                ))}

              </ul>

            ) : (

              <p className="mt-3 text-sm text-[#46566d]">
                No attachments yet.
              </p>

            )}

          </section>

        </article>

      ) : (

        <p className="mt-5 text-sm text-zinc-600">
          Task not found.
        </p>

      )}

    </main>
  );
};

export default TaskDetails;
