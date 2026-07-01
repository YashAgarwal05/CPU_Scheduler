import "./QueueViewer.css";

function QueueViewer({ ganttChart }) {
  if (!ganttChart || ganttChart.length === 0) return null;

  const queueEntries = ganttChart.filter((item) => item.ready_queues);

  if (queueEntries.length === 0) return null;

  return (
    <div className="queue-container">
      <h2>Queue Visualization</h2>

      {queueEntries.map((entry, index) => (
        <div className="queue-card" key={index}>
          <h3>
            Step {index + 1} | Running:{" "}
            {entry.process_id === -1
              ? "Idle"
              : `P${entry.process_id} (Queue ${entry.queue_level})`}
          </h3>

          {entry.ready_queues &&
            Object.entries(entry.ready_queues).map(([queue, processes]) => (
              <div className="queue-row" key={queue}>
                <strong>Queue {queue}</strong>

                <div className="chips">
                  {processes.length === 0 ? (
                    <span className="empty">Empty</span>
                  ) : (
                    processes.map((process) => (
                      <span className="chip" key={process}>
                        P{process}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}

export default QueueViewer;
