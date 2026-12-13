// Web Audio API Synthesizer for Engine Sounds, Sirens, Gunshots, and Miami Vice Radio
class SoundManager {
  constructor() {
    this.ctx = null;
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.sirenGain = null;
    this.sirenOsc = null;
    this.radioPlaying = false;
    this.radioInterval = null;
    this.currentStation = 0;
    this.stations = [
      { name: 'VICE SYNTHWAVE FM', tempo: 110, scale: [220, 247, 277, 330, 370, 440] },
      { name: 'OCEAN DRIVE HIP-HOP', tempo: 92, scale: [130, 155, 175, 196, 233, 261] },
      { name: 'FLASHBACK POP 80s', tempo: 124, scale: [261, 293, 329, 392, 440, 523] }
    ];
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();

    // Engine loop setup
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 55;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 27.5;

    // Filter to give that beefy V8 rumble
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 350;

    this.engineOsc1.connect(filter);
    this.engineOsc2.connect(filter);
    filter.connect(this.engineGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // Police Siren Setup
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenGain.connect(this.ctx.destination);

    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'sine';
    this.sirenOsc.frequency.value = 600;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenOsc.start();

    this.startRadio();
  }

  updateEngine(speedRatio, isDriving) {
    if (!this.ctx) return;
    if (isDriving) {
      const targetVol = 0.18 + speedRatio * 0.15;
      this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.05);
      const targetFreq = 45 + speedRatio * 160;
      this.engineOsc1.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(targetFreq * 0.5, this.ctx.currentTime, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  updateSiren(wantedLevel) {
    if (!this.ctx) return;
    if (wantedLevel > 0) {
      this.sirenGain.gain.setTargetAtTime(0.08 + wantedLevel * 0.02, this.ctx.currentTime, 0.1);
      // Sweeping frequency
      const time = this.ctx.currentTime * 2.5;
      const freq = 650 + Math.sin(time) * 320;
      this.sirenOsc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  playGunshot() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Noise buffer for blast
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  playCrash() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    noise.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  cycleRadio() {
    this.currentStation = (this.currentStation + 1) % (this.stations.length + 1);
    const stationElem = document.getElementById('radio-station');
    if (this.currentStation === this.stations.length) {
      if (stationElem) stationElem.textContent = 'RADIO OFF';
      this.radioPlaying = false;
    } else {
      if (stationElem) stationElem.textContent = this.stations[this.currentStation].name;
      this.radioPlaying = true;
    }
  }

  startRadio() {
    this.radioPlaying = true;
    let step = 0;
    setInterval(() => {
      if (!this.ctx || !this.radioPlaying || this.currentStation >= this.stations.length) return;
      const st = this.stations[this.currentStation];
      const now = this.ctx.currentTime;

      // Bass note
      if (step % 2 === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'sawtooth';
        const bassFreq = st.scale[0] * 0.5;
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        bassGain.gain.setValueAtTime(0.04, now);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

        bassOsc.connect(bassGain);
        bassGain.connect(this.ctx.destination);
        bassOsc.start();
        bassOsc.stop(now + 0.25);
      }

      // Arp note
      if (Math.random() > 0.3) {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = 'sine';
        const note = st.scale[Math.floor(Math.random() * st.scale.length)];
        arpOsc.frequency.setValueAtTime(note, now);

        arpGain.gain.setValueAtTime(0.035, now);
        arpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

        arpOsc.connect(arpGain);
        arpGain.connect(this.ctx.destination);
        arpOsc.start();
        arpOsc.stop(now + 0.35);
      }

      step++;
    }, 240);
  }
}

window.soundManager = new SoundManager();