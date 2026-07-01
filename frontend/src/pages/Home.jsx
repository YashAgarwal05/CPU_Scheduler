import { useState } from "react";
import toast from "react-hot-toast";

import api from "../services/api";

import Navbar from "../components/Navbar/Navbar";
import Loader from "../components/Loader/Loader";
import ProcessTable from "../components/ProcessTable/ProcessTable";
import GanttChart from "../components/GanttChart/GanttChart";
import StatisticsTable from "../components/StatisticsTable/StatisticsTable";
import QueueViewer from "../components/QueueViewer/QueueViewer";
import AlgorithmSelector from "../components/AlgorithmSelector/AlgorithmSelector";

import "./Home.css";

function Home() {
  const [algorithm, setAlgorithm] = useState("FCFS");
  const [quantum, setQuantum] = useState(2);
  const [queues, setQueues] = useState(3);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const [processes, setProcesses] = useState([
    {
      p_id: 1,
      arrival_time: 0,
      burst_time: 5,
      priority: 0,
    },
  ]);

  const addProcess = () => {
    setProcesses((prev) => [
      ...prev,
      {
        p_id: prev.length + 1,
        arrival_time: 0,
        burst_time: 1,
        priority: 0,
      },
    ]);
  };

  const removeProcess = (index) => {
    if (processes.length === 1) {
      toast.error("At least one process is required.");
      return;
    }

    const updated = processes
      .filter((_, i) => i !== index)
      .map((process, i) => ({
        ...process,
        p_id: i + 1,
      }));

    setProcesses(updated);
  };

  const updateProcess = (index, field, value) => {
  const updated = [...processes];

  updated[index][field] = value === "" ? "" : Number(value);

  setProcesses(updated);
};

  const validateInput = () => {
    for (const process of processes) {
      if (process.arrival_time < 0) {
        toast.error("Arrival time cannot be negative.");
        return false;
      }

      if (process.burst_time <= 0) {
        toast.error("Burst time must be greater than 0.");
        return false;
      }

      if (process.priority < 0) {
        toast.error("Priority cannot be negative.");
        return false;
      }
    }

    if (
      ["RR", "MLQ", "MLFQ", "MLQ_AGING"].includes(algorithm) &&
      quantum <= 0
    ) {
      toast.error("Quantum must be greater than 0.");
      return false;
    }

    if (["MLQ", "MLFQ", "MLQ_AGING"].includes(algorithm) && queues <= 0) {
      toast.error("Number of queues must be greater than 0.");
      return false;
    }

    return true;
  };

  const runScheduler = async () => {
    if (!validateInput()) return;

    try {
      setLoading(true);

      const payload = {
        scheduling_type: algorithm,
        processes,
      };

      if (["RR", "MLQ", "MLFQ", "MLQ_AGING"].includes(algorithm)) {
        payload.quantum = Number(quantum);
      }

      if (["MLQ", "MLFQ", "MLQ_AGING"].includes(algorithm)) {
        payload.num_queues = Number(queues);
      }

      const { data } = await api.post("/schedule", payload);

      setResult(data);

      toast.success("Scheduling completed successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to run scheduler.");
    } finally {
      setLoading(false);
    }
  };
  const showPriority = ["Priority", "MLQ", "MLQ_AGING"].includes(algorithm);
  return (
    <>
      <Navbar />

      <div className="home">
        <h1>CPU Scheduling Simulator</h1>

        <AlgorithmSelector
          algorithm={algorithm}
          setAlgorithm={setAlgorithm}
          quantum={quantum}
          setQuantum={setQuantum}
          queues={queues}
          setQueues={setQueues}
          setResult={setResult}
        />

        <ProcessTable
          processes={processes}
          updateProcess={updateProcess}
          removeProcess={removeProcess}
          showPriority={showPriority}
        />

        <div className="buttons">
          <button onClick={addProcess}>+ Add Process</button>

          <button className="run-btn" onClick={runScheduler} disabled={loading}>
            {loading ? "Scheduling..." : "🚀 Run Scheduler"}
          </button>
        </div>

        {loading && <Loader />}

        {result && !loading && (
          <>
            <GanttChart ganttChart={result.gantt_chart} />

            <StatisticsTable
              processStats={result.process_stats}
              showPriority={showPriority}
            />

            <QueueViewer ganttChart={result.gantt_chart} />
          </>
        )}
      </div>
    </>
  );
}

export default Home;
