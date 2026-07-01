function sjfAgingScheduler(processes, agingThreshold = 50) {
    const AGING_FACTOR = agingThreshold / 100.0;
    
    // Prevent mutation of the original array
    const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
    const n = sorted.length;

    if (n === 0) return { gantt_chart: [], process_stats: [] };

    const remainingBurst = sorted.map(p => p.burst_time);
    const waitTime = new Array(n).fill(0);
    const isCompleted = new Array(n).fill(false);

    const ganttChart = [];
    const processStats = [];

    let currentTime = 0;
    let completed = 0;
    let currentlyRunningIdx = -1;

    // Helper to get the ready queue snapshot
    const getSnapshot = (time, runningIdx) => {
        const q = [];
        for (let i = 0; i < n; i++) {
            if (sorted[i].arrival_time <= time && !isCompleted[i] && i !== runningIdx) {
                q.push(sorted[i].p_id);
            }
        }
        return q;
    };

    while (completed < n) {
        let selectedIdx = -1;
        let minAdjustedTime = Infinity;

        // 1. Find process with minimum adjusted time
        for (let i = 0; i < n; i++) {
            if (sorted[i].arrival_time <= currentTime && !isCompleted[i]) {
                let adjustedTime = remainingBurst[i] - (AGING_FACTOR * waitTime[i]);
                adjustedTime = Math.max(adjustedTime, 0.5); // Prevent dropping below 0.5

                if (adjustedTime < minAdjustedTime) {
                    minAdjustedTime = adjustedTime;
                    selectedIdx = i;
                }
            }
        }

        // 2. Handle Idle CPU (Jump to next arrival)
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
                    ready_queue: getSnapshot(currentTime, -1)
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
                ready_queue: getSnapshot(currentTime, selectedIdx)
            });
            
            currentlyRunningIdx = selectedIdx;
        }

        // 4. Execute for 1 Unit
        remainingBurst[currentlyRunningIdx]--;
        currentTime++;

        // Increase wait time for all OTHER processes in the ready queue
        // FIX: strictly LESS THAN currentTime so newly arrived processes don't falsely age on tick 0
        for (let i = 0; i < n; i++) {
            if (!isCompleted[i] && sorted[i].arrival_time < currentTime && i !== currentlyRunningIdx) {
                waitTime[i]++;
            }
        }

        if (ganttChart.length > 0) {
            ganttChart[ganttChart.length - 1].end_time = currentTime;
        }

        // 5. Post-Execution Evaluation
        if (remainingBurst[currentlyRunningIdx] === 0) {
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
                aging_wait_time: waitTime[currentlyRunningIdx]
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
                // Force a block split to update the ready queue snapshot
                currentlyRunningIdx = -1; 
            }
        }
    }

    return {
        gantt_chart: ganttChart,
        process_stats: processStats
    };
}

module.exports = sjfAgingScheduler;