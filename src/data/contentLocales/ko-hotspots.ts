import type { HotspotEditorialContent } from '../../types';
import { HOTSPOT_CONTENT } from '../hotspotContent';

/** Korean translations of per-hotspot editorial profiles (populated by worker). */
export const KO_HOTSPOT_CONTENT: Readonly<Record<string, HotspotEditorialContent>> = HOTSPOT_CONTENT;

/** Korean translations of short `spot.note` highlights on hotspot pages. */
export const KO_SPOT_NOTES: Readonly<Record<string, string>> = {
  'rose-bowl': 'Pokémon GO Tour: Los Angeles 개최 장소입니다.',
  'seville-setas': '세비야는 2022 Pokémon GO Safari Zone 개최 도시입니다.',
};
