# PROJECT ECHO+ Acoustic Protocol

## Modulation
- **Scheme**: Binary Frequency Shift Keying (BFSK)
- **Wake-up Tone**: 1500 Hz for 250 ms
- **Bit `0` Frequency**: 1850 Hz
- **Bit `1` Frequency**: 2450 Hz
- **Default Bit Duration**: ~35 ms/bit (~28 bps, configurable in Settings)

## Frame Structure
1. **Wake-up Tone**: 250 ms @ 1500 Hz
2. **Sync Preamble**: 2 bytes (`0xAA`, `0x55`)
3. **Frame ID**: 1 byte (`0xE1`)
4. **Category**: 1 byte (`0x01` Medical, `0x02` Fire, `0x03` Natural Disaster, `0x04` Security, `0x05` SOS)
5. **Message ID**: 6 bytes (random alphanumeric)
6. **Timestamp**: 4 bytes (uint32 big-endian Unix epoch seconds)
7. **Payload Length**: 1 byte (`0..120`)
8. **Payload**: `N` bytes (UTF-8 emergency message)
9. **HMAC-SHA256 Tag**: 8 bytes (truncated 64-bit tag)
10. **CRC-16/CCITT**: 2 bytes (bit-error detection)
