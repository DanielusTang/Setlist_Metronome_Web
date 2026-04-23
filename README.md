# SetList Metronome - Web Version

A web-based metronome application for live musicians. Store your songs with their specific BPMs and play metronomes at precise tempos during performances.

## Features

- 🎵 **Song Management** - Add and organize songs with their BPMs
- ⏱️ **Precise Timing** - Web Audio API ensures accurate metronome clicks
- 🎚️ **Tempo Control** - Adjust BPM on the fly with a responsive slider
- 💾 **Local Storage** - Songs persist in your browser
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🎨 **Modern UI** - Clean, dark-themed interface optimized for live use
- 🔊 **Audio Control** - 800Hz click with envelope for clear audible beats

## Getting Started

1. **Open the App**
   - Open `index.html` in any modern web browser
   - No installation or build process required

2. **Add Songs**
   - Enter a song name and BPM (beats per minute)
   - Click "Add Song" or press Enter
   - Your songs are automatically saved

3. **Play Metronome**
   - Select a song from your list
   - Click "Play" to start the metronome
   - Use the tempo slider to adjust BPM in real-time
   - Click "Pause" to temporarily stop, or "Stop" to reset

## How It Works

- **Web Audio API**: Uses the browser's Web Audio API for precise timing
- **Scheduling Algorithm**: Implements a look-ahead scheduler for accurate beat timing
- **Visual Feedback**: Beat indicator pulses with each click for visual reference
- **Local Persistence**: Songs are saved to browser localStorage

## Browser Support

Works on all modern browsers that support:
- HTML5
- CSS3 (Grid, Flexbox, Gradients)
- Web Audio API
- localStorage

**Tested on:**
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Tips for Live Use

- Test audio levels before your performance
- The default volume is set to 30% - adjust your system volume as needed
- Visual beat indicator helps if you need silent practice
- You can adjust tempo while playing to match your performance
- Songs are saved automatically - no need to worry about losing your setlist

## Technical Details

### Audio Generation
- Uses sine wave oscillators at 800Hz for clear, audible clicks
- Quick exponential envelope for natural "click" sound
- Gain node for safe volume control

### Timing
- Scheduler operates every 25ms for precise scheduling
- Notes scheduled 100ms ahead to prevent gaps
- Uses `AudioContext.currentTime` for sample-accurate timing

### Storage
- Songs stored as JSON in browser localStorage
- Maximum capacity typically ~5MB (enough for hundreds of songs)

## Troubleshooting

### No Sound?
1. Check your browser volume
2. Check system volume
3. Ensure your speakers/headphones are connected
4. Try refreshing the page
5. Check browser console for errors (F12)

### Songs Not Saving?
- Ensure cookies/storage are enabled in your browser
- Check if you're in private/incognito mode (storage may be cleared)

### Audio Stuttering?
- Close other applications using audio
- Try a different browser
- Reduce CPU load on your system

## Future Enhancements

Potential features for future versions:
- Different sound options (beep, bell, etc.)
- Time signatures and accent patterns
- Pre/post-count for beat-ins
- Sound effects library
- Export/import setlists
- Setlist organization and filtering
- Recording and playback

## License

Free to use for personal and professional purposes.

---

**Version**: 1.0  
**Created**: 2024  
**For musicians, by musicians** 🎸🎹🥁
