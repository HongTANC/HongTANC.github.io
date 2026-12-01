(() => {
  function initCatch(game) {
    const board = game.querySelector('[data-cells]');
    const startButton = game.querySelector('[data-start]');
    const score = game.querySelector('[data-score]');
    const time = game.querySelector('[data-time]');
    const status = game.querySelector('[data-status]');
    const secondsPerRound = 15;
    let star = -1;
    let points = 0;
    let deadline = 0;
    let timer;

    const cells = Array.from({ length: 9 }, (_, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'blog-game__cell';
      cell.disabled = true;
      cell.textContent = index + 1;
      cell.addEventListener('click', () => collect(index));
      board.append(cell);
      return cell;
    });

    function showStar(index) {
      if (star !== -1) {
        cells[star].classList.remove('is-lit');
        cells[star].textContent = star + 1;
        cells[star].removeAttribute('aria-label');
      }
      star = index;
      if (star !== -1) {
        cells[star].classList.add('is-lit');
        cells[star].textContent = '✦';
        cells[star].setAttribute('aria-label', `第 ${star + 1} 格有星星`);
      }
    }

    function updateTime() {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      if (time.textContent !== String(remaining)) {
        time.textContent = remaining;
      }
      if (remaining) {
        return true;
      }
      clearInterval(timer);
      deadline = 0;
      showStar(-1);
      if (board.contains(document.activeElement)) {
        startButton.focus({ preventScroll: true });
      }
      cells.forEach(cell => { cell.disabled = true; });
      startButton.textContent = '再玩一次';
      status.textContent = `时间到，拾到了 ${points} 颗星。`;
      return false;
    }

    function collect(index) {
      if (!deadline || !updateTime() || index !== star) {
        return;
      }
      score.textContent = ++points;
      const jump = 1 + Math.floor(Math.random() * (cells.length - 1));
      showStar((index + jump) % cells.length);
    }

    startButton.addEventListener('click', () => {
      clearInterval(timer);
      points = 0;
      score.textContent = points;
      status.textContent = '';
      cells.forEach(cell => { cell.disabled = false; });
      showStar(Math.floor(Math.random() * cells.length));
      deadline = performance.now() + secondsPerRound * 1000;
      updateTime();
      timer = setInterval(updateTime, 100);
      startButton.textContent = '重新开始';
      cells[0].focus({ preventScroll: true });
    });

    board.addEventListener('keydown', event => {
      if (!event.repeat && /^[1-9]$/.test(event.key)) {
        collect(Number(event.key) - 1);
      }
    });
  }

  function initOrbit(game) {
    const board = game.querySelector('[data-orbits]');
    const shuffle = game.querySelector('[data-shuffle]');
    const moveCount = game.querySelector('[data-moves]');
    const status = game.querySelector('[data-status]');
    const slotCount = 5;
    const goal = Math.floor(slotCount / 2);
    const positions = [goal, goal, goal];
    let moves = 0;

    const rows = positions.map((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'blog-game__orbit';
      const label = document.createElement('span');
      label.textContent = index + 1;
      button.append(label);
      const slots = Array.from({ length: slotCount }, (_, slotIndex) => {
        const slot = document.createElement('span');
        slot.className = 'blog-game__station';
        slot.classList.toggle('blog-game__station--goal', slotIndex === goal);
        slot.setAttribute('aria-hidden', 'true');
        button.append(slot);
        return slot;
      });
      button.addEventListener('click', () => {
        rotate(index);
        moves += 1;
        render();
        if (button.disabled) {
          shuffle.focus({ preventScroll: true });
        }
      });
      board.append(button);
      return { button, slots };
    });

    function rotate(index) {
      const next = (index + 1) % positions.length;
      positions[index] = (positions[index] + 1) % slotCount;
      positions[next] = (positions[next] + slotCount - 1) % slotCount;
    }

    function solved() {
      return positions.every(position => position === goal);
    }

    function render() {
      const finished = solved();
      moveCount.textContent = moves;
      status.textContent = finished ? '三颗星都归位了。' : '';
      rows.forEach(({ button, slots }, index) => {
        button.disabled = finished;
        button.setAttribute('aria-label', `星轨 ${index + 1}，星星在第 ${positions[index] + 1} 格`);
        slots.forEach((slot, slotIndex) => {
          const active = positions[index] === slotIndex;
          slot.classList.toggle('is-lit', active);
          slot.textContent = active ? '✦' : '';
        });
      });
    }

    function startPuzzle() {
      positions.fill(goal);
      // Scramble with legal moves so every board has a solution.
      for (let step = 0; step < 7; step += 1) {
        rotate(Math.floor(Math.random() * positions.length));
      }
      if (solved()) {
        rotate(0);
      }
      moves = 0;
      render();
    }

    shuffle.addEventListener('click', startPuzzle);
    startPuzzle();
  }

  initCatch(document.querySelector('[data-game="catch"]'));
  initOrbit(document.querySelector('[data-game="orbit"]'));
})();
