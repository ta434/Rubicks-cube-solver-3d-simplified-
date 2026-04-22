# Rubik's Cube Smart Solver

A 3D Rubik's Cube visualizer and C++ terminal solver that uses optimal pathfinding algorithms to perfectly calculate the shortest sequence of moves needed to solve any scramble.

## Key Features
- **A* Pathfinding Algorithm:** Mathematically guarantees the absolute minimum number of steps needed to solve the cube.
- **Live Distance Tracker:** The 3D UI dynamically calculates and updates exactly how many steps you are away from the solved state after every turn.
- **Auto-Solving 3D Visuals:** Click "Solve" to watch the WebGL cube automatically un-scramble itself.
- **Clean UI:** Built with a simple, minimalist, and fully offline-ready interface.

---

## 🛠️ How to Run

**1. Run the 3D Visual App**
Simply double-click `index.html` to open it natively in your browser.

**2. Run the C++ Logic Solver**
Compile and start the underlying backend script in your terminal using:
```bash
g++ main.cpp -o solver.exe
.\solver.exe
```
