// Material UI theme for the form controls and the admin tools.
// The rest of the page is styled in App.css with CSS variables.
import { createTheme } from '@mui/material/styles';

export default function makeTheme(mode = 'light') {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? '#ff7a33' : '#d9581a' },
      secondary: { main: dark ? '#7aa7da' : '#3f6e9e' },
      background: {
        default: dark ? '#14161a' : '#f6f1e7',
        paper: dark ? '#1d2026' : '#fffdf8',
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      button: { textTransform: 'none', fontWeight: 600 },
    },
  });
}
