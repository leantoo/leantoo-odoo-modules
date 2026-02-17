/** @odoo-module **/

/**
 * SUDOKU LOGIC CORE
 * Handles generation and validation
 */
const SudokuCore = {
    BLANK: 0,
    SIZE: 9,
    BOX_SIZE: 3,

    // Generate a new puzzle
    generate: function (difficulty = 'easy') {
        console.log('[SudokuCore] Generating new board...');
        const board = Array(81).fill(0);

        // 1. Fill diagonal 3x3 matrices (independent, so always valid to start)
        this.fillDiagonal(board);

        // 2. Solve the rest using backtracking
        this.solve(board);

        // 3. Create puzzle by removing digits
        // Easy: remove ~30. Medium: ~40. Hard: ~50
        const attempts = difficulty === 'easy' ? 30 : 50;
        const puzzle = [...board];

        // Removal logic
        let removeCount = 40;

        while (removeCount > 0) {
            let idx = Math.floor(Math.random() * 81);
            if (puzzle[idx] !== 0) {
                puzzle[idx] = 0;
                removeCount--;
            }
        }

        return {
            initial: [...puzzle], // Fixed cells
            current: [...puzzle], // User's progress
            solved: board         // Solution key
        };
    },

    fillDiagonal: function (board) {
        for (let i = 0; i < this.SIZE; i += this.BOX_SIZE) {
            this.fillBox(board, i, i);
        }
    },

    fillBox: function (board, row, col) {
        let num;
        for (let i = 0; i < this.BOX_SIZE; i++) {
            for (let j = 0; j < this.BOX_SIZE; j++) {
                do {
                    num = Math.floor(Math.random() * this.SIZE) + 1;
                } while (!this.isSafeInBox(board, row, col, num));

                const idx = (row + i) * 9 + (col + j);
                board[idx] = num;
            }
        }
    },

    isSafeInBox: function (board, rowStart, colStart, num) {
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (board[(rowStart + i) * 9 + (colStart + j)] === num) {
                    return false;
                }
            }
        }
        return true;
    },

    isSafe: function (board, row, col, num) {
        // Check Row
        for (let x = 0; x < 9; x++) {
            if (board[row * 9 + x] === num) return false;
        }
        // Check Col
        for (let x = 0; x < 9; x++) {
            if (board[x * 9 + col] === num) return false;
        }
        // Check Box
        let startRow = row - row % 3;
        let startCol = col - col % 3;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (board[(startRow + i) * 9 + (startCol + j)] === num) return false;
            }
        }
        return true;
    },

    solve: function (board) {
        for (let i = 0; i < 81; i++) {
            if (board[i] === 0) {
                const row = Math.floor(i / 9);
                const col = i % 9;

                for (let num = 1; num <= 9; num++) {
                    if (this.isSafe(board, row, col, num)) {
                        board[i] = num;
                        if (this.solve(board)) return true;
                        board[i] = 0; // Backtrack
                    }
                }
                return false;
            }
        }
        return true;
    },

    checkWin: function (currentBoard) {
        // Simple check: no zeros and all valid
        if (currentBoard.includes(0)) return false;

        // Full validity check
        for (let i = 0; i < 81; i++) {
            const row = Math.floor(i / 9);
            const col = i % 9;
            const val = currentBoard[i];

            // Temporarily empty cell to check isSafe
            currentBoard[i] = 0;
            const valid = this.isSafe(currentBoard, row, col, val);
            currentBoard[i] = val; // Restore

            if (!valid) return false;
        }
        return true;
    }
};

/**
 * APP STATE MANAGEMENT
 */
const AppState = {
    KEY: 'sudoku_app_state_v1',
    data: {
        initialBoard: [],
        currentBoard: [],
        solvedBoard: []
    },

    load: function () {
        try {
            const stored = localStorage.getItem(this.KEY);
            if (stored) {
                console.log('[AppState] Loaded from storage');
                this.data = JSON.parse(stored);
                // Validate data integrity
                if (!this.data.initialBoard || this.data.initialBoard.length !== 81) return false;
                return true;
            }
        } catch (e) {
            console.error('[AppState] Error loading state', e);
        }
        return false;
    },

    save: function () {
        try {
            localStorage.setItem(this.KEY, JSON.stringify(this.data));
        } catch (e) {
            console.error('[AppState] Error saving state', e);
        }
    },

    reset: function () {
        console.log('[AppState] Resetting game...');
        const newGame = SudokuCore.generate();
        this.data.initialBoard = newGame.initial;
        this.data.currentBoard = newGame.current;
        this.data.solvedBoard = newGame.solved;
        this.save();
    },

    updateCell: function (index, value) {
        this.data.currentBoard[index] = value;
        this.save();
    }
};

/**
 * UI CONTROLLER
 */
const UI = {
    gridElement: document.getElementById('sudoku-grid'),
    pickerModal: null,
    selectedIndex: -1,

    init: function () {
        this.pickerModal = new bootstrap.Modal(document.getElementById('numberPickerModal'));

        // Event Listeners
        document.getElementById('btn-new-game').addEventListener('click', () => {
            if (confirm('Start a new game? Current progress will be lost.')) {
                AppState.reset();
                this.render();
            }
        });

        document.getElementById('btn-fullscreen').addEventListener('click', () => this.toggleFullScreen());
        document.getElementById('btn-exit-immersive').addEventListener('click', () => this.exitImmersiveMode());

        // Grid delegation
        this.gridElement.addEventListener('click', (e) => this.handleGridClick(e));

        // Number Picker delegation
        document.querySelectorAll('.number-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const val = parseInt(e.target.dataset.value);
                this.handleNumberSelect(val);
            });
        });

        // Keydown for Escape key (Exit Immersive Mode)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.body.classList.contains('immersive-mode')) {
                this.exitImmersiveMode();
            }
        });

        // Popstate for Back Button support
        window.addEventListener('popstate', () => {
            // Pass false for goBack, because the user already pressed back
            this.exitImmersiveMode(false);
        });

        // Initial Render
        this.render();

        // Hide loader
        setTimeout(() => {
            const loader = document.getElementById('loader');
            loader.style.opacity = '0';
            setTimeout(() => loader.remove(), 300);
        }, 500);
    },

    handleGridClick: function (e) {
        const cell = e.target.closest('.sudoku-cell');
        if (!cell) return;

        const index = parseInt(cell.dataset.index);
        const isFixed = AppState.data.initialBoard[index] !== 0;

        if (isFixed) {
            return; // Ignore clicks on starter numbers
        }

        const currentValue = AppState.data.currentBoard[index];

        if (currentValue !== 0) {
            // Click placed number to clear
            AppState.updateCell(index, 0);
            this.renderCell(index);
        } else {
            // Click blank to open picker
            this.selectedIndex = index;
            this.pickerModal.show();
        }
    },

    handleNumberSelect: function (num) {
        if (this.selectedIndex === -1) return;

        AppState.updateCell(this.selectedIndex, num);
        this.renderCell(this.selectedIndex);

        this.pickerModal.hide();
        this.selectedIndex = -1;

        if (SudokuCore.checkWin(AppState.data.currentBoard)) {
            setTimeout(() => {
                alert('Congratulations! You solved the puzzle!');
                AppState.reset(); // Auto reset on win
                this.render();
            }, 300);
        }
    },

    render: function () {
        this.gridElement.innerHTML = '';

        AppState.data.currentBoard.forEach((value, index) => {
            const cell = document.createElement('div');
            cell.className = 'sudoku-cell';
            cell.dataset.index = index;

            // Add grid borders logic
            if (index % 9 === 2 || index % 9 === 5) {
                cell.classList.add('cell-right-border');
            }
            const row = Math.floor(index / 9);
            if (row === 2 || row === 5) {
                cell.classList.add('cell-bottom-border');
            }

            // Fixed vs User styling
            const initialVal = AppState.data.initialBoard[index];
            if (initialVal !== 0) {
                cell.classList.add('cell-fixed');
                cell.textContent = initialVal;
            } else if (value !== 0) {
                cell.classList.add('cell-user', 'cell-animate');
                cell.textContent = value;
            }

            this.gridElement.appendChild(cell);
        });
    },

    renderCell: function (index) {
        const cell = this.gridElement.children[index];
        const value = AppState.data.currentBoard[index];

        if (value === 0) {
            cell.textContent = '';
            cell.classList.remove('cell-user', 'cell-animate');
        } else {
            cell.textContent = value;
            cell.classList.add('cell-user', 'cell-animate');
        }
    },

    toggleFullScreen: function () {
        // If we are already in our custom immersive mode, exit it
        if (document.getElementById('wrap').classList.contains('immersive-mode')) {
            this.exitImmersiveMode();
            return;
        }

        if (!document.fullscreenElement) {
            // Try Native Fullscreen
            document.documentElement.requestFullscreen()
                .then(() => {
                    console.log("[UI] Native fullscreen active");
                })
                .catch(err => {
                    // FALLBACK: Use CSS Immersive Mode if Native API is denied
                    console.warn(`[UI] Native fullscreen failed (${err.message}). Using CSS fallback.`);
                    document.getElementById('wrap').classList.add('immersive-mode');

                    // Push state for Back Button support
                    history.pushState({ immersive: true }, '');
                });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    },

    exitImmersiveMode: function (goBack = true) {
        // Check if we were actually in immersive mode to determine if we should go back
        const wasImmersive = document.getElementById('wrap').classList.contains('immersive-mode');

        document.getElementById('wrap').classList.remove('immersive-mode');

        if (document.fullscreenElement) {
            document.exitFullscreen();
        }

        // Handle History navigation
        // Only go back if we are exiting because of a UI action (button/escape),
        // we were in the fallback mode, and the history state confirms it.
        if (wasImmersive && goBack && history.state && history.state.immersive) {
            history.back();
        }
    }
};

/**
 * INITIALIZATION
 */
(function () {
    const hasState = AppState.load();
    if (!hasState) {
        AppState.reset();
    }
    document.addEventListener('DOMContentLoaded', () => {
        UI.init();
    });
})();
