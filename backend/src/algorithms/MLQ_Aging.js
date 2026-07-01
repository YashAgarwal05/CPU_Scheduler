class MLQAging {
  constructor() {
    this.AGING_THRESHOLD = 50;
  }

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
    const timeQuanta = Array.from({ length: numQueues }, (_, i) => baseQuantum * (1 << i));
    const remainingBT = sorted.map(p => p.burst_time);
    const timeInCurrentSlice = Array(n).fill(0);
    const waitingSince = Array(n).fill(0); 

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
        const targetQueue = Math.min(sorted[pIdx].priority, numQueues - 1);
        
        queues[targetQueue].push(pIdx);
        waitingSince[pIdx] = sorted[pIdx].arrival_time;
        nextProcessIdx++;
      }

      // 2. Process Aging
      for (let q = 1; q < numQueues; q++) {
        let i = 0;
        while (i < queues[q].length) {
          const pIdx = queues[q][i];
          if (currentTime - waitingSince[pIdx] >= this.AGING_THRESHOLD) {
            queues[q].splice(i, 1);
            queues[q - 1].push(pIdx);
            waitingSince[pIdx] = currentTime; 
          } else {
            i++;
          }
        }
      }

      // 3. Find highest priority active queue
      let highestActiveQueue = -1;
      for (let q = 0; q < numQueues; q++) {
        if (queues[q].length > 0) {
          highestActiveQueue = q;
          break;
        }
      }

      // 4. Strict Preemption
      if (currentlyRunningIdx !== -1) {
        if (highestActiveQueue !== -1 && highestActiveQueue < currentLevel) {
          ganttChart[ganttChart.length - 1].end_time = currentTime;
          queues[currentLevel].unshift(currentlyRunningIdx);
          waitingSince[currentlyRunningIdx] = currentTime; 
          
          currentlyRunningIdx = -1;
          currentLevel = -1; 
        }
      }

      // 5. Select Process
      if (currentlyRunningIdx === -1 && highestActiveQueue !== -1) {
        currentlyRunningIdx = queues[highestActiveQueue].shift();
        currentLevel = highestActiveQueue;

        ganttChart.push({
          process_id: sorted[currentlyRunningIdx].p_id,
          start_time: currentTime,
          end_time: null,
          queue_level: currentLevel,
          ready_queues: this.getSnapshot(queues, sorted) // KEY CHANGE 1
        });
      }

      // 6. Handle Idle CPU
      if (currentlyRunningIdx === -1) {
        if (nextProcessIdx < n) {
          const nextArr = sorted[nextProcessIdx].arrival_time;
          ganttChart.push({
            process_id: -1,
            start_time: currentTime,
            end_time: nextArr,
            queue_level: -1,
            ready_queues: this.getSnapshot(queues, sorted) // KEY CHANGE 2
          });
          currentTime = nextArr;
          continue;
        } else {
          break;
        }
      }

      // 7. Execute 1 Time Unit
      remainingBT[currentlyRunningIdx]--;
      timeInCurrentSlice[currentlyRunningIdx]++;
      currentTime++;
      
      ganttChart[ganttChart.length - 1].end_time = currentTime;

      // Update queue snapshot for mid-execution arrivals to preserve accurate state history
      let queueChanged = false;
      while (nextProcessIdx < n && sorted[nextProcessIdx].arrival_time <= currentTime) {
        const pIdx = nextProcessIdx;
        const targetQueue = Math.min(sorted[pIdx].priority, numQueues - 1);
        queues[targetQueue].push(pIdx);
        waitingSince[pIdx] = sorted[pIdx].arrival_time;
        nextProcessIdx++;
        queueChanged = true;
      }

      if (queueChanged) {
        ganttChart[ganttChart.length - 1].ready_queues = this.getSnapshot(queues, sorted); // KEY CHANGE 3
      }

      // 8. Post-Execution Evaluation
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
        waitingSince[currentlyRunningIdx] = currentTime; 
        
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

module.exports = MLQAging;