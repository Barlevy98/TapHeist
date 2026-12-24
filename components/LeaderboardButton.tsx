import React, { useState } from 'react';
import { Text } from 'react-native';
import { hasGameCenter, openLeaderboards } from '../gameCenter';
import { COLORS } from '../theme';
import { Button } from './Button';
import { TEXT } from './Screen';

// Shown only where Game Center exists.
export function LeaderboardButton({ label, leaderboardId }: { label: string; leaderboardId?: string }) {
  const [isSignedOut, setIsSignedOut] = useState(false);
  if (!hasGameCenter) return null;

  const open = async () => {
    try {
      setIsSignedOut(!(await openLeaderboards(leaderboardId)));
    } catch (e) {
      console.log('Leaderboards did not open', e);
    }
  };

  return (
    <>
      <Button small outline label={label} color={COLORS.target} onPress={open} />
      {isSignedOut && (
        <Text style={[TEXT.body, { textAlign: 'center' }]}>To compare scores, turn on Game Center in the Settings app of your iPhone.</Text>
      )}
    </>
  );
}
