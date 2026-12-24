import { render } from '@testing-library/react-native';
import React from 'react';
import { WorldScene, WorldThumb } from '../components/WorldScene';
import { World, WORLDS } from '../gamedata';
import { luminance } from '../theme';

async function drawAll(make: (world: World) => React.JSX.Element) {
  const pictures: string[] = [];
  for (const world of WORLDS) {
    const { toJSON, unmount } = await render(make(world));
    pictures.push(JSON.stringify(toJSON()));
    await unmount();
  }
  return pictures;
}

it('draws a different scene for every world', async () => {
  const scenes = await drawAll((world) => <WorldScene worldId={world.id} />);
  expect(new Set(scenes).size).toBe(WORLDS.length);
});

it('draws a different shop picture for every world', async () => {
  const pictures = await drawAll((world) => <WorldThumb worldId={world.id} size={60} />);
  expect(new Set(pictures).size).toBe(WORLDS.length);
});

it('shows the same room in every world during a boss fight or a win', async () => {
  const rooms = await drawAll((world) => <WorldScene worldId={world.id} modeColor="#FFC83D" />);
  expect(new Set(rooms).size).toBe(1);
});

it('keeps every world dark enough for white text', () => {
  WORLDS.forEach((world) => expect(luminance(world.bg)).toBeLessThan(0.1));
});
