import { invoke } from "@tauri-apps/api/core";

/** Mirrors `Access` in `src-tauri/src/permissions.rs`. */
export type Access = "denied" | "granted" | "undetermined";

export interface Permissions {
  microphone: Access;
  /** Screen & System Audio Recording. Reports `denied` until granted, even if never asked. */
  screen: Access;
}

export type PrivacyPane = keyof Permissions;

export const getPermissions = async () =>
  await invoke<Permissions>("permissions");

/** Replay can record only with both: the microphone for "Me", the screen and system audio for "Them". */
export const hasPermissions = ({ microphone, screen }: Permissions) =>
  microphone === "granted" && screen === "granted";

export const requestMicrophone = async () =>
  await invoke<Access>("request_microphone");

export const requestScreen = async () => await invoke<Access>("request_screen");

export const openPrivacySettings = async (pane: PrivacyPane) =>
  await invoke("open_privacy_settings", { pane });

export const relaunch = async () => await invoke("relaunch");
