function SJF(processes) {
  // Deep copy and sort by arrival time
  const sorted = JSON.parse(JSON.stringify(processes)).sort((a, b) => a.arrival_time - b.arrival_time);
  const n = sorted.length;
  
  if (n === 0) {
      return { gantt_chart: [], process_stats: [] };
  }

  let current_time = 0;
  let completed = 0;
  const remaining_burst_time = sorted.map(p => p.burst_time);
  const is_completed = new Array(n).fill(false);

  let gantt_chart = [];
  let process_stats = [];
  let currently_running_idx = -1;

  // Helper to get the ready queue snapshot (excluding the running process)
  const getSnapshot = (currentTime, runningIdx) => {
    let q = [];
    for (let i = 0; i < n; i++) {
      if (sorted[i].arrival_time <= currentTime && !is_completed[i] && i !== runningIdx) {
        q.push(sorted[i].p_id);
      }
    }
    return q;
  };

  while (completed < n) {
    let shortest_index = -1;
    let min_remaining_time = Infinity;

    // 1. Find the shortest remaining burst time
    for (let i = 0; i < n; i++) {
      if (sorted[i].arrival_time <= current_time && !is_completed[i]) {
        // Because the array is sorted by arrival time, < naturally handles FCFS tie-breaking
        if (remaining_burst_time[i] < min_remaining_time) {
          min_remaining_time = remaining_burst_time[i];
          shortest_index = i;
        }
      }
    }

    // 2. Handle Idle CPU (Jump to next arrival)
    if (shortest_index === -1) {
      let next_arrival = Infinity;
      for (let i = 0; i < n; i++) {
        if (!is_completed[i] && sorted[i].arrival_time > current_time) {
          next_arrival = Math.min(next_arrival, sorted[i].arrival_time);
        }
      }

      if (next_arrival !== Infinity) {
        gantt_chart.push({
          process_id: -1,
          start_time: current_time,
          end_time: next_arrival,
          ready_queue: getSnapshot(current_time, -1)
        });
        current_time = next_arrival;
        continue;
      } else {
        break;
      }
    }

    // 3. Handle Context Switch
    if (currently_running_idx !== shortest_index) {
      if (currently_running_idx !== -1 && gantt_chart.length > 0) {
        gantt_chart[gantt_chart.length - 1].end_time = current_time;
      }

      gantt_chart.push({
        process_id: sorted[shortest_index].p_id,
        start_time: current_time,
        end_time: null,
        ready_queue: getSnapshot(current_time, shortest_index)
      });
      
      currently_running_idx = shortest_index;
    }

    // 4. Execute for 1 Unit
    remaining_burst_time[currently_running_idx]--;
    current_time++;

    if (gantt_chart.length > 0) {
      gantt_chart[gantt_chart.length - 1].end_time = current_time;
    }

    // 5. Post-Execution Evaluation
    if (remaining_burst_time[currently_running_idx] === 0) {
      is_completed[currently_running_idx] = true;
      completed++;

      process_stats.push({
        process_id: sorted[currently_running_idx].p_id,
        arrival_time: sorted[currently_running_idx].arrival_time,
        burst_time: sorted[currently_running_idx].burst_time,
        priority: sorted[currently_running_idx].priority, // Preserve priority if provided
        completion_time: current_time,
        turnaround_time: current_time - sorted[currently_running_idx].arrival_time,
        waiting_time: (current_time - sorted[currently_running_idx].arrival_time) - sorted[currently_running_idx].burst_time
      });

      currently_running_idx = -1;
    } else {
      // 6. Check for mid-execution arrivals to update the snapshot
      let new_arrival = false;
      for (let i = 0; i < n; i++) {
        if (sorted[i].arrival_time === current_time && !is_completed[i]) {
          new_arrival = true;
          break;
        }
      }
      
      if (new_arrival) {
        // By setting this to -1, we force the loop to evaluate a context switch on the next tick.
        // Even if the same process wins the CPU, it will create a new Gantt block with the updated ready queue!
        currently_running_idx = -1;
      }
    }
  }

  return {
    gantt_chart,
    process_stats
  };
}

module.exports = SJF;