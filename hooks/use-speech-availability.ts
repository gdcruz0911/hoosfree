"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
export function useSpeechAvailability(
  onTranscript: (text: string) => void,
  onError: (message: string) => void,
) {
  const micSupported = useSyncExternalStore(
    (callback) => {
      window.addEventListener("pageshow", callback);
      return () => window.removeEventListener("pageshow", callback);
    },
    () =>
      !!(
        (window as SpeechWindow).SpeechRecognition ||
        (window as SpeechWindow).webkitSpeechRecognition
      ),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  useEffect(
    () => () => {
      recognition.current?.stop();
    },
    [],
  );
  function toggle() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Constructor =
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!Constructor) return;
    const r = new Constructor();
    recognition.current = r;
    r.lang = "en-US";
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const spoken = Array.from(e.results)
        .map((result) => result[0].transcript)
        .join(" ");
      onTranscript(spoken);
    };
    r.onerror = (e) => {
      setListening(false);
      onError(
        e.error === "not-allowed"
          ? "Microphone permission was denied. You can type your availability instead."
          : "The microphone could not hear you. Try again or type your availability.",
      );
    };
    r.onend = () => setListening(false);
    try {
      r.start();
      setListening(true);
    } catch {
      onError(
        "The microphone could not start. Type your availability instead.",
      );
    }
  }
  return { supported: micSupported, listening, toggle };
}
