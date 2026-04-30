/* ═══════════════════════════════════════════════════════
   FANCY REAL ESTATE — LOADER ENGINE
   Premium loading orchestration with organic progress
   ═══════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── Configuration ──
  const CONFIG = {
    minDuration: 2200,        // Minimum time the loader stays visible (ms)
    maxDuration: 6000,        // Maximum time before force-completing
    exitDuration: 800,        // Exit animation duration (ms)
    progressEasing: true,     // Use organic easing for progress
    statusMessages: [
      'Preparing your experience',
      'Loading premium listings',
      'Curating properties',
      'Almost there'
    ]
  };

  // ── State ──
  let progress = 0;
  let targetProgress = 0;
  let startTime = Date.now();
  let isComplete = false;
  let animationFrame = null;
  let messageIndex = 0;
  let messageInterval = null;

  // ── DOM References ──
  const overlay = document.getElementById('loader-overlay');
  const fillBar = document.getElementById('loader-progress-fill');
  const percentText = document.getElementById('loader-percentage');
  const statusText = document.getElementById('loader-status-text');

  if (!overlay) return;

  // ── Prevent scroll while loading ──
  document.body.style.overflow = 'hidden';

  // ── Organic Progress Simulation ──
  // Makes loading feel natural — fast at start, slows in middle, rushes at end
  function getOrganicIncrement(currentProgress) {
    if (currentProgress < 20) return Math.random() * 6 + 3;     // Fast start
    if (currentProgress < 40) return Math.random() * 4 + 2;     // Medium
    if (currentProgress < 60) return Math.random() * 3 + 1;     // Slowing
    if (currentProgress < 80) return Math.random() * 2 + 0.5;   // Slow crawl
    if (currentProgress < 90) return Math.random() * 1 + 0.3;   // Near-stall
    return 0; // Wait for actual completion
  }

  // ── Progress Animation Loop ──
  function animateProgress() {
    if (isComplete) return;

    const elapsed = Date.now() - startTime;

    // Organic target advancement
    if (targetProgress < 90) {
      targetProgress += getOrganicIncrement(targetProgress);
      targetProgress = Math.min(targetProgress, 90);
    }

    // Smooth interpolation toward target
    const diff = targetProgress - progress;
    progress += diff * 0.08;

    // Update DOM
    updateProgressUI(Math.min(Math.floor(progress), 99));

    // Schedule next frame
    setTimeout(() => {
      animationFrame = requestAnimationFrame(animateProgress);
    }, 40 + Math.random() * 60); // Irregular timing feels organic
  }

  function updateProgressUI(value) {
    if (fillBar) fillBar.style.width = value + '%';
    if (percentText) percentText.textContent = value + '%';
  }

  // ── Status Message Rotation ──
  function startStatusRotation() {
    if (!statusText) return;

    messageInterval = setInterval(() => {
      messageIndex = (messageIndex + 1) % CONFIG.statusMessages.length;

      // Fade out
      statusText.style.opacity = '0';
      statusText.style.transform = 'translateY(4px)';

      setTimeout(() => {
        statusText.textContent = CONFIG.statusMessages[messageIndex];
        // Fade in
        statusText.style.opacity = '1';
        statusText.style.transform = 'translateY(0)';
      }, 200);
    }, 2000);
  }

  // ── Complete Loading ──
  function completeLoading() {
    if (isComplete) return;
    isComplete = true;

    clearInterval(messageInterval);
    if (animationFrame) cancelAnimationFrame(animationFrame);

    // Rush progress to 100%
    const rushToComplete = () => {
      progress += (100 - progress) * 0.15;
      updateProgressUI(Math.min(Math.floor(progress), 100));

      if (progress < 99.5) {
        requestAnimationFrame(rushToComplete);
      } else {
        updateProgressUI(100);
        // Small pause at 100% for satisfaction
        setTimeout(exitLoader, 300);
      }
    };

    rushToComplete();
  }

  // ── Exit Animation ──
  function exitLoader() {
    overlay.classList.add('loader-exit');

    setTimeout(() => {
      overlay.classList.add('loader-hidden');
      document.body.style.overflow = '';

      // Clean up DOM after transition
      setTimeout(() => {
        overlay.remove();
      }, 500);
    }, CONFIG.exitDuration);
  }

  // ── Initialize ──
  function init() {
    // Add transition style for status text
    if (statusText) {
      statusText.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    }

    // Start progress simulation
    animateProgress();
    startStatusRotation();

    // Complete on window load
    window.addEventListener('load', function () {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, CONFIG.minDuration - elapsed);

      setTimeout(completeLoading, remaining);
    });

    // Safety timeout — never leave user stuck
    setTimeout(() => {
      if (!isComplete) completeLoading();
    }, CONFIG.maxDuration);
  }

  // ── Start immediately ──
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
