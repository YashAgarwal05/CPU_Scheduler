class Priority {
  getSnapshot(currentTime, runningIdx, isCompleted, sorted) {
    const q = [];
    for (let i = 0; i < sorted.length; i++) {
      if (
        sorted[i].arrival_time <= currentTime && 
        !isCompleted[i] && 
        i !== runningIdx
      ) {
        q.push(sorted[i].p_id);
      }
    }
    return q;
  }

  schedule(processes) {
    const ganttChart = [];
    const processStats = [];

    const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
    const n = sorted.length;
    
    if (n === 0) {
      return { gantt_chart: [], process_stats: [] };
    }

    const remainingBT = sorted.map((p) => p.burst_time);
    const isCompleted = Array(n).fill(false);

    let currentTime = 0;
    let completed = 0;
    let currentlyRunningIdx = -1;

    while (completed < n) {
      let selectedIdx = -1;

      // 1. Find Highest Priority Process (with tie-breakers)
      for (let i = 0; i < n; i++) {
        if (!isCompleted[i] && sorted[i].arrival_time <= currentTime) {
          if (selectedIdx === -1) {
            selectedIdx = i;
          } else {
            // Tie-breaker 1: Priority (Lower number = Higher Priority)
            if (sorted[i].priority < sorted[selectedIdx].priority) {
              selectedIdx = i;
            } 
            // Tie-breaker 2: Arrival Time
            else if (sorted[i].priority === sorted[selectedIdx].priority) {
              if (sorted[i].arrival_time < sorted[selectedIdx].arrival_time) {
                selectedIdx = i;
              } 
              // Tie-breaker 3: Shortest Remaining Burst Time
              else if (sorted[i].arrival_time === sorted[selectedIdx].arrival_time) {
                if (remainingBT[i] < remainingBT[selectedIdx]) {
                  selectedIdx = i;
                }
              }
            }
          }
        }
      }

      // 2. Handle Idle CPU (Jump directly to next arrival)
      if (selectedIdx === -1) {
        let nextArrival = Infinity;
        for (let i = 0; i < n; i++) {
          if (!isCompleted[i] && sorted[i].arrival_time > currentTime) {
            nextArrival = Math.min(nextArrival, sorted[i].arrival_time);
          }
        }

        if (nextArrival !== Infinity) {
          ganttChart.push({
            process_id: -1,
            start_time: currentTime,
            end_time: nextArrival,
            ready_queue: this.getSnapshot(currentTime, -1, isCompleted, sorted),
          });
          currentTime = nextArrival;
          continue;
        } else {
          break;
        }
      }

      // 3. Handle Context Switch (and block splitting)
      if (currentlyRunningIdx !== selectedIdx) {
        if (currentlyRunningIdx !== -1 && ganttChart.length > 0) {
          ganttChart[ganttChart.length - 1].end_time = currentTime;
        }

        ganttChart.push({
          process_id: sorted[selectedIdx].p_id,
          start_time: currentTime,
          end_time: null,
          ready_queue: this.getSnapshot(currentTime, selectedIdx, isCompleted, sorted),
        });
        
        currentlyRunningIdx = selectedIdx;
      }

      // 4. Execute 1 Unit
      remainingBT[currentlyRunningIdx]--;
      currentTime++;

      if (ganttChart.length > 0) {
        ganttChart[ganttChart.length - 1].end_time = currentTime;
      }

      // 5. Post-Execution Evaluation
      if (remainingBT[currentlyRunningIdx] === 0) {
        isCompleted[currentlyRunningIdx] = true;
        completed++;

        processStats.push({
          process_id: sorted[currentlyRunningIdx].p_id,
          arrival_time: sorted[currentlyRunningIdx].arrival_time,
          burst_time: sorted[currentlyRunningIdx].burst_time,
          priority: sorted[currentlyRunningIdx].priority,
          completion_time: currentTime,
          turnaround_time: currentTime - sorted[currentlyRunningIdx].arrival_time,
          waiting_time: (currentTime - sorted[currentlyRunningIdx].arrival_time) - sorted[currentlyRunningIdx].burst_time,
        });

        currentlyRunningIdx = -1;
      } else {
        // 6. Check for mid-execution arrivals
        let newArrival = false;
        for (let i = 0; i < n; i++) {
          if (sorted[i].arrival_time === currentTime && !isCompleted[i]) {
            newArrival = true;
            break;
          }
        }

        if (newArrival) {
          // By resetting the running index, we force the loop to evaluate a context switch.
          // Even if this exact same process wins the CPU on the next tick, it will split the block 
          // and capture a fresh, accurate snapshot of the ready queue!
          currentlyRunningIdx = -1;
        }
      }
    }

    return {
      gantt_chart: ganttChart,
      process_stats: processStats,
    };
  }
}

module.exports = Priority;