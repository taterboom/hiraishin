// The feature loops play while they are on screen. They stay still for people who ask for less
// motion or less data, and once paused by hand they stay paused; the controls always work.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
if (!still && 'IntersectionObserver' in window) {
  const onScreen = new WeakSet();
  const stopped = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    for (const { target: video, isIntersecting } of entries) {
      if (isIntersecting) {
        onScreen.add(video);
        if (!stopped.has(video)) video.play().catch(() => {});
      } else {
        onScreen.delete(video);
        video.pause();
      }
    }
  }, { threshold: 0.5 });
  for (const video of document.querySelectorAll('.loop video')) {
    // Browsers also pause a hidden page's video; only a pause the viewer can see is theirs.
    video.addEventListener('pause', () => { if (onScreen.has(video) && !document.hidden) stopped.add(video); });
    video.addEventListener('play', () => stopped.delete(video));
    observer.observe(video);
  }
}
