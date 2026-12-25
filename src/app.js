/* ==========================================================================
   Application Controller — Narrative Pacing, UI Choreography & Interactions
   ========================================================================== */

(function () {
  const LETTER_MEANINGS = {
    E: {
      title: 'E  —  Ebediyen',
      quote: '“Her gün, seni sevmek için yeni bir sebep buluyorum.”'
    },
    D: {
      title: 'D  —  Düşüm',
      quote: '“Hiç uyanmak istemediğim en güzel düşümsün.”'
    },
    A: {
      title: 'A  —  Aşkım',
      quote: '“Bugün, yarın ve ondan sonraki her gün.”'
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const appEl = document.getElementById('app');
    const canvas = document.getElementById('garden-canvas');
    const soundBtn = document.getElementById('sound-toggle');

    const openingStage = document.getElementById('opening-stage');
    const envelopeBtn = document.getElementById('envelope-btn');

    const teaserStage = document.getElementById('teaser-stage');
    const lettersUi = document.getElementById('letters-ui');
    const meaningCard = document.getElementById('meaning-card');
    const meaningTitle = document.getElementById('meaning-title');
    const meaningBody = document.getElementById('meaning-body');
    const pearlBtns = document.querySelectorAll('.pearl-btn');
    const hitBtns = document.querySelectorAll('.canvas-hit-btn');
    const continueFinaleBtn = document.getElementById('continue-finale-btn');

    const goldenRoseModal = document.getElementById('golden-rose-modal');
    const closeRoseModalBtn = document.getElementById('close-rose-modal');

    const finaleStage = document.getElementById('finale-stage');
    const poemLines = document.querySelectorAll('.poem-line');
    const finaleSignature = document.getElementById('finale-signature');
    const finaleActions = document.getElementById('finale-actions');
    const exploreLettersBtn = document.getElementById('explore-letters-btn');
    const replayBtn = document.getElementById('replay-btn');

    const audio = new NocturneAudio();
    const visitedLetters = new Set();
    let envelopeOpened = false;
    let finaleTimers = [];
    let autoFinalePromptTimer = null;

    function clearFinaleTimers() {
      finaleTimers.forEach((id) => clearTimeout(id));
      finaleTimers = [];
    }

    function updateSoundButtonUI(playing) {
      soundBtn.classList.toggle('playing', playing);
      soundBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', playing ? 'Müziği sessize al' : 'Enstrümantal müziği aç');
    }

    // Initialize Botanical & Starfield Scene
    const scene = new BouquetScene(canvas, {
      onPhaseChange(phase) {
        if (phase === 'particles_awaken') {
          // Softly illuminate surrounding background & reveal teaser quote
          appEl.classList.add('illuminated');
          teaserStage.classList.add('visible');
        } else if (phase === 'morphing_eda') {
          // Keep teaser softly docked at upper edge while floral E D A blossoms into full beauty
          teaserStage.classList.add('docked');
        } else if (phase === 'eda_interactive') {
          // Show interactive Three Letters panel
          lettersUi.classList.add('visible');
          // Ensure Eda always gets an unobtrusive option to continue even if admiring quietly
          if (autoFinalePromptTimer) clearTimeout(autoFinalePromptTimer);
          autoFinalePromptTimer = setTimeout(() => {
            if (scene.phase === 'eda_interactive') {
              continueFinaleBtn.classList.add('visible');
            }
          }, 14000);
        } else if (phase === 'finale') {
          runFinaleSequence();
        }
      },

      onLetterTouch(letter) {
        const info = LETTER_MEANINGS[letter];
        if (!info) return;

        audio.playInteractionChime(letter);
        visitedLetters.add(letter);

        // Update pearls & active styling
        pearlBtns.forEach((btn) => {
          const l = btn.getAttribute('data-letter');
          btn.classList.toggle('visited', visitedLetters.has(l));
          btn.classList.toggle('selected', l === letter);
        });

        // If touched during Act 6 Finale, briefly display in top safe edge without overlapping E D A
        if (scene.phase === 'finale') {
          const teaserText = teaserStage.querySelector('.teaser-text');
          teaserText.textContent = `${info.title}  ·  ${info.quote.replace(/[“”]/g, '')}`;
          teaserStage.classList.remove('docked');
          teaserStage.classList.add('visible', 'finale-whisper');
          if (window._finaleWhisperTimer) clearTimeout(window._finaleWhisperTimer);
          window._finaleWhisperTimer = setTimeout(() => {
            if (scene.phase === 'finale') {
              teaserStage.classList.remove('visible', 'finale-whisper');
            }
          }, 3800);
          return;
        }

        meaningCard.classList.add('active-glow');
        meaningTitle.style.opacity = '0';
        meaningBody.style.opacity = '0';

        setTimeout(() => {
          meaningTitle.textContent = info.title;
          meaningBody.textContent = info.quote;
          meaningTitle.style.opacity = '1';
          meaningBody.style.opacity = '1';
        }, 160);

        // Once Eda has explored all 3 letters (E, D, A), gently reveal the final reveal invitation
        if (visitedLetters.size >= 3) {
          setTimeout(() => {
            if (scene.phase === 'eda_interactive') {
              continueFinaleBtn.classList.add('visible');
            }
          }, 1800);
        }
      },

      onGoldenRoseTouch() {
        audio.playInteractionChime('goldenRose');
        goldenRoseModal.classList.add('open');
        goldenRoseModal.setAttribute('aria-hidden', 'false');
      },

      onButterflyTouch() {
        audio.playInteractionChime('butterfly');
      },

      onLayoutUpdate(regions) {
        // Sync keyboard-accessible focus hit regions over canvas E, D, A
        hitBtns.forEach((btn) => {
          const k = btn.getAttribute('data-letter');
          const r = regions[k];
          if (r) {
            btn.style.left = `${Math.round(r.x)}px`;
            btn.style.top = `${Math.round(r.y)}px`;
            btn.style.width = `${Math.round(r.w)}px`;
            btn.style.height = `${Math.round(r.h)}px`;
          }
        });
      }
    });

    scene.start();

    // Act 1: Touching the Sealed Golden-Heart Envelope
    envelopeBtn.addEventListener('click', () => {
      if (envelopeOpened) return;
      envelopeOpened = true;

      try {
        if (navigator.vibrate) navigator.vibrate(15);
      } catch (_) {}

      const playing = audio.startOnGesture();
      updateSoundButtonUI(playing);
      audio.playInteractionChime('envelope');

      openingStage.classList.add('opening');

      setTimeout(() => {
        openingStage.classList.add('hidden');
        scene.openEnvelopeAndBeginGarden();
      }, 950);
    });

    // Discreet Sound Toggle
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const playing = audio.toggle();
      updateSoundButtonUI(playing);
    });

    // Pearl buttons & keyboard-accessible floral letter buttons
    pearlBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const letter = btn.getAttribute('data-letter');
        scene.selectLetter(letter);
      });
    });

    hitBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (scene.phase === 'eda_interactive' || scene.phase === 'finale') {
          const letter = btn.getAttribute('data-letter');
          scene.selectLetter(letter);
        }
      });
    });

    // Transition to Act 6: Final Romantic Reveal
    continueFinaleBtn.addEventListener('click', () => {
      scene.transitionToFinale();
    });

    function runFinaleSequence() {
      clearFinaleTimers();
      lettersUi.classList.remove('visible');
      teaserStage.classList.remove('visible', 'docked', 'finale-whisper');

      finaleStage.classList.add('visible');
      poemLines.forEach((line) => line.classList.remove('revealed'));
      finaleSignature.classList.remove('revealed');
      finaleActions.classList.remove('revealed');

      const delays = [900, 2400, 4100, 5900];
      poemLines.forEach((line, idx) => {
        finaleTimers.push(
          setTimeout(() => {
            line.classList.add('revealed');
          }, delays[idx] || 1000)
        );
      });

      finaleTimers.push(
        setTimeout(() => {
          finaleSignature.classList.add('revealed');
        }, 7700)
      );

      finaleTimers.push(
        setTimeout(() => {
          finaleActions.classList.add('revealed');
        }, 9300)
      );
    }

    // Return to Interactive Letters view from Finale anytime
    exploreLettersBtn.addEventListener('click', () => {
      clearFinaleTimers();
      finaleStage.classList.remove('visible');
      const teaserText = teaserStage.querySelector('.teaser-text');
      teaserText.textContent = '“Dünyadaki tüm çiçeklerin içinde, en sevdiğimin adı üç harfli.”';
      teaserStage.classList.add('visible', 'docked');

      scene.phase = 'eda_interactive';
      scene.finaleTransition = 0;
      scene.finaleBouquetBloom = 0;
      lettersUi.classList.add('visible');
      continueFinaleBtn.classList.add('visible');
      scene.resize();
    });

    // Replay complete bloom & transformation from Act 2
    replayBtn.addEventListener('click', () => {
      clearFinaleTimers();
      finaleStage.classList.remove('visible');
      lettersUi.classList.remove('visible');
      continueFinaleBtn.classList.remove('visible');
      teaserStage.classList.remove('visible', 'docked');
      const teaserText = teaserStage.querySelector('.teaser-text');
      teaserText.textContent = '“Dünyadaki tüm çiçeklerin içinde, en sevdiğimin adı üç harfli.”';

      appEl.classList.remove('illuminated');
      meaningCard.classList.remove('active-glow');
      meaningTitle.textContent = 'Çiçekten İsmine Dokun';
      meaningBody.textContent = 'Her harfin sakladığı anlamı görmek için E, D veya A\'ya dokun.';
      visitedLetters.clear();
      pearlBtns.forEach((b) => b.classList.remove('visited', 'selected'));

      scene.replayFromGarden();
    });

    // Dismiss Single Golden Rose Secret Modal
    function closeGoldenRoseModal() {
      goldenRoseModal.classList.remove('open');
      goldenRoseModal.setAttribute('aria-hidden', 'true');
    }

    closeRoseModalBtn.addEventListener('click', closeGoldenRoseModal);
    goldenRoseModal.addEventListener('click', (e) => {
      if (e.target === goldenRoseModal) {
        closeGoldenRoseModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && goldenRoseModal.classList.contains('open')) {
        closeGoldenRoseModal();
      }
    });
  });
})();
