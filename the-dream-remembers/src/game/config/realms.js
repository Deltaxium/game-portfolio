export const WORLD_HEIGHT = 720;
export const REALM_WIDTH = 1500;

export const realms = [
  {
    id: 'meadow', name: 'The Quiet Meadow', subtitle: 'A beautiful place that remembers you',
    start: 0, sky: 0x17243f, haze: 0x7aa9a5, ground: 0x365c58, accent: 0xbfe0d2,
    emotion: 'CALM', mechanic: 'Distance Is Deceptive', prompt: 'Pull the moon close. Let flowers remember they are stairs.',
  },
  {
    id: 'city', name: 'The Sleeping City', subtitle: 'Every window dreams the same room',
    start: 1500, sky: 0x171a32, haze: 0x626b93, ground: 0x30344f, accent: 0xc7c9dd,
    emotion: 'LONELINESS', mechanic: 'Buildings Remember', prompt: 'Windows reconnect rooms. Elevators forget which way is up.',
  },
  {
    id: 'ocean', name: 'The Painted Ocean', subtitle: 'Grief has learned to float',
    start: 3000, sky: 0x14283a, haze: 0x4c8aa0, ground: 0x225a70, accent: 0x9edbe0,
    emotion: 'MELANCHOLY', mechanic: 'Wet Paint Is Unfinished', prompt: 'Paint absence into bridges. Let color decide what is solid.',
  },
  {
    id: 'marionette', name: 'Marionette District', subtitle: 'The strings tighten when you resist',
    start: 4500, sky: 0x2a101e, haze: 0x9b334b, ground: 0x4d1d30, accent: 0xe8b574,
    emotion: 'CONTROL', mechanic: 'Everything Has Strings', prompt: 'Follow strings to move. Cut them to make the stage disobey.',
  },
  {
    id: 'cathedral', name: 'The Broken Cathedral', subtitle: 'Faith falls upward here',
    start: 6000, sky: 0x171327, haze: 0x796695, ground: 0x3c3356, accent: 0xe9d4a4,
    emotion: 'AWE', mechanic: 'Faith Falls Upward', prompt: 'Stitch shattered belief together, then decide which way it falls.',
  },
  {
    id: 'forest', name: 'The Red Forest', subtitle: 'Something follows between heartbeats',
    start: 7500, sky: 0x17080d, haze: 0x7a1824, ground: 0x2c1017, accent: 0xe35058,
    emotion: 'FEAR', mechanic: 'Fear Notices Repetition', prompt: 'The forest grows the obstacles you rely on most.',
  },
  {
    id: 'mirror', name: 'Mirror Palace', subtitle: 'Your reflection arrived first',
    start: 9000, sky: 0x171827, haze: 0x888fae, ground: 0x34364a, accent: 0xe3e8ff,
    emotion: 'DOUBT', mechanic: 'Reflections Arrive First', prompt: 'Your echo completes the path before you remember taking it.',
  },
  {
    id: 'deep', name: 'The Deep Sleep', subtitle: 'The dream has become aware of you',
    start: 10500, sky: 0x08050e, haze: 0x4d2368, ground: 0x181020, accent: 0xd76385,
    emotion: 'ACCEPTANCE', mechanic: 'Memory Refuses Burial', prompt: 'Use every dream rule against the thing that learned from you.',
  },
];

export function realmAt(x) {
  return realms[Math.min(realms.length - 1, Math.max(0, Math.floor(x / REALM_WIDTH)))];
}
