import { readFileSync } from "node:fs";
import type { ElectrobunConfig } from "electrobun";

const rootPkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
const readAppEnv = (name: string) => process.env[name];
const hasMacCodesign = Boolean(process.env["ELECTROBUN_DEVELOPER_ID"]?.trim());
const hasMacNotarize =
	hasMacCodesign &&
	process.env["ELECTROBUN_SKIP_NOTARIZATION"] !== "1" &&
	(Boolean(
		process.env["ELECTROBUN_APPLEID"]?.trim() &&
		process.env["ELECTROBUN_APPLEIDPASS"]?.trim() &&
		process.env["ELECTROBUN_TEAMID"]?.trim(),
	) ||
		Boolean(
			process.env["ELECTROBUN_APPLEAPIISSUER"]?.trim() &&
			process.env["ELECTROBUN_APPLEAPIKEY"]?.trim() &&
			process.env["ELECTROBUN_APPLEAPIKEYPATH"]?.trim(),
		));

export default {
	app: {
		name: "EduBoard",
		identifier: "com.eduboard.desktop",
		version: rootPkg.version,
		description: "写写画画就能出题的桌面教研工作台",
	},
	release: {
		baseUrl: process.env["EDUBOARD_RELEASE_BASE_URL"]?.trim() || "",
		generatePatch: true,
	},
	build: {
		mainProcess: "bun",
		bun: {
			entrypoint: "src/bun/index.ts",
		},
		watch: ["src/bun", "../server/src"],
		copy: readAppEnv("EDUBOARD_DEV_URL") ? {} : {
			"../web/dist": "web-dist",
		},
		mac: {
			bundleCEF: false,
			icons: "assets/icon.iconset",
			codesign: hasMacCodesign,
			notarize: hasMacNotarize,
		},
		linux: {
			bundleCEF: false,
			icon: "assets/icon.png",
		},
		win: {
			bundleCEF: false,
			icon: "assets/icon.ico",
		},
	},
} satisfies ElectrobunConfig;
