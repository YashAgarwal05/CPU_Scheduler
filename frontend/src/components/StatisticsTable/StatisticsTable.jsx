import "./StatisticsTable.css";

function StatisticsTable({ processStats, showPriority }) {
  if (!processStats || processStats.length === 0) return null;

  const sorted = [...processStats].sort((a, b) => a.process_id - b.process_id);

  return (
    <div className="stats-container">
      <h2>Process Statistics</h2>

      <table className="stats-table">
        <thead>
          <tr>
            <th>PID</th>
            <th>Arrival</th>
            <th>Burst</th>

            {showPriority && <th>Priority</th>}

            <th>Completion</th>
            <th>Turnaround</th>
            <th>Waiting</th>
          </tr>
        </thead>

        <tbody>
          {sorted.map((process) => (
            <tr key={process.process_id}>
              <td>P{process.process_id}</td>
              <td>{process.arrival_time}</td>
              <td>{process.burst_time}</td>
              {showPriority && <td>{process.priority}</td>}
              <td>{process.completion_time}</td>
              <td>{process.turnaround_time}</td>
              <td>{process.waiting_time}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StatisticsTable;
