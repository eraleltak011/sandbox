"""Build original fictional cough and clipped metal cues (no external samples)."""
from pathlib import Path
import wave
import numpy as np
from scipy import signal

OUT = Path(__file__).resolve().parents[1] / 'assets/audio/trial'
OUT.mkdir(parents=True, exist_ok=True)
SR = 22050
DURATION = 2.45
rng = np.random.default_rng(5232)
count = round(SR * DURATION)
t = np.arange(count) / SR

def filtered(x, lo, hi):
    sections = signal.butter(2, (lo, hi), 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(sections, x)

def add_at(buffer, offset, values):
    start = round(SR * offset)
    buffer[start:start+len(values)] += values

def cough(pitch, gain):
    u = np.arange(round(.25 * SR)) / SR
    air = rng.standard_normal(len(u))
    body = filtered(air, 270, 2100) + .46 * filtered(air, 140, 540)
    phase = 2*np.pi*(pitch*u-38*u*u)
    throat = (np.sin(phase)+.49*np.sin(2*phase)+.23*np.sin(3*phase))
    transient = (1-np.exp(-u/.012)) * np.exp(-u/.052)
    return gain * transient * (body*.66 + throat*.42) * (1+.25*np.sin(2*np.pi*24*u))

def metal():
    u = np.arange(round(.55 * SR)) / SR
    y = .13 * filtered(rng.standard_normal(len(u)), 650, 6600) * np.exp(-u/.046)
    for f, gain, decay in [(437,.27,.36),(711,.28,.25),(1213,.19,.20),(2082,.105,.11),(3540,.081,.08),(4760,.057,.078)]:
        y += gain * (1-np.exp(-u/.003))*np.exp(-u/decay)*np.sin(2*np.pi*f*u)
    y *= np.clip((.29-u)/.004, 0, 1)
    return y

signal_core=np.zeros(count)
add_at(signal_core,.29,cough(145,.77))
add_at(signal_core,.75,cough(133,.62))
add_at(signal_core,1.39,metal())
# Room versions preserve both cough onsets and the same abrupt gap in the ringing tail.
reel=filtered(signal_core,100,6400)+.013*filtered(rng.standard_normal(count),350,7100)
street=filtered(signal_core,280,3200)
for ms, gain in [(17,.10),(37,.08)]:
    delay=round(ms*SR/1000)
    street[delay:]+=gain*filtered(signal_core,450,2700)[:-delay]
street+=.035*filtered(rng.standard_normal(count),240,1190)+.017*filtered(rng.standard_normal(count),1800,5400)
# Normalize to -8 dBFS and fade the noise floor; the authored metal cutoff is unchanged.
for name, sound in [('reel-b.wav',reel),('street-recording.wav',street)]:
    sound *= np.minimum(1,t/.07)*np.minimum(1,(DURATION-t)/.12)
    sound = sound * (10**(-8/20))/max(abs(sound))
    pcm = np.rint(np.clip(sound,-1,1)*32767).astype('<i2')
    with wave.open(str(OUT/name),'wb') as wav:
        wav.setparams((1,2,SR,len(pcm),'NONE','not compressed'))
        wav.writeframes(pcm.tobytes())
