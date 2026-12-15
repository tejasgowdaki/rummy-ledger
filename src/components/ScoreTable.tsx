import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  dealerForUpcomingRound,
  Game,
  nextActiveAfter,
  Player,
  RoundScore,
  secretSevenReminder,
} from '../domain';
import { gameTotalsAndWinPct } from '../domain/winPct';
import { cellColor } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = {
  game: Game;
  playersById: Record<string, Player>;
  onRoundPress?: (roundId: string) => void;
};

const LABEL_WIDTH = 28;
const MIN_PLAYER_WIDTH = 56;
const FIT_PLAYERS = 8;

export function ScoreTable({ game, playersById, onRoundPress }: Props) {
  const [tableWidth, setTableWidth] = useState(0);
  const board = gameTotalsAndWinPct(game);
  const elimSet = new Set(
    game.playerIds.filter((id) => !board.activeIds.includes(id)),
  );
  const columnIds = [
    ...game.playerIds.filter((id) => !elimSet.has(id)),
    ...game.playerIds.filter((id) => elimSet.has(id)),
  ];
  const playerCount = columnIds.length;
  const nextPlayerId =
    game.status === 'active'
      ? nextActiveAfter(
          game.playerIds,
          game.eliminatedIds,
          dealerForUpcomingRound(game, game.settingsSnapshot),
        )
      : null;
  const showReminder =
    game.type === 'secret_seven' && game.rounds.length >= 6;
  const reminder = showReminder
    ? secretSevenReminder(board.totals, game.playerIds)
    : {};

  const onLayout = (e: LayoutChangeEvent) => {
    setTableWidth(e.nativeEvent.layout.width);
  };

  const available = Math.max(0, tableWidth - LABEL_WIDTH);
  const fitWithoutScroll = playerCount > 0 && playerCount <= FIT_PLAYERS;
  const playerWidth =
    playerCount > 0
      ? fitWithoutScroll
        ? available / playerCount
        : Math.max(MIN_PLAYER_WIDTH, available / playerCount)
      : MIN_PLAYER_WIDTH;
  const contentWidth = LABEL_WIDTH + playerWidth * playerCount;
  const needsScroll = !fitWithoutScroll && contentWidth > tableWidth + 1;

  const rows = (
    <View style={{ width: needsScroll ? contentWidth : tableWidth || undefined }}>
      <View style={styles.row}>
        <View style={[styles.labelCell, styles.headerCell]}>
          <Text style={styles.headerText}>R</Text>
        </View>
        {columnIds.map((id) => {
          const name = playersById[id]?.name ?? '?';
          return (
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
                {id === nextPlayerId ? `${name}*` : name}
              </Text>
            </View>
          );
        })}
      </View>

      {game.rounds.map((round, index) => {
        const scoreMap = Object.fromEntries(
          round.scores.map((s) => [s.playerId, s]),
        ) as Record<string, RoundScore>;
        return (
          <View key={round.id} style={styles.row}>
            <Pressable
              style={styles.labelCell}
              onPress={() => onRoundPress?.(round.id)}
            >
              <Text style={styles.link} numberOfLines={1}>
                {index + 1}
              </Text>
            </Pressable>
            {columnIds.map((id) => {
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
          <Text style={styles.bold}>T</Text>
        </View>
        {columnIds.map((id) => {
          const total = board.totals[id] ?? 0;
          const nearMax =
            game.type === 'jackpot' &&
            !elimSet.has(id) &&
            game.settingsSnapshot.jackpot.maxPoints - total <=
              game.settingsSnapshot.jackpot.drop;
          return (
            <View
              key={id}
              style={[
                styles.cell,
                { width: playerWidth },
                nearMax && styles.dangerCell,
              ]}
            >
              <Text
                style={[
                  styles.bold,
                  elimSet.has(id) && styles.eliminatedText,
                  nearMax && styles.dangerTotal,
                ]}
              >
                {total}
              </Text>
            </View>
          );
        })}
      </View>

      {showReminder && (
        <View style={styles.row}>
          <View style={styles.labelCell}>
            <Text style={styles.bold}>R</Text>
          </View>
          {columnIds.map((id) => {
            const value = reminder[id];
            return (
              <View key={id} style={[styles.cell, { width: playerWidth }]}>
                <Text style={styles.bold}>
                  {value == null ? '' : value}
                </Text>
              </View>
            );
          })}
        </View>
      )}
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
    alignItems: 'center',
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
  dangerTotal: {
    color: '#fff',
  },
  dangerCell: {
    backgroundColor: colors.danger,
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
