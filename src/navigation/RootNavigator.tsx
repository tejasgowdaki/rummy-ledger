import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AddRoundScreen } from '../screens/AddRoundScreen';
import { GameBoardScreen } from '../screens/GameBoardScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NewGameScreen } from '../screens/NewGameScreen';
import { PlayersScreen } from '../screens/PlayersScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { colors } from '../theme/theme';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.header },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="Players" component={PlayersScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen
          name="NewGame"
          component={NewGameScreen}
          options={{ title: 'New game' }}
        />
        <Stack.Screen
          name="GameBoard"
          component={GameBoardScreen}
          options={{ title: 'Scoreboard' }}
        />
        <Stack.Screen
          name="AddRound"
          component={AddRoundScreen}
          options={{ title: 'Round scores' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
