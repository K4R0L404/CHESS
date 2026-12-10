export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'green', name: 'Green', light: '#ebecd0', dark: '#739552' },
  { id: 'brown', name: 'Brown', light: '#f0d9b5', dark: '#b58863' },
  { id: 'blue', name: 'Blue', light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'gray', name: 'Gray', light: '#eaeaea', dark: '#a0a0a0' },
  { id: 'purple', name: 'Purple', light: '#ece0f8', dark: '#9575cd' },
  { id: 'dark', name: 'Dark', light: '#8b8b8b', dark: '#4a4a4a' },
];
