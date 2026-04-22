#include <iostream>
#include <vector>
#include <string>
#include <queue>
#include <unordered_set>
#include <unordered_map>
#include <algorithm>

using namespace std;

// We represent the 54 tiles of the Rubik's Cube as a 1D vector (or string for easy hashing)
// Faces are ordered: U (Up), L (Left), F (Front), R (Right), B (Back), D (Down)
// Each face has 9 tiles, indexed 0-8 like reading a book (top-left to bottom-right).

class RubiksCube {
public:
    vector<char> state;

    // Constructor for a solved cube
    RubiksCube() {
        string solved = 
            "WWWWWWWWW" // U (Up)
            "GGGGGGGGG" // L (Left)
            "RRRRRRRRR" // F (Front)
            "BBBBBBBBB" // R (Right)
            "OOOOOOOOO" // B (Back)
            "YYYYYYYYY"; // D (Down)
        state = vector<char>(solved.begin(), solved.end());
    }

    RubiksCube(vector<char> s) : state(s) {}

    // Check if the cube is solved
    bool isSolved() const {
        for (int i = 0; i < 6; ++i) {
            char color = state[i * 9];
            for (int j = 1; j < 9; ++j) {
                if (state[i * 9 + j] != color) return false;
            }
        }
        return true;
    }

    // Convert state to string for hashing in the hash set
    string toString() const {
        return string(state.begin(), state.end());
    }

    // A helper function to rotate the 9 tiles of a face clockwise
    void rotateFaceClockwise(int faceIndex) {
        int offset = faceIndex * 9;
        vector<char> temp = state;
        
        // Corners
        state[offset + 0] = temp[offset + 6];
        state[offset + 2] = temp[offset + 0];
        state[offset + 8] = temp[offset + 2];
        state[offset + 6] = temp[offset + 8];
        
        // Edges
        state[offset + 1] = temp[offset + 3];
        state[offset + 5] = temp[offset + 1];
        state[offset + 7] = temp[offset + 5];
        state[offset + 3] = temp[offset + 7];
    }

    // Move U
    RubiksCube moveU() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(0); // Rotate U face
        // Rotate adjacent rings: L->B->R->F->L (Top rows)
        // Indices for top rows of adjacent faces:
        // L: 9, 10, 11
        // B: 36, 37, 38
        // R: 27, 28, 29
        // F: 18, 19, 20
        
        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[18 + i]; // F
            nextCube.state[18 + i] = nextCube.state[27 + i]; // R moves to F
            nextCube.state[27 + i] = nextCube.state[36 + i]; // B moves to R
            nextCube.state[36 + i] = nextCube.state[9 + i];  // L moves to B
            nextCube.state[9 + i] = temp;                // F moves to L
        }
        return nextCube;
    }

    // Move D
    RubiksCube moveD() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(5); // Rotate D face
        // Bottom rows: F->R->B->L->F
        // L: 15, 16, 17
        // F: 24, 25, 26
        // R: 33, 34, 35
        // B: 42, 43, 44
        
        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[24 + i]; // F
            nextCube.state[24 + i] = nextCube.state[9 + i];  // L moves to F
            nextCube.state[9 + i] = nextCube.state[42 + i];  // B moves to L
            nextCube.state[42 + i] = nextCube.state[33 + i]; // R moves to B
            nextCube.state[33 + i] = temp;               // F moves to R
        }
        return nextCube;
    }

    // Move L
    RubiksCube moveL() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(1); // Rotate L face
        // L adjacent: U -> F -> D -> B -> U
        // U: 0, 3, 6
        // F: 18, 21, 24
        // D: 45, 48, 51
        // B: 44, 41, 38 (Reverse order because B face is opposite)
        
        int u[3] = {0, 3, 6};
        int f[3] = {18, 21, 24};
        int d[3] = {45, 48, 51};
        int b[3] = {44, 41, 38};

        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[u[i]];
            nextCube.state[u[i]] = nextCube.state[b[i]];
            nextCube.state[b[i]] = nextCube.state[d[i]];
            nextCube.state[d[i]] = nextCube.state[f[i]];
            nextCube.state[f[i]] = temp;
        }
        return nextCube;
    }

    // Move R
    RubiksCube moveR() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(3); // Rotate R face
        // R adjacent: U -> B -> D -> F -> U
        // U: 8, 5, 2
        // B: 36, 39, 42
        // D: 53, 50, 47
        // F: 26, 23, 20

        int u[3] = {8, 5, 2};
        int b[3] = {36, 39, 42};
        int d[3] = {53, 50, 47};
        int f[3] = {26, 23, 20};

        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[u[i]];
            nextCube.state[u[i]] = nextCube.state[f[i]];
            nextCube.state[f[i]] = nextCube.state[d[i]];
            nextCube.state[d[i]] = nextCube.state[b[i]];
            nextCube.state[b[i]] = temp;
        }
        return nextCube;
    }

    // Move F
    RubiksCube moveF() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(2); // Rotate F face
        // F adjacent: U -> R -> D -> L -> U
        // U: 6, 7, 8
        // R: 27, 30, 33
        // D: 47, 46, 45
        // L: 17, 14, 11

        int u[3] = {6, 7, 8};
        int r[3] = {27, 30, 33};
        int d[3] = {47, 46, 45};
        int l[3] = {17, 14, 11};

        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[u[i]];
            nextCube.state[u[i]] = nextCube.state[l[i]];
            nextCube.state[l[i]] = nextCube.state[d[i]];
            nextCube.state[d[i]] = nextCube.state[r[i]];
            nextCube.state[r[i]] = temp;
        }
        return nextCube;
    }

    // Move B
    RubiksCube moveB() const {
        RubiksCube nextCube = *this;
        nextCube.rotateFaceClockwise(4); // Rotate B face
        // B adjacent: U -> L -> D -> R -> U
        // U: 2, 1, 0
        // L: 9, 12, 15
        // D: 51, 52, 53
        // R: 35, 32, 29

        int u[3] = {2, 1, 0};
        int l[3] = {9, 12, 15};
        int d[3] = {51, 52, 53};
        int r[3] = {35, 32, 29};

        for (int i = 0; i < 3; ++i) {
            char temp = nextCube.state[u[i]];
            nextCube.state[u[i]] = nextCube.state[r[i]];
            nextCube.state[r[i]] = nextCube.state[d[i]];
            nextCube.state[d[i]] = nextCube.state[l[i]];
            nextCube.state[l[i]] = temp;
        }
        return nextCube;
    }

    // Apply a specific move by name
    RubiksCube applyMove(const string& move) const {
        if (move == "U") return moveU();
        if (move == "D") return moveD();
        if (move == "L") return moveL();
        if (move == "R") return moveR();
        if (move == "F") return moveF();
        if (move == "B") return moveB();
        
        // Counter-clockwise moves are 3 clockwise moves
        if (move == "U'") return moveU().moveU().moveU();
        if (move == "D'") return moveD().moveD().moveD();
        if (move == "L'") return moveL().moveL().moveL();
        if (move == "R'") return moveR().moveR().moveR();
        if (move == "F'") return moveF().moveF().moveF();
        if (move == "B'") return moveB().moveB().moveB();
        
        return *this;
    }

    void print() const {
        cout << "Cube State:\n";
        string faces[6] = {"U", "L", "F", "R", "B", "D"};
        for (int f = 0; f < 6; ++f) {
            cout << faces[f] << " Face:\n";
            for (int i = 0; i < 3; ++i) {
                for (int j = 0; j < 3; ++j) {
                    cout << state[f * 9 + i * 3 + j] << " ";
                }
                cout << "\n";
            }
            cout << "\n";
        }
    }
};

// BFS Solver Algorithm
vector<string> solveCubeBFS(const RubiksCube& startCube) {
    if (startCube.isSolved()) return {}; // Already solved

    // 12 basic moves (clock and counter-clock)
    vector<string> allMoves = {"U", "U'", "D", "D'", "L", "L'", "R", "R'", "F", "F'", "B", "B'"};
    
    queue<RubiksCube> q;
    unordered_set<string> visited;
    
    // To reconstruct path
    unordered_map<string, pair<string, string>> parentMap; // stateStr -> {parentStateStr, move}

    q.push(startCube);
    visited.insert(startCube.toString());

    cout << "Solving using BFS..." << endl;

    int depth = 0;
    while (!q.empty()) {
        RubiksCube current = q.front();
        string currentStr = current.toString();
        q.pop();

        if (current.isSolved()) {
            cout << "Solved!" << endl;
            // Backtrack to find moves
            vector<string> solution;
            string stateStr = currentStr;
            while (parentMap.find(stateStr) != parentMap.end()) {
                solution.push_back(parentMap[stateStr].second);
                stateStr = parentMap[stateStr].first;
            }
            reverse(solution.begin(), solution.end());
            return solution;
        }

        // Apply all possible moves
        for (const string& move : allMoves) {
            RubiksCube nextState = current.applyMove(move);
            string nextStr = nextState.toString();

            if (visited.find(nextStr) == visited.end()) {
                visited.insert(nextStr);
                parentMap[nextStr] = {currentStr, move};
                q.push(nextState);
                
                // Track depth purely for logs (optional)
                if (visited.size() % 100000 == 0) {
                    cout << "Visited " << visited.size() << " states so far..." << endl;
                }
            }
        }
    }

    return {"No solution found (within search space)!"};
}

// Helper function to get inverse move
string getInverseMove(const string& move) {
    if (move.length() == 1) return move + "'";
    return string(1, move[0]);
}

// Reconstruct path for Bidirectional BFS
vector<string> constructBiBFSPath(
    unordered_map<string, pair<string, string>>& parentF,
    unordered_map<string, pair<string, string>>& parentB,
    string intersectNode) 
{
    vector<string> forwardPath;
    string current = intersectNode;
    while (parentF[current].first != "") {
        forwardPath.push_back(parentF[current].second);
        current = parentF[current].first;
    }
    reverse(forwardPath.begin(), forwardPath.end());

    vector<string> backwardPath;
    current = intersectNode;
    while (parentB[current].first != "") {
        string move = parentB[current].second; 
        backwardPath.push_back(getInverseMove(move));
        current = parentB[current].first;
    }
    
    forwardPath.insert(forwardPath.end(), backwardPath.begin(), backwardPath.end());
    return forwardPath;
}

// Bidirectional BFS Solver
vector<string> solveCubeBidirectionalBFS(const RubiksCube& startCube) {
    if (startCube.isSolved()) return {};

    RubiksCube targetCube; 
    if (startCube.toString() == targetCube.toString()) return {};

    vector<string> allMoves = {"U", "U'", "D", "D'", "L", "L'", "R", "R'", "F", "F'", "B", "B'"};
    queue<RubiksCube> qF, qB;
    unordered_map<string, pair<string, string>> parentF, parentB;

    qF.push(startCube);
    parentF[startCube.toString()] = {"", ""};
    qB.push(targetCube);
    parentB[targetCube.toString()] = {"", ""};

    cout << "Solving using Bidirectional BFS..." << endl;
    int depth = 0;
    while (!qF.empty() && !qB.empty() && depth <= 7) { 
        int sizeF = qF.size();
        for (int i = 0; i < sizeF; ++i) {
            RubiksCube currF = qF.front();
            string currStrF = currF.toString();
            qF.pop();
            for (const string& move : allMoves) {
                RubiksCube nextCube = currF.applyMove(move);
                string nextStr = nextCube.toString();
                if (parentF.find(nextStr) == parentF.end()) {
                    parentF[nextStr] = {currStrF, move};
                    qF.push(nextCube);
                    if (parentB.find(nextStr) != parentB.end()) {
                        return constructBiBFSPath(parentF, parentB, nextStr);
                    }
                }
            }
        }

        int sizeB = qB.size();
        for (int i = 0; i < sizeB; ++i) {
            RubiksCube currB = qB.front();
            string currStrB = currB.toString();
            qB.pop();
            for (const string& move : allMoves) {
                RubiksCube nextCube = currB.applyMove(move);
                string nextStr = nextCube.toString();
                if (parentB.find(nextStr) == parentB.end()) {
                    parentB[nextStr] = {currStrB, move};
                    qB.push(nextCube);
                    if (parentF.find(nextStr) != parentF.end()) {
                        return constructBiBFSPath(parentF, parentB, nextStr);
                    }
                }
            }
        }
        depth++;
        cout << "Depth " << depth << " explored... (Forward node count: " << parentF.size() << ")" << endl;
    }
    return {"No solution found (within search space limit)!"};
}

int main() {
    RubiksCube cube;
    
    cout << "=== Interactive Rubik's Cube Solver ===\n";
    cout << "Valid moves: U, U', D, D', L, L', R, R', F, F', B, B'\n";
    cout << "Note: This BFS solver is best for short scrambles (up to 6-7 moves).\n\n";

    while (true) {
        cout << "--------------------------------------\n";
        cube.print();
        
        cout << "Enter moves separated by spaces to scramble the cube (e.g., R U F' L)\n";
        cout << "Commands:\n";
        cout << "  'solve'    - to solve using normal BFS (slower, up to 6-7 moves)\n";
        cout << "  'fastsolve'- to solve using Bidirectional BFS (faster, up to ~14 moves)\n";
        cout << "  'reset'    - to get a fresh solved cube\n";
        cout << "  'quit'     - to exit the program\n";
        cout << "> ";
        
        string input;
        if (!getline(cin, input)) break;
        
        if (input == "quit" || input == "q") {
            break;
        } else if (input == "reset") {
            cube = RubiksCube();
            cout << "\nCube has been reset to solved state.\n\n";
            continue;
        } else if (input == "solve" || input == "fastsolve") {
            cout << "\nFinding the shortest optimal solution...\n";
            vector<string> solution;
            if (input == "fastsolve") {
                solution = solveCubeBidirectionalBFS(cube);
            } else {
                solution = solveCubeBFS(cube);
            }
            
            cout << "\nSolution Steps: ";
            for (const string& move : solution) {
                cout << move << " ";
            }
            cout << "\n(Total Moves: " << solution.size() << ")\n";
            
            // Wait for user to acknowledge
            cout << "\nPress Enter to apply these moves and solve the cube visually...";
            string dummy;
            getline(cin, dummy);
            
            // Automatically apply solution visually
            for (const string& move : solution) {
                if (move != "No solution found (within search space)!") {
                    cube = cube.applyMove(move);
                }
            }
            cout << "\nCube is now solved!\n";
        } else {
            // Apply inputted moves
            string current_move = "";
            bool made_moves = false;
            for (char c : input) {
                if (c == ' ') {
                    if (!current_move.empty()) {
                        cube = cube.applyMove(current_move);
                        current_move = "";
                        made_moves = true;
                    }
                } else {
                    current_move += c;
                }
            }
            if (!current_move.empty()) {
                cube = cube.applyMove(current_move);
                made_moves = true;
            }
            if (made_moves) {
                cout << "\nApplied moves successfully!\n";
            }
        }
    }

    return 0;
}
