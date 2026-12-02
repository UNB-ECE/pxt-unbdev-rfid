// Compile-time and pure tests for the RFID extension. Talking to the reader
// requires the physical module, so only the pin routing, SPI address bytes,
// reader detection, UID check byte, hex formatting, and UID validation are
// covered here. `pxt test` compiles this file but does not execute it;
// `node scripts/run-asserts.cjs` runs the assertions (CI does both).

control.assert(UNBdevRFID.pinFor(UNBdevRFID.ChipSelect.P8) == DigitalPin.P8, "RFID P8 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.ChipSelect.P0) == DigitalPin.P0, "RFID P0 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.ChipSelect.P1) == DigitalPin.P1, "RFID P1 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.ChipSelect.P2) == DigitalPin.P2, "RFID P2 route")

// SPI address bytes (datasheet 8.1.2.3): read = 1 aaaaaa 0, write = 0 aaaaaa 0.
control.assert(UNBdevRFID.readAddress(UNBdevRFID.VERSION_REG) == 0xee, "RFID read VersionReg")
control.assert(UNBdevRFID.writeAddress(UNBdevRFID.COMMAND_REG) == 0x02, "RFID write CommandReg")
control.assert(UNBdevRFID.readAddress(UNBdevRFID.FIFO_DATA_REG) == 0x92, "RFID read FIFODataReg")
control.assert(UNBdevRFID.writeAddress(UNBdevRFID.T_RELOAD_REG_L) == 0x5a, "RFID write TReloadRegL")
control.assert(UNBdevRFID.writeAddress(0x3f) == 0x7e, "RFID highest register write")
control.assert(UNBdevRFID.readAddress(0x3f) == 0xfe, "RFID highest register read")
// Only 6 address bits exist: a larger number is masked, never sets bit 7.
control.assert(UNBdevRFID.writeAddress(0x80) == 0x00, "RFID write address masked")
control.assert(UNBdevRFID.readAddress(0x80) == 0x80, "RFID read address masked")

// Reader detection: no chip on SPI reads 0x00 or 0xFF.
control.assert(UNBdevRFID.readerPresent(0x92), "RFID version 2.0 present")
control.assert(UNBdevRFID.readerPresent(0x91), "RFID version 1.0 present")
control.assert(UNBdevRFID.readerPresent(0xb2), "RFID clone present")
control.assert(!UNBdevRFID.readerPresent(0x00), "RFID 0x00 not present")
control.assert(!UNBdevRFID.readerPresent(0xff), "RFID 0xFF not present")

// UID check byte: XOR of the four UID bytes.
control.assert(UNBdevRFID.bccOk([0x12, 0x34, 0x56, 0x78, 0x08]), "RFID BCC ok")
control.assert(!UNBdevRFID.bccOk([0x12, 0x34, 0x56, 0x78, 0x09]), "RFID BCC wrong")
control.assert(!UNBdevRFID.bccOk([0x12, 0x34]), "RFID BCC needs five bytes")

// Hex formatting keeps leading zeros.
control.assert(UNBdevRFID.toHex([0x0a, 0xff, 0x00, 0x7b]) == "0AFF007B", "RFID hex")
control.assert(UNBdevRFID.toHex([]) == "", "RFID hex empty")

// UID validation.
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56, 0x78, 0x08]) == UNBdevRFID.ErrorCode.None,
    "RFID valid 4-byte UID")
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56, 0x78, 0x00]) == UNBdevRFID.ErrorCode.InvalidData,
    "RFID bad check byte")
control.assert(UNBdevRFID.errorForUid([0x88, 0x04, 0x11, 0x22, 0x88 ^ 0x04 ^ 0x11 ^ 0x22]) == UNBdevRFID.ErrorCode.UnsupportedCard,
    "RFID 7-byte UID unsupported")
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56]) == UNBdevRFID.ErrorCode.InvalidData,
    "RFID short answer invalid")

// Compile the public API without performing hardware I/O.
if (false) {
    const rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
    rfid.onCardDetected(function (cardId) {
        basic.showString(cardId)
    })
    if (rfid.connected() && rfid.cardPresent()) basic.showString(rfid.cardId())
    if (rfid.lastError() != UNBdevRFID.ErrorCode.None) basic.showString(rfid.lastCardId())
}
