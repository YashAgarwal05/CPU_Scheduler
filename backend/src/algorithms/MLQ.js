class MLQ {
  getSnapshot(queues, sortedProcesses) {
    const snapshot = {};
    queues.forEach((q, i) => {
      snapshot[i] = q.map(idx => sortedProcesses[idx].p_id);
    });
    return snapshot;
  }

  schedule(processes, numQueues, baseQuantum) {
    if (numQueues <= 0 || baseQuantum <= 0) {
      return {
        status: "error",
        message: "Invalid number of queues or base quantum"
      };
    }

    const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
    const n = sorted.length;
    
    if (n === 0) {
      return { gantt_chart: [], process_stats: [] };
    }

    const queues = Array.from({ length: numQueues }, () => []);
    
    // Last queue acts as FCFS (infinite quantum)
    const timeQuanta = Array.from({ length: numQueues }, (_, i) => 
      i === numQueues - 1 ? Number.MAX_SAFE_INTEGER : baseQuantum * (1 << i)
    );

    const remainingBT = sorted.map(p => p.burst_time);
    const timeInCurrentSlice = Array(n).fill(0);
    
    const queueAssignment = sorted.map(p => 
      Math.max(0, Math.min(p.priority, numQueues - 1))
    );

    let ganttChart = [];
    let processStats = [];

    let currentTime = 0;
    let completed = 0;
    let nextProcessIdx = 0;

    let currentlyRunningIdx = -1;
    let currentLevel = -1;

    while (completed < n) {
      
      // 1. Add arrivals at the start of the tick
      while (nextProcessIdx < n && sorted[nextProcessIdx].arrival_time <= currentTime) {
        const pIdx = nextProcessIdx;
        const targetQueue = queueAssignment[pIdx];
        queues[targetQueue].push(pIdx);
        nextProcessIdx++;
      }

      // 2. Find the highest priority active queue
      let highestActiveQueue = -1;
      for (let q = 0; q < numQueues; q++) {
        if (queues[q].length > 0) {
          highestActiveQueue = q;
          break;
        }
      }

      // 3. Strict Preemption
      if (currentlyRunningIdx !== -1) {
        if (highestActiveQueue !== -1 && highestActiveQueue < currentLevel) {
          ganttChart[ganttChart.length - 1].end_time = currentTime;
          queues[currentLevel].unshift(currentlyRunningIdx);
          
          currentlyRunningIdx = -1;
          currentLevel = -1;
        }
      }

      // 4. Select Process
      if (currentlyRunningIdx === -1 && highestActiveQueue !== -1) {
        currentlyRunningIdx = queues[highestActiveQueue].shift();
        currentLevel = highestActiveQueue;

        ganttChart.push({
          process_id: sorted[currentlyRunningIdx].p_id,
          start_time: currentTime,
          end_time: null,
          queue_level: currentLevel,
          ready_queues: this.getSnapshot(queues, sorted) 
        });
      }

      // 5. Handle Idle CPU
      if (currentlyRunningIdx === -1) {
        if (nextProcessIdx < n) {
          const nextArr = sorted[nextProcessIdx].arrival_time;
          ganttChart.push({
            process_id: -1,
            start_time: currentTime,
            end_time: nextArr,
            queue_level: -1,
            ready_queues: this.getSnapshot(queues, sorted) 
          });
          currentTime = nextArr;
          continue;
        } else {
          break;
        }
      }

      // 6. Execute exactly 1 Time Unit
      remainingBT[currentlyRunningIdx]--;
      timeInCurrentSlice[currentlyRunningIdx]++; 
      currentTime++;
      
      ganttChart[ganttChart.length - 1].end_time = currentTime;

      // Update queue snapshot for mid-execution arrivals to preserve accurate state history
      let queueChanged = false;
      while (nextProcessIdx < n && sorted[nextProcessIdx].arrival_time <= currentTime) {
        const pIdx = nextProcessIdx;
        const targetQueue = queueAssignment[pIdx];
        queues[targetQueue].push(pIdx);
        nextProcessIdx++;
        queueChanged = true;
      }

      if (queueChanged) {
        ganttChart[ganttChart.length - 1].ready_queues = this.getSnapshot(queues, sorted);
      }

      // 7. Post-Execution Evaluation
      if (remainingBT[currentlyRunningIdx] === 0) {
        completed++;
        processStats.push({
          process_id: sorted[currentlyRunningIdx].p_id,
          arrival_time: sorted[currentlyRunningIdx].arrival_time,
          burst_time: sorted[currentlyRunningIdx].burst_time,
          priority: sorted[currentlyRunningIdx].priority,
          completion_time: currentTime,
          turnaround_time: currentTime - sorted[currentlyRunningIdx].arrival_time,
          waiting_time: (currentTime - sorted[currentlyRunningIdx].arrival_time) - sorted[currentlyRunningIdx].burst_time,
          final_queue: currentLevel
        });
        
        timeInCurrentSlice[currentlyRunningIdx] = 0; 
        currentlyRunningIdx = -1;
        currentLevel = -1; 
        
      } else if (timeInCurrentSlice[currentlyRunningIdx] >= timeQuanta[currentLevel]) {
        queues[currentLevel].push(currentlyRunningIdx);
        timeInCurrentSlice[currentlyRunningIdx] = 0;
        currentlyRunningIdx = -1;
        currentLevel = -1; 
      }
    }

    return { 
      gantt_chart: ganttChart, 
      process_stats: processStats 
    };
  }
}

module.exports = MLQ;