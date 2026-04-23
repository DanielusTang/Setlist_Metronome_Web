// Application State
const state = {
    songs: [],
    currentSongIndex: null,
    draggedSongId: null,
    isDragging: false,
    isPlaying: false,
    currentBPM: 120,
    audioContext: null,
    oscillator: null,
    gainNode: null,
    nextNoteTime: 0,
    scheduleAheadTime: 0.1, // How far ahead to schedule audio (sec)
    lookAhead: 25.0, // How frequently to call scheduling function (ms)
    currentNote: 0,
    timerID: null,
    tapTimes: [], // Store tap timestamps
    tapTimeoutId: null // Timeout to reset taps
};

// DOM Elements (declared globally but will be initialized after DOM loads)
let songNameInput, bpmInput, addBtn, songsList, currentSongName, currentBPM;
let playPauseBtn, tempoSlider, sliderValue, beatIndicator, tapTempoBtn;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Initialize DOM elements
    songNameInput = document.getElementById('songNameInput');
    bpmInput = document.getElementById('bpmInput');
    addBtn = document.getElementById('addBtn');
    songsList = document.getElementById('songsList');
    currentSongName = document.getElementById('currentSongName');
    currentBPM = document.getElementById('currentBPM');
    playPauseBtn = document.getElementById('playPauseBtn');
    tempoSlider = document.getElementById('tempoSlider');
    sliderValue = document.getElementById('sliderValue');
    beatIndicator = document.getElementById('beatIndicator');
    tapTempoBtn = document.getElementById('tapTempoBtn');
    
    loadSongs();
    setupEventListeners();
    initializeAudioContext();
});

// Initialize Web Audio API
function initializeAudioContext() {
    if (!state.audioContext) {
        state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        setupAudioNodes();
    }
}

// Setup Audio Nodes
function setupAudioNodes() {
    if (!state.audioContext) return;

    // Create gain node for volume control
    state.gainNode = state.audioContext.createGain();
    state.gainNode.connect(state.audioContext.destination);
    state.gainNode.gain.value = 0.3; // 30% volume for metronome
}

// Event Listeners
function setupEventListeners() {
    addBtn.addEventListener('click', addSong);
    songNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addSong();
    });
    bpmInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addSong();
    });

    playPauseBtn.addEventListener('click', togglePlayPause);

    tempoSlider.addEventListener('input', (e) => {
        state.currentBPM = parseInt(e.target.value);
        sliderValue.textContent = state.currentBPM;
        updateDisplay();
    });

    songsList.addEventListener('dragstart', handleSongDragStart);
    songsList.addEventListener('dragover', handleSongDragOver);
    songsList.addEventListener('dragleave', handleSongDragLeave);
    songsList.addEventListener('drop', handleSongDrop);
    songsList.addEventListener('dragend', handleSongDragEnd);

    tapTempoBtn.addEventListener('click', handleTapTempo);
}

function togglePlayPause() {
    if (state.isPlaying) {
        pause();
        return;
    }

    play();
}

function updatePlayPauseButton() {
    if (state.isPlaying) {
        playPauseBtn.classList.add('is-playing');
        playPauseBtn.setAttribute('aria-label', 'Pause');
        return;
    }

    playPauseBtn.classList.remove('is-playing');
    playPauseBtn.setAttribute('aria-label', 'Play');
}

// Load songs from localStorage
function loadSongs() {
    const stored = localStorage.getItem('metronome_songs');
    if (stored) {
        state.songs = JSON.parse(stored);
        renderSongs();
    }
}

// Save songs to localStorage
function saveSongs() {
    localStorage.setItem('metronome_songs', JSON.stringify(state.songs));
}

// Add a new song
function addSong() {
    const name = songNameInput.value.trim();
    const bpm = parseInt(bpmInput.value);

    if (!name) {
        alert('Please enter a song name');
        return;
    }

    if (!bpm || bpm < 20 || bpm > 300) {
        alert('Please enter a valid BPM (20-300)');
        return;
    }

    state.songs.push({ name, bpm, id: Date.now() });
    saveSongs();
    renderSongs();

    songNameInput.value = '';
    bpmInput.value = '';
    songNameInput.focus();
}

// Delete a song
function deleteSong(id) {
    const currentSong = state.currentSongIndex !== null ? state.songs[state.currentSongIndex] : null;

    if (currentSong && currentSong.id === id) {
        stop();
    }

    state.songs = state.songs.filter(song => song.id !== id);

    if (currentSong && currentSong.id !== id) {
        const updatedIndex = state.songs.findIndex(song => song.id === currentSong.id);
        state.currentSongIndex = updatedIndex === -1 ? null : updatedIndex;
    } else if (state.songs.length === 0) {
        state.currentSongIndex = null;
    }

    saveSongs();
    renderSongs();
    updateDisplay();
}

// Select a song
function selectSong(index) {
    if (state.isDragging) return;

    state.currentSongIndex = index;
    state.currentBPM = state.songs[index].bpm;
    tempoSlider.value = state.currentBPM;
    sliderValue.textContent = state.currentBPM;
    renderSongs();
    updateDisplay();
}

// Render songs list
function renderSongs() {
    if (state.songs.length === 0) {
        songsList.innerHTML = '<p class="empty-state">No songs yet. Add one to get started!</p>';
        return;
    }

    songsList.innerHTML = state.songs.map((song, index) => `
        <div class="song-item ${state.currentSongIndex === index ? 'active' : ''}" draggable="true" data-song-id="${song.id}" onclick="selectSong(${index})">
            <div class="song-info">
                <div class="song-name">${escapeHtml(song.name)}</div>
                <div class="song-bpm">${song.bpm} BPM</div>
            </div>
            <div class="song-actions">
                <button class="btn btn-small btn-delete" onclick="deleteSong(${song.id}); event.stopPropagation();">Delete</button>
            </div>
        </div>
    `).join('');
}

function handleSongDragStart(event) {
    const songItem = event.target.closest('.song-item');
    if (!songItem) return;

    const songId = Number(songItem.dataset.songId);
    state.draggedSongId = songId;
    state.isDragging = true;

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(songId));

    setTimeout(() => songItem.classList.add('dragging'), 0);
}

function handleSongDragOver(event) {
    event.preventDefault();

    const songItem = event.target.closest('.song-item');
    if (!songItem) return;

    const targetSongId = Number(songItem.dataset.songId);
    if (targetSongId === state.draggedSongId) return;

    clearDragOverState();
    songItem.classList.add('drag-over');
}

function handleSongDragLeave(event) {
    const songItem = event.target.closest('.song-item');
    if (!songItem) return;

    if (event.relatedTarget && songItem.contains(event.relatedTarget)) return;
    songItem.classList.remove('drag-over');
}

function handleSongDrop(event) {
    event.preventDefault();

    const targetItem = event.target.closest('.song-item');
    if (!targetItem) return;

    const draggedSongId = state.draggedSongId || Number(event.dataTransfer.getData('text/plain'));
    const targetSongId = Number(targetItem.dataset.songId);

    if (!draggedSongId || draggedSongId === targetSongId) return;

    const rect = targetItem.getBoundingClientRect();
    const placeAfter = event.clientY > rect.top + rect.height / 2;

    moveSong(draggedSongId, targetSongId, placeAfter);
}

function handleSongDragEnd() {
    state.draggedSongId = null;
    clearDragOverState();

    const draggedItem = songsList.querySelector('.song-item.dragging');
    if (draggedItem) {
        draggedItem.classList.remove('dragging');
    }

    setTimeout(() => {
        state.isDragging = false;
    }, 0);
}

function clearDragOverState() {
    songsList.querySelectorAll('.song-item.drag-over').forEach(item => item.classList.remove('drag-over'));
}

function moveSong(draggedSongId, targetSongId, placeAfter) {
    const draggedIndex = state.songs.findIndex(song => song.id === draggedSongId);
    const targetIndex = state.songs.findIndex(song => song.id === targetSongId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const selectedSongId = state.currentSongIndex !== null ? state.songs[state.currentSongIndex].id : null;
    const [draggedSong] = state.songs.splice(draggedIndex, 1);

    const updatedTargetIndex = state.songs.findIndex(song => song.id === targetSongId);
    const insertIndex = placeAfter ? updatedTargetIndex + 1 : updatedTargetIndex;
    state.songs.splice(insertIndex, 0, draggedSong);

    if (selectedSongId !== null) {
        state.currentSongIndex = state.songs.findIndex(song => song.id === selectedSongId);
    }

    saveSongs();
    renderSongs();
    updateDisplay();
}

// Update display
function updateDisplay() {
    if (state.currentSongIndex !== null) {
        const song = state.songs[state.currentSongIndex];
        currentSongName.textContent = escapeHtml(song.name);
        currentBPM.textContent = state.currentBPM;
    } else {
        currentSongName.textContent = 'Select a song';
        currentBPM.textContent = '--';
    }
}

// Play metronome
function play() {
    if (state.currentSongIndex === null) {
        alert('Please select a song first');
        return;
    }

    if (state.isPlaying) return;

    // Resume audio context if suspended
    if (state.audioContext.state === 'suspended') {
        state.audioContext.resume();
    }

    state.isPlaying = true;
    state.nextNoteTime = state.audioContext.currentTime;
    state.currentNote = 0;

    updatePlayPauseButton();

    scheduler();
}

// Pause metronome
function pause() {
    if (!state.isPlaying) return;

    state.isPlaying = false;
    
    if (state.timerID) {
        clearTimeout(state.timerID);
        state.timerID = null;
    }

    updatePlayPauseButton();
}

// Stop metronome
function stop() {
    state.isPlaying = false;
    state.currentNote = 0;
    
    if (state.timerID) {
        clearTimeout(state.timerID);
        state.timerID = null;
    }

    // Stop any playing sound
    if (state.oscillator) {
        try {
            state.oscillator.stop();
        } catch (e) {}
        state.oscillator = null;
    }

    updatePlayPauseButton();
    
    beatIndicator.classList.remove('beat');
}

// Scheduler - determines when to play notes
function scheduler() {
    // Schedule all notes that need to play before the next scheduler call
    while (state.nextNoteTime < state.audioContext.currentTime + state.scheduleAheadTime) {
        scheduleNote(state.currentNote, state.nextNoteTime);
        nextNote();
    }

    if (state.isPlaying) {
        state.timerID = setTimeout(scheduler, state.lookAhead);
    }
}

// Next note calculation
function nextNote() {
    const secondsPerBeat = 60.0 / state.currentBPM;
    state.nextNoteTime += secondsPerBeat;
    state.currentNote++;
}

// Schedule a note to be played
function scheduleNote(noteNumber, time) {
    // Visual beat indicator
    const delay = Math.max(0, time - state.audioContext.currentTime);
    setTimeout(() => {
        beatIndicator.classList.add('beat');
        setTimeout(() => beatIndicator.classList.remove('beat'), 100);
    }, delay * 1000);

    // Play audio
    playTone(time);
}

// Play a metronome click
function playTone(time) {
    try {
        if (!state.gainNode) {
            setupAudioNodes();
        }

        // Create oscillator for this click
        const osc = state.audioContext.createOscillator();
        const env = state.audioContext.createGain();

        osc.connect(env);
        env.connect(state.gainNode);

        // Metronome click sound
        osc.frequency.value = 800; // 800 Hz click
        osc.type = 'sine';

        // Quick envelope for click
        env.gain.setValueAtTime(0.3, time);
        env.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

        osc.start(time);
        osc.stop(time + 0.1);
    } catch (e) {
        console.error('Error playing tone:', e);
    }
}

// Utility function to escape HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Make functions globally accessible for inline onclick handlers
window.selectSong = selectSong;
window.deleteSong = deleteSong;

// Tap Tempo Function
function handleTapTempo() {
    const now = Date.now();
    
    // Clear existing timeout
    if (state.tapTimeoutId) {
        clearTimeout(state.tapTimeoutId);
    }
    
    // Add current tap time
    state.tapTimes.push(now);
    
    // Keep only last 8 taps for better accuracy
    if (state.tapTimes.length > 8) {
        state.tapTimes.shift();
    }
    
    // Need at least 2 taps to calculate BPM
    if (state.tapTimes.length >= 2) {
        // Calculate intervals between taps
        const intervals = [];
        for (let i = 1; i < state.tapTimes.length; i++) {
            intervals.push(state.tapTimes[i] - state.tapTimes[i - 1]);
        }
        
        // Calculate average interval
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        
        // Convert to BPM (milliseconds to minutes)
        let bpm = Math.round(60000 / avgInterval);
        
        // Clamp BPM to valid range
        bpm = Math.max(20, Math.min(300, bpm));
        
        // Update the tempo
        state.currentBPM = bpm;
        tempoSlider.value = bpm;
        sliderValue.textContent = bpm;
        updateDisplay();
        
        // Visual feedback
        tapTempoBtn.classList.add('tap-active');
        setTimeout(() => {
            tapTempoBtn.classList.remove('tap-active');
        }, 100);
    }
    
    // Reset taps after 2 seconds of inactivity
    state.tapTimeoutId = setTimeout(() => {
        state.tapTimes = [];
    }, 2000);
}
