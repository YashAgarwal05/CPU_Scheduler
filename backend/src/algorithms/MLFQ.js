class MLFQ {
  constructor(timeSlice = 2, numQueues = 3) {
    this.baseTimeSlice = timeSlice;
    this.numQueues = numQueues;
  }

  getTimeSliceForQueue(level) {
    if (level === this.numQueues - 1) return Number.MAX_SAFE_INTEGER;
    return this.baseTimeSlice * (1 << level);
  }

  getSnapshot(queues, sortedProcesses) {
    const snapshot = {};
    queues.forEach((q, i) => {
      snapshot[i] = q.map(idx => sortedProcesses[idx].p_id);
    });
    return snapshot;
  }

  schedule(processes) {
    const n = processes.length;
    const sortedProcesses = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);

    const queues = Array.from({ length: this.numQueues }, () => []);
    const remainingBurst = sortedProcesses.map(p => p.burst_time);
    
    // CRITICAL FIX: Track slices per process so preempted tasks remember their usage
    const timeInCurrentSlice = Array(n).fill(0);
    
    const processStats = [];
    let ganttChart = [];

    let currentTime = 0;
    let completed = 0;
    let nextProcessIdx = 0;
    
    let currentlyRunningIdx = -1;
    let currentLevel = -1;

    while (completed < n) {
      // 1. Add arrived processes to Queue 0
      while (nextProcessIdx < n && sortedProcesses[nextProcessIdx].arrival_time <= currentTime) {
        queues[0].push(nextProcessIdx);
        nextProcessIdx++;
      }

      // 2. Strict Preemption Check
      // We only preempt if a newly arrived process is in a STRICTLY higher priority queue.
      let higherPriorityArrived = false;
      if (currentlyRunningIdx !== -1) {
        for (let q = 0; q < currentLevel; q++) {
          if (queues[q].length > 0) {
            higherPriorityArrived = true;
            break;
          }
        }
      }

      // If CPU is idle OR we must preempt for a higher priority queue
      if (currentlyRunningIdx === -1 || higherPriorityArrived) {
        if (currentlyRunningIdx !== -1) {
          // Close the previous block
          ganttChart[ganttChart.length - 1].end_time = currentTime;
          
          // Put the preempted process back at the front of its current queue 
          // so it resumes before other processes in that same queue
          queues[currentLevel].unshift(currentlyRunningIdx);
          currentlyRunningIdx = -1;
        }

        // Pick the highest priority process
        for (let q = 0; q < this.numQueues; q++) {
          if (queues[q].length > 0) {
            currentlyRunningIdx = queues[q].shift();
            currentLevel = q;
            break;
          }
        }

        // Log the context switch
        if (currentlyRunningIdx !== -1) {
           ganttChart.push({
             process_id: sortedProcesses[currentlyRunningIdx].p_id,
             start_time: currentTime,
             end_time: null, // Resolves at end of unit
             queue_level: currentLevel,
             ready_queues: this.getSnapshot(queues, sortedProcesses)
           });
        }
      }

      // 3. Handle Idle CPU Jump
      if (currentlyRunningIdx === -1) {
        if (nextProcessIdx < n) {
          const nextArrival = sortedProcesses[nextProcessIdx].arrival_time;
          ganttChart.push({
            process_id: -1,
            start_time: currentTime,
            end_time: nextArrival,
            queue_level: -1,
            ready_queues: this.getSnapshot(queues, sortedProcesses)
          });
          currentTime = nextArrival;
          continue; 
        } else {
          break;
        }
      }

      // 4. Execute EXACTLY 1 Time Unit
      remainingBurst[currentlyRunningIdx]--;
      timeInCurrentSlice[currentlyRunningIdx]++;
      currentTime++;
      
      // Update Gantt in real-time
      ganttChart[ganttChart.length - 1].end_time = currentTime;

      // 5. Evaluate after 1 unit
      if (remainingBurst[currentlyRunningIdx] === 0) {
        completed++;
        processStats.push({
          process_id: sortedProcesses[currentlyRunningIdx].p_id,
          arrival_time: sortedProcesses[currentlyRunningIdx].arrival_time,
          burst_time: sortedProcesses[currentlyRunningIdx].burst_time,
          priority: sortedProcesses[currentlyRunningIdx].priority,
          completion_time: currentTime,
          turnaround_time: currentTime - sortedProcesses[currentlyRunningIdx].arrival_time,
          waiting_time: (currentTime - sortedProcesses[currentlyRunningIdx].arrival_time) - sortedProcesses[currentlyRunningIdx].burst_time,
          final_queue_level: currentLevel
        });
        
        currentlyRunningIdx = -1;
        
      } else if (timeInCurrentSlice[currentlyRunningIdx] >= this.getTimeSliceForQueue(currentLevel)) {
        // Quantum expired: Demote
        const nextLevel = Math.min(currentLevel + 1, this.numQueues - 1);
        queues[nextLevel].push(currentlyRunningIdx);
        
        timeInCurrentSlice[currentlyRunningIdx] = 0; // Reset slice for the new queue
        currentlyRunningIdx = -1;
      }
    }

    return { gantt_chart: ganttChart, process_stats: processStats };
  }
}

module.exports = MLFQ;