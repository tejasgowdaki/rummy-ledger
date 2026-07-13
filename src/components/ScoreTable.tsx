import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Game, Player, RoundScore } from '../domain';
import { gameTotalsAndWinPct } from '../domain/winPct';
import { cellColor } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = {
  game: Game;
  playersById: Record<string, Player>;
  onRoundPress?: (roundId: string) => void;
};

const LABEL_WIDTH = 64;
const MIN_PLAYER_WIDTH = 56;

function formatJoker(joker: string | null): string {
  if (!joker) return '';
  if (joker === 'Joker') return 'Jk';
  return joker;
}

export function ScoreTable({ game, playersById, onRoundPress }: Props) {
  const [tableWidth, setTableWidth] = useState(0);
  const board = gameTotalsAndWinPct(game);
  const elimSet = new Set(
    game.playerIds.filter((id) => !board.activeIds.includes(id)),
  );
  const playerCount = game.playerIds.length;

  const onLayout = (e: LayoutChangeEvent) => {
    setTableWidth(e.nativeEvent.layout.width);
  };

  const available = Math.max(0, tableWidth - LABEL_WIDTH);
  const playerWidth =
    playerCount > 0
      ? Math.max(MIN_PLAYER_WIDTH, available / playerCount)
      : MIN_PLAYER_WIDTH;
  const contentWidth = LABEL_WIDTH + playerWidth * playerCount;
  const needsScroll = contentWidth > tableWidth + 1;

  const rows = (
    <View style={{ width: needsScroll ? contentWidth : tableWidth || undefined }}>
      <View style={styles.row}>
        <View style={[styles.labelCell, styles.headerCell]}>
          <Text style={styles.headerText}>Rnd</Text>
        </View>
        {game.playerIds.map((id) => (
          <View
            key={id}
            style={[
              styles.cell,
              styles.headerCell,
              { width: playerWidth },
              elimSet.has(id) && styles.eliminatedHeader,
            ]}
          >
            <Text
              style={[
                styles.headerText,
                elimSet.has(id) && styles.eliminatedText,
              ]}
              numberOfLines={1}
            >
              {playersById[id]?.name ?? '?'}
            </Text>
          </View>
        ))}
      </View>

      {game.rounds.map((round, index) => {
        const scoreMap = Object.fromEntries(
          round.scores.map((s) => [s.playerId, s]),
        ) as Record<string, RoundScore>;
        const jokerLabel = formatJoker(round.joker);
        const roundLabel = jokerLabel
          ? `${index + 1} (${jokerLabel})`
          : `${index + 1}`;
        return (
          <View key={round.id} style={styles.row}>
            <Pressable
              style={styles.labelCell}
              onPress={() => onRoundPress?.(round.id)}
            >
              <Text style={styles.link} numberOfLines={1}>
                {roundLabel}
              </Text>
            </Pressable>
            {game.playerIds.map((id) => {
              const score = scoreMap[id];
              const bg = score ? cellColor(score.kind) : colors.normal;
              const isDealer = round.dealerId === id;
              return (
                <View
                  key={id}
                  style={[
                    styles.cell,
                    { width: playerWidth, backgroundColor: bg },
                    elimSet.has(id) && !score && styles.eliminatedCell,
                  ]}
                >
                  <Text
                    style={[
                      typography.mono,
                      elimSet.has(id) && styles.eliminatedText,
                    ]}
                  >
                    {score ? score.points : elimSet.has(id) ? '—' : ''}
                  </Text>
                  {isDealer && <Text style={styles.dealerMark}>D</Text>}
                </View>
              );
            })}
          </View>
        );
      })}

      <View style={[styles.row, styles.totalRow]}>
        <View style={styles.labelCell}>
          <Text style={styles.bold}>Total</Text>
        </View>
        {game.playerIds.map((id) => (
          <View key={id} style={[styles.cell, { width: playerWidth }]}>
            <Text
              style={[styles.bold, elimSet.has(id) && styles.eliminatedText]}
            >
              {board.totals[id] ?? 0}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container} onLayout={onLayout}>
      {tableWidth > 0 &&
        (needsScroll ? (
          <ScrollView horizontal showsHorizontalScrollIndicator>
            {rows}
          </ScrollView>
        ) : (
          rows
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'stretch',
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  labelCell: {
    width: LABEL_WIDTH,
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
    justifyContent: 'center',
    backgroundColor: colors.header,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
  },
  cell: {
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 36,
    position: 'relative',
  },
  headerCell: {
    backgroundColor: colors.header,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  bold: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  link: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
    textDecorationLine: 'underline',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.text,
  },
  eliminatedText: {
    color: colors.eliminated,
    textDecorationLine: 'line-through',
  },
  eliminatedHeader: {
    opacity: 0.7,
  },
  eliminatedCell: {
    backgroundColor: '#F0F0F0',
  },
  dealerMark: {
    position: 'absolute',
    left: 2,
    bottom: 1,
    fontSize: 9,
    fontWeight: '700',
    color: colors.accent,
  },
});
