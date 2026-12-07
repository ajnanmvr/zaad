"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import { FiX } from "react-icons/fi";
import NewJobModal from "@/components/Modals/NewJobModal";
import type { PickedEntity } from "@/components/common/EntitySearchPicker";

type JobOption = {
  id: string;
  jobId: string;
  title: string;
};

export default function AssignJobModal({
  entity,
  recordIds,
  canCreateJob,
  onClose,
  onAssigned,
}: {
  entity: PickedEntity;
  recordIds: string[];
  canCreateJob: boolean;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [createdJob, setCreatedJob] = useState<JobOption | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["jobs", "assign", entity.id, search],
    queryFn: async () =>
      (
        await axios.get("/api/jobs", {
          params: { entityId: entity.id, q: search, page: 0, limit: 100 },
        })
      ).data,
  });

  const jobs: JobOption[] = data?.jobs || [];
  const options = createdJob
    ? [createdJob, ...jobs.filter((job) => job.jobId !== createdJob.jobId)]
    : jobs;

  const assign = async () => {
    if (!selectedJobId) {
      toast.error("Select a Job ID");
      return;
    }

    setSaving(true);
    try {
      const response = await axios.post("/api/jobs/assign", {
        entityId: entity.id,
        recordIds,
        jobId: selectedJobId,
      });
      toast.success(`Job ID assigned to ${response.data.updatedCount} transaction(s)`);
      await queryClient.invalidateQueries({ queryKey: ["payment"] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      onAssigned();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to assign Job ID");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
              Assign Job ID
            </h3>
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-800">
              <FiX />
            </button>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Choose a job for {recordIds.length} selected transaction(s) belonging to {entity.name}.
          </p>
          <div>
            <label htmlFor="job-search" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Search jobs
            </label>
            <input
              id="job-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by Job ID or title..."
              className="mb-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              value={selectedJobId}
              onChange={(event) => setSelectedJobId(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">
                {isLoading ? "Loading jobs..." : "Select a Job ID"}
              </option>
              {options.map((job) => (
                <option key={job.id} value={job.jobId}>
                  {job.jobId} · {job.title}
                </option>
              ))}
            </select>
            {isError && (
              <p className="mt-2 text-sm text-rose-600">Failed to load jobs. Try searching again.</p>
            )}
            {!isLoading && !isError && options.length === 0 && (
              <p className="mt-2 text-sm text-slate-500">No jobs found for this entity.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {canCreateJob && (
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300"
              >
                Create a new job
              </button>
            )}
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-600 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={assign}
                disabled={saving || !selectedJobId}
                className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-700 disabled:opacity-60"
              >
                {saving ? "Assigning..." : "Assign Job ID"}
              </button>
            </div>
          </div>
        </div>
      </div>
      {createModalOpen && (
        <NewJobModal
          defaultClient={entity}
          onClose={() => setCreateModalOpen(false)}
          onCreated={(job) => {
            const option = { id: job.id, jobId: job.jobId, title: job.title };
            setCreatedJob(option);
            setSelectedJobId(option.jobId);
            setCreateModalOpen(false);
          }}
        />
      )}
    </>
  );
}
