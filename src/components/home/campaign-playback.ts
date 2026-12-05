/** The video advances only on ended/error; image slides have a four-second dwell. */
export const CAMPAIGN_COUNT = 3;
export const IMAGE_DWELL_MS = 4000;
export function adjacentCampaign(current: number, direction: number) {
  return (current + direction + CAMPAIGN_COUNT) % CAMPAIGN_COUNT;
}
export function campaignDelay(slide: number, paused: boolean): number | null {
  return paused || slide === 0 ? null : IMAGE_DWELL_MS;
}
export function afterVideoEvent(slide: number, paused: boolean) {
  return slide === 0 && !paused ? 1 : slide;
}
