import { createTheme } from "@mui/material/styles";
import { colors as c } from "./tokens";
export const theme = createTheme({
	palette: {
		primary: { main: c.blue, dark: c.hover },
		text: { primary: c.text, secondary: c.faint },
		divider: c.line,
		success: { main: c.green },
		error: { main: c.red },
		warning: { main: c.amber },
	},
	shape: { borderRadius: 8 },
	typography: {
		fontFamily: "Geist, Arial, sans-serif",
		button: { textTransform: "none", fontWeight: 600 },
	},
	components: {
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: { root: { minHeight: 38, letterSpacing: "-.01em" } },
		},
		MuiTextField: { defaultProps: { size: "small" } },
		MuiChip: { defaultProps: { size: "small" } },
		MuiTableCell: {
			styleOverrides: {
				head: { fontWeight: 600, color: c.faint, background: c["bg-card"] },
			},
		},
	},
});
