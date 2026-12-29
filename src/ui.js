import { formatTime } from './session.js';
const FAILURE_TITLES = { wall: 'Касание стены', leave: 'Курсор вышел за поле', blur: 'Окно потеряло фокус', resize: 'Размер поля изменился' };

// MVC View: DOM показывает состояние, правила остаются в модели.
export class GameUI {
  constructor() {
    const find = (id) => document.getElementById(id);
    for (const [name, id] of Object.entries({
      game:'game', board:'board', viewport:'viewport', startTrigger:'start-trigger',
      startButton:'start-button', modeMouse:'mode-mouse', modeButtons:'mode-buttons',
      modeJoystick:'mode-joystick', joystick:'joystick', joystickThumb:'joystick-thumb',
      directionPad:'direction-pad', controlHelp:'control-help',
      directionPanel:'direction-panel', overviewToggle:'overview-toggle', retryButton:'retry',
      soundToggle:'sound-toggle', soundLabel:'sound-label', timer:'timer', attempt:'attempt', status:'status',
      result:'result', resultTitle:'result-title', resultDescription:'result-description',
      resultKicker:'result-kicker', resultClock:'result-clock', startMarker:'start-marker', finishMarker:'finish-marker',
    })) this[name] = find(id);
    this.area = document.querySelector('.play-area');
    this.directionButtons = [...document.querySelectorAll('[data-direction]')];
  }
  placeMarkers(maze, view) {
    if (!view.screenWidth) return;
    const place = (element, point) => {
      const p = view.toScreen(point);
      element.style.left = p.x + 'px';
      element.style.top = p.y + 'px';
      element.hidden = p.x < 8 || p.y < 8 || p.x > view.screenWidth - 8 || p.y > view.screenHeight - 8;
    };
    place(this.startTrigger, maze.start);
    place(this.startMarker, { x: maze.start.x, y: maze.startZone.y - 8 });
    place(this.finishMarker, { x: maze.finishZone.x + maze.finishZone.width / 2, y: maze.finishZone.y + maze.finishZone.height + 8 });
    this.startTrigger.style.width = Math.max(18, maze.radius / view.worldWidth * view.screenWidth * 2 + 4) + 'px';
    this.startTrigger.style.height = this.startTrigger.style.width;
  }
  renderClock(elapsed) {
    const text = formatTime(elapsed);
    if (this.timer.textContent !== text) this.timer.textContent = text;
  }
  render(session, event = 'initial', mode = 'mouse') {
    const playing = session.state === 'playing', buttons = mode === 'buttons', joystick = mode === 'joystick';
    this.game.dataset.mode = this.board.dataset.mode = mode;
    this.board.dataset.state = session.state;
    this.startTrigger.disabled = session.state !== 'ready';
    this.startButton.disabled = session.state !== 'ready';
    this.startButton.textContent = playing ? 'Идёт попытка' : 'Начать';
    this.soundToggle.disabled = playing;
    this.modeMouse.disabled = this.modeButtons.disabled = this.modeJoystick.disabled = playing;
    this.modeMouse.setAttribute('aria-pressed', String(mode === 'mouse'));
    this.modeButtons.setAttribute('aria-pressed', String(buttons));
    this.modeJoystick.setAttribute('aria-pressed', String(joystick));
    this.directionPanel.hidden = mode === 'mouse';
    this.directionPad.hidden = !buttons;
    this.joystick.hidden = !joystick;
    this.joystick.setAttribute('aria-disabled', String(!playing));
    this.controlHelp.textContent = joystick ? 'Наклоняйте для движения. Отпустите, чтобы остановиться.' : 'Один тап — одна клетка. Удерживайте для движения.';
    for (const button of this.directionButtons) button.disabled = !playing;
    this.attempt.textContent = String(session.attempt).padStart(2, '0');
    this.renderClock(session.elapsed);
    this.result.hidden = session.state !== 'failed' && session.state !== 'won';
    if (session.state === 'ready') {
      this.status.textContent = joystick ? 'Нажмите «Начать», затем отклоняйте джойстик.' : buttons ? 'Нажмите «Начать». Двигайтесь кнопками, стрелками или WASD.' : 'Нажмите на жёлтый круг и ведите его к финишу, не касаясь стен.';
      if (event === 'retry') (mode === 'mouse' ? this.startTrigger : this.startButton).focus({ preventScroll: true });
    } else if (playing) {
      this.status.textContent = joystick ? 'Небольшой наклон — медленно, сильный — быстрее. Не касайтесь стен.' : buttons ? 'Один шаг — одна клетка. Касание стены завершает попытку.' : 'Ведите круг по светлым коридорам. Касание стены завершит попытку.';
    } else {
      const won = session.state === 'won';
      this.resultTitle.textContent = won ? 'Лабиринт пройден!' : FAILURE_TITLES[session.reason] || 'Попытка завершена';
      this.resultKicker.textContent = won ? 'Отличная точность' : 'Попытка завершена';
      this.resultDescription.textContent = won ? 'Вы довели круг до финиша без единого касания.' : 'Попробуйте ещё раз. Маршрут остаётся тем же.';
      this.resultClock.textContent = formatTime(session.elapsed);
      this.status.textContent = won ? 'Финиш! Можно пройти лабиринт ещё раз.' : 'Начните новую попытку с синей площадки.';
      this.retryButton.focus({ preventScroll: true });
    }
  }
  renderOverview(enabled) {
    this.overviewToggle.textContent = enabled ? 'Крупнее' : 'Вся карта';
    this.overviewToggle.setAttribute('aria-pressed', String(enabled));
  }
  joystickBounds() {
    const { left, top, width, height } = this.joystick.getBoundingClientRect();
    return { left, top, width, height, travel: Math.max(1, (width - this.joystickThumb.offsetWidth) / 2 - 8) };
  }
  renderJoystick({ x, y, active }) {
    this.joystick.style.setProperty('--stick-x', x + 'px');
    this.joystick.style.setProperty('--stick-y', y + 'px');
    this.joystick.dataset.active = String(active);
  }
  renderSound(enabled) {
    this.soundToggle.setAttribute('aria-pressed', String(enabled));
    this.soundToggle.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
    this.soundLabel.textContent = enabled ? 'Звук вкл' : 'Звук выкл';
  }
}
