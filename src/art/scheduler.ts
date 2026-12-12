export const jobs = new Set<(now: number) => void>()
let raf = 0
function animate(now: number) {
  raf = 0
  if (document.hidden) return
  Array.from(jobs).forEach((job) => job(now))
  if (jobs.size) raf = requestAnimationFrame(animate)
}
export function wake() {
  if (!raf && jobs.size) raf = requestAnimationFrame(animate)
}
document.addEventListener('visibilitychange', wake)
