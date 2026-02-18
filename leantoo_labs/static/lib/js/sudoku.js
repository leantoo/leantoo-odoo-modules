(function () {

    function SUDOKU() {
        /**
         * SUDOKU LOGIC CORE
         * Handles generation and validation
         */
        const SudokuCore = {
            BLANK: 0,
            SIZE: 9,
            BOX_SIZE: 3,

            generate: function (difficulty = 'easy') {
                console.log('[SudokuCore] Generating new board...');
                const board = Array(81).fill(0);
                this.fillDiagonal(board);
                this.solve(board);

                const puzzle = [...board];
                let removeCount = difficulty === 'easy' ? 40 : 50;

                while (removeCount > 0) {
                    let idx = Math.floor(Math.random() * 81);
                    if (puzzle[idx] !== 0) {
                        puzzle[idx] = 0;
                        removeCount--;
                    }
                }

                return {
                    initial: [...puzzle],
                    current: [...puzzle],
                    solved: board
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
                        board[(row + i) * 9 + (col + j)] = num;
                    }
                }
            },

            isSafeInBox: function (board, rowStart, colStart, num) {
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        if (board[(rowStart + i) * 9 + (colStart + j)] === num) return false;
                    }
                }
                return true;
            },

            isSafe: function (board, row, col, num) {
                for (let x = 0; x < 9; x++) {
                    if (board[row * 9 + x] === num || board[x * 9 + col] === num) return false;
                }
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
                                board[i] = 0;
                            }
                        }
                        return false;
                    }
                }
                return true;
            },

            checkWin: function (currentBoard) {
                if (currentBoard.includes(0)) return false;
                for (let i = 0; i < 81; i++) {
                    const row = Math.floor(i / 9);
                    const col = i % 9;
                    const val = currentBoard[i];
                    currentBoard[i] = 0;
                    const valid = this.isSafe(currentBoard, row, col, val);
                    currentBoard[i] = val;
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
            data: { initialBoard: [], currentBoard: [], solvedBoard: [] },

            load: function () {
                try {
                    const stored = localStorage.getItem(this.KEY);
                    if (stored) {
                        this.data = JSON.parse(stored);
                        return this.data.initialBoard && this.data.initialBoard.length === 81;
                    }
                } catch (e) { console.error(e); }
                return false;
            },

            save: function () {
                try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); }
                catch (e) { console.error(e); }
            },

            reset: function () {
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
            gridElement: null,
            pickerModal: null,
            selectedIndex: -1,

            init: function () {
                this.gridElement = document.getElementById('sudoku-grid');
                this.pickerModal = new bootstrap.Modal(document.getElementById('numberPickerModal'));

                document.getElementById('btn-new-game').addEventListener('click', () => {
                    if (confirm('Start a new game?')) { AppState.reset(); this.render(); }
                });

                document.getElementById('btn-fullscreen').addEventListener('click', () => this.toggleFullScreen());
                document.getElementById('btn-exit-immersive').addEventListener('click', () => this.exitImmersiveMode());
                this.gridElement.addEventListener('click', (e) => this.handleGridClick(e));

                document.querySelectorAll('.number-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => this.handleNumberSelect(parseInt(e.target.dataset.value)));
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && document.getElementById('wrap').classList.contains('immersive-mode')) {
                        this.exitImmersiveMode();
                    }
                });

                window.addEventListener('popstate', () => this.exitImmersiveMode(false));

                this.render();

                const loader = document.getElementById('loader');
                if (loader) {
                    loader.style.opacity = '0';
                    setTimeout(() => loader.remove(), 300);
                }
            },

            handleGridClick: function (e) {
                const cell = e.target.closest('.sudoku-cell');
                if (!cell) return;
                const index = parseInt(cell.dataset.index);
                if (AppState.data.initialBoard[index] !== 0) return;

                if (AppState.data.currentBoard[index] !== 0) {
                    AppState.updateCell(index, 0);
                    this.renderCell(index);
                } else {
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
                    setTimeout(() => { alert('Solved!'); AppState.reset(); this.render(); }, 300);
                }
            },

            render: function () {
                this.gridElement.innerHTML = '';
                AppState.data.currentBoard.forEach((value, index) => {
                    const cell = document.createElement('div');
                    cell.className = 'sudoku-cell';
                    cell.dataset.index = index;
                    if (index % 9 === 2 || index % 9 === 5) cell.classList.add('cell-right-border');
                    if (Math.floor(index / 9) === 2 || Math.floor(index / 9) === 5) cell.classList.add('cell-bottom-border');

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
                cell.textContent = value === 0 ? '' : value;
                value === 0 ? cell.classList.remove('cell-user', 'cell-animate') : cell.classList.add('cell-user', 'cell-animate');
            },

            toggleFullScreen: function () {
                const wrap = document.getElementById('wrap');
                if (wrap.classList.contains('immersive-mode')) {
                    this.exitImmersiveMode();
                } else {
                    wrap.classList.add('immersive-mode');
                    history.pushState({ immersive: true }, '');
                }
            },

            exitImmersiveMode: function (goBack = true) {
                const wrap = document.getElementById('wrap');
                const wasImmersive = wrap.classList.contains('immersive-mode');
                wrap.classList.remove('immersive-mode');
                if (wasImmersive && goBack && history.state?.immersive) history.back();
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
            UI.init();
        })();
    } // SUDOKU()

    function initWhenReady(f) {
        window._init_labs.then(() => {
            try {
                f();
            } catch (e) {
                console.error(e);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { initWhenReady(SUDOKU); });
    } else {
        initWhenReady(SUDOKU);
    }
})();
