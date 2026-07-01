const fcfs = require("../algorithms/fcfs");
const sjf = require("../algorithms/sjf");
const rr = require("../algorithms/rr");
const priority = require("../algorithms/priority");
const mlq = require("../algorithms/mlq");
const mlfq = require("../algorithms/mlfq");
const mlqAging = require("../algorithms/mlq_aging");
const sjfAging = require("../algorithms/sjf_aging");

const Session = require("../models/session");

const schedule = async (req, res) => {
  try {
    const { scheduling_type, processes, quantum, num_queues } = req.body;

    // Input validation
    if (!scheduling_type || !Array.isArray(processes)) {
      return res.status(400).json({
        status: "error",
        message: "Missing or invalid 'scheduling_type' or 'processes'.",
      });
    }

    for (const p of processes) {
      if (
        typeof p.p_id === "undefined" ||
        typeof p.arrival_time !== "number" ||
        typeof p.burst_time !== "number" ||
        p.arrival_time < 0 ||
        p.burst_time <= 0
      ) {
        return res.status(400).json({
          status: "error",
          message:
            "Each process must have: p_id, arrival_time (>=0), burst_time (>0).",
        });
      }
    }

    if (["RR", "MLQ", "MLFQ", "MLQ_AGING"].includes(scheduling_type)) {
      if (typeof quantum !== "number" || quantum <= 0) {
        return res.status(400).json({
          status: "error",
          message: "Missing or invalid quantum value.",
        });
      }
    }

    let result;

    switch (scheduling_type) {
      case "FCFS":
        result = fcfs(processes);
        break;

      case "SJF":
        result = sjf(processes);
        break;

      case "RR":
        result = rr(processes, quantum);
        break;

      case "Priority":
        result = new priority().schedule(processes);
        break;

      case "MLQ":
        result = new mlq().schedule(processes, num_queues || 3, quantum);
        break;

      case "MLFQ":
        result = new mlfq(quantum, num_queues || 3).schedule(processes);
        break;

      case "MLQ_AGING":
        result = new mlqAging().schedule(processes, num_queues || 3, quantum);
        break;

      case "SJF_AGING":
        result = sjfAging(processes, 50);
        break;

      default:
        return res.status(400).json({
          status: "error",
          message: `Unsupported scheduling type: ${scheduling_type}`,
        });
    }

    result.status = "success";

    await Session.create({
      algorithm: scheduling_type,
      input: {
        processes,
        quantum,
        num_queues,
      },
      output: result,
    });

    return res.json(result);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      status: "error",
      message: error.message || "Internal Server Error",
    });
  }
};

module.exports = {
  schedule,
};
