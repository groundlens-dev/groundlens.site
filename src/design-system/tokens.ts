export const colors = {
	bg: "#ffffff",
	"bg-raised": "#f6f8fc",
	"bg-card": "#f6f8fc",
	text: "#0a1833",
	muted: "#344054",
	faint: "#596780",
	line: "#e4e8ef",
	"line-strong": "#cbd3e1",
	blue: "#533afd",
	hover: "#4632d8",
	sky: "#98d6f5",
	red: "#c43232",
	amber: "#986000",
	green: "#087a55",
};
export const variables =
	":root{" +
	Object.entries(colors)
		.map(([k, v]) => "--" + k + ":" + v)
		.join(";") +
	"}";
