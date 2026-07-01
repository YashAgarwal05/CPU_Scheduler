import "./AlgorithmSelector.css";

function AlgorithmSelector({
  algorithm,
  setAlgorithm,
  quantum,
  setQuantum,
  queues,
  setQueues,
  setResult,
}) {
  const quantumAlgorithms = ["RR", "MLQ", "MLFQ", "MLQ_AGING"];
  const queueAlgorithms = ["MLQ", "MLFQ", "MLQ_AGING"];

  return (
    <div className="algorithm-selector">
      <div className="input-group">
        <label>Algorithm</label>

        <select
          value={algorithm}
          onChange={(e) => {
            setAlgorithm(e.target.value);
            setResult(null);
          }}
        >
          <option value="FCFS">FCFS</option>
          <option value="SJF">SJF</option>
          <option value="SJF_AGING">SJF Aging</option>
          <option value="RR">Round Robin</option>
          <option value="Priority">Priority</option>
          <option value="MLQ">MLQ</option>
          <option value="MLFQ">MLFQ</option>
          <option value="MLQ_AGING">MLQ Aging</option>
        </select>
      </div>

      {quantumAlgorithms.includes(algorithm) && (
        <div className="input-group">
          <label>Quantum Time</label>
          <input
            type="number"
            min={1}
            value={quantum}
            onChange={(e) => setQuantum(Number(e.target.value))}
          />
        </div>
      )}

      {queueAlgorithms.includes(algorithm) && (
        <div className="input-group">
          <label>Number of Queues</label>
          <input
            type="number"
            min={2}
            value={queues}
            onChange={(e) => setQueues(Number(e.target.value))}
          />
        </div>
      )}
    </div>
  );
}

export default AlgorithmSelector;
