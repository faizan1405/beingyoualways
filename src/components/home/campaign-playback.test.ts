import { describe, expect, it } from 'vitest';
import { adjacentCampaign, afterVideoEvent, campaignDelay } from './campaign-playback';
describe('campaign playback rules', () => {
  it('never times the video slide', () => { expect(campaignDelay(0, false)).toBeNull(); });
  it('shows serum for exactly four seconds', () => { expect(campaignDelay(1, false)).toBe(4000); });
  it('shows oil for exactly four seconds', () => { expect(campaignDelay(2, false)).toBe(4000); });
  it('returns from oil to video', () => { expect(adjacentCampaign(2, 1)).toBe(0); });
  it('advances video on ended, not while paused or inactive', () => {
    expect(afterVideoEvent(0, false)).toBe(1);
    expect(afterVideoEvent(0, true)).toBe(0);
    expect(afterVideoEvent(2, false)).toBe(2);
  });
  it('pauses image progression during interaction', () => { expect(campaignDelay(1, true)).toBeNull(); });
  it('supports previous from video to oil', () => { expect(adjacentCampaign(0, -1)).toBe(2); });
});
