import { createContext, useContext } from 'react';
export const light = {
  background: '#EFF5F3',
  surface: '#FFFFFF',
  primary: '#086961',
  temperature: '#E56345',
  humidity: '#3275DB',
  text: '#132F30',
  muted: '#536D70',
  border: '#DBE8E6',
  soft: '#E4F3EF',
  warning: '#995400',
  danger: '#B13328',
};
export const dark = {
  background: '#0C181E',
  surface: '#162930',
  primary: '#65DFCA',
  temperature: '#FF926F',
  humidity: '#74B6FF',
  text: '#F0F7F6',
  muted: '#A5BDC3',
  border: '#294149',
  soft: '#203B42',
  warning: '#FFC469',
  danger: '#FF9586',
};

export type Mode = 'system' | 'light' | 'dark';
export const AppearanceContext = createContext({
  palette: light,
  mode: 'system' as Mode,
  setMode: (mode: Mode): void => {},
});
export const useAppearance = () => useContext(AppearanceContext);

export const rooms = [
  { id: 'livingroom', label: 'Living Room' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'office', label: 'Office' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'toilet', label: 'Toilet' },
] as const;

export type RoomId = (typeof rooms)[number]['id'];

export const roomById = rooms.reduce(
  (lookup, room) => {
    lookup[room.id] = room;
    return lookup;
  },
  {} as Record<RoomId, (typeof rooms)[number]>,
);

export function isRoomId(value: string): value is RoomId {
  return Object.prototype.hasOwnProperty.call(roomById, value);
}
