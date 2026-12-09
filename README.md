# Algorithm & Matrix Visualizer

A zero-dependency, single-page interactive web application built with **HTML5**, **CSS3**, and **Vanilla ES6+ JavaScript** for visualizing classic sorting algorithms and 2D matrix pathfinding algorithms. Developed as a Semester 5 **Advanced Web Programming (AWP)** portfolio project and structured for instant static deployment on **GitHub Pages**.

---

## Feature Overview

### 1. Sorting Visualizer (Tab 1)
- **Six Animated Sorting Algorithms**: Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, and Heap Sort.
- **Interactive Playback Controls**:
  - **Array Size Slider**: Dynamically adjust between `10` and `80` bars.
  - **Animation Speed Slider**: Smoothly tune playback delay in real time.
  - **Generate New Array**: Randomizes a fresh dataset.
  - **Start / Pause / Resume / Restart**: Full playback control without losing execution state.
  - **Step Forward**: Advance the algorithm one deterministic frame at a time for step-by-step inspection.
- **Color-Coded Bar States**:
  - **Default**: `#64748b` (Slate)
  - **Comparing**: `#f59e0b` (Amber)
  - **Swapping / Writing**: `#ef4444` (Red)
  - **Pivot / Reference**: `#a855f7` (Purple)
  - **Sorted**: `#10b981` (Emerald)
- **Live Telemetry Bar**: Displays the active algorithm, Big-O time and space complexities, real-time comparison count, swap/write count, and elapsed execution time.

### 2. Pathfinding & Matrix Grid Simulator (Tab 2)
- **Interactive `20 × 40` Matrix Grid**:
  - **Click-and-Drag Wall Placement**: Paint or erase obstacle walls effortlessly across cells.
  - **Draggable Start & End Nodes**: Reposition the Start (`#10b981`) and End (`#f43f5e`) nodes anywhere on open cells.
  - **Generate Random Maze**: Generates a structured recursive-division maze guaranteed to remain solvable.
  - **Clear Path / Clear Board**: Reset only the search overlay while preserving walls, or clear the entire grid.
- **Three Pathfinding Algorithms**:
  - **Breadth-First Search (BFS)** — Level-order frontier expansion guaranteeing the shortest unweighted path.
  - **Depth-First Search (DFS)** — Stack-driven deep exploration.
  - **Dijkstra's Algorithm** — Priority-queue relaxation guaranteeing the shortest path.
- **Animated Exploration & Path Tracing**: Distinctly animates frontier nodes (`#38bdf8`) and visited nodes (`#1d4ed8`) before tracing the discovered path (`#fbbf24`), accompanied by live visited-node count, path length, and elapsed time telemetry.

---

## Project Architecture & File Layout

```text
awp-algorithm-visualizer/
├── index.html   # Semantic single-page structure, accessible ARIA tabs, controls, and telemetry HUD
├── styles.css   # Responsive Slate/Midnight dark theme, CSS Grid matrix, and keyframe animations
├── app.js       # Self-contained sorting trace engine, maze generator, and pathfinding engine
└── README.md    # Documentation, algorithm complexity reference, and GitHub Pages guide
```

---

## Algorithm Complexity Reference

### Sorting Algorithms

| Algorithm | Time Complexity (Best) | Time Complexity (Average) | Time Complexity (Worst) | Space Complexity | Stable |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bubble Sort** | `O(n)` | `O(n²)` | `O(n²)` | `O(1)` | Yes |
| **Selection Sort** | `O(n²)` | `O(n²)` | `O(n²)` | `O(1)` | No |
| **Insertion Sort** | `O(n)` | `O(n²)` | `O(n²)` | `O(1)` | Yes |
| **Merge Sort** | `O(n log n)` | `O(n log n)` | `O(n log n)` | `O(n)` | Yes |
| **Quick Sort** | `O(n log n)` | `O(n log n)` | `O(n²)` | `O(log n)` | No |
| **Heap Sort** | `O(n log n)` | `O(n log n)` | `O(n log n)` | `O(1)` | No |

### Pathfinding Algorithms

*(Where `V` is the number of grid vertices/cells and `E` is the number of walkable edges.)*

| Algorithm | Time Complexity | Space Complexity | Shortest Path Guaranteed |
| :--- | :--- | :--- | :--- |
| **Breadth-First Search (BFS)** | `O(V + E)` | `O(V)` | Yes (unweighted grids) |
| **Depth-First Search (DFS)** | `O(V + E)` | `O(V)` | No |
| **Dijkstra's Algorithm** | `O((V + E) log V)` | `O(V)` | Yes |

---

## Running Locally

Because the application uses zero build tools, bundlers, or external CDNs, you can run it directly:

1. Clone or download the repository.
2. Open `index.html` directly in any modern browser, **or** serve the directory with a lightweight local static server:
   ```bash
   python -m http.server 8080
   ```
3. Visit `http://localhost:8080`.

---

## Deploying to GitHub Pages

1. **Push the repository to GitHub**:
   ```bash
   git add index.html styles.css app.js README.md
   git commit -m "Add Algorithm & Matrix Visualizer web app"
   git branch -M main
   git push -u origin main
   ```
2. Open your repository on **GitHub.com** and navigate to **Settings** → **Pages**.
3. Under **Build and deployment**:
   - Set **Source** to **Deploy from a branch**.
   - Select the **`main`** branch and **`/ (root)`** folder, then click **Save**.
4. Wait 1–2 minutes for the GitHub Pages action to finish, then open the published URL (`https://<your-username>.github.io/<repo-name>/`).
