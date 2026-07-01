import "./ProcessTable.css";

function ProcessTable({
  processes,
  updateProcess,
  removeProcess,
  showPriority,
}) {
  return (
    <table className="process-table">
      <thead>
        <tr>
          <th>PID</th>
          <th>Arrival</th>
          <th>Burst</th>

          {showPriority && <th>Priority</th>}

          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {processes.map((process, index) => (
          <tr key={process.p_id}>
            <td>{process.p_id}</td>

            <td>
              <input
                type="number"
                min="0"
                value={process.arrival_time}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  updateProcess(index, "arrival_time", e.target.value)
                }
              />
            </td>

            <td>
              <input
                type="number"
                min="1"
                value={process.burst_time}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  updateProcess(index, "burst_time", e.target.value)
                }
              />
            </td>

            {showPriority && (
              <td>
                <input
                  type="number"
                  min="0"
                  value={process.priority}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    updateProcess(index, "priority", e.target.value)
                  }
                />
              </td>
            )}

            <td>
              <button
                className="delete-btn"
                onClick={() => removeProcess(index)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default ProcessTable;
