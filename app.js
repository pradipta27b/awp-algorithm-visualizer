/* ==========================================================================
   Algorithm & Matrix Visualizer — Application Logic (Zero-Dependency ES6+)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Tab Navigation
     ------------------------------------------------------------------------ */
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  function switchTab(targetTab) {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === targetTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.id === `panel-${targetTab}`;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  /* ========================================================================
     TAB 1: SORTING VISUALIZER
     ======================================================================== */
  const SORT_META = {
    bubble: { name: 'Bubble Sort', time: 'O(n²)', space: 'O(1)' },
    selection: { name: 'Selection Sort', time: 'O(n²)', space: 'O(1)' },
    insertion: { name: 'Insertion Sort', time: 'O(n²)', space: 'O(1)' },
    merge: { name: 'Merge Sort', time: 'O(n log n)', space: 'O(n)' },
    quick: { name: 'Quick Sort', time: 'O(n log n)', space: 'O(log n)' },
    heap: { name: 'Heap Sort', time: 'O(n log n)', space: 'O(1)' },
  };

  const sortAlgoSelect = document.getElementById('sort-algo-select');
  const arraySizeSlider = document.getElementById('array-size-slider');
  const arraySizeValue = document.getElementById('array-size-value');
  const sortSpeedSlider = document.getElementById('sort-speed-slider');
  const sortSpeedValue = document.getElementById('sort-speed-value');
  const btnGenerateArray = document.getElementById('btn-generate-array');
  const btnSortStartPause = document.getElementById('btn-sort-start-pause');
  const btnSortStep = document.getElementById('btn-sort-step');
  const barsContainer = document.getElementById('bars-container');
  const sortStatusText = document.getElementById('sort-status-text');

  // Sorting telemetry elements
  const telSortName = document.getElementById('tel-sort-name');
  const telSortTime = document.getElementById('tel-sort-time-complexity');
  const telSortSpace = document.getElementById('tel-sort-space-complexity');
  const telSortComparisons = document.getElementById('tel-sort-comparisons');
  const telSortSwaps = document.getElementById('tel-sort-swaps');
  const telSortElapsed = document.getElementById('tel-sort-elapsed');

  const sortState = {
    baseArray: [],
    steps: [],
    stepIndex: 0,
    isRunning: false,
    isPaused: false,
    isCompleted: false,
    timerId: null,
    elapsedRafId: null,
    accumulatedMs: 0,
    segmentStartMs: 0,
  };

  function getSortDelayMs() {
    const speed = Number(sortSpeedSlider.value);
    // Maps 1..100 smoothly from ~430ms down to ~5ms
    return Math.max(4, Math.round(450 * Math.pow(0.955, speed)));
  }

  function updateSortMetadataUI() {
    const meta = SORT_META[sortAlgoSelect.value];
    telSortName.textContent = meta.name;
    telSortTime.textContent = meta.time;
    telSortSpace.textContent = meta.space;
  }

  function updateSortTelemetry(comparisons, swaps, elapsedMs) {
    telSortComparisons.textContent = comparisons.toLocaleString();
    telSortSwaps.textContent = swaps.toLocaleString();
    telSortElapsed.textContent = `${(elapsedMs / 1000).toFixed(2)} s`;
  }

  function createRandomArray(size) {
    const arr = [];
    for (let i = 0; i < size; i += 1) {
      arr.push(Math.floor(Math.random() * 92) + 8); // 8..99
    }
    return arr;
  }

  function renderBars(frame) {
    const { array, comparing = [], swapping = [], pivot = null, sorted = [] } = frame;
    const n = array.length;
    const comparingSet = new Set(comparing);
    const swappingSet = new Set(swapping);
    const sortedSet = new Set(sorted);
    const showLabels = n <= 32;

    if (barsContainer.childElementCount !== n) {
      barsContainer.innerHTML = '';
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < n; i += 1) {
        const bar = document.createElement('div');
        bar.className = 'array-bar state-default';
        if (showLabels) {
          const label = document.createElement('span');
          label.className = 'array-bar-label';
          bar.appendChild(label);
        }
        fragment.appendChild(bar);
      }
      barsContainer.appendChild(fragment);
    }

    const bars = barsContainer.children;
    for (let i = 0; i < n; i += 1) {
      const bar = bars[i];
      bar.style.height = `${array[i]}%`;

      let stateClass = 'state-default';
      if (swappingSet.has(i)) {
        stateClass = 'state-swapping';
      } else if (comparingSet.has(i)) {
        stateClass = 'state-comparing';
      } else if (pivot === i) {
        stateClass = 'state-pivot';
      } else if (sortedSet.has(i)) {
        stateClass = 'state-sorted';
      }

      bar.className = `array-bar ${stateClass}`;

      if (showLabels) {
        let label = bar.firstElementChild;
        if (!label) {
          label = document.createElement('span');
          label.className = 'array-bar-label';
          bar.appendChild(label);
        }
        label.textContent = String(array[i]);
      } else if (bar.firstElementChild) {
        bar.firstElementChild.remove();
      }
    }
  }

  /* ---- Sorting Trace Generators ---- */
  function buildSortTrace(algo, inputArr) {
    const arr = inputArr.slice();
    const n = arr.length;
    const steps = [];
    let comparisons = 0;
    let swaps = 0;
    const sortedIndices = new Set();

    const pushFrame = ({ comparing = [], swapping = [], pivot = null, status = 'Sorting...' } = {}) => {
      steps.push({
        array: arr.slice(),
        comparing,
        swapping,
        pivot,
        sorted: Array.from(sortedIndices),
        comparisons,
        swaps,
        status,
      });
    };

    const swap = (i, j) => {
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
      swaps += 1;
    };

    if (algo === 'bubble') {
      for (let i = 0; i < n - 1; i += 1) {
        let swappedInPass = false;
        for (let j = 0; j < n - 1 - i; j += 1) {
          comparisons += 1;
          pushFrame({ comparing: [j, j + 1], status: `Comparing indices ${j} & ${j + 1}` });
          if (arr[j] > arr[j + 1]) {
            swap(j, j + 1);
            swappedInPass = true;
            pushFrame({ swapping: [j, j + 1], status: `Swapping ${arr[j + 1]} and ${arr[j]}` });
          }
        }
        sortedIndices.add(n - 1 - i);
        if (!swappedInPass) {
          for (let k = 0; k < n - 1 - i; k += 1) sortedIndices.add(k);
          break;
        }
      }
      for (let k = 0; k < n; k += 1) sortedIndices.add(k);
    } else if (algo === 'selection') {
      for (let i = 0; i < n - 1; i += 1) {
        let minIdx = i;
        pushFrame({ pivot: minIdx, status: `Selecting minimum starting at index ${i}` });
        for (let j = i + 1; j < n; j += 1) {
          comparisons += 1;
          pushFrame({ comparing: [j], pivot: minIdx, status: `Comparing index ${j} with current min ${minIdx}` });
          if (arr[j] < arr[minIdx]) {
            minIdx = j;
            pushFrame({ pivot: minIdx, status: `New minimum found at index ${minIdx}` });
          }
        }
        if (minIdx !== i) {
          swap(i, minIdx);
          pushFrame({ swapping: [i, minIdx], status: `Placing minimum at index ${i}` });
        }
        sortedIndices.add(i);
      }
      sortedIndices.add(n - 1);
    } else if (algo === 'insertion') {
      sortedIndices.add(0);
      for (let i = 1; i < n; i += 1) {
        let j = i;
        pushFrame({ pivot: i, status: `Inserting value ${arr[i]} into sorted prefix` });
        while (j > 0) {
          comparisons += 1;
          pushFrame({ comparing: [j - 1, j], status: `Comparing index ${j - 1} & ${j}` });
          if (arr[j - 1] > arr[j]) {
            swap(j - 1, j);
            pushFrame({ swapping: [j - 1, j], status: `Shifting element left to index ${j - 1}` });
            j -= 1;
          } else {
            break;
          }
        }
        sortedIndices.add(i);
      }
      for (let k = 0; k < n; k += 1) sortedIndices.add(k);
    } else if (algo === 'merge') {
      const merge = (l, mid, r) => {
        const left = arr.slice(l, mid + 1);
        const right = arr.slice(mid + 1, r + 1);
        let i = 0;
        let j = 0;
        let k = l;

        while (i < left.length && j < right.length) {
          comparisons += 1;
          pushFrame({
            comparing: [l + i, mid + 1 + j],
            pivot: mid,
            status: `Merging subarrays [${l}..${mid}] and [${mid + 1}..${r}]`,
          });
          if (left[i] <= right[j]) {
            arr[k] = left[i];
            i += 1;
          } else {
            arr[k] = right[j];
            j += 1;
          }
          swaps += 1;
          if (l === 0 && r === n - 1) sortedIndices.add(k);
          pushFrame({ swapping: [k], pivot: mid, status: `Writing merged value at index ${k}` });
          k += 1;
        }

        while (i < left.length) {
          arr[k] = left[i];
          i += 1;
          swaps += 1;
          if (l === 0 && r === n - 1) sortedIndices.add(k);
          pushFrame({ swapping: [k], pivot: mid, status: `Copying remaining left value to index ${k}` });
          k += 1;
        }

        while (j < right.length) {
          arr[k] = right[j];
          j += 1;
          swaps += 1;
          if (l === 0 && r === n - 1) sortedIndices.add(k);
          pushFrame({ swapping: [k], pivot: mid, status: `Copying remaining right value to index ${k}` });
          k += 1;
        }
      };

      const mergeSort = (l, r) => {
        if (l >= r) return;
        const mid = Math.floor((l + r) / 2);
        mergeSort(l, mid);
        mergeSort(mid + 1, r);
        merge(l, mid, r);
      };

      mergeSort(0, n - 1);
      for (let k = 0; k < n; k += 1) sortedIndices.add(k);
    } else if (algo === 'quick') {
      const partition = (l, r) => {
        const pivotVal = arr[r];
        let i = l;
        pushFrame({ pivot: r, status: `Partitioning [${l}..${r}] around pivot ${pivotVal}` });

        for (let j = l; j < r; j += 1) {
          comparisons += 1;
          pushFrame({ comparing: [j, i], pivot: r, status: `Comparing index ${j} with pivot ${pivotVal}` });
          if (arr[j] < pivotVal) {
            if (i !== j) {
              swap(i, j);
              pushFrame({ swapping: [i, j], pivot: r, status: `Swapping indices ${i} and ${j}` });
            }
            i += 1;
          }
        }
        if (i !== r) {
          swap(i, r);
          pushFrame({ swapping: [i, r], pivot: i, status: `Moving pivot to final index ${i}` });
        }
        sortedIndices.add(i);
        return i;
      };

      const quickSort = (l, r) => {
        if (l > r) return;
        if (l === r) {
          sortedIndices.add(l);
          return;
        }
        const p = partition(l, r);
        quickSort(l, p - 1);
        quickSort(p + 1, r);
      };

      quickSort(0, n - 1);
      for (let k = 0; k < n; k += 1) sortedIndices.add(k);
    } else if (algo === 'heap') {
      const heapify = (heapSize, root) => {
        let largest = root;
        const left = 2 * root + 1;
        const right = 2 * root + 2;

        if (left < heapSize) {
          comparisons += 1;
          pushFrame({ comparing: [left, largest], pivot: root, status: `Heapify: comparing left child ${left}` });
          if (arr[left] > arr[largest]) largest = left;
        }

        if (right < heapSize) {
          comparisons += 1;
          pushFrame({ comparing: [right, largest], pivot: root, status: `Heapify: comparing right child ${right}` });
          if (arr[right] > arr[largest]) largest = right;
        }

        if (largest !== root) {
          swap(root, largest);
          pushFrame({ swapping: [root, largest], status: `Heapify: swapping ${root} and ${largest}` });
          heapify(heapSize, largest);
        }
      };

      for (let i = Math.floor(n / 2) - 1; i >= 0; i -= 1) {
        heapify(n, i);
      }

      for (let end = n - 1; end > 0; end -= 1) {
        swap(0, end);
        sortedIndices.add(end);
        pushFrame({ swapping: [0, end], status: `Extracted max element to sorted index ${end}` });
        heapify(end, 0);
      }
      sortedIndices.add(0);
    }

    pushFrame({ status: 'Completed!' });
    return steps;
  }

  function stopSortTimers() {
    if (sortState.timerId !== null) {
      clearTimeout(sortState.timerId);
      sortState.timerId = null;
    }
    if (sortState.elapsedRafId !== null) {
      cancelAnimationFrame(sortState.elapsedRafId);
      sortState.elapsedRafId = null;
    }
  }

  function updateSortControlsUI() {
    if (sortState.isRunning) {
      btnSortStartPause.textContent = 'Pause';
      btnSortStartPause.classList.add('is-paused');
      btnSortStep.disabled = true;
      arraySizeSlider.disabled = true;
      sortAlgoSelect.disabled = true;
    } else {
      btnSortStartPause.classList.remove('is-paused');
      btnSortStartPause.textContent = sortState.isCompleted
        ? 'Restart'
        : sortState.isPaused
          ? 'Resume'
          : 'Start';
      btnSortStep.disabled = sortState.isCompleted;
      arraySizeSlider.disabled = false;
      sortAlgoSelect.disabled = false;
    }
  }

  function resetSortPlayback({ regenerate = false } = {}) {
    stopSortTimers();
    sortState.isRunning = false;
    sortState.isPaused = false;
    sortState.isCompleted = false;
    sortState.steps = [];
    sortState.stepIndex = 0;
    sortState.accumulatedMs = 0;
    sortState.segmentStartMs = 0;

    if (regenerate || sortState.baseArray.length === 0) {
      sortState.baseArray = createRandomArray(Number(arraySizeSlider.value));
    }

    renderBars({ array: sortState.baseArray });
    updateSortMetadataUI();
    updateSortTelemetry(0, 0, 0);
    sortStatusText.textContent = 'Ready';
    updateSortControlsUI();
  }

  function ensureTracePrepared() {
    if (sortState.steps.length === 0) {
      sortState.steps = buildSortTrace(sortAlgoSelect.value, sortState.baseArray);
      sortState.stepIndex = 0;
    }
  }

  function applySortStep() {
    ensureTracePrepared();
    if (sortState.stepIndex >= sortState.steps.length) {
      finishSort();
      return false;
    }

    const frame = sortState.steps[sortState.stepIndex];
    sortState.stepIndex += 1;
    renderBars(frame);
    sortStatusText.textContent = frame.status;

    const currentElapsed = sortState.isRunning
      ? sortState.accumulatedMs + (performance.now() - sortState.segmentStartMs)
      : sortState.accumulatedMs;
    updateSortTelemetry(frame.comparisons, frame.swaps, currentElapsed);

    if (sortState.stepIndex >= sortState.steps.length) {
      finishSort();
      return false;
    }
    return true;
  }

  function finishSort() {
    if (sortState.isRunning) {
      sortState.accumulatedMs += performance.now() - sortState.segmentStartMs;
    }
    stopSortTimers();
    sortState.isRunning = false;
    sortState.isPaused = false;
    sortState.isCompleted = true;

    const lastFrame = sortState.steps[sortState.steps.length - 1];
    if (lastFrame) {
      renderBars(lastFrame);
      updateSortTelemetry(lastFrame.comparisons, lastFrame.swaps, sortState.accumulatedMs);
    }
    sortStatusText.textContent = 'Completed';
    updateSortControlsUI();
  }

  function tickElapsedLoop() {
    if (!sortState.isRunning) return;
    const elapsed = sortState.accumulatedMs + (performance.now() - sortState.segmentStartMs);
    telSortElapsed.textContent = `${(elapsed / 1000).toFixed(2)} s`;
    sortState.elapsedRafId = requestAnimationFrame(tickElapsedLoop);
  }

  function scheduleNextSortStep() {
    if (!sortState.isRunning) return;
    const hasMore = applySortStep();
    if (hasMore && sortState.isRunning) {
      sortState.timerId = setTimeout(scheduleNextSortStep, getSortDelayMs());
    }
  }

  function startOrResumeSort() {
    if (sortState.isCompleted) {
      resetSortPlayback({ regenerate: false });
    }
    ensureTracePrepared();
    sortState.isRunning = true;
    sortState.isPaused = false;
    sortState.segmentStartMs = performance.now();
    updateSortControlsUI();
    tickElapsedLoop();
    scheduleNextSortStep();
  }

  function pauseSort() {
    if (!sortState.isRunning) return;
    sortState.accumulatedMs += performance.now() - sortState.segmentStartMs;
    stopSortTimers();
    sortState.isRunning = false;
    sortState.isPaused = true;
    sortStatusText.textContent = `Paused (Step ${sortState.stepIndex} / ${sortState.steps.length})`;
    updateSortControlsUI();
  }

  btnSortStartPause.addEventListener('click', () => {
    if (sortState.isRunning) {
      pauseSort();
    } else {
      startOrResumeSort();
    }
  });

  btnSortStep.addEventListener('click', () => {
    if (sortState.isRunning || sortState.isCompleted) return;
    ensureTracePrepared();
    sortState.isPaused = true;
    applySortStep();
    updateSortControlsUI();
  });

  btnGenerateArray.addEventListener('click', () => {
    resetSortPlayback({ regenerate: true });
  });

  arraySizeSlider.addEventListener('input', () => {
    arraySizeValue.textContent = arraySizeSlider.value;
    resetSortPlayback({ regenerate: true });
  });

  sortSpeedSlider.addEventListener('input', () => {
    sortSpeedValue.textContent = `${sortSpeedSlider.value}%`;
  });

  sortAlgoSelect.addEventListener('change', () => {
    resetSortPlayback({ regenerate: false });
  });

  /* ========================================================================
     TAB 2: PATHFINDING & MATRIX GRID SIMULATOR
     ======================================================================== */
  const GRID_ROWS = 20;
  const GRID_COLS = 40;

  const PATH_META = {
    bfs: { name: 'Breadth-First Search', complexity: 'O(V + E)', optimal: 'Guaranteed' },
    dfs: { name: 'Depth-First Search', complexity: 'O(V + E)', optimal: 'Not Guaranteed' },
    dijkstra: { name: "Dijkstra's Algorithm", complexity: 'O((V + E) log V)', optimal: 'Guaranteed' },
  };

  const pathAlgoSelect = document.getElementById('path-algo-select');
  const pathSpeedSlider = document.getElementById('path-speed-slider');
  const pathSpeedValue = document.getElementById('path-speed-value');
  const btnPathVisualize = document.getElementById('btn-path-visualize');
  const btnGenerateMaze = document.getElementById('btn-generate-maze');
  const btnClearPath = document.getElementById('btn-clear-path');
  const btnClearBoard = document.getElementById('btn-clear-board');
  const gridContainer = document.getElementById('grid-container');
  const pathStatusText = document.getElementById('path-status-text');

  // Pathfinding telemetry elements
  const telPathName = document.getElementById('tel-path-name');
  const telPathComplexity = document.getElementById('tel-path-complexity');
  const telPathOptimal = document.getElementById('tel-path-optimal');
  const telPathVisited = document.getElementById('tel-path-visited');
  const telPathLength = document.getElementById('tel-path-length');
  const telPathElapsed = document.getElementById('tel-path-elapsed');

  const gridState = {
    walls: Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false)),
    cells: Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null)),
    start: { r: 10, c: 7 },
    end: { r: 10, c: 32 },
    dragMode: null, // 'add-wall' | 'remove-wall' | 'start' | 'end'
    isAnimating: false,
    timers: [],
  };

  function isStart(r, c) {
    return r === gridState.start.r && c === gridState.start.c;
  }

  function isEnd(r, c) {
    return r === gridState.end.r && c === gridState.end.c;
  }

  function updatePathMetadataUI() {
    const meta = PATH_META[pathAlgoSelect.value];
    telPathName.textContent = meta.name;
    telPathComplexity.textContent = meta.complexity;
    telPathOptimal.textContent = meta.optimal;
  }

  function updatePathTelemetry(visited, pathLen, elapsedMs) {
    telPathVisited.textContent = visited.toLocaleString();
    telPathLength.textContent = pathLen.toLocaleString();
    telPathElapsed.textContent = `${(elapsedMs / 1000).toFixed(2)} s`;
  }

  function cancelPathAnimation() {
    while (gridState.timers.length > 0) {
      clearTimeout(gridState.timers.pop());
    }
    gridState.isAnimating = false;
    setGridControlsDisabled(false);
  }

  function setGridControlsDisabled(disabled) {
    btnPathVisualize.disabled = disabled;
    btnGenerateMaze.disabled = disabled;
    pathAlgoSelect.disabled = disabled;
    btnClearPath.disabled = disabled;
  }

  function syncCellClass(r, c) {
    const cell = gridState.cells[r][c];
    cell.className = 'grid-cell';
    if (isStart(r, c)) {
      cell.classList.add('cell-start');
    } else if (isEnd(r, c)) {
      cell.classList.add('cell-end');
    } else if (gridState.walls[r][c]) {
      cell.classList.add('cell-wall');
    }
  }

  function clearPathClassesOnly() {
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        const cell = gridState.cells[r][c];
        cell.classList.remove('cell-frontier', 'cell-visited', 'cell-path');
      }
    }
    updatePathTelemetry(0, 0, 0);
  }

  function clearEntireBoard() {
    cancelPathAnimation();
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        gridState.walls[r][c] = false;
        syncCellClass(r, c);
      }
    }
    updatePathTelemetry(0, 0, 0);
    pathStatusText.textContent = 'Board cleared — draw walls or drag Start/End nodes';
  }

  function initGridDOM() {
    gridContainer.innerHTML = '';
    const fragment = document.createDocumentFragment();
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.setAttribute('role', 'gridcell');
        gridState.cells[r][c] = cell;
        syncCellClass(r, c);
        fragment.appendChild(cell);
      }
    }
    gridContainer.appendChild(fragment);
  }

  function handlePointerDownOnCell(r, c) {
    if (gridState.isAnimating) return;

    clearPathClassesOnly();
    pathStatusText.textContent = 'Editing grid...';

    if (isStart(r, c)) {
      gridState.dragMode = 'start';
      return;
    }
    if (isEnd(r, c)) {
      gridState.dragMode = 'end';
      return;
    }

    if (gridState.walls[r][c]) {
      gridState.dragMode = 'remove-wall';
      gridState.walls[r][c] = false;
    } else {
      gridState.dragMode = 'add-wall';
      gridState.walls[r][c] = true;
    }
    syncCellClass(r, c);
  }

  function handlePointerEnterCell(r, c) {
    if (!gridState.dragMode || gridState.isAnimating) return;

    if (gridState.dragMode === 'start') {
      if (!isEnd(r, c) && !gridState.walls[r][c]) {
        const prev = gridState.start;
        gridState.start = { r, c };
        syncCellClass(prev.r, prev.c);
        syncCellClass(r, c);
      }
    } else if (gridState.dragMode === 'end') {
      if (!isStart(r, c) && !gridState.walls[r][c]) {
        const prev = gridState.end;
        gridState.end = { r, c };
        syncCellClass(prev.r, prev.c);
        syncCellClass(r, c);
      }
    } else if (gridState.dragMode === 'add-wall') {
      if (!isStart(r, c) && !isEnd(r, c) && !gridState.walls[r][c]) {
        gridState.walls[r][c] = true;
        syncCellClass(r, c);
      }
    } else if (gridState.dragMode === 'remove-wall') {
      if (gridState.walls[r][c]) {
        gridState.walls[r][c] = false;
        syncCellClass(r, c);
      }
    }
  }

  gridContainer.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.grid-cell');
    if (!cell) return;
    e.preventDefault();
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    handlePointerDownOnCell(r, c);
  });

  gridContainer.addEventListener('pointermove', (e) => {
    if (!gridState.dragMode) return;
    const elem = document.elementFromPoint(e.clientX, e.clientY);
    const cell = elem && elem.closest ? elem.closest('.grid-cell') : null;
    if (!cell) return;
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    handlePointerEnterCell(r, c);
  });

  window.addEventListener('pointerup', () => {
    if (gridState.dragMode) {
      gridState.dragMode = null;
      if (!gridState.isAnimating) {
        pathStatusText.textContent = 'Ready to visualize pathfinding';
      }
    }
  });

  /* ---- Random Maze Generator (Recursive Division + Solvability Guard) ---- */
  function generateRandomMaze() {
    cancelPathAnimation();
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        gridState.walls[r][c] = false;
      }
    }

    // Outer border walls
    for (let r = 0; r < GRID_ROWS; r += 1) {
      gridState.walls[r][0] = true;
      gridState.walls[r][GRID_COLS - 1] = true;
    }
    for (let c = 0; c < GRID_COLS; c += 1) {
      gridState.walls[0][c] = true;
      gridState.walls[GRID_ROWS - 1][c] = true;
    }

    function divide(rStart, rEnd, cStart, cEnd, orientation) {
      const height = rEnd - rStart;
      const width = cEnd - cStart;
      if (height < 2 || width < 2) return;

      const horizontal = orientation === 'H';

      if (horizontal) {
        const possibleRows = [];
        for (let r = rStart + 1; r <= rEnd - 1; r += 2) possibleRows.push(r);
        if (possibleRows.length === 0) return;

        const wallRow = possibleRows[Math.floor(Math.random() * possibleRows.length)];
        const passageCols = [];
        for (let c = cStart; c <= cEnd; c += 2) passageCols.push(c);
        const passageCol = passageCols[Math.floor(Math.random() * passageCols.length)];

        for (let c = cStart; c <= cEnd; c += 1) {
          if (c !== passageCol) {
            gridState.walls[wallRow][c] = true;
          }
        }

        const nextOrientTop = (wallRow - 1 - rStart) > (cEnd - cStart) ? 'H' : 'V';
        const nextOrientBot = (rEnd - (wallRow + 1)) > (cEnd - cStart) ? 'H' : 'V';
        divide(rStart, wallRow - 1, cStart, cEnd, nextOrientTop);
        divide(wallRow + 1, rEnd, cStart, cEnd, nextOrientBot);
      } else {
        const possibleCols = [];
        for (let c = cStart + 1; c <= cEnd - 1; c += 2) possibleCols.push(c);
        if (possibleCols.length === 0) return;

        const wallCol = possibleCols[Math.floor(Math.random() * possibleCols.length)];
        const passageRows = [];
        for (let r = rStart; r <= rEnd; r += 2) passageRows.push(r);
        const passageRow = passageRows[Math.floor(Math.random() * passageRows.length)];

        for (let r = rStart; r <= rEnd; r += 1) {
          if (r !== passageRow) {
            gridState.walls[r][wallCol] = true;
          }
        }

        const nextOrientLeft = (rEnd - rStart) > (wallCol - 1 - cStart) ? 'H' : 'V';
        const nextOrientRight = (rEnd - rStart) > (cEnd - (wallCol + 1)) ? 'H' : 'V';
        divide(rStart, rEnd, cStart, wallCol - 1, nextOrientLeft);
        divide(rStart, rEnd, wallCol + 1, cEnd, nextOrientRight);
      }
    }

    divide(1, GRID_ROWS - 2, 1, GRID_COLS - 2, 'V');

    // Keep Start & End clear along with immediate opening
    gridState.walls[gridState.start.r][gridState.start.c] = false;
    gridState.walls[gridState.end.r][gridState.end.c] = false;

    // Punch a few extra strategic openings (~5%) so multiple interesting paths exist
    for (let r = 1; r < GRID_ROWS - 1; r += 1) {
      for (let c = 1; c < GRID_COLS - 1; c += 1) {
        if (gridState.walls[r][c] && Math.random() < 0.06) {
          gridState.walls[r][c] = false;
        }
      }
    }

    // Guarantee solvability via quick BFS; if blocked, carve a winding corridor
    if (!hasPathBFS()) {
      let r = gridState.start.r;
      let c = gridState.start.c;
      while (r !== gridState.end.r || c !== gridState.end.c) {
        gridState.walls[r][c] = false;
        if (r < gridState.end.r) r += 1;
        else if (r > gridState.end.r) r -= 1;
        else if (c < gridState.end.c) c += 1;
        else if (c > gridState.end.c) c -= 1;
      }
      gridState.walls[gridState.end.r][gridState.end.c] = false;
    }

    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        syncCellClass(r, c);
      }
    }
    updatePathTelemetry(0, 0, 0);
    pathStatusText.textContent = 'Random maze generated — select an algorithm and click Visualize Path';
  }

  function getNeighbors(r, c) {
    const dirs = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
    const neighbors = [];
    for (let i = 0; i < dirs.length; i += 1) {
      const nr = r + dirs[i][0];
      const nc = c + dirs[i][1];
      if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS && !gridState.walls[nr][nc]) {
        neighbors.push([nr, nc]);
      }
    }
    return neighbors;
  }

  function hasPathBFS() {
    const visited = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));
    const queue = [[gridState.start.r, gridState.start.c]];
    visited[gridState.start.r][gridState.start.c] = true;
    let head = 0;

    while (head < queue.length) {
      const [r, c] = queue[head++];
      if (r === gridState.end.r && c === gridState.end.c) return true;
      const neighbors = getNeighbors(r, c);
      for (let i = 0; i < neighbors.length; i += 1) {
        const [nr, nc] = neighbors[i];
        if (!visited[nr][nc]) {
          visited[nr][nc] = true;
          queue.push([nr, nc]);
        }
      }
    }
    return false;
  }

  /* ---- Pathfinding Algorithms (Frontier + Visited + Path Reconstruction) ---- */
  function runPathfindingSearch(algo) {
    const startKey = `${gridState.start.r},${gridState.start.c}`;
    const endKey = `${gridState.end.r},${gridState.end.c}`;
    const parent = new Map();
    const events = [];
    let found = false;
    let visitedCount = 0;

    if (algo === 'bfs') {
      const visited = new Set([startKey]);
      const queue = [[gridState.start.r, gridState.start.c]];
      let head = 0;

      while (head < queue.length) {
        const [r, c] = queue[head++];
        const key = `${r},${c}`;
        events.push({ type: 'visit', r, c });
        visitedCount += 1;

        if (key === endKey) {
          found = true;
          break;
        }

        const neighbors = getNeighbors(r, c);
        for (let i = 0; i < neighbors.length; i += 1) {
          const [nr, nc] = neighbors[i];
          const nKey = `${nr},${nc}`;
          if (!visited.has(nKey)) {
            visited.add(nKey);
            parent.set(nKey, key);
            events.push({ type: 'frontier', r: nr, c: nc });
            queue.push([nr, nc]);
          }
        }
      }
    } else if (algo === 'dfs') {
      const visited = new Set();
      const discovered = new Set([startKey]);
      const stack = [[gridState.start.r, gridState.start.c]];

      while (stack.length > 0) {
        const [r, c] = stack.pop();
        const key = `${r},${c}`;
        if (visited.has(key)) continue;

        visited.add(key);
        events.push({ type: 'visit', r, c });
        visitedCount += 1;

        if (key === endKey) {
          found = true;
          break;
        }

        const neighbors = getNeighbors(r, c);
        // Push in reverse so top/right/bottom/left pops naturally
        for (let i = neighbors.length - 1; i >= 0; i -= 1) {
          const [nr, nc] = neighbors[i];
          const nKey = `${nr},${nc}`;
          if (!visited.has(nKey)) {
            if (!discovered.has(nKey)) {
              discovered.add(nKey);
              events.push({ type: 'frontier', r: nr, c: nc });
            }
            parent.set(nKey, key);
            stack.push([nr, nc]);
          }
        }
      }
    } else if (algo === 'dijkstra') {
      const dist = new Map([[startKey, 0]]);
      const visited = new Set();
      const pq = [{ r: gridState.start.r, c: gridState.start.c, d: 0 }];

      while (pq.length > 0) {
        // Extract node with minimum distance
        let bestIdx = 0;
        for (let i = 1; i < pq.length; i += 1) {
          if (pq[i].d < pq[bestIdx].d) bestIdx = i;
        }
        const current = pq.splice(bestIdx, 1)[0];
        const key = `${current.r},${current.c}`;
        if (visited.has(key)) continue;

        visited.add(key);
        events.push({ type: 'visit', r: current.r, c: current.c });
        visitedCount += 1;

        if (key === endKey) {
          found = true;
          break;
        }

        const neighbors = getNeighbors(current.r, current.c);
        for (let i = 0; i < neighbors.length; i += 1) {
          const [nr, nc] = neighbors[i];
          const nKey = `${nr},${nc}`;
          if (visited.has(nKey)) continue;

          const alt = current.d + 1;
          if (!dist.has(nKey) || alt < dist.get(nKey)) {
            dist.set(nKey, alt);
            parent.set(nKey, key);
            events.push({ type: 'frontier', r: nr, c: nc });
            pq.push({ r: nr, c: nc, d: alt });
          }
        }
      }
    }

    const path = [];
    if (found) {
      let cur = endKey;
      while (cur) {
        const [rStr, cStr] = cur.split(',');
        path.push([Number(rStr), Number(cStr)]);
        if (cur === startKey) break;
        cur = parent.get(cur);
      }
      path.reverse();
    }

    return { events, path, found, totalVisited: visitedCount };
  }

  function visualizePathfinding() {
    if (gridState.isAnimating) return;

    clearPathClassesOnly();
    const algo = pathAlgoSelect.value;
    updatePathMetadataUI();

    const { events, path, found } = runPathfindingSearch(algo);
    gridState.isAnimating = true;
    setGridControlsDisabled(true);
    pathStatusText.textContent = `Running ${PATH_META[algo].name}...`;

    const speed = Number(pathSpeedSlider.value);
    // Delay between exploration events (ms) and batch size for snappy high-speed animation
    const stepDelay = Math.max(2, Math.round(45 * Math.pow(0.96, speed)));
    const batchSize = speed >= 85 ? 4 : speed >= 65 ? 2 : 1;

    const animStartMs = performance.now();
    let visitedCounter = 0;
    let eventIdx = 0;

    function runNextBatch() {
      if (!gridState.isAnimating) return;

      const endIdx = Math.min(events.length, eventIdx + batchSize);
      for (; eventIdx < endIdx; eventIdx += 1) {
        const ev = events[eventIdx];
        if (!isStart(ev.r, ev.c) && !isEnd(ev.r, ev.c)) {
          const cell = gridState.cells[ev.r][ev.c];
          if (ev.type === 'frontier') {
            if (!cell.classList.contains('cell-visited')) {
              cell.classList.add('cell-frontier');
            }
          } else if (ev.type === 'visit') {
            cell.classList.remove('cell-frontier');
            cell.classList.add('cell-visited');
          }
        }
        if (ev.type === 'visit') {
          visitedCounter += 1;
        }
      }

      updatePathTelemetry(visitedCounter, 0, performance.now() - animStartMs);

      if (eventIdx < events.length) {
        const tid = setTimeout(runNextBatch, stepDelay);
        gridState.timers.push(tid);
      } else if (found) {
        animateShortestPath(path, visitedCounter, animStartMs);
      } else {
        gridState.isAnimating = false;
        setGridControlsDisabled(false);
        updatePathTelemetry(visitedCounter, 0, performance.now() - animStartMs);
        pathStatusText.textContent = 'No path found — target is unreachable';
      }
    }

    function animateShortestPath(shortestPath, totalVisited, startTimeMs) {
      pathStatusText.textContent = 'Tracing shortest path...';
      const pathDelay = Math.max(14, Math.min(35, stepDelay + 10));

      shortestPath.forEach(([r, c], idx) => {
        const tid = setTimeout(() => {
          if (!gridState.isAnimating) return;
          if (!isStart(r, c) && !isEnd(r, c)) {
            const cell = gridState.cells[r][c];
            cell.classList.remove('cell-frontier', 'cell-visited');
            cell.classList.add('cell-path');
          }
          updatePathTelemetry(totalVisited, idx, performance.now() - startTimeMs);

          if (idx === shortestPath.length - 1) {
            gridState.isAnimating = false;
            setGridControlsDisabled(false);
            const pathSteps = Math.max(0, shortestPath.length - 1);
            updatePathTelemetry(totalVisited, pathSteps, performance.now() - startTimeMs);
            pathStatusText.textContent = `Path found (${pathSteps} steps, ${totalVisited} nodes visited)`;
          }
        }, idx * pathDelay);
        gridState.timers.push(tid);
      });
    }

    runNextBatch();
  }

  btnPathVisualize.addEventListener('click', visualizePathfinding);

  btnGenerateMaze.addEventListener('click', generateRandomMaze);

  btnClearPath.addEventListener('click', () => {
    cancelPathAnimation();
    clearPathClassesOnly();
    pathStatusText.textContent = 'Path cleared — walls preserved';
  });

  btnClearBoard.addEventListener('click', clearEntireBoard);

  pathSpeedSlider.addEventListener('input', () => {
    pathSpeedValue.textContent = `${pathSpeedSlider.value}%`;
  });

  pathAlgoSelect.addEventListener('change', () => {
    updatePathMetadataUI();
  });

  /* ------------------------------------------------------------------------
     Initial Bootstrapping
     ------------------------------------------------------------------------ */
  arraySizeValue.textContent = arraySizeSlider.value;
  sortSpeedValue.textContent = `${sortSpeedSlider.value}%`;
  pathSpeedValue.textContent = `${pathSpeedSlider.value}%`;

  resetSortPlayback({ regenerate: true });
  initGridDOM();
  updatePathMetadataUI();
  updatePathTelemetry(0, 0, 0);
})();
