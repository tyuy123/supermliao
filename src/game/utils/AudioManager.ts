export class AudioManager {
  private audioContext: AudioContext | null = null

  init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  playSound(
    frequency: number,
    duration: number,
    type: OscillatorType = 'square',
    volume: number = 0.3
  ) {
    if (!this.audioContext) return

    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime)

    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration)

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext.destination)

    oscillator.start(this.audioContext.currentTime)
    oscillator.stop(this.audioContext.currentTime + duration)
  }

  playJumpSound() {
    this.playSound(600, 0.1, 'square', 0.2)
    setTimeout(() => this.playSound(800, 0.1, 'square', 0.2), 50)
  }

  playCoinSound() {
    this.playSound(988, 0.1, 'square', 0.2)
    setTimeout(() => this.playSound(1318, 0.15, 'square', 0.2), 50)
  }

  playStompSound() {
    this.playSound(200, 0.1, 'square', 0.3)
    setTimeout(() => this.playSound(100, 0.15, 'square', 0.3), 50)
  }

  playPowerUpSound() {
    this.playSound(400, 0.1, 'square', 0.2)
    setTimeout(() => this.playSound(500, 0.1, 'square', 0.2), 50)
    setTimeout(() => this.playSound(600, 0.1, 'square', 0.2), 100)
    setTimeout(() => this.playSound(800, 0.15, 'square', 0.2), 150)
  }

  playGameOverSound() {
    this.playSound(400, 0.2, 'square', 0.3)
    setTimeout(() => this.playSound(300, 0.2, 'square', 0.3), 200)
    setTimeout(() => this.playSound(200, 0.3, 'square', 0.3), 400)
  }

  playWinSound() {
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      setTimeout(() => this.playSound(freq, 0.2, 'square', 0.2), i * 150)
    })
  }

  playBumpSound() {
    this.playSound(150, 0.1, 'square', 0.2)
  }
}

export const audioManager = new AudioManager()
