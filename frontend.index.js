import { useEffect, useState } from "react";

export default function Dashboard() {
  const [jobs, setJobs] = useState([]);
  const [filters, setFilters] = useState({ status: "", priority: "" });

  const fetchJobs = async () => {
    let query = new URLSearchParams(filters).toString();
    const res = await fetch(`http://localhost:4000/jobs?${query}`);
    const data = await res.json();
    setJobs(data);
  };

  useEffect(() => { fetchJobs(); }, [filters]);

  const runJob = async (id) => {
    await fetch(`http://localhost:4000/run-job/${id}`, { method: "POST" });
    fetchJobs();
  };
return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Job Dashboard</h1>

      <div className="flex gap-4 mb-4">
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
        >
          <option value="">All Priority</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
      </div>

      <table className="table-auto w-full border">
        <thead>
          <tr className="bg-gray-200">
            <th>ID</th><th>Task</th><th>Status</th><th>Priority</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map(job => (
            <tr key={job.id} className="border-t">
              <td>{job.id}</td>
              <td>{job.taskName}</td>
              <td>{job.status}</td>
              <td>{job.priority}</td>
              <td>
                {job.status === "pending" && (
                  <button
                    className="bg-blue-500 text-white px-2 py-1 rounded"
                    onClick={() => runJob(job.id)}
                  >
                    Run Job
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
