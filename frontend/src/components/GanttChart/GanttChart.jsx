import "./GanttChart.css";

const colors = [
  "#58a6ff",
  "#3fb950",
  "#d29922",
  "#db6d28",
  "#f85149",
  "#a371f7",
  "#1f6feb",
  "#8957e5",
];

function getColor(pid) {
  if (pid === -1) return "#444";
  return colors[(pid - 1) % colors.length];
}

function GanttChart({ ganttChart }) {
  if (!ganttChart || ganttChart.length === 0) return null;

  return (
    <div className="gantt-container">

      <h2>Gantt Chart</h2>

      <div className="gantt">

        {ganttChart.map((item, index) => (
          <div
            key={index}
            className="gantt-block"
            style={{
              background: getColor(item.process_id),
              flex: item.end_time - item.start_time,
            }}
          >
            <div className="pid">
              {item.process_id === -1
                ? "Idle"
                : `P${item.process_id}`}
            </div>

            <div className="time">
              {item.start_time} - {item.end_time}
            </div>
          </div>
        ))}

      </div>

    </div>
  );
}

export default GanttChart;