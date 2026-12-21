import { create } from "zustand";
export type MicState = "off" | "starting" | "wake" | "command" | "speaking";
export const useAssistant = create<{ open: boolean; mic: MicState; enabled: boolean }>(() => ({
  open: false, mic: "off", enabled: false,
}));
export const openAssistant = () => useAssistant.setState({ open: true });
export const micLabel = (mic: MicState) => ({
  off: "Microphone off", starting: "Requesting microphone", wake: "Listening for Hey Pixel",
  command: "Listening for your command", speaking: "Speaking · microphone off",
}[mic]);
