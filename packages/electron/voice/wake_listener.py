#!/usr/bin/env python3
"""Simple wake-word listener for the Electron app.

This script continuously listens to the default microphone input and prints a
message to stdout when it hears the configured wake word. It relies on the
`speech_recognition` package which can use online recognizers such as the Google
Web Speech API for testing. For privacy-sensitive production scenarios, replace
this recognizer with an offline wake-word engine.
"""

from __future__ import annotations

import sys
import time
from typing import Optional

try:
    import speech_recognition as sr
except ImportError:
    sys.stderr.write(
        "speech_recognition package is required. Install it with `pip install speechrecognition`\n"
    )
    sys.exit(1)

WAKE_WORD = "hey assistant"
STOP_PHRASE = "thanks assistant"
TRANSCRIPT_PREFIX = "TRANSCRIPT::"


def log(message: str) -> None:
    """Write a line to stdout that flushes immediately."""
    sys.stdout.write(message + "\n")
    sys.stdout.flush()


def log_error(message: str) -> None:
    """Write a line to stderr that flushes immediately."""
    sys.stderr.write(message + "\n")
    sys.stderr.flush()


def recognize_speech(recognizer: sr.Recognizer, audio: sr.AudioData) -> Optional[str]:
    """Convert audio to lowercased text using Google recognizer.

    Returns the transcription or None when speech is unintelligible.
    """
    try:
        text = recognizer.recognize_google(audio)
        return text.lower()
    except sr.UnknownValueError:
        return None
    except sr.RequestError as exc:
        # Back off briefly if the remote service is unavailable.
        log_error(f"Speech recognition service error: {exc}")
        time.sleep(2)
        return None
    except Exception as exc:  # Catch-all for unexpected recognizer errors.
        log_error(f"Unexpected recognition error: {exc}")
        return None


def strip_phrase(text: str, phrase: str) -> str:
    """Remove the first occurrence of `phrase` from text and return the remainder."""
    if phrase not in text:
        return text
    return text.split(phrase, 1)[1].strip()


def main() -> None:
    recognizer = sr.Recognizer()

    is_active = False
    active_segments: list[str] = []

    # Calibrate to ambient noise to improve accuracy.
    with sr.Microphone() as mic:
        log("Calibrating microphone...")
        recognizer.adjust_for_ambient_noise(mic, duration=1.0)
        log("Listening for wake word. Say 'Hey Assistant'.")

        while True:
            try:
                audio = recognizer.listen(
                    mic,
                    phrase_time_limit=5 if is_active else 3,
                )
            except Exception as exc:
                log_error(f"Microphone capture error: {exc}")
                time.sleep(1)
                continue

            transcript = recognize_speech(recognizer, audio)
            if not transcript:
                continue

            if not is_active:
                if WAKE_WORD in transcript:
                    is_active = True
                    active_segments.clear()
                    remainder = strip_phrase(transcript, WAKE_WORD)
                    if remainder:
                        active_segments.append(remainder)
                    log("Wake word detected! Listening for command. Say 'Thanks Assistant' to finish.")
            else:
                if STOP_PHRASE in transcript:
                    before_stop = transcript.split(STOP_PHRASE, 1)[0].strip()
                    if before_stop:
                        active_segments.append(before_stop)

                    full_transcript = " ".join(active_segments).strip()
                    if full_transcript:
                        log(f"{TRANSCRIPT_PREFIX}{full_transcript}")
                    else:
                        log(f"{TRANSCRIPT_PREFIX}")

                    is_active = False
                    active_segments.clear()
                    log("Returning to wake-word detection. Say 'Hey Assistant'.")
                else:
                    active_segments.append(transcript.strip())


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        log("Wake-word listener terminated by user.")
