import './style.css';

const startScreen = document.getElementById('start-screen');
const playScreen = document.getElementById('play-screen');
const startBtn = document.getElementById('start-btn');
const testCastBtn = document.getElementById('test-cast-btn');
const spellNameEl = document.getElementById('spell-name');
const accelValEl = document.getElementById('accel-val');
const maxValEl = document.getElementById('max-val');
const statusMsgEl = document.getElementById('status-msg');

// 設定値（スマホで振りながら調整するポイント）
const SHAKE_THRESHOLD = 18; // 発動する加速度のしきい値（軽い振りで反応する値）
const COOLDOWN_MS = 1000;   // 連続発動を防ぐ待ち時間（1秒）

let audioCtx = null;
let lastCastTime = 0;
let maxAccel = 0;

// Web Audio APIで魔法っぽい効果音（キラキラ音）を合成
function playMagicSound() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(1480, now + 0.15);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.45);
}

// 魔法を発動させる処理
function castSpell(power) {
  const now = Date.now();
  if (now - lastCastTime < COOLDOWN_MS) return;
  lastCastTime = now;

  // 画面フラッシュ
  document.body.classList.add('flash');
  setTimeout(() => document.body.classList.remove('flash'), 150);

  // 音とテキスト表示
  playMagicSound();
  spellNameEl.textContent = '✨ エクスペリアームス！';
  statusMsgEl.textContent = `発動！(強さ: ${power.toFixed(1)})`;

  setTimeout(() => {
    spellNameEl.textContent = '杖を振ってみよう！';
  }, 1200);
}

// 加速度センサーのイベント処理
function handleMotion(event) {
  // 重力加速度を含まない純粋な「振り」の加速度を取得（非対応端末は重力込みでフォールバック）
  const acc = event.acceleration || event.accelerationIncludingGravity;
  if (!acc) return;

  const x = acc.x || 0;
  const y = acc.y || 0;
  const z = acc.z || 0;

  // 3軸の合成加速度を計算
  const totalAccel = Math.sqrt(x * x + y * y + z * z);

  accelValEl.textContent = totalAccel.toFixed(1);
  if (totalAccel > maxAccel) {
    maxAccel = totalAccel;
    maxValEl.textContent = maxAccel.toFixed(1);
  }

  // しきい値を超えたら魔法発動
  if (totalAccel > SHAKE_THRESHOLD) {
    castSpell(totalAccel);
  }
}

// スタートボタン：iOSのセンサー許可と音声アンロックを同時に行う
startBtn.addEventListener('click', async () => {
  // 1. 音声のアンロック
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  // 2. iOS 13+ 向けのセンサー許可リクエスト
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        alert('動作と方向のアクセスが拒否されました。ブラウザを再読み込みして許可してください。');
        return;
      }
    } catch (err) {
      alert(`センサー許可エラー: ${err.message}`);
      return;
    }
  }

  // 3. センサー監視を開始してプレイ画面へ
  window.addEventListener('devicemotion', handleMotion);
  startScreen.classList.add('hidden');
  playScreen.classList.remove('hidden');
  statusMsgEl.textContent = 'センサー稼働中';
});

// PCブラウザでのテスト用
testCastBtn.addEventListener('click', () => castSpell(25.0));
