// Songs for missions 03–07 and the final boss, in the notation audio.js compiles (see SONGS there): lead lines are
// NOTE:length in 16ths, 16 per bar; drum, bass, arp, stab and timpani names are the pattern tables in audio.js.
export const EXTRA_SONGS = {
  // MISSION 03 — "Shifting Sands". D Phrygian dominant, 132 BPM.
  stage3: {
    bpm: 132, scale: [2, 3, 6, 7, 9, 10, 0], intro: ['I'], loop: ['A', 'B', 'A', 'C'],
    mix: { lead: 1.12, arp: 0.75, pad: 0.95, bass: 0.9, timp: 1 },
    sections: {
      I: { bars: 4, chords: 'D Eb D Eb,D', pad: 'swell', padVel: 0.9, bass: 'long', timp: 'march march march roll2', arp: 'sSpark', arpInst: 'bell', arpLo: 74, arpVel: 0.6 },
      A: {
        bars: 8, chords: 'D Eb D Cm Gm Eb Cm D', pad: 'hold', padVel: 0.6, bass: 'sGallop',
        drums: 'sDriveC sDrive sDrive sDrive2 sDrive sDrive sDrive2 sFill', timp: 'march', arp: 'arpC', arpVel: 0.5,
        lead: 'D5:6 Eb5:2 F#5:4 G5:4 ' + 'A5:6 Bb5:1 A5:1 G5:8 ' + 'F#5:4 G5:2 F#5:2 Eb5:4 D5:4 ' + 'C5:4 Eb5:4 G5:8 '
          + 'Bb5:6 A5:2 G5:4 D5:4 ' + 'Eb5:4 G5:4 Bb5:8 ' + 'C6:4 Bb5:2 A5:2 G5:4 Eb5:4 ' + 'D5:6 Eb5:2 F#5:8',
      },
      B: {
        bars: 8, chords: 'Gm F Eb D Gm F Eb D7', pad: 'hold', padVel: 0.9, bass: 'hook8', drums: 'hookC hook hook hook hookC hook hook fillT', stab: 'push', arp: 'arpB', arpVel: 0.65, harm: 'dia3',
        lead: 'G5:4 Bb5:4 D6:6 C6:2 ' + 'C6:6 A5:2 F5:8 ' + 'G5:4 Bb5:4 Eb6:6 D6:2 ' + 'D6:8 A5:4 F#5:4 '
          + 'G5:4 Bb5:4 D6:4 G6:4 ' + 'F6:6 Eb6:2 C6:8 ' + 'Bb5:4 C6:4 D6:4 Eb6:4 ' + 'D6:12 r:4',
      },
      C: {
        bars: 4, chords: 'D Eb Cm D', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', timp: 'hit1 hit1 hit1 roll', arp: 'sSpark', arpInst: 'bell', arpLo: 72, arpVel: 0.6, leadInst: 'soft', leadVel: 0.9,
        lead: 'A4:8 D5:8 ' + 'Bb4:8 G4:8 ' + 'C5:8 Eb5:8 ' + 'D5:16',
      },
    },
  },
  // MISSION 04 — "White Silence". A major / F# minor, 126 BPM, all bells.
  stage4: {
    bpm: 126, scale: [9, 11, 1, 2, 4, 6, 8], intro: ['I'], loop: ['A', 'B', 'C', 'B'],
    mix: { lead: 1.1, arp: 0.95, pad: 1.1, bass: 0.8 },
    sections: {
      I: { bars: 4, chords: 'F#m9 Dmaj7 A E', pad: 'swell', padVel: 1, bass: 'long', arp: 'bell8', arpInst: 'bell', arpLo: 76, arpVel: 0.8 },
      A: {
        bars: 8, chords: 'F#m9 Dmaj7 A E F#m9 Dmaj7 Bm7 C#m7', pad: 'hold', padVel: 0.9, bass: 'pulse', drums: 'driveC drive drive drive2 drive drive drive fillA', arp: 'bell8', arpInst: 'bell', arpLo: 74, arpVel: 0.7,
        lead: 'C#5:8 F#5:8 ' + 'A5:6 G#5:2 F#5:8 ' + 'E5:6 F#5:2 C#5:8 ' + 'B4:8 E5:8 '
          + 'C#5:4 F#5:4 A5:8 ' + 'C#6:6 B5:2 A5:8 ' + 'B5:4 A5:4 F#5:4 D5:4 ' + 'E5:8 G#5:8',
      },
      B: {
        bars: 8, chords: 'D E C#m F#m D E A E', pad: 'hold', padVel: 1, bass: 'drive8', drums: 'hookC hook hook hook hookC hook hook fillT', stab: 'push', arp: 'arpA', arpVel: 0.7, harm: 'dia3',
        lead: 'F#5:4 A5:4 D6:8 ' + 'B5:6 G#5:2 E5:8 ' + 'G#5:4 E5:4 C#6:6 B5:2 ' + 'A5:12 F#5:4 '
          + 'F#5:4 A5:4 D6:4 E6:4 ' + 'E6:6 D6:2 B5:8 ' + 'C#6:6 B5:2 A5:4 E5:4 ' + 'B5:12 r:4',
      },
      C: {
        bars: 4, chords: 'Dmaj7 A Bm7 E', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', arp: 'sSpark', arpInst: 'bell', arpLo: 76, arpVel: 0.8, leadInst: 'soft', leadVel: 0.95,
        lead: 'F#5:12 E5:4 ' + 'C#5:16 ' + 'D5:8 F#5:8 ' + 'G#5:8 B5:8',
      },
    },
  },
  // MISSION 05 — "Emerald Storm". G minor, 146 BPM.
  stage5: {
    bpm: 146, scale: [7, 9, 10, 0, 2, 3, 5], intro: ['I'], loop: ['A', 'B', 'A', 'C'],
    mix: { lead: 1.12, arp: 0.8, pad: 0.9, bass: 0.9 },
    sections: {
      I: { bars: 4, chords: 'Gm Eb F D7', pad: 'swell', padVel: 0.9, bass: 'pulse', drums: '- - - build', timp: 'hit1 hit1 hit1 roll', arp: 'sArp', arpVel: 0.6 },
      A: {
        bars: 8, chords: 'Gm Eb Bb F Gm Eb Cm D7', pad: 'hold', padVel: 0.6, bass: 'drive8b', drums: 'driveC drive drive drive2 drive drive drive2 fillT', stab: 'syncA', arp: 'arpC', arpVel: 0.6,
        lead: 'G5:3 A5:3 Bb5:2 D6:4 Bb5:4 ' + 'G5:6 F5:2 Eb5:8 ' + 'F5:3 G5:3 Bb5:2 D6:4 C6:4 ' + 'A5:12 F5:4 '
          + 'G5:3 A5:3 Bb5:2 D6:4 G6:4 ' + 'F6:4 Eb6:4 D6:4 Bb5:4 ' + 'C6:4 Bb5:2 A5:2 G5:4 Eb5:4 ' + 'D5:8 F#5:4 A5:4',
      },
      B: {
        bars: 8, chords: 'Eb F Gm Bb Eb F D7 D7', pad: 'hold', padVel: 0.9, bass: 'hook8', drums: 'hookC hook hook hook hookC hook hook build', stab: 'hits4 push hits4 push hits4 push hits4 push', arp: 'arpB', arpVel: 0.6, harm: 'dia3',
        lead: 'Bb5:6 G5:2 Eb5:4 G5:4 ' + 'A5:6 F5:2 C6:8 ' + 'Bb5:4 D6:4 G6:6 F6:2 ' + 'D6:12 Bb5:4 '
          + 'Eb6:6 D6:2 Bb5:4 G5:4 ' + 'C6:6 A5:2 F5:4 A5:4 ' + 'D6:8 C6:4 A5:4 ' + 'F#5:8 A5:4 C6:4',
      },
      C: {
        bars: 4, chords: 'Gm F Eb D', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', timp: 'hit13 hit13 hit13 roll', arp: 'arp8', arpVel: 0.6, leadInst: 'soft', leadVel: 1,
        lead: 'D5:12 G5:4 ' + 'F5:8 C5:8 ' + 'Eb5:8 G5:8 ' + 'F#5:8 A5:8',
      },
    },
  },
  // MISSION 06 — "Hammer and Anvil". C minor, 142 BPM.
  stage6: {
    bpm: 142, scale: [0, 2, 3, 5, 7, 8, 10], intro: ['I'], loop: ['A', 'A', 'B', 'C'],
    mix: { lead: 1.12, brass: 1, pad: 0.85, bass: 0.95, timp: 1.1 },
    sections: {
      I: { bars: 4, chords: 'Cm Cm Ab G7', bass: 'ost16', stab: 'boss2 boss2 boss2 boss1', timp: 'march march march roll', drums: '- - bBeat bFill' },
      A: {
        bars: 8, chords: 'Cm Cm Ab Bb Cm Cm Fm G7', pad: 'hold', padVel: 0.6, bass: 'ost16b', drums: 'bBeatC bBeat bBeat bFill bBeatC bBeat bBeat bFill2', stab: 'syncA', timp: 'march',
        lead: 'C5:4 G5:4 F5:2 Eb5:2 D5:2 Eb5:2 ' + 'C5:12 G4:4 ' + 'Ab4:4 C5:4 Eb5:4 Ab5:4 ' + 'G5:6 F5:2 D5:8 '
          + 'C5:4 G5:4 C6:4 Bb5:2 Ab5:2 ' + 'G5:12 Eb5:4 ' + 'F5:4 Ab5:4 C6:4 Ab5:4 ' + 'G5:8 B5:4 D6:4',
      },
      B: {
        bars: 8, chords: 'Ab Bb Eb Cm Ab Bb G G7', pad: 'hold', padVel: 0.95, bass: 'hook8', drums: 'hookC hook hook hook hookC hook hook build', stab: 'push', arp: 'arpA', arpVel: 0.55, harm: 'dia3',
        lead: 'C6:6 Bb5:2 Ab5:4 Eb5:4 ' + 'D6:6 C6:2 Bb5:4 F5:4 ' + 'Eb6:6 D6:2 Bb5:4 G5:4 ' + 'C6:12 G5:4 '
          + 'Ab5:4 C6:4 Eb6:6 D6:2 ' + 'D6:4 Bb5:4 F6:8 ' + 'D6:8 B5:4 G5:4 ' + 'F5:4 G5:4 B5:4 D6:4',
      },
      C: {
        bars: 4, chords: 'Cm Ab Fm G', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', timp: 'boss boss boss roll', stab: 'boss2', leadInst: 'soft',
        lead: 'G5:16 ' + 'Eb5:8 Ab5:8 ' + 'F5:8 C5:8 ' + 'D5:8 G5:8',
      },
    },
  },
  // MISSION 07 — "Long Night". E minor, 150 BPM; the B section is the major-key answer to it.
  stage7: {
    bpm: 150, scale: [4, 6, 7, 9, 11, 0, 2], intro: ['I'], loop: ['A', 'B', 'A', 'C', 'B'],
    mix: { lead: 1.15, arp: 0.85, pad: 1, bass: 0.9 },
    sections: {
      I: { bars: 4, chords: 'Em9 Cmaj7 G D', pad: 'swell', padVel: 1, bass: 'long long long sGallop', drums: 'sPulse sPulse sPulse sFill', timp: 'hit1 hit1 hit1 roll', arp: 'sSpark', arpInst: 'bell', arpLo: 74, arpVel: 0.7 },
      A: {
        bars: 8, chords: 'Em C G D Em C Am B7', pad: 'hold', padVel: 0.7, bass: 'sGallop', drums: 'sDriveC sDrive sDrive sDrive2 sDrive sDrive sDrive2 sFill', stab: 'syncB', arp: 'sArp', arpVel: 0.6,
        lead: 'E5:4 B5:4 A5:2 G5:2 F#5:2 G5:2 ' + 'E5:8 C6:8 ' + 'B5:6 A5:2 G5:4 D5:4 ' + 'F#5:12 D5:4 '
          + 'E5:4 B5:4 E6:4 D6:2 B5:2 ' + 'C6:6 B5:2 G5:8 ' + 'A5:4 C6:4 E6:4 C6:4 ' + 'B5:8 D#5:4 F#5:4',
      },
      B: {
        bars: 8, chords: 'C D G Em C D B7 Em', pad: 'hold', padVel: 1, bass: 'hook8', drums: 'hookC hook hook hook hookC hook hook build', stab: 'push', timp: '- - - - - - - roll2', arp: 'arpB', arpVel: 0.7, harm: 'dia3',
        lead: 'E6:6 D6:2 C6:4 G5:4 ' + 'F#6:6 E6:2 D6:4 A5:4 ' + 'G6:6 F#6:2 D6:4 B5:4 ' + 'E6:12 B5:4 '
          + 'C6:4 E6:4 G6:6 F#6:2 ' + 'D6:4 F#6:4 A6:8 ' + 'F#6:8 D#6:4 B5:4 ' + 'E6:16',
      },
      C: {
        bars: 4, chords: 'Am Em C B7', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', timp: 'hit1 hit1 hit1 roll', arp: 'bell8', arpInst: 'bell', arpLo: 74, arpVel: 0.7, leadInst: 'soft', leadVel: 1,
        lead: 'C5:8 E5:8 ' + 'G5:12 E5:4 ' + 'C5:8 G5:8 ' + 'F#5:8 B5:8',
      },
    },
  },
  // FINAL BOSS — "The Eater of Stars". D minor, 172 BPM.
  boss2: {
    bpm: 172, scale: [2, 4, 5, 7, 9, 10, 1], intro: ['I'], loop: ['A', 'B', 'A', 'T', 'C'],
    mix: { lead: 1.15, bass: 0.95, brass: 0.95, pad: 0.9, timp: 1.1 },
    sections: {
      I: { bars: 4, chords: 'Dm Eb Dm A7', bass: 'ost16', drums: 'bIntro bBeat bBeat bFill2', stab: 'boss2 boss2 boss2 boss1', timp: 'boss boss boss roll' },
      A: {
        bars: 8, chords: 'Dm Dm Eb Dm Dm Bb Gm A7', pad: 'hold', padVel: 0.7, bass: 'ost16', drums: 'bBeatC bBeat bBeat bFill bBeatC bBeat bBeat bFill', stab: 'boss2', timp: 'boss - boss - boss - boss roll2', arp: 'ost', arpLo: 69, arpVel: 0.5,
        lead: 'D5:6 F5:2 A5:8 ' + 'Bb5:4 A5:4 G#5:2 A5:6 ' + 'G5:6 Eb5:2 Bb4:8 ' + 'D5:4 E5:2 F5:2 A5:8 '
          + 'D6:6 C6:2 A5:4 F5:4 ' + 'Bb5:6 A5:2 F5:4 D5:4 ' + 'G5:4 Bb5:4 D6:8 ' + 'C#6:4 E6:4 A5:8',
      },
      B: {
        bars: 8, chords: 'Bb C Dm F Bb C A A7', pad: 'hold', padVel: 1, bass: 'ost16b', drums: 'bBeatC bBeat bBeat bFill bBeatC bBeat bBeat bFill2', stab: 'boss1', arp: 'arpB', arpVel: 0.6, harm: 'dia3',
        lead: 'D6:6 C6:2 Bb5:4 F5:4 ' + 'E6:6 D6:2 C6:4 G5:4 ' + 'F6:6 E6:2 D6:4 A5:4 ' + 'C6:12 A5:4 '
          + 'Bb5:4 D6:4 F6:6 E6:2 ' + 'E6:4 G6:4 C6:8 ' + 'E6:8 C#6:4 A5:4 ' + 'G5:4 A5:4 C#6:4 E6:4',
      },
      T: { bars: 4, chords: 'Eb D Eb A7', pad: 'hold', padVel: 0.9, bass: 'ost16 ost16b ost16 ost16b', drums: 'bBeatC bBeat bBeat bFill', stab: 'boss1', timp: 'hit1 hit1 hit1 roll', lead: 'Eb5:16 ' + 'D5:16 ' + 'G5:8 Bb5:8 ' + 'A5:8 C#6:8' },
      C: {
        bars: 4, chords: 'Dm Bb Gm A', pad: 'hold', padVel: 1, bass: 'half', drums: 'halfC half half build', timp: 'boss boss boss roll', arp: 'bell8', arpInst: 'bell', arpLo: 74, arpVel: 0.6, leadInst: 'soft', leadVel: 1,
        lead: 'A5:12 F5:4 ' + 'D5:16 ' + 'G5:8 Bb5:8 ' + 'A5:16',
      },
    },
  },
};
