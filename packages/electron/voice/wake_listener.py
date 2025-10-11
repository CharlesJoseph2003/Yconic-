#!/usr/bin/env python3
"""Simple wake-word listener for the Electron app.

This script continuously listens to the default microphone input and prints a
message to stdout when it hears the configured wake word. It relies on the
`speech_recognition` package which can use online recognizers such as the Google
Web Speech API for testing. For privacy-sensitive production scenarios, replace
this recognizer with an offline wake-word engine.
"""

from __future__ import annotations

import json
import os
import sys
import time
import tempfile
from typing import Optional

import numpy as np
import sounddevice as sd
import scipy.io.wavfile
from openai import OpenAI

try:
    import speech_recognition as sr
except ImportError:
    sys.stderr.write(
        "speech_recognition package is required. Install it with `pip install speechrecognition`\n"
    )
    sys.exit(1)

WAKE_WORD = "hey julie"
TRANSCRIPT_PREFIX = "TRANSCRIPT::"
STATUS_PREFIX = "STATUS::"
SILENCE_TIMEOUT = 3.0  # Seconds of silence before ending transcription

from dotenv import load_dotenv
load_dotenv()

import os
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=OPENAI_API_KEY)

RECORD_SECONDS = 5  # Length of command recording after wake word
SAMPLE_RATE = 16000


def log(message: str) -> None:
    """Write a line to stdout that flushes immediately."""
    sys.stdout.write(message + "\n")
    sys.stdout.flush()


def log_error(message: str) -> None:
    """Write a line to stderr that flushes immediately."""
    sys.stderr.write(message + "\n")
    sys.stderr.flush()


def emit_status(state: str, message: Optional[str] = None) -> None:
    """Emit a structured status update for the Electron app."""
    payload = {"state": state}
    if message:
        payload["message"] = message
    log(f"{STATUS_PREFIX}{json.dumps(payload)}")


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


def record_command(filename: str, seconds: int = RECORD_SECONDS):
    print(f"Recording command for {seconds} seconds...")
    audio = sd.rec(int(seconds * SAMPLE_RATE), samplerate=SAMPLE_RATE, channels=1, dtype='int16')
    sd.wait()
    scipy.io.wavfile.write(filename, SAMPLE_RATE, audio)


def transcribe_with_whisper(filename: str) -> str:
    with open(filename, "rb") as audio_file:
        transcription = client.audio.transcriptions.create(
            model="gpt-4o-transcribe",
            file=audio_file
        )
    return transcription.text.strip()


def main() -> None:
    recognizer = sr.Recognizer()

    is_active = False
    active_segments: list[str] = []

    # Calibrate to ambient noise to improve accuracy.
    with sr.Microphone() as mic:
        message_calibrating = "Calibrating microphone..."
        log(message_calibrating)
        emit_status("calibrating", message_calibrating)
        recognizer.adjust_for_ambient_noise(mic, duration=1.0)
        message_listening = "Listening for wake word. Say 'Hey Julie'."
        log(message_listening)
        emit_status("listening_for_wake", message_listening)

        while True:
            try:
                if is_active:
                    # When active, use a shorter timeout to detect silence
                    audio = recognizer.listen(
                        mic,
                        timeout=SILENCE_TIMEOUT,
                        phrase_time_limit=5,
                    )
                else:
                    # When waiting for wake word, use normal listening
                    audio = recognizer.listen(
                        mic,
                        phrase_time_limit=3,
                    )
            except sr.WaitTimeoutError:
                # Timeout occurred - this means silence was detected
                if is_active:
                    # We've had silence for SILENCE_TIMEOUT seconds, end the transcription
                    full_transcript = " ".join(active_segments).strip()
                    if full_transcript:
                        log(f"{TRANSCRIPT_PREFIX}{full_transcript}")
                    else:
                        log(f"{TRANSCRIPT_PREFIX}")

                    is_active = False
                    active_segments.clear()
                    emit_status("command_complete", "Command captured after silence; sending transcript.")
                    message_listening = "Returning to wake-word detection. Say 'Hey Julie'."
                    log(message_listening)
                    emit_status("listening_for_wake", message_listening)
                continue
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
                    message_active = (
                        "Wake word detected! Listening for command. Will end after 3 seconds of silence."
                    )
                    log(message_active)
                    emit_status("listening_for_command", message_active)
            else:
                # Active listening mode - just collect all speech
                active_segments.append(transcript.strip())


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        log("Wake-word listener terminated by user.")
